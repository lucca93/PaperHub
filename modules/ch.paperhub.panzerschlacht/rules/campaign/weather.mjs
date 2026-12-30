// IRON WALL campaign: weather in battle. Applies to both sides equally.
//
//   WEATHERS         [{ id, name, note, wind, steady, spread, preview, grip, reach }]
//          wind      strongest wind, plus the wind factor of the country (at most 10)
//          steady    true = it always blows, never weaker than half and always from the same direction
//          spread    factor on the scatter
//          preview   factor on the length of the preview
//          grip      factor on the grip angle of the country
//          reach     factor on the driving distance per action point
//   weatherById(id)  entry or null
//   windRange(id, land)      { least, most } wind strength in this country, land = ID
//   gripFor(id, land, climb) grip angle in degrees. Whoever climbs more than CLIMB_PLAIN degrees also grips better
//   weatherText(id, land)    effects in words, with the numbers from the data

import { landById } from '../lands.mjs';

const CLIMB_PLAIN = 34;     // climbing ability of the Keiler ex works
const CLIMB_GRIP = 0.5;

export const WEATHERS = Object.freeze([
    { id: 'klar', name: 'Klar', note: 'Gute Sicht, kaum Wind.',
        wind: 2, steady: false, spread: 1, preview: 1, grip: 1, reach: 1 },
    { id: 'wind', name: 'Windig', note: 'Kräftige Böen tragen jedes Geschoss ab.',
        wind: 7, steady: true, spread: 1, preview: 1, grip: 1, reach: 1 },
    { id: 'sturm', name: 'Sturm', note: 'Der Turm schwankt, der Wind reisst Geschosse mit.',
        wind: 10, steady: true, spread: 1.25, preview: 1, grip: 1, reach: 1 },
    { id: 'nebel', name: 'Nebel', note: 'Das Ziel ist nur zu ahnen. Leuchtgeschosse helfen.',
        wind: 1, steady: false, spread: 1.2, preview: 0.5, grip: 1, reach: 1 },
    { id: 'regen', name: 'Regen', note: 'Nasser Boden: Am Hang rutscht, wer sonst noch hält.',
        wind: 4, steady: false, spread: 1, preview: 1, grip: 0.8, reach: 0.9 },
    { id: 'schnee', name: 'Schneefall', note: 'Tiefer Schnee bremst jede Fahrt.',
        wind: 3, steady: false, spread: 1, preview: 0.8, grip: 1, reach: 0.7 },
    { id: 'sandsturm', name: 'Sandsturm', note: 'Sand in der Luft und in der Optik.',
        wind: 8, steady: true, spread: 1.15, preview: 0.6, grip: 1, reach: 1 },
    { id: 'nacht', name: 'Nacht', note: 'Vom Flug ist kaum etwas zu sehen. Leuchtgeschosse helfen.',
        wind: 2, steady: false, spread: 1, preview: 0.35, grip: 1, reach: 1 },
    { id: 'asche', name: 'Ascheregen', note: 'Asche verklebt Optik und Ketten.',
        wind: 2, steady: false, spread: 1.15, preview: 0.75, grip: 1, reach: 0.85 }
].map(Object.freeze));

export function weatherById(id) {
    for (const weather of WEATHERS) if (weather.id === id) return weather;
    return null;
}

function change(factor, what) {
    const percent = Math.round(Math.abs(factor - 1) * 100);
    return what + ' ' + (factor > 1 ? '+' : '−') + percent + ' %';
}

export function windRange(id, land) {
    const weather = weatherById(id), most = Math.min(10, Math.round(weather.wind * landById(land).windFactor));
    return { least: weather.steady ? Math.floor(most / 2) : 0, most: most };
}

export function gripFor(id, land, climb) {
    return landById(land).grip * weatherById(id).grip + CLIMB_GRIP * Math.max(0, climb - CLIMB_PLAIN);
}

export function weatherText(id, land) {
    const weather = weatherById(id), wind = windRange(id, land);
    const list = [wind.most === 0 ? 'Windstill' : wind.least > 0 ? 'Wind ' + wind.least + ' bis ' + wind.most : 'Wind bis ' + wind.most];
    if (weather.spread !== 1) list.push(change(weather.spread, 'Streuung'));
    if (weather.preview !== 1) list.push(change(weather.preview, 'Vorschau'));
    if (weather.grip !== 1) list.push(change(weather.grip, 'Halt am Hang'));
    if (weather.reach !== 1) list.push(change(weather.reach, 'Fahrweite'));
    return list.join(', ') + '.';
}
