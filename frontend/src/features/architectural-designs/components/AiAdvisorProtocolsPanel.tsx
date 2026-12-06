import React from 'react';
import { AlertTriangle, HeartPulse, CheckCircle2 } from 'lucide-react';
import { HEAT_MEDICAL_PROTOCOLS, MedicalEmergencyProtocol } from '../data/medicalKnowledge';

interface AiAdvisorProtocolsPanelProps {
  activeProtocol: MedicalEmergencyProtocol;
  setActiveProtocol: (protocol: MedicalEmergencyProtocol) => void;
}

/** Mode 3: medical first-aid protocols explorer. */
export const AiAdvisorProtocolsPanel: React.FC<AiAdvisorProtocolsPanelProps> = ({
  activeProtocol,
  setActiveProtocol,
}) => {
  return (
<div className="grid lg:grid-cols-12 gap-6">
  {/* Protocol List (4 cols) */}
  <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xl space-y-3">
    <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
      <HeartPulse className="w-4 h-4 text-rose-400" />
      <span>Clinical Emergency Protocols</span>
    </h3>

    <div className="space-y-2">
      {HEAT_MEDICAL_PROTOCOLS.map((proto) => (
        <button
          key={proto.id}
          onClick={() => setActiveProtocol(proto)}
          className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer ${
            activeProtocol.id === proto.id
              ? 'bg-rose-500/20 border-rose-500 text-rose-700 dark:text-white shadow-md'
              : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.2 rounded-full ${
              proto.severity === 'CRITICAL EMERGENCY'
                ? 'bg-rose-500 text-white'
                : proto.severity === 'HIGH ALERT'
                ? 'bg-orange-500 text-slate-950'
                : 'bg-yellow-500 text-slate-950'
            }`}>
              {proto.severity}
            </span>
          </div>
          <h4 className="text-xs font-bold">{proto.condition}</h4>
        </button>
      ))}
    </div>
  </div>

  {/* Active Protocol Full View (8 cols) */}
  <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
    <div className="border-b border-slate-200 dark:border-slate-800 pb-4 flex flex-wrap items-center justify-between gap-2">
      <div>
        <span className="text-[10px] font-bold text-rose-400 uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/30">
          {activeProtocol.severity}
        </span>
        <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white mt-1">
          {activeProtocol.condition}
        </h3>
        <p className="text-xs text-amber-400 font-mono mt-0.5">
          Core Temp Criterion: {activeProtocol.coreTempThreshold}
        </p>
      </div>
    </div>

    {/* Immediate Life-Saving Steps */}
    <div className="bg-white dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
      <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
        <span>Immediate Step-by-Step Action Protocol</span>
      </h4>
      <div className="space-y-2 text-xs text-slate-800 dark:text-slate-200">
        {activeProtocol.immediateActions.map((step, i) => (
          <div key={i} className="p-2.5 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 leading-relaxed font-medium">
            {step}
          </div>
        ))}
      </div>
    </div>

    {/* Critical Contraindications */}
    <div className="bg-rose-950/30 p-4 rounded-2xl border border-rose-900/60 space-y-2">
      <h4 className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
        <AlertTriangle className="w-4 h-4" />
        <span>CRITICAL CONTRAINDICATIONS (DO NOT DO THIS):</span>
      </h4>
      <ul className="space-y-1.5 text-xs text-rose-200">
        {activeProtocol.criticalContraindications.map((contra, i) => (
          <li key={i} className="leading-relaxed">• {contra}</li>
        ))}
      </ul>
    </div>

    {/* Technical Medical Sub-cards */}
    <div className="grid sm:grid-cols-2 gap-4 text-xs">
      <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
        <strong className="text-cyan-400 block uppercase font-bold text-[11px]">
          Cooling Physics & Method
        </strong>
        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{activeProtocol.coolingTechnique}</p>
      </div>

      <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
        <strong className="text-emerald-400 block uppercase font-bold text-[11px]">
          Hydration & Fluid Protocol
        </strong>
        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{activeProtocol.hydrationProtocol}</p>
      </div>

      <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
        <strong className="text-amber-400 block uppercase font-bold text-[11px]">
          When to Activate EMS (911)
        </strong>
        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{activeProtocol.whenToCallEMS}</p>
      </div>

      <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
        <strong className="text-purple-400 block uppercase font-bold text-[11px]">
          High Risk & Vulnerable Groups
        </strong>
        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{activeProtocol.specialPopulations}</p>
      </div>
    </div>
  </div>
</div>
  );
};
