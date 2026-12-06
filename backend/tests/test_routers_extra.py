"""Router, app-shell, config and knowledge-backend tests (no network)."""

import types

import pytest
from app import config
from app.main import PUBLIC_DIR
from app.routers import fortyguard as fg
from app.services import fortyguard_client as fgc
from app.services import knowledge


class FakeService:
    def __init__(self, available=True, submit=None, polls=None):
        self.available = available
        self._submit = submit
        self._polls = list(polls or [])

    def submit(self, *a, **k):
        if isinstance(self._submit, Exception):
            raise self._submit
        return self._submit or "act-1"

    def poll(self, activity_id):
        item = self._polls.pop(0) if len(self._polls) > 1 else self._polls[0]
        if isinstance(item, Exception):
            raise item
        return item

    def selfcheck(self, live=False):
        return {"configured": self.available, "live": live}


AREA = {"west": -118.3, "south": 34.0, "east": -118.2, "north": 34.1}


def _use(monkeypatch, svc):
    monkeypatch.setattr(fg, "get_service", lambda: svc)


# ── /api/heat/area ───────────────────────────────────────────────────────────


def test_get_service_is_cached(monkeypatch):
    monkeypatch.setattr(fg, "_service", None)
    assert fg.get_service() is fg.get_service()


def test_area_without_key_is_503(client, monkeypatch):
    _use(monkeypatch, FakeService(available=False))
    assert client.get("/api/heat/area", params=AREA).status_code == 503


def test_area_submit_returns_202(client, monkeypatch):
    _use(monkeypatch, FakeService())
    res = client.get("/api/heat/area", params=AREA)
    assert res.status_code == 202
    assert res.json()["activity_id"] == "act-1"


@pytest.mark.parametrize(
    "exc,code",
    [
        (fgc.FortyGuardConfigError("x"), 503),
        (fgc.FortyGuardRequestError("x"), 400),
        (fgc.FortyGuardAreaError("x"), 400),
        (fgc.FortyGuardAuthError("x"), 401),
        (fgc.FortyGuardPlanError("x"), 403),
        (fgc.FortyGuardRateLimitError("x"), 429),
        (fgc.FortyGuardTimeoutError("x", "act-1"), 504),
        (fgc.FortyGuardError("x"), 502),
        (RuntimeError("x"), 502),
    ],
)
def test_area_translates_errors(client, monkeypatch, exc, code):
    _use(monkeypatch, FakeService(submit=exc))
    assert client.get("/api/heat/area", params=AREA).status_code == code


def test_area_inline_wait_ready(client, monkeypatch):
    _use(monkeypatch, FakeService(polls=[{"status": "ready", "points": []}]))
    res = client.get("/api/heat/area", params={**AREA, "wait_s": 5})
    assert res.status_code == 200
    assert res.json()["status"] == "ready"


def test_area_inline_wait_failed(client, monkeypatch):
    _use(monkeypatch, FakeService(polls=[{"status": "failed"}]))
    assert client.get("/api/heat/area", params={**AREA, "wait_s": 5}).status_code == 502


def test_area_inline_wait_poll_error(client, monkeypatch):
    _use(monkeypatch, FakeService(polls=[fgc.FortyGuardRateLimitError("slow down")]))
    assert client.get("/api/heat/area", params={**AREA, "wait_s": 5}).status_code == 429


def test_area_inline_wait_expires(client, monkeypatch):
    ticks = iter([0.0, 0.0, 100.0])
    fake_time = types.SimpleNamespace(monotonic=lambda: next(ticks), sleep=lambda s: None)
    monkeypatch.setattr(fg, "time", fake_time)
    _use(monkeypatch, FakeService(polls=[{"status": "processing"}]))
    res = client.get("/api/heat/area", params={**AREA, "wait_s": 1})
    assert res.status_code == 202
    assert "Inline wait expired" in res.json()["note"]


# ── /api/heat/job + selfcheck ────────────────────────────────────────────────


def test_job_paths(client, monkeypatch):
    _use(monkeypatch, FakeService(available=False))
    assert client.get("/api/heat/job/abc").status_code == 503
    _use(monkeypatch, FakeService(polls=[{"status": "ready"}]))
    assert client.get("/api/heat/job/abc").json()["status"] == "ready"
    _use(monkeypatch, FakeService(polls=[{"status": "failed"}]))
    assert client.get("/api/heat/job/abc").status_code == 502
    _use(monkeypatch, FakeService(polls=[fgc.FortyGuardAuthError("bad key")]))
    assert client.get("/api/heat/job/abc").status_code == 401


def test_selfcheck(client, monkeypatch):
    _use(monkeypatch, FakeService())
    assert client.get("/api/fortyguard/selfcheck", params={"live": "true"}).json()["live"] is True


# ── app shell ────────────────────────────────────────────────────────────────


def test_health_and_api_root(client):
    assert client.get("/api/health").json()["status"] == "ok"
    assert client.get("/api").json()["version"] == "0.8.0"


def test_spa_routes(client):
    assert client.get("/").status_code == 200
    unknown_api = client.get("/api/does-not-exist").json()
    assert unknown_api == {"error": "API route not found", "path": "api/does-not-exist"} or "detail" in unknown_api
    assert client.get("/some/client/route").status_code == 200


