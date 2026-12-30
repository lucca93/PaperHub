// Terrain colours per country. Strong and flat, so that the terrain stands out from the pale background.
// topThickness: thickness of the top layer in world units (times 2 = pixels).
// liquid/liquidTop are also set in countries without a hazard, so that nobody has to check for missing values.
export const INK = "#0b2436"

export const PALETTES = {
    alpen: {
        sky: "#dcecf4", soil: "#b98a55", soilDark: "#8a6038", soilTop: "#6fae4a", topThickness: 6,
        rock: "#93a0ae", rockDark: "#64727f", ice: "#bfe3ef", iceDark: "#7fb6cc",
        masonry: "#d9a06a", masonryDark: "#a4683a", steel: "#c4553d", wall: "#d8b45a",
        bedrock: "#4c5a68", liquid: "#4f9fc6", liquidTop: "#d6eef6", ink: INK
    },
    arktis: {
        sky: "#e2eff3", soil: "#a9cfe0", soilDark: "#74a6c0", soilTop: "#ffffff", topThickness: 9,
        rock: "#7f8fa6", rockDark: "#55657c", ice: "#7cc8de", iceDark: "#4596b4",
        masonry: "#d0785a", masonryDark: "#98492f", steel: "#d2603f", wall: "#e0b04c",
        bedrock: "#40546c", liquid: "#3a86ae", liquidTop: "#cfeaf2", ink: INK
    },
    wueste: {
        sky: "#fbefd2", soil: "#e3ab4d", soilDark: "#bd7c2c", soilTop: "#f4cd72", topThickness: 5,
        rock: "#cf6f42", rockDark: "#98472a", ice: "#cde6e4", iceDark: "#86b8b8",
        masonry: "#e0bd84", masonryDark: "#a87f49", steel: "#6d8a8c", wall: "#9aa070",
        bedrock: "#7a4330", liquid: "#3f9d9c", liquidTop: "#c9ece6", ink: INK
    },
    stadt: {
        sky: "#efe9dc", soil: "#9a8a72", soilDark: "#6c5f4e", soilTop: "#b3ab62", topThickness: 4,
        rock: "#8d9196", rockDark: "#5f656c", ice: "#c5dde2", iceDark: "#86aab4",
        masonry: "#cb6a48", masonryDark: "#8f3f29", steel: "#3f8f8c", wall: "#d9b14a",
        bedrock: "#464d56", liquid: "#5f9a7c", liquidTop: "#d5e8d2", ink: INK
    },
    huegel: {
        sky: "#e3f0ea", soil: "#a9713f", soilDark: "#7a4c28", soilTop: "#7cc043", topThickness: 8,
        rock: "#a5a08c", rockDark: "#736e5d", ice: "#c6e6ea", iceDark: "#86bac4",
        masonry: "#e5c48c", masonryDark: "#b5834a", steel: "#c0523c", wall: "#d2aa58",
        bedrock: "#5c4a3c", liquid: "#4aa3c4", liquidTop: "#d3eef4", ink: INK
    },
    vulkan: {
        sky: "#f8e3d2", soil: "#7d6a72", soilDark: "#54444e", soilTop: "#ab98a0", topThickness: 5,
        rock: "#66566a", rockDark: "#40344a", ice: "#cbd6e0", iceDark: "#8c9cb0",
        masonry: "#c98a58", masonryDark: "#8d5530", steel: "#4f8a94", wall: "#d8ae56",
        bedrock: "#33283a", liquid: "#ee5a1c", liquidTop: "#ffcf3e", ink: INK
    },
    fjord: {
        sky: "#e6eef0", soil: "#8c6f52", soilDark: "#604a36", soilTop: "#4f9a5c", topThickness: 7,
        rock: "#6f8a98", rockDark: "#486472", ice: "#bfe0ea", iceDark: "#7bb0c4",
        masonry: "#d2573f", masonryDark: "#98331f", steel: "#d8653c", wall: "#ddb856",
        bedrock: "#374f5e", liquid: "#2f8aa8", liquidTop: "#c4e8ee", ink: INK
    },
    mond: {
        sky: "#dbe4ee", soil: "#cdb98a", soilDark: "#96835a", soilTop: "#eedfae", topThickness: 5,
        rock: "#908fa6", rockDark: "#626178", ice: "#b9e0e6", iceDark: "#76b0bc",
        masonry: "#e0a24e", masonryDark: "#a86c26", steel: "#d2603f", wall: "#e2bc50",
        bedrock: "#4d4c62", liquid: "#5aa6b8", liquidTop: "#d2eef2", ink: INK
    },
    // In the forest, masonry is stacked wood (end faces) and steel is the bark of the trunks.
    wald: {
        sky: "#dbeade", soil: "#8c5f3a", soilDark: "#5e3c22", soilTop: "#4c9a3e", topThickness: 10,
        rock: "#8d9b92", rockDark: "#5a6a62", ice: "#c2e2e2", iceDark: "#82b2b0",
        masonry: "#e6ad66", masonryDark: "#9a5f2c", steel: "#9c6b45", wall: "#dcb95c",
        bedrock: "#3c4842", liquid: "#4a96a0", liquidTop: "#cfe9e4", ink: INK
    },
    ruinen: {
        sky: "#e9e3ea", soil: "#9296a6", soilDark: "#646879", soilTop: "#d3c4b2", topThickness: 4,
        rock: "#66718a", rockDark: "#424c66", ice: "#c9d8e4", iceDark: "#8aa0b6",
        masonry: "#dfae5e", masonryDark: "#9c6c30", steel: "#b9552c", wall: "#a8b06a",
        bedrock: "#34384c", liquid: "#5b8f9e", liquidTop: "#d3e6ea", ink: INK
    }
}

// An unknown ID must never abort the drawing.
export function paletteOf(landId) {
    return PALETTES[landId] || PALETTES.huegel
}
