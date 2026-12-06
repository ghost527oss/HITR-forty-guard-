import type { Dispatch, SetStateAction } from "react";
import { RotateCcw, Sparkles, Trash2 } from "lucide-react";
import {
  designContributions,
  pmvLabel,
  ppdFromPmv,
  PLACEMENT_META,
  simulateDesign,
  type Placement,
} from "../../planner/uhiFactors";
import type { HeatCell } from "../../api";
import { compareStudioPair, loadStudioPair, saveStudioSlot, type SavedStudioDesign } from "../../lib/studioCompare";
import { TOOL_ORDER } from "./constants";

type StudioPair = ReturnType<typeof loadStudioPair>;

interface StudioImpactCardProps {
  design: NonNullable<ReturnType<typeof simulateDesign>>;
  placements: Placement[];
  setPlacements: Dispatch<SetStateAction<Placement[]>>;
  cells: HeatCell[] | null;
  pmv: number | null;
  pmvInfo: ReturnType<typeof pmvLabel> | null;
  savedPair: StudioPair;
  setSavedPair: (pair: StudioPair) => void;
  locationName: string;
  lat: number;
  lng: number;
}

/** Impact summary for the current design, plus Save A / Save B comparison. */
export function StudioImpactCard({
  design,
  placements,
  setPlacements,
  cells,
  pmv,
  pmvInfo,
  savedPair,
  setSavedPair,
  locationName,
  lat,
  lng,
}: StudioImpactCardProps) {
  return (
    <div className="mt-2 rounded-2xl bg-white/90 p-3 ring-1 ring-slate-900/10 backdrop-blur dark:bg-slate-900/85 dark:ring-white/10">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
          <Sparkles size={13} /> Your design impact
        </span>
        <div className="flex gap-1.5">
          <button
            onClick={() => setPlacements((p) => p.slice(0, -1))}
            disabled={!placements.length}
            className="rounded-lg bg-slate-900/5 p-1.5 text-slate-500 transition hover:bg-slate-900/10 disabled:opacity-30 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20"
            aria-label="Undo last"
          >
            <RotateCcw size={13} />
          </button>
          <button
            onClick={() => setPlacements([])}
            disabled={!placements.length}
            className="rounded-lg bg-slate-900/5 p-1.5 text-slate-500 transition hover:bg-slate-900/10 disabled:opacity-30 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20"
            aria-label="Clear design"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2 text-center">
        <div>
          <p className="text-[9px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Peak temp</p>
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            {Math.round(design.maxBeforeF)}°F
            {placements.length > 0 && (
              <span className="text-emerald-600 dark:text-emerald-300"> → {Math.round(design.maxAfterF)}°F</span>
            )}
          </p>
        </div>
        <div>
          <p className="text-[9px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Strongest drop</p>
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            {placements.length > 0 ? `−${design.maxDropC.toFixed(1)} °C` : "—"}
          </p>
        </div>
        <div>
          <p className="text-[9px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Feels (PMV)</p>
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            {pmvInfo ? `${pmvInfo.text} · ${Math.round(ppdFromPmv(pmv ?? 0))}%` : "—"}
          </p>
        </div>
      </div>
      {placements.length > 0 && (
        <ul className="mt-2 space-y-1 border-t border-slate-200/70 pt-2 dark:border-white/10">
          {designContributions(placements, TOOL_ORDER).map((k) => (
            <li
              key={k.kind}
              className="flex items-baseline justify-between gap-2 text-[10px] leading-4 text-slate-600 dark:text-slate-300"
            >
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {PLACEMENT_META[k.kind].label} ×{k.count}
              </span>
              <span className="text-right">
                −{k.centerDropC.toFixed(2)} °C at site · fades to 0 over {k.radiusM} m
              </span>
            </li>
          ))}
        </ul>
      )}
      {placements.length > 0 && cells && (
        <p className="mt-1.5 text-[10px] leading-4 text-slate-500 dark:text-slate-400">
          Local effect: cools {design.affectedCells} of {cells.length} map tiles
          (≈{Math.round((100 * design.affectedCells) / cells.length)} %). The area average barely moves
          (−{design.avgDropC.toFixed(2)} °C) — that's the physics: a tree cools its block, not the whole
          city (Lee &amp; Kim 2022).
        </p>
      )}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {(["A", "B"] as const).map((slot) => (
          <button
            key={slot}
            type="button"
            disabled={!design || !placements.length}
            onClick={() => {
              if (!design) return;
              setSavedPair(saveStudioSlot(slot, {
                locationName,
                lat,
                lng,
                placements,
                summary: {
                  maxDropC: design.maxDropC,
                  affectedCells: design.affectedCells,
                  maxBeforeF: design.maxBeforeF,
                  maxAfterF: design.maxAfterF,
                },
              }));
            }}
            className="rounded-full bg-slate-900/5 px-2.5 py-1 text-[10px] font-bold text-slate-700 disabled:opacity-40 dark:bg-white/10 dark:text-slate-200"
          >
            Save {slot}
          </button>
        ))}
      </div>
      {savedPair.A && savedPair.B && (
        <p className="mt-1.5 text-[10px] leading-4 text-slate-600 dark:text-slate-300">
          {(() => {
            const c = compareStudioPair(savedPair.A as SavedStudioDesign, savedPair.B as SavedStudioDesign);
            return `A vs B: ${c.countA} vs ${c.countB} actions · peak drop ${savedPair.A.summary.maxDropC.toFixed(1)} vs ${savedPair.B.summary.maxDropC.toFixed(1)}°C · cells ${savedPair.A.summary.affectedCells} vs ${savedPair.B.summary.affectedCells} (B−A drop ${c.dropDeltaC >= 0 ? "+" : ""}${c.dropDeltaC.toFixed(1)}°C).`;
          })()}
        </p>
      )}
    </div>
  );
}
