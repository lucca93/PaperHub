// IRON WALL: the battlefields, eight for the duel and two more for the campaign.
//
//   LANDS         list of countries, order as in the selection
//   MORE_LANDS    countries that exist only in the campaign
//   landById(id)  entry from LANDS or MORE_LANDS, otherwise null
//   landFor(id, seed)  like landById, "zufall" and unknown values give a country from LANDS according to the seed
//
// gravity      share of normal gravity
// windFactor   share of the set wind, 0 = never any wind
// slip         greatest height difference to the neighbouring column (2 units) that earth holds:
//              2 = 45 degrees, 3 = 56 degrees, 4 = 63 degrees
// grip         grip angle in degrees: if a tank stands steeper, it slides off
// hazard       null or { kind, damage }; the height level is supplied by generate(), it depends on the seed
// soil         name of the soft ground for display texts
//
//   DECOR        decorations per country, as generate() uses them in decor[].kind:
//                tanne, laubbaum, strauch, gras, stein, kaktus, laterne, fass, zaun, eisblock,
//                totholz, dampf, sonde, fahne and fluegel (the four sails of the windmill;
//                y there is the tip of the mill's roof, the hub lies roughly 12 below it),
//                farn, pilze, stumpf, jungtanne, truemmer, schild, balken

import { hash } from "./det.mjs"

export const DECOR = Object.freeze({
    alpen: Object.freeze(["tanne", "tanne", "tanne", "stein", "gras"]),
    arktis: Object.freeze(["eisblock", "tanne", "stein"]),
    wueste: Object.freeze(["kaktus", "kaktus", "stein", "strauch"]),
    stadt: Object.freeze(["laterne", "fass", "zaun", "strauch"]),
    huegel: Object.freeze(["laubbaum", "laubbaum", "strauch", "gras", "zaun"]),
    vulkan: Object.freeze(["totholz", "stein", "dampf"]),
    fjord: Object.freeze(["tanne", "tanne", "stein", "gras"]),
    mond: Object.freeze(["stein", "stein", "stein", "sonde", "fahne"]),
    wald: Object.freeze(["tanne", "tanne", "tanne", "jungtanne", "farn", "farn", "stumpf", "pilze"]),
    ruinen: Object.freeze(["truemmer", "truemmer", "balken", "laterne", "schild", "strauch"])
});

function land(id, name, note, soil, values) {
    return Object.freeze(Object.assign({ id: id, name: name, note: note, soil: soil }, values));
}

export const LANDS = Object.freeze([
    land("alpen", "Alpengebirge", "Hohe Felsen trennen euch: Nur steile Bögen kommen hinüber.", "Geröll",
        { gravity: 1, windFactor: 0.8, slip: 4, grip: 38, hazard: null }),
    land("arktis", "Verschneite Arktis", "Auf Eis rutschen Panzer schon am sanften Hang, dazu starker Wind.", "Schnee",
        { gravity: 1, windFactor: 1.4, slip: 3, grip: 22, hazard: null }),
    land("wueste", "Wüste", "Sand rutscht in jeden Krater nach, Felsnadeln decken nur kurz.", "Sand",
        { gravity: 1, windFactor: 1, slip: 2, grip: 33, hazard: null }),
    land("stadt", "Verlassene Industriestadt", "Häuser geben Deckung, bis sie einstürzen. Die Brücke trägt lange.", "Schutt",
        { gravity: 1, windFactor: 0.7, slip: 4, grip: 38, hazard: null }),
    land("huegel", "Grünes Hügelland", "Sanfte Hügel, weicher Boden und keine bösen Überraschungen.", "Erde",
        { gravity: 1, windFactor: 1, slip: 3, grip: 36, hazard: null }),
    land("vulkan", "Vulkanlandschaft", "In den Senken steht Lava: Wer dort landet, verbrennt langsam.", "Asche",
        { gravity: 1, windFactor: 0.8, slip: 3, grip: 34, hazard: Object.freeze({ kind: "lava", damage: 14 }) }),
    land("fjord", "Nordische Fjorde", "Tiefes Wasser trennt die Ufer, nur die Brücke führt hinüber.", "Moos",
        { gravity: 1, windFactor: 1.2, slip: 3, grip: 35, hazard: Object.freeze({ kind: "wasser", damage: 10 }) }),
    land("mond", "Mondoberfläche", "Wenig Schwerkraft, kein Wind: Geschosse fliegen sehr weit.", "Staub",
        { gravity: 0.4, windFactor: 0, slip: 4, grip: 40, hazard: null })
]);

// In these countries MASONRY in the forest is stacked wood and STEEL a whole tree trunk that carries
// itself like a bridge. In the ruins STEEL is a bent girder.
export const MORE_LANDS = Object.freeze([
    land("wald", "Tiefer Forst", "Weicher Boden rutscht nach, Stämme und Holzstapel halten stand.", "Waldboden",
        { gravity: 1, windFactor: 0.5, slip: 2, grip: 31, hazard: null }),
    land("ruinen", "Zerstörte Altstadt", "Mauern stürzen rasch ein, und unter dem Schutt warten Kellerlöcher.", "Schutt",
        { gravity: 1, windFactor: 1.1, slip: 4, grip: 34, hazard: null })
]);

export function landById(id) {
    for (let i = 0; i < LANDS.length; ++i) if (LANDS[i].id === id) return LANDS[i];
    for (let i = 0; i < MORE_LANDS.length; ++i) if (MORE_LANDS[i].id === id) return MORE_LANDS[i];
    return null;
}

export function landFor(id, seed) {
    return landById(id) || LANDS[hash(seed, 5, 11) % LANDS.length];
}
