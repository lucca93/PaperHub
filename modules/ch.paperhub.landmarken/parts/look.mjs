// Colours and image paths of the interface. Fonts and dimensions come from Theme.

import { TILES, plainRotation } from "../rules/tiles.mjs"

export const PLATE = "#FCF5E0"      // light surface on the parchment
export const SAND = "#EBDAB0"       // resting surface, second level
export const FRAME = "#33241B"      // ink of the drawings
export const HAIR = "#A98B57"       // fine ornamental lines
export const GOLD = "#F0C34E"       // selection
export const PRESSED = "#C9AC74"    // plate under the finger
export const RED = "#A3281E"        // draft, warning

// Coloured icons are the same on light and dark ground.
const COLOURED = ["holz", "stein", "nahrung", "gold", "punkte", "duerre", "ernte", "flut", "fruehling", "fund", "handel", "markt", "winter", "zuzug", "fest", "zimmerleute", "pilger",
    "gabe-kunigunde", "gabe-jakob", "gabe-adelheid", "gabe-konrad", "gabe-vreni", "gabe-wendel", "siegel", "siegel-leer"]

// paths starting from parts/ and screens/
export function tileArt(number, rot) { return "../art/tiles/" + TILES[number].id + "-" + plainRotation(TILES[number], rot) + ".png" }
export function buildingArt(kind) { return "../art/bauten/" + kind + ".png" }
// Tiles and buildings exist in exactly two sizes: large (270 and 300) and small (150 and 132) for all scales up to 150
export function sized(path, small) { return small ? path.replace("../art/", "../art/klein/") : path }
export function coatArt(coat) { return "../art/wappen/" + coat + ".svg" }
export function faceArt(player, large) { return "../art/figuren/" + (player.character || "mensch") + (large ? "-400" : "-210") + ".png" }
export function signArt(name, light) { return "../art/zeichen/" + name + (light && COLOURED.indexOf(name) < 0 ? "-hell" : "") + ".svg" }
