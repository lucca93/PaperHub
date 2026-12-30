// Viewport of the map: pure calculation without display, therefore also testable in Node.
// View { unit, x, y }: cell size in pixels and position of the sheet in the window { width, height }.
// Every function returns the whole new view. This way the map is redrawn at most once per tap or gesture.

export const FIELDS = 15
export const TOUCH = 96                             // smaller cells cannot be hit reliably
export const STEPS = [TOUCH, 150, 210, 270]         // steps of the buttons
const FITTING = [TOUCH, 125, 150, 180, 210]         // finer steps when the map chooses its scale itself
const SLACK = 30                                    // margin at the edge of the sheet

// Distributes list among the elements of a Repeater. The pool only grows, and whatever is not needed keeps its last shape:
// creating or reshaping elements costs many times as much as hiding them.
// While the page is being built, the elements are still missing. They fetch their entry in onItemAdded.
export function deal(pool, repeater, role, list) {
    while (pool.count < list.length) pool.append({ at: pool.count })
    for (let i = 0; i < list.length; i++) {
        const item = repeater.itemAt(i)
        if (item) item[role] = list[i]
    }
}

function spanOf(numbers, room) { return [Math.max(0, Math.min.apply(null, numbers) - room), Math.min(FIELDS - 1, Math.max.apply(null, numbers) + room)] }
// rectangle around all cells, optionally with the surrounding cells
export function boxOf(cells, room) {
    const across = spanOf(cells.map(cell => cell.x), room || 0), down = spanOf(cells.map(cell => cell.y), room || 0)
    return { x: across[0], y: down[0], columns: across[1] - across[0] + 1, rows: down[1] - down[0] + 1 }
}
function fits(box, unit, win) { return box.columns * unit <= win.width && box.rows * unit <= win.height }
function inside(off, first, count, unit, size) { return off + first * unit >= 0 && off + (first + count) * unit <= size }
export function sees(view, box, win) { return inside(view.x, box.x, box.columns, view.unit, win.width) && inside(view.y, box.y, box.rows, view.unit, win.height) }

// keeps the sheet within the window
export function place(unit, x, y, win) {
    const world = FIELDS * unit
    const within = (value, size) => Math.round(world + 2 * SLACK <= size ? (size - world) / 2 : Math.max(size - world - SLACK, Math.min(SLACK, value)))
    return { unit: unit, x: within(x, win.width), y: within(y, win.height) }
}
function centred(first, count, unit, size) { return (size - (2 * first + count) * unit) / 2 }

// Everything placed including the surrounding cells. room leaves space for the next tiles, as long as the cells stay large enough.
export function whole(tiles, win, room) {
    const box = boxOf(tiles, 1), wide = boxOf(tiles, 1 + (room || 0)), best = target => FITTING.filter(unit => fits(target, unit, win)).pop()
    const unit = best(wide) || best(box) || Math.floor(Math.min(win.width / box.columns, win.height / box.rows))
    return place(unit, centred(box.x, box.columns, unit, win.width), centred(box.y, box.rows, unit, win.height), win)
}
// Brings all named cells into view. If everything is already visible, the view stays.
// free: the human has chosen the scale. Then the map only moves, and straight away far enough for the cells to be in the middle.
export function reveal(view, cells, tiles, win, free) {
    const box = boxOf(cells), unit = view.unit
    if (sees(view, box, win)) return view
    if (!free || !fits(box, unit, win)) return whole(tiles, win, 1)
    return place(unit,
        inside(view.x, box.x, box.columns, unit, win.width) ? view.x : centred(box.x, box.columns, unit, win.width),
        inside(view.y, box.y, box.rows, unit, win.height) ? view.y : centred(box.y, box.rows, unit, win.height), win)
}
// Different scale. The point px, py of the window keeps its cell.
export function scaled(view, unit, px, py, win) {
    const grown = unit / view.unit
    return place(unit, px - (px - view.x) * grown, py - (py - view.y) * grown, win)
}
export function cellAt(view, px, py) {
    const x = Math.floor((px - view.x) / view.unit), y = Math.floor((py - view.y) / view.unit)
    return x >= 0 && y >= 0 && x < FIELDS && y < FIELDS ? { x: x, y: y } : null
}

// outer edges of a group of cells as straight segments in cells: [{ x, y, w, h }], w or h is 0
export function edgesOf(cells) {
    const inner = {}, lines = [], has = (x, y) => inner[y * FIELDS + x] === true && x >= 0 && x < FIELDS
    for (const cell of cells) inner[cell.y * FIELDS + cell.x] = true
    for (let line = 0; line <= FIELDS; line++) for (const flat of [true, false]) {
        let start = -1
        for (let i = 0; i <= FIELDS; i++) {
            const edge = i < FIELDS && (flat ? has(i, line - 1) !== has(i, line) : has(line - 1, i) !== has(line, i))
            if (edge && start < 0) start = i
            else if (!edge && start >= 0) {
                lines.push(flat ? { x: start, y: line, w: i - start, h: 0 } : { x: line, y: start, w: 0, h: i - start })
                start = -1
            }
        }
    }
    return lines
}
