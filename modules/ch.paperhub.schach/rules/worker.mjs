// Compute thread of the computer opponent. The UI requests slice by slice and can stop asking at any
// time. This way a thinking opponent never holds up the return to reMarkable.
//   Request   { id, order } starts an order, { id } continues it
//   Response  { id, done, move, score, depth, nodes }

import { createThinker } from "./thinker.mjs"

const SLICE = 400      // milliseconds per slice
let thinker = null
let current = -1

WorkerScript.onMessage = function (message) {
    if (!thinker) thinker = createThinker()
    if (message.order) {
        thinker.begin(message.order)
        current = message.id
    }
    if (message.id !== current) return
    const answer = thinker.step(SLICE)
    answer.id = current
    WorkerScript.sendMessage(answer)
}
