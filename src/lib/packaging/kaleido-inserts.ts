import type {Point} from './kaleido-dieline';
import {DOLCE_OPENINGS, KALEIDO_OPENINGS} from './kaleido-separator';
import {DOLCE_PORTION, KALEIDO_PORTION, type PortionDie} from './kaleido-portion';

/**
 * What stands inside a box cut on the Kaleido die: the separator's openings (its outline is the same for every box)
 * and the cup set in each. Kaleido has eight long openings round a rosette; Dolce six squarer ones, three by two.
 */
export const KALEIDO_INSERTS = {
  kaleido: {openings: KALEIDO_OPENINGS, portion: KALEIDO_PORTION},
  dolce: {openings: DOLCE_OPENINGS, portion: DOLCE_PORTION}
} as const satisfies Record<string, {openings: readonly Point[][]; portion: PortionDie}>;
export type KaleidoInsert = keyof typeof KALEIDO_INSERTS;
