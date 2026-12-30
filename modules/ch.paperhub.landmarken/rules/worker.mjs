// Computing thread of the computer opponents. The interface requests slice by slice and can
// stop asking at any time. This way a thinking opponent never holds up the return to reMarkable.
//   request  { id, order: { state, seed } }                 starts a turn, { id } continues it
//            { id, order: { state, seed, advice: true } }   starts advice for the player to move
//   reply    { id, done, slices, actions, advice? }         actions is empty until the turn is settled, advice see ai.mjs
// slices counts the slices of this job. This way the interface can abort a turn that never ends.

import { createThinker } from "./ai.mjs"

const SLICE = 12       // tasks per slice
let thinker = null
let current = -1
let slices = 0

WorkerScript.onMessage = function (message) {
    if (!thinker) thinker = createThinker()
    if (message.order) {
        thinker.begin(message.order)
        current = message.id
        slices = 0
    }
    if (message.id !== current) return
    const answer = thinker.step(SLICE), reply = { id: current, done: answer.done, slices: ++slices, actions: answer.actions }
    if (answer.advice) reply.advice = answer.advice
    WorkerScript.sendMessage(reply)
}
