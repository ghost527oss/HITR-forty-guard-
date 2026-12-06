import {
  Building2,
  Droplets,
  Layers,
  Leaf,
  Sparkles,
  ThermometerSun,
  TreePine,
  Wind,
} from "lucide-react";
import type { WeatherNow, HeatCell } from "../../api";
import { PLACEMENT_META, type PlacementKind } from "../../planner/uhiFactors";
import { TOOL_ORDER, type LayerState } from "./constants";

interface StudioToolbarProps {
  tool: PlacementKind | null;
  setTool: (tool: PlacementKind | null) => void;
  layers: LayerState;
  toggle: (key: keyof LayerState) => void;
  weather: WeatherNow | null;
  cells: HeatCell[] | null;
  smartPlace: () => void;
}

const chip = (on: boolean) =>
  `flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
    on
      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
      : "bg-white/80 text-slate-600 hover:bg-white dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20"
  }`;

/** Bottom sheet: layer chips, placement tools and auto-place. */
export function StudioToolbar({ tool, setTool, layers, toggle, weather, cells, smartPlace }: StudioToolbarProps) {
  return (
  <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-white/95 via-white/80 to-transparent px-3 pb-4 pt-10 dark:from-slate-950/95 dark:via-slate-950/80">
    {tool && (
      <div className="mb-2">
        <div className="flex items-center justify-center gap-2 rounded-full bg-heat-600/90 py-1.5 text-[11px] font-semibold text-white">
          <Droplets size={12} /> Tap the map to place · {PLACEMENT_META[tool].label}
          <button
            onClick={() => setTool(null)}
            className="rounded-full bg-white/20 px-2 py-0.5 text-[10px]"
          >
            done
          </button>
        </div>
        {/* Each tool does a different, calibrated thing — say so up front
            so the four options don't look interchangeable. */}
        <p className="mt-1 px-2 text-center text-[9px] leading-3 text-slate-600 dark:text-slate-300">
          {PLACEMENT_META[tool].note} — −{PLACEMENT_META[tool].centerDropC.toFixed(2)} °C at site,
          fades to 0 over {PLACEMENT_META[tool].radiusM} m
        </p>
      </div>
    )}
    <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
      <button onClick={() => toggle("heat")} className={chip(layers.heat)}>
        <ThermometerSun size={12} /> Heat
      </button>
      <button onClick={() => toggle("after")} className={chip(layers.after)}>
        <Sparkles size={12} /> After design
      </button>
      <button onClick={() => toggle("wind")} className={chip(layers.wind)}>
        <Wind size={12} /> Wind{weather ? ` ${Math.round(weather.wind_ms)}m/s` : ""}
      </button>
      <button onClick={() => toggle("buildings")} className={chip(layers.buildings)}>
        <Building2 size={12} /> Structures
      </button>
      <button onClick={() => toggle("green")} className={chip(layers.green)}>
        <Leaf size={12} /> Green
      </button>
      <button onClick={() => toggle("suggest")} className={chip(layers.suggest)}>
        <Droplets size={12} /> Water & trees
      </button>
    </div>
    <div className="flex gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
      <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-slate-900/5 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-white/5">
        <Layers size={11} /> Design
      </span>
      {TOOL_ORDER.map((k) => {
        const meta = PLACEMENT_META[k];
        const active = tool === k;
        const Icon = k === "tree_cluster" ? TreePine : k === "cool_roof" ? Building2 : Droplets;
        return (
          <button
            key={k}
            onClick={() => setTool(active ? null : k)}
            title={meta.note}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
              active
                ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/30"
                : "bg-white/80 text-slate-600 hover:bg-white dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20"
            }`}
          >
            <Icon size={12} /> {meta.label}
          </button>
        );
      })}
      <button
        onClick={smartPlace}
        disabled={!cells}
        title="Factor-driven: hottest cells, canopy gaps, canyon bonus, roof-on-building, open ground, hospital proximity"
        className="flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-600/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-600/30 transition hover:bg-emerald-600/20 disabled:opacity-40 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/30 dark:hover:bg-emerald-400/20"
      >
        <Sparkles size={12} /> Auto place ×5
      </button>
    </div>
    <p className="mt-1.5 text-center text-[9px] leading-3 text-slate-400 dark:text-slate-500">
      Effects calibrated from peer-reviewed studies (Lee &amp; Kim 2022; Ancona 2016) · tap any placed dot
      to see why it was put there
    </p>
  </div>
  );
}
