// Words and phrases that several rule files need. Resources are always given as [wood, stone, food, gold].

export const GOODS = ["Holz", "Stein", "Nahrung", "Gold"]

export function pointsText(points) { return points + (points === 1 ? " Punkt" : " Punkte") }

// "wood, stone and gold"
export function listText(parts) { return parts.length < 2 ? parts.join("") : parts.slice(0, -1).join(", ") + " und " + parts[parts.length - 1] }

// "1 stone and 2 food"
export function goodsText(goods) {
    const parts = []
    for (let i = 0; i < 4; i++) if (goods[i]) parts.push(goods[i] + " " + GOODS[i])
    return listText(parts)
}
