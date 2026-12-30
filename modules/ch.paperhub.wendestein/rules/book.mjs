import {defaults,valid,nameOK,between,winner,begin,apply,elapsed} from "./game.mjs"

export const capacity = 512
export function empty() { return {schema:1,options:defaults(),people:[],pairs:[],archive:[]} }
export function profile(book,name) {
    return book.people.find(a=>a.name===name) || {name,games:0,wins:0,draws:0,high:0,margin:0,run:0,best:0,sum:0}
}
export function compare(book,names) {
    const both = book.pairs.find(pair=>names.every(n=>pair.names.includes(n)))
    if (!both) return {names,wins:[0,0],draws:0}
    return both.names[0]===names[0] ? both : {names,wins:[both.wins[1],both.wins[0]],draws:both.draws}
}
function namesOK(x) { return Array.isArray(x) && x.length===2 && x.every(nameOK) && x[0]!==x[1] }
function natural(x) { return between(x,0,Number.MAX_SAFE_INTEGER) }
export function read(raw) {
    if (!Object.keys(raw).length) return empty()
    try {
        if (raw.schema!==1 || !valid(raw.options) || !raw.people.every(a => nameOK(a.name)
            && ["games","wins","draws","high","margin","run","best","sum"].every(k=>natural(a[k]))
            && a.games>=a.wins+a.draws && a.best>=a.run && a.best<=a.wins)
            || !raw.pairs.every(p=>namesOK(p.names) && natural(p.draws) && Array.isArray(p.wins)
                && p.wins.length===2 && p.wins.every(natural))
            || !raw.archive.every(a=>valid(a.o) && natural(a.seed) && between(a.round,1,a.o.rounds)
                && between(a.lead,0,1) && typeof a.timeout==="boolean" && Array.isArray(a.moves)
                && a.moves.length<=a.o.n*a.o.n && a.moves.every(i=>between(i,0,a.o.n*a.o.n-1))
                && Array.isArray(a.count) && a.count.length===2 && a.count.every(natural))) return null
        return raw
    } catch (e) { return null }
}
export function record(book,s) {
    const round = s.results.length+1
    if (!s.over || book.archive.some(a=>a.seed===s.seed && a.round===round)) return book
    const names = s.o.names, w = winner(s.count)
    const people = book.people.filter(p=>!names.includes(p.name))
    const pair = compare(book,names), wins = pair.wins.slice()
    for (let p=0;p<2;p++) {
        const a = profile(book,names[p]), run = w===p ? a.run+1 : 0
        if (w===p) wins[p]++
        people.push({name:a.name,games:a.games+1,wins:a.wins+Number(w===p),draws:a.draws+Number(w===-1),
            high:Math.max(a.high,s.count[p]),margin:Math.max(a.margin,s.count[p]-s.count[1-p]),
            run,best:Math.max(a.best,run),sum:a.sum+s.count[p]})
    }
    const pairs = book.pairs.filter(b=>!names.every(n=>b.names.includes(n)))
    pairs.push({names,wins,draws:pair.draws+Number(w===-1)})
    const entry = {o:s.o,seed:s.seed,round,lead:s.lead,moves:s.moves,count:s.count,timeout:s.timeout}
    return Object.assign({},book,{people,pairs,archive:[entry].concat(book.archive.slice(0,capacity-1))})
}
export function timeline(a) {
    const frames = [begin(a.o,a.seed,a.lead)]
    for (const i of a.moves) {
        const next = apply(frames[frames.length-1],i).state
        if (!next) return null
        frames.push(next)
    }
    const last = frames.length-1
    if (a.timeout) frames[last] = elapsed(frames[last],frames[last].ms)
    const end = frames[last]
    return end.over && end.timeout===a.timeout && end.count.join()===a.count.join() ? frames : null
}
