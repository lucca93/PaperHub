// Separate thread for the enemies' turns. Main.qml sends { job, battle } and receives { job, battle, items, done }.
import { enemyStep } from "./gegnerzug.mjs"

if (typeof WorkerScript !== "undefined") WorkerScript.onMessage = function (message) {
    const step = enemyStep(message.battle)
    WorkerScript.sendMessage({ job: message.job, battle: step.battle, items: step.items, done: step.done })
}
