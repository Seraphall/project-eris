// How the base folds and unfolds, always on the spot: the pod opens up and the ecodome rises beside it, then the three buildings.
// Setting up a base, landing again and leaving all use these, and leaving runs them backwards. Pure numbers, so the tests can use it.
import { clamp, smooth } from './level.js';

const POD = .7, STATION = .5;       // the pod is done after this part of the time, and the buildings start at that one
// p runs from 0, everything folded into the pod, to 1, a working base. Returns how far along the pod and the buildings are, each from 0 to 1.
export const unfold = p => ({ pod: clamp(p / POD), station: clamp((p - STATION) / (1 - STATION)) });
// The size of the ecodome while the pod opens up. k: how far along the pod is
export const domeSize = k => ({ wide: smooth(.4, .8, k), tall: smooth(.5, .95, k) });
// How far one of the three buildings has unfolded: they start one after the other. k: how far along the buildings are
export const partSize = (i, k) => smooth(i * .2, i * .2 + .6, k);
