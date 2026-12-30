// Weapon images of WASTELAND: entry point for all weapon types.
//   node tools/oedland/waffen.mjs                       draws all weapons and enters them in parts/waffenbild.mjs
//   node tools/oedland/waffen.mjs p_kurz f_pump         only these
//   node tools/oedland/waffen.mjs --probe <folder> …    writes previews only (whole weapon on paper), nothing into the module
//   node tools/oedland/waffenschau.mjs ziel.png g_wacht:optik=<modul>   assembles finished images as in the game, also with modules (--anker, --grau)
//
// STRUCTURE. Drawing parts and output are in waffenbau.mjs, every weapon type in its own file waffen-<art>.mjs. A new file is
// found automatically, it only exports
//   export const WAFFEN = { <id>: { scale, anker, koerper: () => [parts], lauf: () => […], griff, magazin, schaft, energie } }
// koerper is mandatory, the base parts only if the weapon visibly has them. The output crops, writes art/waffen/<id>.png,
// <id>-<platz>.png and k/<id>.png and enters dimensions and anchors. Other entries in waffenbild.mjs remain untouched.
// The module generator enters its data into the same file with eintragen("MOD_ART", { <id>: { w, h, px, py, over } }) from waffenbau.mjs.
//
// CANVAS 1400 × 520, muzzle on the right, light from the top left, view of the right side (ejection port and bolt handle visible).
// All layers of a weapon use the same coordinates. Barrel axis for long guns y = 180 to 206, for pistols y = 140 to 152.
// Leave 8 units of distance to the edge for the outline. Silhouette 4 to 5 thick, inner lines 2.4 to 3.6.
//
// LAYERS from back to front: magazin, lauf, schaft, energie, griff (base part or module), then the body, then everything with
// over: true as well as gehaeuse, optik, spezial. Base parts and modules therefore reach under the body with a TONGUE, which covers the joint.
// If a base part is missing, the body must look finished on its own: closed bottom edge, barrel sleeve, end piece at the back.
// parts/waffenbild.mjs returns the finished order and position with weaponLayers(id, mods).
//
// ANCHORS, points on the canvas. [x, y] or [x, y, m]: m is a separate scale for this slot, otherwise the weapon's scale applies.
//   optik     centre of the top edge of the housing, the foot of the sight stands there
//   lauf      centre of the right face of the BARREL SLEEVE. Every weapon keeps barrel root and sleeve in the body, only the part in front is swapped
//   griff     bottom edge of the frame, centre of the top side of the pistol grip
//   magazin   bottom edge of the well, centre. If the magazine sits in the grip (pistols, Hornet), the anchor lies in the grip, the module shows below
//   schaft    centre of the rear face of the housing
//   gehaeuse  centre of the free area for an attached plate
//   energie   centre of the top edge of the cell compartment (only weapons with this slot)
//   spezial   bottom edge of the front part, centre
//   bein      under the barrel, a hand's width before the sleeve: for the bipod. klinge: further forward, for the bayonet. With a barrel module weaponLayers computes the height
//   vorn      additional anchor under the fore-end, behind spezial, only on long guns: for the foregrip (at: "vorn", keep: true)
//
// MODULE SCALE. Modules are drawn at scale 1, which is the scale of the rifles. (px, py) is the point of the module that lies on the
// anchor. It is displayed at w × m, h × m. MOD_ART gives w, h, px, py at scale 1, the image file may have up to
// 1.5 times the resolution so that it stays sharp on pistols. Outline of the modules 4 to 5, so that it matches the weapon everywhere.
//   optik     foot 40 to 120 wide, at most 90 above and 6 below the anchor, at most 320 wide. (px, py) = centre of the bottom edge of the foot
//   lauf      diameter 30 to 40 (jackets, suppressors, crowns up to 64), at most 420 right of the anchor, tongue 20 to the left, (px, py) on the barrel axis
//   griff     70 to 80 wide at the top, 134 high, tilted about 14 to the left at the bottom, tongue 18 upwards. (px, py) = top centre without the tongue
//   magazin   68 to 74 wide, at most 165 below the anchor (drum up to 150 wide), vertical, tongue 40 upwards
//   schaft    at most 320 to the left, 60 high at the joint (30 above and below the anchor), tongue 20 to the right, butt 60 above to 150 below the anchor
//   gehaeuse  plate 140 × 56, (px, py) in the middle, always on top of the body
//   energie   at most 120 wide and 150 below the anchor, tongue 20 upwards
//   spezial   at most 160 wide and 90 high below the anchor (bayonet up to 260 to the right), a clamp on top that reaches 14 above the anchor
//   vorn      foregrip 50 × 130, bipod up to 170 high, 10 of clamp on top
//
// MELEE (waffen-nah.mjs) has only the slots griff, gehaeuse and spezial. The grip is part of the body, there are no base parts.
//   griff     centre of the lying grip piece. The module is a sleeve that wraps the grip: at m = 1 200 long and 60 thick, horizontal,
//             (px, py) in the middle, over: true, keep: true. The third value m of the anchor adapts it to the grip thickness
//   gehaeuse  centre of blade, rod or head, plate 140 × 56 as for the others
//   spezial   bottom edge at the pommel or eyelet, the module hangs there
// Modules that are otherwise drawn vertically (grips) need a second image module/<id>_nah.png and an entry
// MOD_ART["<id>_nah"] for this. On weapons without an optik anchor, weaponLayers automatically takes this entry first, otherwise the normal one.
//
// ADDITIONAL PARTS for glass, coils, cables, cells, gears, crystals, flames and hoses are in waffenteile.mjs.
import { starte } from "./waffenbau.mjs"

await starte(process.argv.slice(2))