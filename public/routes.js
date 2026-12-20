// Decorative service roads, planned once in game tiles. Never draw a
// continuous road across a channel: the deck owns that part of the route.
export function serviceRoads(s,spans,coast){
  const roads=[],bases=s.starts||[],hubs=s.entities.filter(e=>e.type==='spire')
  const n=coast?Math.sqrt(coast.length):0
  const dry=(x,y)=>x>=0&&y>=0&&x*4<n&&y*4<n&&coast[(y*4|0)*n+(x*4|0)]>=0
  const blockers=[...s.rocks,...(s.ore||[]).map(o=>({x:o.x,y:o.y,r:.18}))]
  const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
  const nearest=(a,list)=>list.slice().sort((u,v)=>dist(a,u)-dist(a,v))

  // Keep the road bed plus a small allowance for the painted bend clear.
  function clear(a,b){
    const dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy
    if(d2<4)return false
    for(const o of blockers){
      const t=Math.min(1,Math.max(0,((o.x-a.x)*dx+(o.y-a.y)*dy)/d2))
      if((o.x-a.x-t*dx)**2+(o.y-a.y-t*dy)**2<(o.r+.86)**2)return false
    }
    if(!coast)return true
    const d=Math.sqrt(d2),steps=Math.ceil(d*10),u=-dy*.72/d,v=dx*.72/d
    for(let i=0;i<=steps;i++){
      const x=a.x+dx*i/steps,y=a.y+dy*i/steps
      if(!dry(x,y)||!dry(x+u,y+v)||!dry(x-u,y-v))return false
    }
    return true
  }
  function link(a,b){
    if(clear(a,b)){roads.push([a,b]);return true}
    // Skirt a ridge with one low-angle turn, or leave this connection out.
    const d=dist(a,b)
    if(d<6)return false
    const u=(b.x-a.x)/d,v=(b.y-a.y)/d
    for(let k=1.5;k<=Math.min(8,d*.36);k+=1.5){
      for(const t of [.5,.35,.65,.75])for(const w of [k,-k]){
        const bend={x:a.x+t*d*u-w*v,y:a.y+t*d*v+w*u}
        if(clear(a,bend)&&clear(bend,b)){
          roads.push([a,bend],[bend,b])
          return true
        }
      }
    }
    // Long peninsula roads can require a switchback around two different
    // ridges. Check all three legs before adding any part of this road.
    if(s.map===10&&d>14){
      for(const i of [0,3,-3,6,-6,9,-9,12,-12]){
        const first={x:a.x+.27*d*u-i*v,y:a.y+.27*d*v+i*u}
        if(!clear(a,first))continue
        for(const j of [0,3,-3,6,-6,9,-9,12,-12]){
          const last={x:a.x+.73*d*u-j*v,y:a.y+.73*d*v+j*u}
          if(clear(first,last)&&clear(last,b)){
            roads.push([a,first],[first,last],[last,b])
            return true
          }
        }
      }
    }
    return false
  }

  if(coast){
    const mid=n/8,centre=hubs.find(h=>h.x===mid&&h.y===mid)||{x:mid,y:mid}
    const sites=[...bases,...hubs],reach=s.map===10
    if(!sites.includes(centre))sites.push(centre)
    for(const span of spans)for(const sign of [-1,1]){
      const u=sign*Math.cos(span.a),v=sign*Math.sin(span.a)
      const end={x:span.x+u*span.length/2,y:span.y+v*span.length/2}
      for(const site of nearest(end,sites)){
        if(dist(end,site)>(reach?44:21))break
        if((site.x-end.x)*u+(site.y-end.y)*v<0)continue
        if(link(end,site))break
      }
    }
    for(const base of bases)if(!roads.some(pair=>pair.includes(base))){
      for(const hub of nearest(base,hubs))if(dist(base,hub)<(reach?40:15)&&link(base,hub))break
    }
    // Short local roads tie the Crown's inner gates to the citadel.
    if(reach||s.map===9)for(const hub of hubs)if(hub!==centre&&dist(hub,centre)<(reach?30:20))link(centre,hub)
  }else{
    for(const base of bases)for(const hub of nearest(base,hubs).slice(0,2))link(base,hub)
    const centre=hubs.find(h=>h.x===40&&h.y===40)
    if(centre){
      for(const hub of hubs)if(hub!==centre)link(centre,hub)
    }else if(hubs.length>2){
      for(let i=0;i<hubs.length;i++)link(hubs[i],hubs[(i+1)%hubs.length])
    }
  }
  return roads
}
