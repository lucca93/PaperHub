// Distances between the tap targets of a page. Reports every pair that lies closer together than least.
// If one target lies entirely within another (playing field, area behind a sheet), the pair does not count.
export function tightPairs(root, least) {
    const found = [], boxes = []
    const walk = (item, name) => {
        if (!item.visible || item.opacity === 0) return
        const own = item.objectName && item.objectName !== 'tap' ? item.objectName : name
        if (item.containsPress !== undefined && item.width > 0) {
            const box = root.mapFromItem(item, 0, 0, item.width, item.height)
            boxes.push({ name: own, left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height })
        }
        for (const child of item.children) walk(child, own)
    }
    walk(root, '')
    const inside = (a, b) => a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1
    boxes.forEach((a, n) => {
        for (const b of boxes.slice(n + 1)) {
            if (inside(a, b) || inside(b, a)) continue
            const gap = Math.max(a.left - b.right, b.left - a.right, a.top - b.bottom, b.top - a.bottom)
            if (gap < least - 0.5) found.push(a.name + ' und ' + b.name + ': ' + Math.round(gap))
        }
    })
    return found
}
