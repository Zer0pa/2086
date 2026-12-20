// The commander receives only its Horizon field view. No privileged site
// coordinates, production discounts or direct changes to units and research.
import {D,reason,canBuild,detected,ceasefire} from './sim.js'
import {costs,floors,techIssue,fieldIssue} from './astra.js'
import {salvoIssue} from './salvo.js'
import {worldSize} from './world.js'

const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const ground=e=>!D[e.type].building&&(!D[e.type].domain||D[e.type].domain==='amphibious')
const usable=e=>ground(e)&&D[e.type].damage&&!e.embarked&&!e.passengers?.length&&!['load','garrison','capture'].includes(e.order)
const nearest=q=>(a,b)=>d2(a,q)-d2(b,q)
const pos=({x,y})=>({x,y})
const along=(q,b,r)=>{
 const d=Math.sqrt(d2(q,b))||1
 return {x:q.x+r*(b.x-q.x)/d,y:q.y+r*(b.y-q.y)/d}
}
function place(s,p,type,home){
 const mid=worldSize(s.map)/2,angle=Math.atan2(home.y-mid,home.x-mid)
 for(const radius of [6.7,5,8.2,10.5,12.6])for(let i=0;i<32;i++){
   const a=angle+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/16
   const x=home.x+radius*Math.cos(a),y=home.y+radius*Math.sin(a)
   if(canBuild(s,p,type,x,y))return {x,y}
 }
}

// A surveyed site across the map is less attractive than a nearby lead.
// Re-evaluate a blocked route and favour an undefended alternate approach.
function objective(s,p,home,enemy,m){
 const t=s.tick
 if(m.site!=null&&s.sites[m.site]&&t<m.review)return m.site
 let best=Infinity,choice
 for(const [i,q] of s.sites.entries()){
   if(!q)continue
   const blocked=enemy.filter(e=>D[e.type].damage&&d2(e,q)<9**2).length
   const score=Math.sqrt(d2(q,home))+blocked*11+(m.avoid===i&&t<m.retry?28:0)
   if(score<best){choice=i;best=score}
 }
 if(choice==null)return
 if(choice!==m.site){
   m.site=choice;m.best=1e6;m.since=t
   delete m.crew;delete m.screen
 }
 m.review=t+170
 return choice
}

