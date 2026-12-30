// Compute thread of the computer opponents. The UI requests slice by slice and can stop asking at any
// time. This way a thinking opponent never holds up the return to reMarkable.
//   Request   { id, order: orderFor(…) } starts a step of the turn, { id } continues it
//   Response  { id, done, moves, failed }   moves is empty until the step is ready
// A new id discards the old one, requests with an old id get no response.
// failed is '' or the reason why the simple substitute move comes instead of the search.

import { createBrain, plainMoves } from './ai.mjs';

const SLICE = 2;       // tasks per slice
const brain = createBrain();
let order = null;
let current = -1;

WorkerScript.onMessage = function (message) {
    let answer = null, failed = '';
    if (message.order) current = message.id;
    if (message.id !== current) return;
    try {
        if (message.order) {
            order = message.order;
            brain.begin(order);
        }
        answer = brain.step(SLICE);
    } catch (error) {
        failed = String(error);
        answer = { done: true, moves: plainMoves(order) };
    }
    WorkerScript.sendMessage({ id: current, done: answer.done, moves: answer.moves, failed: failed });
};
