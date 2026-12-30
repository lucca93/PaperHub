// The six opponents from the valley to the summit. skill is described in thinker.mjs.

export const OPPONENTS = [
    {
        id: "murmel", name: "Murmel", animal: "Murmeltier", height: 600, grade: "Zum Kennenlernen",
        about: "Halb im Winterschlaf. Freut sich über jeden Bauern und übersieht fast alles andere.",
        skill: { depth: 1, time: 2000, noise: 95, haste: 0.6, book: false },
        lines: {
            hello: ["Oh, Besuch! Du fängst an? Gut. Ich gähne noch.", "Schach? Moment, ich wische den Schnee vom Brett."],
            think: ["Hmm, die Figur mit dem Hut …", "Nicht einschlafen, nicht einschlafen …"],
            move: ["So, irgendwohin.", "Das sah hübsch aus.", "Pfiff! Jetzt du.", "Zieht man so? Ich glaube schon."],
            take: ["Mampf. Darf ich das behalten?", "Oh, die stand einfach da!"],
            hurt: ["He, die mochte ich.", "Ich hatte ja noch andere."],
            check: ["Schach! Glaube ich.", "Pfiff! Dein König!"],
            win: "Ich habe gewonnen? Das muss ich den anderen pfeifen!",
            lose: "Schön war es. Jetzt aber schlafen.",
            draw: "Niemand gewinnt? Dann teilen wir die Nüsse."
        }
    },
    {
        id: "flocke", name: "Flocke", animal: "Schneehase", height: 1300, grade: "Leicht",
        about: "Flink und ungeduldig. Sieht die nahen Chancen, selten die Gefahr dahinter.",
        skill: { depth: 1, time: 2000, noise: 60, haste: 0.2, book: false },
        lines: {
            hello: ["Los, los! Ich habe kalte Pfoten.", "Bereit? Ich bin schon dreimal ums Brett gerannt."],
            think: ["Links? Rechts? Hopp!", "Gleich, gleich, gleich …"],
            move: ["Hopp! Du bist dran.", "Schnell gezogen ist halb gewonnen.", "Weiter, weiter!", "Und Haken geschlagen."],
            take: ["Geschnappt!", "Zu langsam, das ist meins."],
            hurt: ["Autsch, mein Fell!", "Da war ich wohl zu schnell."],
            check: ["Schach! Lauf, König, lauf!", "Hopp, Schach!"],
            win: "Gewonnen! Noch eine Runde? Sofort?",
            lose: "Du hast mich eingeholt. Respekt!",
            draw: "Unentschieden? So lange sass ich noch nie still."
        }
    },
    {
        id: "zora", name: "Zora", animal: "Geiss", height: 2000, grade: "Mittel",
        about: "Eigensinnig und trittsicher. Bestraft offene Figuren und meckert über den Rest.",
        skill: { depth: 2, time: 3000, noise: 46, haste: 0.1, book: false },
        lines: {
            hello: ["Meck. Das Brett ist sauber, ich habe es abgeleckt.", "Du willst hier hinauf? Dann zeig mal."],
            think: ["Ich kaue noch darauf herum.", "Meck. Moment."],
            move: ["Standfest. Jetzt du.", "Da stehe ich gut.", "Meck. Mach etwas daraus.", "Stur? Ich nenne es Plan."],
            take: ["Schmeckt nach Holz.", "Meck! Weg damit."],
            hurt: ["Das merke ich mir.", "Frech. Gefällt mir."],
            check: ["Schach. Hörner voran!", "Meck! Schach."],
            win: "Meck! Wer zuletzt steht, steht am besten.",
            lose: "Gut geklettert. Diesen Hang gebe ich dir.",
            draw: "Zwei Sture, ein Steg. Unentschieden."
        }
    },
    {
        id: "rena", name: "Rena", animal: "Füchsin", height: 2700, grade: "Anspruchsvoll",
        about: "Listig und geduldig. Kennt Eröffnungen und stellt kleine Fallen.",
        skill: { depth: 3, time: 4000, noise: 46, haste: 0.05, book: true },
        lines: {
            hello: ["Setz dich. Ich habe schon auf dich gewartet.", "Ein neues Gesicht. Wie appetitlich."],
            think: ["Ich rieche etwas …", "Geduld ist die halbe Jagd."],
            move: ["Ganz harmlos, wirklich.", "Schau genau hin.", "Nur ein kleiner Schritt.", "Du bist am Zug. Vorsicht."],
            take: ["Danke, sehr freundlich.", "Ich konnte nicht widerstehen."],
            hurt: ["Oh. Das war schlau.", "Den Preis zahle ich gern."],
            check: ["Schach. Hast du es kommen sehen?", "Dein König zittert. Schach."],
            win: "Die Falle stand schon seit einer Weile offen.",
            lose: "Überlistet. Das passiert mir selten.",
            draw: "Kein Fang heute, für niemanden."
        }
    },
    {
        id: "gian", name: "Gian", animal: "Steinbock", height: 3400, grade: "Stark",
        about: "Steht wie ein Fels. Rechnet weit voraus und verschenkt nichts.",
        skill: { depth: 4, time: 5000, noise: 44, haste: 0.03, book: true },
        lines: {
            hello: ["Hier oben zählt jeder Tritt.", "Dünne Luft. Atme ruhig und zieh."],
            think: ["Ich prüfe den Fels.", "Ein Schritt nach dem anderen."],
            move: ["Dieser Tritt hält.", "Fest. Du bist am Zug.", "Der Grat wird schmaler.", "Kein loses Gestein."],
            take: ["Das trägt nicht mehr.", "Steinschlag."],
            hurt: ["Ein Riss, kein Bruch.", "Sauber gespielt."],
            check: ["Schach. Der Weg wird eng.", "Schach. Sieh nach unten."],
            win: "Der Berg gewinnt meistens. Komm wieder.",
            lose: "Stark geklettert. Der Grat gehört dir.",
            draw: "Wir stehen beide noch. Gut so."
        }
    },
    {
        id: "aquila", name: "Aquila", animal: "Steinadler", height: 4200, grade: "Sehr stark",
        about: "Sieht das ganze Brett von oben und nimmt sich Zeit. Fehler findet sie alle.",
        skill: { depth: 30, time: 7000, noise: 0, haste: 0, book: true },
        lines: {
            hello: ["Du hast es bis hierher geschafft. Zeig mir, warum.", "Von hier oben sehe ich alles."],
            think: ["Ich kreise noch.", "Still. Ich sehe etwas."],
            move: ["Der Wind steht gut.", "Dein Zug. Ich warte.", "Alles im Blick.", "Höher geht es nicht."],
            take: ["Gegriffen.", "Eine Bewegung genügt."],
            hurt: ["Ein guter Blick.", "Das habe ich kommen sehen."],
            check: ["Schach.", "Schach. Es gibt kein Versteck."],
            win: "Vom Gipfel stürzt man leise.",
            lose: "Der Gipfel gehört dir. Verbeugung.",
            draw: "Auf gleicher Höhe. Das gelingt wenigen."
        }
    }
]

export function byId(id) { return OPPONENTS.find(one => one.id === id) || OPPONENTS[0] }

// Saying for a situation. number changes the sentence without any randomness making the display restless.
export function line(id, mood, number) {
    const text = byId(id).lines[mood]
    return Array.isArray(text) ? text[(number * 7 + (number >> 2)) % text.length] : text
}
