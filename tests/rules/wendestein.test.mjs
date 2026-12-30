import test from "node:test"
import assert from "node:assert/strict"
import * as G from "../../modules/ch.paperhub.wendestein/rules/game.mjs"
import * as B from "../../modules/ch.paperhub.wendestein/rules/book.mjs"
const fresh = o=>G.begin({...G.defaults(),...o},777)
const play = (s,i)=>G.apply(s,i).state
test("Start, ungültige Züge, Rücknahme und Zufall",()=>{
    const s=fresh(), before=G.encode(s)
    assert.deepEqual(Object.keys(s.targets),["19","26","37","44"])
    for(const i of [-1,0,27,64,19.2,"19",null,undefined,NaN]) assert.ok(G.apply(s,i).error)
    assert.deepEqual(play(s,19).count,[4,1])
    assert.deepEqual(G.undo(play(s,19)),s)
    assert.equal(G.encode(s),before)
    assert.equal(fresh({start:2}).turn,1)
    assert.equal(G.undo(play(fresh({undo:false}),19)),null)
})
test("Alle Richtungen, Ecke, Reihe ohne Überlauf und Sperre",()=>{
    const b=Array(64).fill(-1)
    const rays=[1,-1,8,-8,7,-7,9,-9]
    for(const d of rays){b[27+d]=1;b[27+2*d]=0}
    const s=play({...fresh(),cells:b},27)
    assert.equal(s.changed.length,8)
    assert.deepEqual(s.count,[17,0])
    b.fill(-1)
    b[1]=b[8]=b[9]=b[7]=1
    b[2]=b[16]=b[18]=0
    assert.deepEqual(G.flips(b,8,0,0),[1,8,9])
    assert.deepEqual(G.flips(b,8,0,6),[])
    b[1]=-2
    assert.deepEqual(G.flips(b,8,0,0),[8,9])
})
// Independent reference: from an own stone to the free space.
function reference(s) {
    const n=s.o.n, map={}
    s.cells.forEach((c,start)=>{
        if(c!==s.turn)return
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
            if(!dx&&!dy)continue
            let x=start%n,y=Math.floor(start/n),list=[]
            for(;;){
                x+=dx;y+=dy
                if(x<0||y<0||x>=n||y>=n)break
                const i=x+y*n
                if(s.cells[i]===1-c){list.push(i);continue}
                if(list.length && s.cells[i]===-1)map[i]=(map[i]||[]).concat(list)
                break
            }
        }
    })
    return map
}
test("96 vollständige Partien, alle Ziele je Zug, Aussetzen, vorzeitiges Ende, Remis",()=>{
    let passes=0,draws=0,early=0,rand=11
    for(const n of G.sizes)for(const walls of [true,false])for(const layout of [0,1,2])
    for(const start of [0,1])for(const swap of [true,false]){
        let s=fresh({n,walls,layout,start,swap})
        while(!s.over){
            const map=reference(s)
            assert.deepEqual(Object.keys(map),Object.keys(s.targets))
            for(const i in map) assert.deepEqual(map[i].sort(),s.targets[i].slice().sort())
            if(s.passed>=0){passes++;assert.deepEqual(G.legal(s.cells,n,s.passed),{})}
            rand=(rand*16807)%2147483647
            const keys=Object.keys(map)
            s=play(s,+keys[rand%keys.length])
            assert.equal(s.count[0]+s.count[1],4+s.moves.length)
        }
        assert.deepEqual(G.parse(G.encode(s)),s)
        assert.deepEqual(G.legal(s.cells,n,0),{})
        assert.deepEqual(G.legal(s.cells,n,1),{})
        assert.ok(G.apply(s,0).error)
        assert.equal(G.winner(s.count),s.count[0]===s.count[1]?-1:s.count[0]>s.count[1]?0:1)
        draws+=Number(G.winner(s.count)===-1)
        early+=Number(s.free>0)
    }
    assert.ok(passes && draws && early,JSON.stringify({passes,draws,early}))
})
test("Turnierpunkte, Zeit, Startwechsel, Abschluss, Profile und Archiv",()=>{
    for(const rounds of [1,3,5,7,10]){
        let s=fresh({rounds,custom:rounds===10,minutes:5}),book=B.empty(),i=0
        while(s){
            assert.equal(s.turn,i%2)
            if(!s.turn)s=play(s,+Object.keys(s.targets)[0])
            s=G.elapsed(s,300001)
            assert.equal(s.timeout,true)
            assert.deepEqual(G.parse(G.encode(s)),s)
            book=B.record(book,s)
            assert.equal(B.record(book,s),book)
            assert.deepEqual(B.timeline(book.archive[0]).at(-1).cells,s.cells)
            i++
            const t=G.totals(s)
            assert.equal(t.points[0]+t.points[1],i)
            assert.equal(t.points[1],Math.floor(i/2)/2)
            s=G.next(s)
        }
        assert.equal(i,({1:1,3:3,5:4,7:5,10:10})[rounds])
        const a=B.profile(book,"Person 1")
        assert.equal(a.games,i)
        assert.equal(a.high,4)
        assert.equal(a.margin,3)
        assert.equal(a.best,1)
        assert.equal(a.sum,4*Math.ceil(i/2)+2*Math.floor(i/2))
        assert.deepEqual(B.compare(book,["Person 2","Person 1"]).wins,[0,a.wins])
        assert.deepEqual(B.read(JSON.parse(JSON.stringify(book))),book)
    }
})
test("Beschädigte Daten und neuere Schemata",()=>{
    const s=JSON.parse(G.encode(fresh()))
    for(const change of [{schema:2},{ms:-1},{moves:[19,19]},{results:[{}]},{o:{...s.o,n:7}},{moves:[27]},{o:null}])
        assert.equal(G.parse(JSON.stringify({...s,...change})),null)
    for(const v of ["","{","null","[]"])assert.equal(G.parse(v),null)
    for(const a of [{schema:2},{people:[{}]},{archive:[0]},{pairs:[null]}])assert.equal(B.read({...B.empty(),...a}),null)
})
