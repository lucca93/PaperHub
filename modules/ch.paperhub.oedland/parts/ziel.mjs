// The common thread on the way: what the main story wants from an expedition into this area, in one sentence.
import { storyView } from "../rules/missionen.mjs"
import { STEPS } from "../rules/data/geschichte.mjs"
import { DAY_STEPS } from "../rules/balance/basis.mjs"

// { title, text, done } or null. Before setting out the goal, on the way the current state, in the summary the result.
// Steps for which one takes a contract along are already stated there
export function storyHere(life, region) {
    const story = storyView(life), step = STEPS.filter(one => one.id === story.id)[0], trip = life.trip, end = trip ? trip.end : null
    if (story.over || story.region !== region || story.needsPick || !step) return null
    const say = (text, done) => ({ title: story.title, text: "Geschichte: " + text, done: done === true })
    if (story.ready) return say(trip && !end ? "Ziel erreicht. Jetzt nur noch heim." : "Ziel erreicht. Im Journal geht es weiter.", true)
    if (step.goal.kind === "besuche") {
        if (end) return say(end.outcome === "niederlage" ? "Der Weg zählt nur, wenn du selbst zurückkommst." : "Dafür musst du mindestens " + DAY_STEPS + " Etappen weit gehen.")
        if (!trip) return say("mindestens " + DAY_STEPS + " Etappen weit gehen und lebend zurückkommen.")
        return trip.steps < DAY_STEPS ? say("mindestens " + DAY_STEPS + " Etappen weit, bis jetzt " + trip.steps + ".") : say("Weit genug. Es zählt, sobald du lebend zurück bist.", true)
    }
    const goal = story.goals.filter(one => !one.done)[0]
    return goal ? say(goal.text + (goal.of > 1 ? ", " + goal.count : "") + "." + (end ? " Noch offen." : "")) : null
}
