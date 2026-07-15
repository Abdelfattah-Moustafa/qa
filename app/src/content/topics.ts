import type { TopicId, TopicMeta } from '../lib/types';

export const TOPICS: TopicMeta[] = [
  { id: 'mosfet-dc', name: 'MOSFET DC Analysis', chapter: 'lec1', short: 'Regions, bias points, design' },
  { id: 'bjt-dc', name: 'BJT DC Analysis', chapter: 'lec1', short: 'Modes, bias points, β' },
  { id: 'small-signal', name: 'Small-Signal Amplifiers', chapter: 'lec1', short: 'gm, rπ, ro, gain, Rin, Rout' },
  { id: 'current-mirrors', name: 'Current Mirrors & Steering', chapter: 'lec2', short: 'IREF copying, ratios, Ro' },
  { id: 'gain-cell', name: 'Gain Cell & Intrinsic Gain', chapter: 'lec3', short: 'A₀ = gm·ro, active loads' },
  { id: 'cascode', name: 'Cascode Amplifier', chapter: 'lec3', short: 'Current buffering, Ro boost' },
  { id: 'diff-pair', name: 'Differential Pair', chapter: 'lec4', short: 'Ad, Acm, CMRR, steering' },
  { id: 'multistage', name: 'Multistage Amplifiers', chapter: 'lec4', short: 'Cascading, level shift, power' },
  { id: 'db-stc', name: 'Decibels & STC Circuits', chapter: 'lec5', short: 'dB, poles, corner frequency' },
  { id: 'freq-response', name: 'Frequency Response', chapter: 'lec5', short: 'fT, Miller, fL/fH methods' },
  { id: 'opamp-basic', name: 'Op-Amp Configurations', chapter: 'lec6', short: 'Inverting, non-inverting' },
  { id: 'opamp-apps', name: 'Op-Amp Applications', chapter: 'lec6', short: 'Summer, difference, integrator' },
  { id: 'filters', name: 'Filters', chapter: 'lec7', short: 'LPF, HPF, BPF cutoffs' },
  { id: 'oscillators', name: 'Oscillators & Feedback', chapter: 'lec7', short: 'Barkhausen, Wien, phase-shift' },
  { id: 'timer-555', name: '555 Timer', chapter: 'lec7', short: 'Astable, monostable design' },
];

export const TOPIC_MAP: Record<TopicId, TopicMeta> = Object.fromEntries(TOPICS.map((t) => [t.id, t])) as Record<TopicId, TopicMeta>;

export const ALL_TOPIC_IDS = TOPICS.map((t) => t.id);