function invest(s,p,m,own,home,orders,threat){
 const pl=s.players[p],tech=pl.tech,t=s.tick,branch=m.branch,level=tech.levels[branch]
 const have=k=>own.some(e=>e.type===k&&e.build===1)
 const stock=k=>own.filter(e=>e.type===k||e.queue.includes(k)).length
 const grid=pl.power-pl.used
 const pressure=threat.length>2||home.hp<home.maxHp*.83||t-(home.lastHit??-400)<180
 const rich=pl.money>=1650
 const workers=stock('miner')
 // Protect extraction and local air defence before reserving funds.
 if(!have('refinery')||!have('barracks')||workers<2||home.hp<home.maxHp*.6)return 0
 const stable=!pressure||rich
 const add=(type,train=false)=>{
   const d=D[type]
   if(pl.money<d.cost)return d.cost
   if(reason(s,p,type))return 0
   if(train){
     const u=own.find(e=>e.type===d.producer&&e.build===1&&!e.queue.length)
     if(!u)return 0
     orders.push({cmd:'train',id:u.id,type})
   }else{
     const q=place(s,p,type,home)
     if(!q)return 0
     orders.push({cmd:'build',type,...q})
   }
   return d.cost
 }
 const defended=have('flak')||have('hail')||have('coil')||have('blade')
 if(grid<0||level>=2&&grid<10&&tech.job){
   if(!own.some(e=>e.type==='reactor'&&e.build<1))return add('reactor')
   return 0
 }
 if(!stable||t<600||!defended&&!rich)return 0
 const advanced=have('radar')&&have('factory')&&workers>=3
 const lab=stock('lab')
 if(advanced&&t>=1550&&level>=2&&!lab&&(!pressure||rich)){
   if(grid<35)return own.some(e=>e.type==='reactor'&&e.build<1)?0:add('reactor')
   return add('lab')
 }
 if(advanced&&lab&&grid<10&&!own.some(e=>e.type==='reactor'&&e.build<1))return add('reactor')
 // Fund a real Tempest, then a low-cost screen if the ground force is thin.
 // No replacement loop while the base is under attack.
 if(advanced&&lab&&t>=1920&&t>=(m.rearm||0)&&!stock('artillery')&&defended){
   const cost=add('artillery',true)
   if(cost&&cost<=pl.money)m.rearm=t+920
   if(cost)return cost
 }
 if(advanced&&level>=3&&!tech.used&&t>=(m.recruit||0)&&own.filter(usable).length<4){
   const cost=add(['marine','guard','scout'][pl.faction],true)
   if(cost&&cost<=pl.money)m.recruit=t+310
   if(cost)return cost
 }
 if(tech.job)return 0
 // When crews cannot hold a ring or a damaged economy cannot afford a
 // second expedition, prefer a cheap alternative to the last design.
 const exposed=!pl.spires&&pl.units<16&&!rich
 const wide=level>=3&&(!tech.proof[branch]||exposed)&&t>=4320&&pl.money>280&&tech.levels[1-branch]<2
 const b=wide?1-branch:branch,n=tech.levels[b]+1
 if(n>5||t<floors[n]||n===2&&!have('radar')||n>=3&&!have('lab'))return 0
 if(n===4&&!s.sites.some(q=>q&&(q.seen&(1<<p))))return 0
 if(n===5&&!tech.proof[b])return 0
 if(n===5&&(exposed||pressure||!own.some(usable)))return 0
 if(pl.money<costs[n])return costs[n]
 if(techIssue(s,p,b))return 0
 orders.push({cmd:'research',branch:b})
 return costs[n]
}

// Artillery target selection is based on current sight alone. An ordinary
// shot is preferred when it can already hit a good target. Guard an approach
// during a lull, and release the gun if a different threat arrives.
function batteries(s,p,m,own,enemy,q,out,busy){
 const t=s.tick,pl=s.players[p],level=Math.max(...pl.tech.levels)
 const active=s.windows.find(w=>w.start<=t&&w.end>t&&!w.spent[p]&&(w.p===p||w.level===5))
 let late=false
 const targets=enemy.filter(e=>D[e.type].domain!=='air'&&!['spire','block','bridge'].includes(e.type))
 const prior=m.tracks||{}
 m.tracks={}
 for(const e of targets)if(e.walking)m.tracks[e.id]={...pos(e),at:t}
 for(const gun of own){
   if(gun.type!=='artillery'||busy.has(gun.id)||gun.embarked||gun.cd>0)continue
   const nearby=targets.filter(e=>d2(gun,e)<=D.artillery.range**2).sort(nearest(gun))
   if(active&&!late){
     // Aim ahead of a convoy observed on two successive scans. Ignore the
     // enemy's private destination and leave an empty, quiet ring alone.
     const marks=nearby.filter(e=>!e.walking).sort((a,b)=>Number(!!D[b.type].building)-Number(!!D[a.type].building))
     for(const e of targets)if(e.walking&&prior[e.id]&&d2(e,gun)<18**2){
       const last=prior[e.id],dt=t-last.at
       if(dt>0){
         const predict={x:e.x+(e.x-last.x)*40/dt,y:e.y+(e.y-last.y)*40/dt}
         // Put the mark on the contested crossing when the observed
         // column is approaching the ring rather than passing through it.
         marks.push(q&&d2(q,e)<11**2&&d2(q,predict)<d2(q,e)&&d2(q,predict)<5**2?q:predict)
       }
     }
     const mark=marks.find(o=>!salvoIssue(s,p,gun,o.x,o.y,'late'))
     if(mark){
       out.push({cmd:'salvo',id:gun.id,mode:'late',...pos(mark)})
       busy.add(gun.id);late=true
       m.withdraw={id:gun.id,until:t+40}
       continue
     }
   }
   if(gun.watch){
     if(nearby.length&&d2(gun.watch,nearby[0])>9||t>=(m.release||0)){
       out.push({cmd:'stop',ids:[gun.id]});m.rest=t+120
     }
     busy.add(gun.id)
     continue
   }
   if(level<3||!q||nearby.length||pl.tech.used||t<(m.rest||0)||t<(m.release||0)||d2(gun,q)>9**2||salvoIssue(s,p,gun,q.x,q.y,'hold'))continue
   out.push({cmd:'salvo',id:gun.id,mode:'hold',...pos(q)})
   busy.add(gun.id);m.release=t+110
 }
}

