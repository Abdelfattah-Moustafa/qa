import type { ComponentType } from 'react';
import { MosfetSim } from './MosfetSim';
import { BjtSim } from './BjtSim';
import { CsAmpSim } from './CsAmpSim';
import { MirrorSim } from './MirrorSim';
import { GainCellSim } from './GainCellSim';
import { DiffPairSim } from './DiffPairSim';
import { OpampSim } from './OpampSim';
import { FilterSim } from './FilterSim';
import { FreqRespSim } from './FreqRespSim';
import { Timer555Sim } from './Timer555Sim';
import { MosfetChannelAnim, BjtCarriersAnim, MirrorCopyAnim, DiffSteerAnim, OscStartupAnim, VirtualShortAnim } from './animations';

export interface SimMeta {
  id: string;
  title: string;
  desc: string;
  chapter: string;
  icon: string;
  kind: 'sim' | 'anim';
  Component: ComponentType;
}

export const SIMS: SimMeta[] = [
  { id: 'mosfet', title: 'MOSFET I–V Explorer', desc: 'Sweep v_GS, v_DS, W/L, λ — watch the Q-point cross cutoff, triode and saturation with live gm and ro.', chapter: 'lec1', icon: '🔌', kind: 'sim', Component: MosfetSim },
  { id: 'bjt', title: 'BJT Output Characteristics', desc: 'Base drive, Early effect, saturation collapse — the full i_C–v_CE family with mode explanations.', chapter: 'lec1', icon: '📈', kind: 'sim', Component: BjtSim },
  { id: 'cs-amp', title: 'CS Amplifier & Load Line', desc: 'The load-line picture: bias, gain, swing and clipping on one interactive graph.', chapter: 'lec1', icon: '📉', kind: 'sim', Component: CsAmpSim },
  { id: 'mirror', title: 'Current Mirror Lab', desc: 'I_O vs V_O with the compliance knee, copy error and output resistance — drag V_O yourself.', chapter: 'lec2', icon: '🪞', kind: 'sim', Component: MirrorSim },
  { id: 'gain-cell', title: 'Gain Cell & Cascode Ladder', desc: 'Resistor → mirror → ideal → cascode loads: climb the gain ladder and see why each rung exists.', chapter: 'lec3', icon: '🪜', kind: 'sim', Component: GainCellSim },
  { id: 'diff-pair', title: 'Differential Pair Steering', desc: 'The tanh steering characteristic, linear range, and emitter degeneration — draggable.', chapter: 'lec4', icon: '⚖️', kind: 'sim', Component: DiffPairSim },
  { id: 'freq-response', title: 'CS Frequency Response', desc: 'Coupling caps set f_L, Miller-multiplied C_gd sets f_H — the whole Bode plot, live.', chapter: 'lec5', icon: '📻', kind: 'sim', Component: FreqRespSim },
  { id: 'opamp', title: 'Op-Amp Workbench', desc: 'Inverting, non-inverting, summer, integrator, comparator — waveforms, virtual ground, clipping.', chapter: 'lec6', icon: '🔺', kind: 'sim', Component: OpampSim },
  { id: 'filter', title: 'Filter Lab', desc: 'LPF/HPF/BPF with live Bode magnitude, orders, and a test tone you can slide along the response.', chapter: 'lec7', icon: '〰️', kind: 'sim', Component: FilterSim },
  { id: 'timer-555', title: '555 Timer Lab', desc: 'Astable and monostable: the capacitor sawtooth bouncing between ⅓ and ⅔ V_CC, timed out for you.', chapter: 'lec7', icon: '⏲', kind: 'sim', Component: Timer555Sim },
  { id: 'mosfet-channel', title: 'MOSFET Channel Formation', desc: 'Watch the inversion layer form past V_t and pinch off at the drain as v_DS rises.', chapter: 'lec1', icon: '🎞', kind: 'anim', Component: MosfetChannelAnim },
  { id: 'bjt-carriers', title: 'BJT Carrier Flow', desc: 'Electrons storm across the thin base; the rare recombination IS the base current.', chapter: 'lec1', icon: '🎞', kind: 'anim', Component: BjtCarriersAnim },
  { id: 'mirror-copy', title: 'How a Mirror Copies', desc: 'I_REF becomes V_GS becomes I_O — the voltage is the messenger between matched devices.', chapter: 'lec2', icon: '🎞', kind: 'anim', Component: MirrorCopyAnim },
  { id: 'diff-steer', title: 'Current Steering', desc: 'A fixed pie of tail current split by v_id — and untouched by common-mode moves.', chapter: 'lec4', icon: '🎞', kind: 'anim', Component: DiffSteerAnim },
  { id: 'osc-startup', title: 'Oscillator Startup', desc: 'Noise grows exponentially while Aβ > 1, then clipping trims the loop to unity gain.', chapter: 'lec7', icon: '🎞', kind: 'anim', Component: OscStartupAnim },
  { id: 'virtual-short', title: 'Virtual Short, Live', desc: 'Step the input and watch negative feedback drive v₊ − v₋ to zero.', chapter: 'lec6', icon: '🎞', kind: 'anim', Component: VirtualShortAnim },
];

export const SIM_MAP: Record<string, SimMeta> = Object.fromEntries(SIMS.map((s) => [s.id, s]));
