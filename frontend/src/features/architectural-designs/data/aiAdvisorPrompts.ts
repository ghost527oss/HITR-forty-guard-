import { Activity, Droplets, Flame, HeartPulse, ShieldCheck, Zap } from 'lucide-react';

export const GALLERY_PROMPTS = [
  {
    category: 'Medical Emergency',
    title: 'Heat Stroke First Aid Protocol',
    prompt: 'What are the immediate life-saving medical emergency steps for a person with suspected heat stroke and core temp over 40°C?',
    badge: 'Critical First Aid',
    icon: HeartPulse,
    color: 'border-rose-500/30 text-rose-300 hover:border-rose-500',
  },
  {
    category: 'Architecture',
    title: 'Top Floor / Attic Oven Heat',
    prompt: 'Our second floor attic heats up to 60°C and radiates heat down into our master bedroom until midnight. What are the best retrofits?',
    badge: 'Radiant Purge',
    icon: Flame,
    color: 'border-amber-500/30 text-amber-300 hover:border-amber-500',
  },
  {
    category: 'Renter & DIY',
    title: 'Zero-Dollar Low-Cost Renter Hacks',
    prompt: 'I am renting an apartment and have almost zero budget. What non-invasive hacks can cool my room without drilling?',
    badge: 'DIY Hacks',
    icon: Zap,
    color: 'border-emerald-500/30 text-emerald-300 hover:border-emerald-500',
  },
  {
    category: 'Physics & Climate',
    title: 'High Humidity & Wet Bulb Limits',
    prompt: 'How do we cool a home in extreme tropical humidity where fans don’t feel cool and wet-bulb temperature is dangerous?',
    badge: 'Latent Heat',
    icon: Droplets,
    color: 'border-cyan-500/30 text-cyan-300 hover:border-cyan-500',
  },
  {
    category: 'Disaster / Grid',
    title: 'Power Outage / Blackout Survival',
    prompt: 'How to survive an extreme heatwave during a power outage or blackout with no air conditioning?',
    badge: 'Grid Failure',
    icon: ShieldCheck,
    color: 'border-purple-500/30 text-purple-300 hover:border-purple-500',
  },
  {
    category: 'Vulnerable Groups',
    title: 'Elderly & Infant Heat Protection',
    prompt: 'What are the medical guidelines for protecting elderly grandparents and infants during a 40°C heatwave?',
    badge: 'Vulnerable Care',
    icon: Activity,
    color: 'border-yellow-500/30 text-yellow-300 hover:border-yellow-500',
  },
];
