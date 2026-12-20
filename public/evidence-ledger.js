// Seat-local archaeology. No state here enters the simulation, payroll or room.
export const WEEK = 7 * 24 * 60 * 60 * 1000
export const caseKey = 'rift_evidence_50'
export const receipt = [
 'Two vessels delivered. The yard filed both photographs with the receipt.',
 'Two vessels delivered. Do both photographs support the receipt?'
]
export const blankBook = ()=>({paused:false,finds:[],losses:[],departures:[]})
export const qualifies = b=>!!(b?.s?.campaign&&!b.s.crossing&&!b.review&&!b.practice&&!b.opts?.takeover&&!b.opts?.rehearsal&&!b.s.campaign.rehearsal&&!b.s.campaign.practice)
export const battleKey = b=>[b.s.seed,b.s.map,b.s.campaign.format,b.s.campaign.theatre,b.p].join('/')
export function readBook(){
 try {
  const raw=localStorage.getItem(caseKey)
  if(!raw)return blankBook()
  const book=JSON.parse(raw)
  const out=blankBook()
  out.paused=!!book.paused
  for(const key of ['finds','losses','departures']){
   if(!Array.isArray(book[key]))continue
   out[key]=book[key].filter(i=>i&&typeof i==='object'&&typeof i.key==='string').slice(0,key==='finds'?180:100)
  }
  out.finds=out.finds.filter(f=>Number.isInteger(f.theatre)&&f.theatre>=0&&f.theatre<10&&typeof f.title==='string'&&typeof f.text==='string')
  return out
 } catch {return blankBook()}
}
export function writeBook(book){
 try{localStorage.setItem(caseKey,JSON.stringify(book));return true}catch{return false}
}
// Never attach a new observation to a restored save, replay or practice.
export function departed(book,b,now){
 if(book.paused||!qualifies(b))return false
 const key=battleKey(b)
 if(book.departures.some(v=>v.key===key)||book.losses.some(v=>v.key===key))return false
 book.departures.unshift({key})
 book.departures.length=Math.min(book.departures.length,100)
 for(const loss of book.losses){
  if(loss.key!==key&&loss.returned==null&&now>=loss.at&&now-loss.at<=WEEK)loss.returned=now
 }
 return true
}
export function discover(book,b,view){
 if(book.paused||!qualifies(b)||!(view?.theatre>=0&&view.theatre<10))return false
 let changed=false
 const visit=battleKey(b)
 for(const f of view.findings||[]){
  if(f?.id==null||!f.text||!f.title)continue
  const key=view.theatre+'-'+String(f.id)
  if(book.finds.some(e=>e.key===key))continue
  book.finds.unshift({key,visit,theatre:view.theatre,title:String(f.title).slice(0,96),text:String(f.text).slice(0,420),tick:Math.max(0,f.tick|0)})
  changed=true
 }
 book.finds.length=Math.min(book.finds.length,180)
 return changed
}
// Iraq losses are enrolled on elimination independently of opening the clue.
// Room assignment survives host transfer and rematch. Solo uses its own seed.
export function lostAtRiver(book,b,now){
 if(book.paused||!qualifies(b)||b.s.campaign.theatre!==0)return false
 const win=b.s.winner
 if(win===b.p||win===-1||(!b.s.players[b.p].dead&&win==null))return false
 const key=battleKey(b)
 if(book.losses.some(e=>e.key===key))return false
 book.losses.unshift({key,at:now,arm:(b.opts?.ledgerArm??b.s.seed)&1})
 book.losses.length=Math.min(book.losses.length,100)
 return true
}
export function study(book,now){
 return [0,1].map(arm=>{
  const rows=book.losses.filter(x=>x.arm===arm)
  const closed=rows.filter(x=>now-x.at>=WEEK)
  return {total:rows.length,inspected:rows.filter(x=>x.inspected!=null).length,
   pending:rows.length-closed.length,closed:closed.length,returned:closed.filter(x=>x.returned!=null).length}
 })
}
