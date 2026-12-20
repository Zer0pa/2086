// A solo recorder can witness contacts after the first field note, without
// adding anything to the simulation, synchronized state or event stream.
const observing=new WeakMap()
export function observe59(s,b){
 if(s.series>=10&&s.campaign?.format==='standard'&&!b.net&&!b.review&&!b.practice)
  observing.set(s,b)
}
export function narrow59(s,u){
 const b=observing.get(s)
 if(!b||u.p!==b.p)return
 const list=b.tape.watched59??=[]
 if(list.length>=8||list.some(a=>a.id===u.id))return
 list.push({id:u.id,tick:s.tick,x:u.x,y:u.y,material:u.cover86.kind,hp:u.hp,shots:0})
}
