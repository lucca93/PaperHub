// Many components of a slot share one drawing. The mark in the corner tells them apart: a picture from
// art/campaign that says how the part differs from its sibling. The simplest part in each case has none.
const MARKS = {
    feldkanone: 'shell-standard', jagdrohr: 'slot-ziel', wechselrohr: 'shell-mehrfach', bastionskanone: 'item-gewicht',
    donnermoerser: 'shell-spreng', marschallsrohr: 'type-boss', koppelspule: 'shell-standard', sternspule: 'item-stern',
    schwermg: 'item-gewicht', nebelwerfer: 'shell-rauch', bolzenwerfer: 'shell-bohr', raketenbuendel: 'shell-mehrfach',
    leichtbau: 'branch-mobilitaet', verbundplatten: 'branch-verteidigung', wallpanzer: 'item-gewicht', spiegelpanzer: 'ability-schild',
    felddiesel: 'item-reparatur', lichtmaschine: 'item-strom', schwerdiesel: 'item-gewicht', wolfsherz: 'item-stern',
    grossturbine: 'item-gewicht', kleinreaktor: 'item-strom',
    gelaendeschwinge: 'branch-mobilitaet', drehstabwerk: 'branch-mobilitaet', regelwerk: 'item-rueckstoss', gratlaeufer: 'branch-mobilitaet',
    verbundketten: 'branch-mobilitaet', panzerketten: 'slot-panzerung', eisklauen: 'weather-schnee', fluesterband: 'item-strom',
    adlerauge: 'item-stern', waermeoptik: 'shell-brand', feuerleitrechner: 'item-strom',
    grosskiste: 'item-kiste', ladeautomat: 'ability-nachladen', leichtmagazin: 'branch-mobilitaet', grossmagazin: 'item-kiste',
    doppeltank: 'slot-tank', leichttank: 'branch-mobilitaet', langstreckentank: 'slot-tank', druckzelle: 'slot-motor',
    nebelgenerator: 'shell-rauch', splitterschutz: 'shell-splitter', waechterauge: 'item-stern', doppelschild: 'ability-schild',
    werkstattkran: 'item-reparatur', bergewinde: 'ability-verlegung', kanister: 'ability-treibstoff', ersatzmagazin: 'ability-nachladen',
    ersatzglieder: 'slot-ketten', langmast: 'ability-verstaerkung', schwarmdrohnen: 'ability-drohne', stossbatterie: 'ability-ueberladen'
}

/** Name of the picture without extension, '' = this part needs no mark */
export function markOf(id) { return MARKS[id] || '' }