def test_spa_serves_real_file_and_index(client):
    index = PUBLIC_DIR / "index.html"
    asset = PUBLIC_DIR / "test-asset.txt"
    had_index = index.exists()
    try:
        if not had_index:
            index.write_text("<html>hitr</html>")
        asset.write_text("hello")
        assert client.get("/test-asset.txt").text == "hello"
        assert "hitr" in client.get("/").text or had_index
        assert client.get("/deep/link").status_code == 200
    finally:
        asset.unlink(missing_ok=True)
        if not had_index:
            index.unlink(missing_ok=True)


# ── config ───────────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    "provider,url,key,expected",
    [("supabase", "", "", False), ("seed", "u", "k", True), ("auto", "", "", True), ("auto", "u", "k", False)],
)
def test_use_seed_knowledge(provider, url, key, expected):
    s = config.Settings(knowledge_provider=provider, supabase_url=url, supabase_publishable_key=key)
    assert s.use_seed_knowledge is expected


@pytest.mark.parametrize(
    "provider,key,expected",
    [("real", "", False), ("mock", "k", True), ("auto", "", True), ("auto", "k", False)],
)
def test_use_mock_heat(provider, key, expected):
    assert config.Settings(heat_provider=provider, fortyguard_api_key=key).use_mock_heat is expected


def test_api_key_is_stripped_of_quotes_and_space():
    assert config.Settings(fortyguard_api_key=' "abc" ').fortyguard_api_key == "abc"


# ── AI router + knowledge ────────────────────────────────────────────────────


def test_ai_endpoints(client):
    assert client.post("/api/ai/ask", json={"question": "what is a heat wave?"}).status_code == 200
    overview = client.get("/api/ai/knowledge").json()
    assert overview["categories"]
    cat = overview["categories"][0]["category"]
    assert client.get("/api/ai/browse", params={"category": cat}).json()["entries"]
    assert client.get("/api/ai/browse", params={"category": "no-such-category"}).json()["entries"]


@pytest.fixture
def reset_supabase(monkeypatch):
    monkeypatch.setattr(knowledge, "_client", None)
    yield
    monkeypatch.setattr(knowledge, "_client", None)


def test_supabase_unavailable_paths(monkeypatch, reset_supabase):
    monkeypatch.setattr(knowledge.settings, "knowledge_provider", "seed")
    assert knowledge._supabase() is None
    monkeypatch.setattr(knowledge, "_client", None)
    monkeypatch.setattr(knowledge.settings, "knowledge_provider", "supabase")
    monkeypatch.setattr(knowledge.settings, "supabase_url", "")
    assert knowledge._supabase() is None


def test_supabase_client_creation_and_failure(monkeypatch, reset_supabase):
    monkeypatch.setattr(knowledge.settings, "knowledge_provider", "supabase")
    monkeypatch.setattr(knowledge.settings, "supabase_url", "https://x.supabase.co")
    monkeypatch.setattr(knowledge.settings, "supabase_publishable_key", "pub")
    import supabase

    monkeypatch.setattr(supabase, "create_client", lambda u, k: "client")
    assert knowledge._supabase() == "client"
    monkeypatch.setattr(knowledge, "_client", None)

    def boom(u, k):
        raise ValueError("bad")

    monkeypatch.setattr(supabase, "create_client", boom)
    assert knowledge._supabase() is None


class _Table:
    def __init__(self, data=None, fail=False):
        self.data, self.fail = data, fail

    def select(self, _):
        return self

    def execute(self):
        if self.fail:
            raise RuntimeError("db down")
        return self


class _Client:
    def __init__(self, table):
        self._t = table

    def table(self, _):
        return self._t


def test_sb_table_and_rows(monkeypatch):
    monkeypatch.setattr(knowledge, "_supabase", lambda: _Client(_Table([{"a": 1}])))
    assert knowledge._sb_table("t") == [{"a": 1}]
    assert knowledge._rows("t", [{"b": 2}]) == [{"a": 1}]
    monkeypatch.setattr(knowledge, "_supabase", lambda: _Client(_Table("nope")))
    assert knowledge._sb_table("t") is None
    monkeypatch.setattr(knowledge, "_supabase", lambda: _Client(_Table(fail=True)))
    assert knowledge._sb_table("t") is None
    assert knowledge._rows("t", [{"b": 2}]) == [{"b": 2}]
    monkeypatch.setattr(knowledge, "_supabase", lambda: None)
    assert knowledge._sb_table("t") is None


def test_field_normalises_lists_dicts_and_none():
    assert knowledge._field({"x": ["a", "b"]}, "x") == "a b"
    assert knowledge._field({"x": {"k": "v"}}, "x") == "k v"
    assert knowledge._field({"x": None}, "x", "d") == "d"
    assert knowledge._field({}, "x", "d") == "d"


def test_building_designs_query_and_all():
    assert knowledge.get_building_designs()
    assert isinstance(knowledge.get_building_designs("hot"), list)
    assert knowledge._match("", "abc") is False
