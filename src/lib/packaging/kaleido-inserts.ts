import type {Point} from './kaleido-dieline';
import {DOLCE_OPENINGS, FIESTA_OPENINGS, KALEIDO_OPENINGS} from './kaleido-separator';
import {DOLCE_PORTION, FIESTA_PORTION, KALEIDO_PORTION, type PortionDie} from './kaleido-portion';

/**
 * What stands inside a box cut on the Kaleido die: the separator's openings (its outline is the same for every box)
 * and the cup set in each. Kaleido has eight long openings round a rosette; Dolce six squarer ones, three by two;
 * Fiesta eight slices round a star.
 * `aim`: how a cup lies in its opening. 'side': its length along the opening's first side. 'tip': a slice, from the
 * opening's tip (its first point) to the middle of its wide end.
 */
export const KALEIDO_INSERTS = {
  kaleido: {openings: KALEIDO_OPENINGS, portion: KALEIDO_PORTION, aim: 'side'},
  dolce: {openings: DOLCE_OPENINGS, portion: DOLCE_PORTION, aim: 'side'},
  fiesta: {openings: FIESTA_OPENINGS, portion: FIESTA_PORTION, aim: 'tip'}
} as const satisfies Record<string, {openings: readonly Point[][]; portion: PortionDie; aim: 'side' | 'tip'}>;
export type KaleidoInsert = keyof typeof KALEIDO_INSERTS;