export function astraOrders(s,p,mem,native){
 const t=s.tick,pl=s.players[p],tech=pl.tech
 const own=s.entities.filter(e=>e.p===p),home=own.find(e=>e.type==='core')
 if(!home||!tech)return native
 const m=mem.astra??={}
 const enemy=s.entities.filter(e=>e.p>=0&&e.p!==p&&detected(s,p,e))
 const threat=enemy.filter(e=>D[e.type].damage&&d2(e,home)<15**2)
 if(m.branch==null&&t>=600){
   const force=own.filter(usable)
   const armour=force.some(e=>e.type==='tank'||e.type==='goliath')
   const longRoute=worldSize(s.map)>80
   if(pl.faction===0)m.branch=Number(!longRoute&&force.some(e=>D[e.type].domain==='amphibious'))
   if(pl.faction===1)m.branch=Number(!armour&&own.filter(e=>D[e.type].building&&D[e.type].damage).length>=2)
   if(pl.faction===2)m.branch=Number(armour||longRoute)
 }
 const branch=m.branch??0,level=tech.levels[branch]
 const out=[],busy=new Set()
 const reserved=invest(s,p,m,own,home,out,threat)
 const move=(e,q,cmd='move')=>{
   busy.add(e.id)
   if(e.order===cmd&&e.goal&&d2(e.goal,q)<1)return
   out.push({cmd,ids:[e.id],...pos(q)})
 }
 // The incoming mark and countdown are public. Divert even a low-tech
 // column. Retaining a contest is rarely worth taking a full round.
 for(const shell of s.salvos){
   if(shell.p===p||shell.at<t)continue
   for(const e of own)if(usable(e)&&!busy.has(e.id)&&d2(shell,e)<2.5**2){
     const far=d2(e,shell)>.01?e:home
     const retreat=along(shell,far,4.5),size=worldSize(s.map)
     move(e,retreat.x<0||retreat.y<0||retreat.x>size||retreat.y>size?along(shell,home,4.5):retreat)
     if(out.length>=6)break
   }
 }
 if(!ceasefire(s)){
   const site=tech.field?.site??objective(s,p,home,enemy,m)
   const q=s.sites[site]
   if(tech.field)busy.add(tech.field.unit)
   if(m.withdraw&&t<m.withdraw.until){
     const gun=own.find(e=>e.id===m.withdraw.id)
     if(gun&&!busy.has(gun.id)){
       if(gun.order!=='move')move(gun,along(gun,home,3))
       else busy.add(gun.id)
     }
   }
   batteries(s,p,m,own,enemy,q,out,busy)
   // An empty Helix Harvester can temporarily give up its normal work to
   // support the expedition. Return it to harvesting when the ring closes.
   if(pl.faction===2&&branch===0&&level>=4){
     const workers=own.filter(e=>e.type==='miner')
     const crew=workers.find(e=>e.id===m.bench)
     if(q&&workers.length>=4&&!threat.length&&(tech.cell>=235||tech.field||
        s.windows.some(w=>w.p===p&&w.sites.includes(site)))&&
        !enemy.some(e=>D[e.type].damage&&d2(e,q)<9**2)){
       const helper=crew||workers.filter(e=>!e.cargo&&!e.returning).sort(nearest(q))[0]
       if(helper){
         m.bench=helper.id
         if(d2(helper,q)>25)move(helper,along(q,home,3.5))
         else{
           if(helper.order!=='guard')out.push({cmd:'stop',ids:[helper.id]})
           busy.add(helper.id)
         }
       }
     }else if(crew){
       move(crew,home,'harvest')
       delete m.bench
     }
   }
   if(q&&level>=2&&!tech.field&&(!threat.length||home.hp>home.maxHp*.72)){
     // Leave a landed party on the Spire long enough to capture it.
     // Incoming Salvo evasion above still has priority.
     const field=own.filter(u=>!(mem.drop58?.until>t&&mem.drop58.ids.includes(u.id))&&
       !(s.series>=11&&mem.beach60?.until>t&&mem.beach60.ids.includes(u.id))&&usable(u)&&u.type!=='artillery'&&!busy.has(u.id)).sort(nearest(q))
     const crew=field.find(e=>e.id===m.crew)||field[0]
     const remaining=field.filter(e=>e!==crew)
     const gun=own.filter(e=>e.type==='artillery'&&!e.embarked&&!busy.has(e.id)).sort(nearest(q))[0]
     if(crew){
       if(m.crew!==crew.id){m.crew=crew.id;m.since=t;m.best=d2(crew,q)}
       const d=d2(crew,q)
       if(d+1<m.best){m.best=d;m.since=t}
       if(d>16&&t-m.since>220){
         m.avoid=site;m.retry=t+400;m.review=t;delete m.crew
       }else if(d>11){
         move(crew,q)
       }else{
         busy.add(crew.id)
         const l=level===5&&!tech.used?5:4
         if(crew.walking||crew.order!=='guard')out.push({cmd:'stop',ids:[crew.id]})
         else if(level>=4&&t>=(m.nextOperation||0)&&!fieldIssue(s,p,site,branch,crew,l)&&
           (l===5||!tech.proof[branch]||enemy.some(e=>ground(e)&&d2(e,q)<14**2)||
             own.some(e=>e.type==='artillery'&&enemy.some(a=>D[a.type].domain!=='air'&&a.type!=='spire'&&d2(a,e)<11**2)))){
           out.push({cmd:'operate',site,branch,unit:crew.id,level:l})
           m.nextOperation=t+65
         }
       }
       const screen=remaining.find(e=>e.id===m.screen)||remaining[0]
       if(screen&&field.length>=3&&!tech.used){
         m.screen=screen.id
         if(d2(screen,q)>16&&!screen.target)move(screen,q,'attackMove')
         else busy.add(screen.id)
       }
     }
     if(gun&&!gun.target&&!tech.proof[branch]){
       if(d2(gun,q)>7**2)move(gun,along(q,home,4),'attackMove')
       else busy.add(gun.id)
     }else if(gun&&!gun.target&&tech.proof[branch]&&s.fieldView.active&&t>=(m.advance||0)){
       // Once a site is proven a Tempest can support the assault while a
       // cheaper crew runs the next operation. Its mark still needs sight.
       move(gun,s.fieldView.target,'attackMove')
       m.advance=t+200
     }
   }
 }
 // Keep the original economic and tactical orders wherever possible.
 // A reserved unit has only one commander for this decision cycle.
 let money=pl.money-reserved
 for(const c of native){
   if(out.length>=12)break
   if(c.cmd==='build'||c.cmd==='train'){
     if(money<D[c.type].cost||out.some(o=>o.cmd===c.cmd&&(c.cmd==='build'?o.type===c.type:o.id===c.id)))continue
     money-=D[c.type].cost
   }
   if(c.ids){
     const ids=c.ids.filter(id=>!busy.has(id))
     if(ids.length)out.push({...c,ids})
   }else out.push(c)
 }
 return out.slice(0,12)
}
