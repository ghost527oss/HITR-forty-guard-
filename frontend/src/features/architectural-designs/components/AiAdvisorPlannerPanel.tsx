import React from 'react';
import { Sparkles, Compass, AlertTriangle, HeartPulse, CheckCircle2 } from 'lucide-react';
import { CoolingDesign } from '../types';
import { GeneratedCustomPlan } from '../utils/offlineAiEngine';

interface AiAdvisorPlannerPanelProps {
  climate: string;
  setClimate: (v: string) => void;
  houseType: string;
  setHouseType: (v: string) => void;
  budget: string;
  setBudget: (v: string) => void;
  specificProblem: string;
  setSpecificProblem: (v: string) => void;
  customPlan: GeneratedCustomPlan | null;
  handleGeneratePlan: (e: React.FormEvent) => void;
  onSelectDesign: (design: CoolingDesign) => void;
}

/** Mode 2: custom bioclimatic masterplan generator (form + generated roadmap). */
export const AiAdvisorPlannerPanel: React.FC<AiAdvisorPlannerPanelProps> = ({
  climate,
  setClimate,
  houseType,
  setHouseType,
  budget,
  setBudget,
  specificProblem,
  setSpecificProblem,
  customPlan,
  handleGeneratePlan,
  onSelectDesign,
}) => {
  return (
<div className="grid lg:grid-cols-12 gap-6">
  {/* Left Form: Building Parameters (5 cols) */}
  <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
    <div className="flex items-center space-x-2">
      <Compass className="w-5 h-5 text-cyan-400" />
      <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
        Home Bioclimatic Parameters
      </h3>
    </div>
    <p className="text-xs text-slate-500 dark:text-slate-400 dark:text-slate-400">
      Specify your regional climate and thermal bottlenecks to generate a custom 3-phase roadmap.
    </p>

    <form onSubmit={handleGeneratePlan} className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 dark:text-slate-400 uppercase tracking-wider mb-1.5">
          Local Climate Type
        </label>
        <select
          value={climate}
          onChange={(e) => setClimate(e.target.value)}
          className="w-full py-2.5 px-3 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500"
        >
          <option value="Hot-Arid / Desert (e.g. Phoenix, Dubai, Rajasthan)">Hot-Arid / Desert (High dry-bulb, high diurnal swing)</option>
          <option value="Hot-Humid / Tropical (e.g. Miami, Bangkok, Mumbai)">Hot-Humid / Tropical (High relative humidity, low wet-bulb depression)</option>
          <option value="Mediterranean / Dry Summer (e.g. Athens, Southern California)">Mediterranean / Dry Summer (Intense sun, cool ocean nights)</option>
          <option value="Temperate / Urban Heat Island (e.g. Tokyo, Chicago, London)">Temperate / Urban Heat Island (Concrete thermal trapping)</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 dark:text-slate-400 uppercase tracking-wider mb-1.5">
          Building Archetype & Roof Type
        </label>
        <input
          type="text"
          value={houseType}
          onChange={(e) => setHouseType(e.target.value)}
          placeholder="e.g. 2-Story timber frame with asphalt shingles, flat concrete roof apartment..."
          className="w-full py-2.5 px-3 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 dark:text-slate-400 uppercase tracking-wider mb-1.5">
          Target Budget Tier
        </label>
        <select
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
          className="w-full py-2.5 px-3 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500"
        >
          <option value="Zero Dollar / DIY Renter ($0 – $150)">Zero Dollar / DIY Renter ($0 – $150)</option>
          <option value="Moderate ($500 – $2,500)">Moderate ($500 – $2,500)</option>
          <option value="Comprehensive Structural ($3,000 – $10,000+)">Comprehensive Structural ($3,000 – $10,000+)</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 dark:text-slate-400 uppercase tracking-wider mb-1.5">
          Specific Thermal Discomfort & Issues
        </label>
        <textarea
          rows={4}
          value={specificProblem}
          onChange={(e) => setSpecificProblem(e.target.value)}
          placeholder="Describe which rooms get hot, times of day, and goals..."
          className="w-full py-2.5 px-3 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 resize-none"
        />
      </div>

      <button
        type="submit"
        className="w-full flex items-center justify-center space-x-2 py-3 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs shadow-lg shadow-cyan-500/20 transition-all cursor-pointer"
      >
        <Sparkles className="w-4 h-4 text-slate-950" />
        <span>Generate Bioclimatic Masterplan (Offline)</span>
      </button>
    </form>
  </div>

  {/* Right Plan View (7 cols) */}
  <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
    {customPlan ? (
      <div className="space-y-5">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
          <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30">
            Offline Masterplan Generated
          </span>
          <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white mt-1">
            {customPlan.title}
          </h3>
          <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
            {customPlan.summary}
          </p>
          <div className="mt-2 text-xs text-cyan-400 font-semibold">
            Cumulative Thermal Drop: {customPlan.totalTempDrop}
          </div>
        </div>

        {/* 3 Staged Phases */}
        <div className="space-y-4">
          {customPlan.phases.map((phase, idx) => (
            <div
              key={idx}
              className="bg-white/90 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 dark:border-slate-200 dark:border-slate-800 pb-2">
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                  {phase.phaseName}
                </h4>
                <div className="text-[11px] font-mono text-emerald-400 font-semibold">
                  Drop: {phase.estimatedDrop} | Cost: {phase.costEstimate}
                </div>
              </div>

              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {phase.actions.map((act, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{act}</span>
                  </li>
                ))}
              </ul>

              {/* Design Pills */}
              <div className="flex flex-wrap gap-2 pt-1">
                {phase.recommendedDesigns.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => onSelectDesign(d)}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 hover:bg-cyan-500 hover:text-slate-950 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 text-[10px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <span className="text-cyan-400 font-mono">#{d.id}</span>
                    <span>{d.name}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Medical Preparedness & Warnings */}
        <div className="grid sm:grid-cols-2 gap-4 pt-2">
          <div className="bg-amber-950/20 border border-amber-900/40 rounded-xl p-3.5 space-y-1.5">
            <h5 className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Architectural Precautions</span>
            </h5>
            <ul className="space-y-1 text-[11px] text-amber-200/90">
              {customPlan.architecturalWarnings.map((w, i) => (
                <li key={i}>• {w}</li>
              ))}
            </ul>
          </div>

          <div className="bg-rose-950/20 border border-rose-900/40 rounded-xl p-3.5 space-y-1.5">
            <h5 className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
              <HeartPulse className="w-3.5 h-3.5" />
              <span>Medical Heat Preparedness</span>
            </h5>
            <ul className="space-y-1 text-[11px] text-rose-200/90">
              {customPlan.medicalPreparedness.map((m, i) => (
                <li key={i}>• {m}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    ) : (
      <div className="py-24 text-center space-y-3">
        <Compass className="w-12 h-12 text-cyan-400 mx-auto" />
        <h4 className="text-base font-bold text-slate-900 dark:text-white">
          Configure Your House Parameters
        </h4>
        <p className="text-xs text-slate-500 dark:text-slate-400 dark:text-slate-400 max-w-sm mx-auto">
          Click the button on the left to synthesize a customized 3-stage bioclimatic cooling masterplan completely on-device.
        </p>
      </div>
    )}
  </div>
</div>
  );
};
