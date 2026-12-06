"""Tests for the cities, land-use and accessibility services and the cities router.

All network calls (Overpass) are replaced with fakes, so these never leave the machine.
"""

import httpx
import pytest
from app.services import accessibility, cities, landuse


class _Resp:
    def __init__(self, payload, fail=False):
        self._payload = payload
        self._fail = fail

    def raise_for_status(self):
        if self._fail:
            raise httpx.HTTPStatusError("boom", request=None, response=None)

    def json(self):
        return self._payload


# ── cities service ───────────────────────────────────────────────────────────


def test_search_cities_empty_returns_first_five():
    assert cities.search_cities("") == cities.CALIFORNIA_CITIES[:5]


def test_search_cities_matches_name_region_and_climate():
    assert any(c["name"] == "Fresno" for c in cities.search_cities("fresno"))
    assert all(c["region"] == "Desert" for c in cities.search_cities("desert"))


def test_search_cities_fuzzy_prefix_and_default():
    assert cities.search_cities("fresxyz")[0]["name"] == "Fresno"
    assert cities.search_cities("zzzzzz") == cities.CALIFORNIA_CITIES[:3]


def test_get_city_case_insensitive_and_missing():
    assert cities.get_city("  FRESNO ")["name"] == "Fresno"
    assert cities.get_city("Atlantis") is None


def test_get_regions_unique():
    regions = cities.get_regions()
    assert len(regions) == len(set(regions))
    assert "Desert" in regions


def test_project_temperature_known_and_unknown_scenario():
    out = cities.project_temperature(100.0, "extreme_warming")
    assert out["projected_temp_f"] == 109.0
    assert out["increase_f"] == 9.0
    assert cities.project_temperature(100.0, "nope")["scenario_label"] == "Current"


def test_cities_router_endpoints(client):
    assert client.get("/api/cities/search", params={"q": "fresno"}).json()["results"]
    assert "Desert" in client.get("/api/cities/regions").json()["regions"]
    res = client.get("/api/cities/climate", params={"lat": 34.05, "lng": -118.24, "scenario": "mild_warming"})
    assert res.status_code == 200
    assert res.json()["scenario"] == "mild_warming"
    assert client.get("/api/cities/climate", params={"lat": 999, "lng": 0}).status_code == 422


# ── landuse ──────────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    "tags,kind",
    [
        ({"highway": "residential"}, "road"),
        ({"amenity": "school"}, "amenity"),
        ({"natural": "water"}, "water"),
        ({"waterway": "river"}, "waterway"),
        ({"building": "yes"}, "building"),
        ({"building": "house"}, "building"),
        ({"landuse": "farmland"}, "farmland"),
        ({"landuse": "forest"}, "green"),
        ({"natural": "scrub"}, "green"),
        ({"leisure": "park"}, "green"),
        ({"foo": "bar"}, "other"),
        (None, "other"),
    ],
)
def test_classify(tags, kind):
    assert landuse.classify(tags)["kind"] == kind


def test_classify_heuristic_is_deterministic_and_covers_buckets():
    assert landuse.classify_heuristic(1.0, 2.0) == landuse.classify_heuristic(1.0, 2.0)
    kinds = {landuse.classify_heuristic(i * 0.37, i * 0.91)["kind"] for i in range(200)}
    assert {"building", "road", "other"} <= kinds


def test_classify_from_osm_ranks_ways_over_nodes(monkeypatch):
    payload = {
        "elements": [
            {"type": "node", "tags": {"leisure": "park"}},
            {"type": "way", "tags": {"building": "yes"}},
            {"type": "way"},
            {"type": "way", "tags": {"foo": "bar"}},
        ]
    }
    monkeypatch.setattr(landuse.httpx, "post", lambda *a, **k: _Resp(payload))
    out = landuse.classify_from_osm(1.0, 2.0)
    assert out["kind"] == "building"
    assert out["source"] == "osm"


def test_classify_from_osm_no_meaningful_elements(monkeypatch):
    monkeypatch.setattr(landuse.httpx, "post", lambda *a, **k: _Resp({"elements": []}))
    assert landuse.classify_from_osm(1.0, 2.0)["kind"] == "other"


def test_classify_spot_falls_back_on_error(monkeypatch):
    monkeypatch.delenv("VERCEL", raising=False)

    def boom(*a, **k):
        raise httpx.ConnectError("offline")

    monkeypatch.setattr(landuse.httpx, "post", boom)
    assert landuse.classify_spot(1.0, 2.0)["source"] == "fallback"


def test_classify_spot_skips_network_on_vercel(monkeypatch):
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setattr(landuse.httpx, "post", lambda *a, **k: pytest.fail("network used"))
    assert landuse.classify_spot(1.0, 2.0)["source"] == "fallback"


def test_classify_spot_uses_osm_when_available(monkeypatch):
    monkeypatch.delenv("VERCEL", raising=False)
    payload = {"elements": [{"type": "way", "tags": {"highway": "primary"}}]}
    monkeypatch.setattr(landuse.httpx, "post", lambda *a, **k: _Resp(payload))
    assert landuse.classify_spot(1.0, 2.0)["kind"] == "road"


# ── accessibility ────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    "tags,cat",
    [
        ({"amenity": "fire_station"}, "fire"),
        ({"amenity": "pharmacy"}, "pharmacy"),
        ({"public_transport": "stop"}, "transit"),
        ({"amenity": "bench"}, "amenity"),
        ({"shop": "bakery"}, "shop"),
        ({"foo": "bar"}, None),
    ],
)
def test_categorize(tags, cat):
    assert accessibility._categorize(tags) == cat


def test_find_nearby_parses_dedupes_and_skips(monkeypatch):
    payload = {
        "elements": [
            {"lat": 1.0, "lon": 2.0, "tags": {"amenity": "pharmacy", "name": "A"}},
            {"lat": 1.0, "lon": 2.0, "tags": {"amenity": "pharmacy", "name": "A"}},  # duplicate
            {"center": {"lat": 3.0, "lon": 4.0}, "tags": {"shop": "supermarket"}},
            {"lat": 5.0, "lon": 6.0, "tags": {"foo": "bar"}},  # no category
            {"tags": {"amenity": "pharmacy"}},  # no coordinates
        ]
    }
    monkeypatch.setattr(accessibility.httpx, "post", lambda *a, **k: _Resp(payload))
    pois = accessibility.find_nearby(1.0, 2.0)
    assert [p["category"] for p in pois] == ["pharmacy", "market"]


def test_find_nearby_falls_back_on_error(monkeypatch):
    monkeypatch.setattr(accessibility.httpx, "post", lambda *a, **k: _Resp({}, fail=True))
    pois = accessibility.find_nearby(34.0, -118.0, 500)
    assert isinstance(pois, list)
    assert pois == accessibility._fallback_pois(34.0, -118.0, 500)
