import {emberPlates} from './coasts/ember.js'
import {fieldPlates} from './coasts/plates.js'
export {fieldPlates}
import {serviceRoads} from './routes.js'
import {beacons} from './coasts/crown.js'
import {reachChart} from './coasts/reach-chart.js'
import {wetMap,coastGrid,bridgesFor,worldSize} from './world.js'
// Riftline • Static landscape, painted once per distinct map layout.
// Coordinates on the ground are 48 × 32 px per square. Relief rises along -y.
const T=Math.PI*2, cos=Math.cos,sin=Math.sin;
const fields=[
  {soil:[139,90,65],shade:[68,43,39],sun:[206,163,118],dust:'#efc086',road:'#625046',stone:[141,91,68],brush:['#5c422d','#885126','#ab642e','#eab961'],ink:'#352229',metal:'#8f7866'},
  {soil:[91,96,102],shade:[38,44,60],sun:[158,163,165],dust:'#c6d3d5',road:'#464956',stone:[91,93,115],brush:['#4d4858','#8c7958','#c49657','#efb077'],ink:'#181928',metal:'#887f79'},
  {soil:[154,118,64],shade:[69,55,38],sun:[215,188,123],dust:'#f6da94',road:'#695944',stone:[131,99,56],brush:['#414326','#6a7536','#88883d','#dfb458'],ink:'#30251d',metal:'#a48651'}
];
// Individual colour grades carry into the stone, metal, markings and ruins.
for(const [soil,stone,ink,dust,road] of [
 [[77,78,73],[79,82,85],'#1a2028','#e7c392','#514e4d'],
 [[100,123,136],[105,125,144],'#132337','#deeff8','#424758'],
 [[110,67,48],[124,70,49],'#230f13','#ffac74','#684030'],
 [[92,104,116],[97,117,129],'#0f2132','#c5e8fa','#4b5661'],
 [[88,91,70],[78,85,78],'#181f24','#e5c89f','#565045'],
 [[62,73,76],[65,77,85],'#10151f','#d1b581','#3a4247'],
 [[97,91,78],[77,83,87],'#111f29','#f1cf93','#625d53'],
 [[97,103,81],[79,87,87],'#101d26','#ecd19b','#655c4c']
]) fields.push({...fields[1],soil,stone,ink,dust,road,
 shade:soil.map(v=>v*.48),sun:soil.map(v=>v*1.61),brush:['#413729','#554f3e','#867449','#c3af89']})
function rand(seed) {
  let n=(seed|0)^0x2857523;
  return ()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)/4294967296};
}
function canvas(w,h){if(typeof document==='undefined')return new OffscreenCanvas(w,h);const a=document.createElement('canvas');a.width=w;a.height=h;return a;}
function poly(c,p,color){
  c.beginPath(); c.moveTo(p[0][0],p[0][1]);
  for(let k=1;k<p.length;k++)c.lineTo(p[k][0],p[k][1]);
  if(color){c.closePath();c.fillStyle=color;c.fill()}
}
function line(c,pts,color,width=1) {
  poly(c,pts);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function disk(c,x,y,rx,ry,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,T);c.fill();
}
function spot(c,x,y,rx,ry,a,b){
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,a);g.addColorStop(1,b);
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function rgb(a,v){return 'rgb('+((a[0]*v)|0)+','+((a[1]*v)|0)+','+((a[2]*v)|0)+')'}
function ellipse(c,x,y,w,h,color,width=1,start=0,end=T) {
  c.beginPath();c.ellipse(x,y,w,h,0,start,end);c.lineWidth=width;c.strokeStyle=color;c.stroke();
}
// Smooth tiled value field. The projected vertical period is shorter than x.
function fbm(r,w,h,n,amp=1,decay=.58){
  const out=new Float32Array(w*h);
  for(;n>=2;n>>=1,amp*=decay){
    const nx=Math.ceil(w/n),ny=Math.ceil(h/n),grid=new Float32Array(nx*ny);
    for(let i=0;i<grid.length;i++)grid[i]=(r()*2-1)*amp;
    const fade=new Float32Array(n);
    for(let i=0;i<n;i++){const u=i/n;fade[i]=u*u*(3-2*u)}
    for(let y=0;y<h;y++){
      const j=(y/n|0)*nx,l=(j+nx)%grid.length,v=fade[y%n];
      let k=y*w;
      for(let i=0;i<nx;i++){
        const b=(i+1)%nx,lo=grid[j+i]*(1-v)+grid[l+i]*v,hi=grid[j+b]*(1-v)+grid[l+b]*v-lo;
        for(let t=0,z=Math.min(n,w-i*n);t<z;t++)out[k++]+=lo+fade[t]*hi;
      }
    }
  }
  return out;
}
function surface(c,f,r){
  const {width:W,height:H}=c.canvas
  // The basin is sampled at three scales. Different wavelengths for rock,
  // drifting windrows and grit prevent visible repeats across the map.
  const bed=fbm(r,1024,1024,128,1,.65), detail=fbm(r,512,512,64,1,.67);
  const ripple=new Float32Array(4096);
  for(let i=0;i<4096;i++)ripple[i]=Math.sin(i*T/4096);
  const img=c.createImageData(W,H), lut=new Uint32Array(512),pixels=new Uint32Array(img.data.buffer);
  for(let k=0;k<512;k++){
    const a=(k-256)/200,light=a<0?f.shade:f.sun;
    const col=f.soil.map((base,i)=>Math.max(0,Math.min(255,Math.round(base+Math.abs(a)*(light[i]-base)))));
    lut[k]=0xff000000|col[2]<<16|col[1]<<8|col[0];
  }
  let p=0,jitter=(r()*0x7fffffff)|0;
  for(let y=0;y<H;y++){
    const y1=((y*.38|0)&1023)*1024, y2=(y*1.389&511)*512, y3=((y>>1)&511)*512;
    for(let x=0;x<W;x++){
      const micro=detail[y2+((x+y*0.31)&511)],chips=detail[y3+((x*.4-y*.11)&511)];
      const ix=y1+(((x*.25|0)+(chips*3|0))&1023),n=bed[ix];
      const contour=(n+chips*.16+micro*.029);
      const edge=contour*8-(contour*8|0);
      const shelf=contour<-.62?(edge>-.10?-14:edge<-.93?12:0):0;
      const dune=ripple[(y*399+x*104+n*780+chips*284+micro*32)&4095]*Math.max(0,n+.22);
      const slope=(detail[(y2+((x+y*.31)&511)+1025)&262143]-micro)*47;
      jitter=(Math.imul(jitter,1664525)+1013904223)|0;
      const v=256+n*66+micro*26+chips*31+slope+dune*12+shelf+((jitter>>26)*.74);
      pixels[p++]=lut[v<0?0:v>511?511:v|0];
    }
  }
  c.putImageData(img,0,0);
}
function road(c,r,f,a,b){
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
  if(d<2)return;
  // Cambered, slightly meandering service road with worn shoulders.
  c.save();c.scale(1,2/3);c.translate(a.x*48,a.y*48);c.rotate(Math.atan2(dy,dx));
  const span=d*48,curve=(r()-.5)*Math.min(span*.035,18),points=[];
  for(let i=0;i<=36;i++)points.push([span*i/36,curve*(1-cos(T*i/36))/2+(r()-.5)*2.5]);
  c.lineJoin='round';c.lineCap='round';
  for(const [w,col] of [[74,f.ink+'0a'],[63,f.dust+'18'],[58,f.ink+'2b'],[54,f.road+'99'],[50,f.dust+'15']])line(c,points,col,w);
  for(const [off,w,col] of [[-27,1.7,f.dust+'7c'],[26,1,f.dust+'53'],[-13,7,f.ink+'24'],[13,7,f.ink+'24'],[0,2.4,'#ffd48da1']]){
    c.setLineDash(off===0?[14,12,14,51,14,12]:off*off>360?[60,5,19,12]:[]);
    line(c,points.map(([x,y])=>[x,y+off]),col,w);
  }
  c.setLineDash([]);
  for(let n=0;n<span*.19;n++){
    const x=r()*span,y=curve*(1-cos(T*x/span))/2+(r()-.5)*65;
    c.fillStyle=r()>.5?f.ink+'25':f.dust+'33';
    c.fillRect(x,y,1+r()*11,.5+r()*1.7);
  }
  for(let x=98;x<span-80;x+=132){
    const y=curve*(1-cos(T*x/span))/2;
    if(r()>.28){
      c.fillStyle=f.ink+'54';c.fillRect(x-2,y-24,1,48);
      c.fillStyle=f.dust+'55';c.fillRect(x-1,y-24,1,48)
    }
    if(r()>.44)for(let k=-1;k<=1;k+=2){
      const sx=x-5,sy=y+k*31;
      c.fillStyle=f.ink+'70';c.fillRect(sx,sy,12,4);
      c.fillStyle='#57463d';c.fillRect(sx-1,sy-2,7,4);
      c.fillStyle='#ecc589';c.fillRect(sx-1,sy-2,6,1.5);
    }
  }
  c.restore();
}
function pad(c,r,f,o,isCore){
  c.save();c.translate(o.x*48,o.y*32);c.scale(1,2/3);
  const rad=isCore?90:62;
  spot(c,0,0,rad*1.45,rad*1.45,f.ink+'ac',f.ink+'00');
  const edge=isCore?12:16;
  for(let i=0;i<edge;i++){
    const a=T*i/edge,b=T*(i+1)/edge-.014;
    const pts=[[rad*.55,a],[rad,a],[rad,b],[rad*.55,b]].map(([d,th])=>[cos(th)*d,sin(th)*d]);
    poly(c,pts,r()>.24?'#69615c88':'#4243448e');
    line(c,[pts[0],pts[1]],f.ink+'85',2);
    line(c,[pts[1],pts[2]],f.dust+'80',1);
    if(i%2===0)line(c,[[cos(a+.036)*rad*.9,sin(a+.036)*rad*.9],[cos(b-.036)*rad*.9,sin(b-.036)*rad*.9]],'#e9b25799',3);
    disk(c,cos(a+.09)*rad*.75,sin(a+.09)*rad*.75,1.8,1.8,f.ink+'ad');
  }
  ellipse(c,0,0,rad*.6,rad*.6,f.ink+'9f',2);
  ellipse(c,0,0,rad+.5,rad+.5,f.ink+'6f',2);
  c.restore();
}
function crater(c,r,f,x,y,d){
  c.save();c.translate(x,y);c.scale(1,.67);
  spot(c,0,0,d*1.74,d*1.74,f.ink+'ab',f.ink+'00');
  const rim=[];
  for(let i=0;i<20;i++){
    const a=T*i/20,b=d*(.73+r()*.4);
    rim.push([cos(a)*b,sin(a)*b]);
    line(c,[[cos(a)*b,sin(a)*b],[cos(a)*b*(1+r()*.9),sin(a)*b*(1+r()*.9)]],f.ink+'30',r()*3+.4);
  }
  poly(c,rim,f.ink+'58');
  for(let i=0;i<20;i++){
    const a=rim[i],b=rim[(i+1)%20],k=.68+r()*.18;
    poly(c,[a,b,[b[0]*k,b[1]*k],[a[0]*k,a[1]*k]],a[0]+a[1]<0?f.ink+'6c':f.dust+'3a');
    if(a[0]+a[1]<0)line(c,[a,b],f.dust+'59',1.3);
  }
  spot(c,-d*.11,-d*.13,d*.85,d*.85,f.ink+'d6',f.ink+'00');
  c.restore();
}
function flake(c,r,f,x,y,d){
  const h=d*(.4+r()*.44);
  c.fillStyle=f.ink+'7e';c.fillRect(x-d*.2,y,d*1.1,h*.6);
  poly(c,[[x-d,y],[x-d*.6,y-h*.85],[x+d*.5,y-h],[x+d,y],[x+d*.1,y+h*.33]],rgb(f.stone,.57+r()*.16));
  poly(c,[[x-d,y],[x-d*.6,y-h*.85],[x+d*.5,y-h],[x,y-h*.23]],rgb(f.stone,1.1+r()*.49));
}
// Extruded angular slabs, with discontinuous sediment seams and cloven caps.
function slab(c,r,f,x,y,w,h,lit){
  const n=7+(r()*5|0),base=[],top=[],off=(r()-.5)*w*.4;
  const dx=.63+r()*.24;
  for(let i=0;i<n;i++){
    const a=(i+(r()-.5)*.45)*T/n,l=w*(.78+r()*.29),u=cos(a)*l,v=sin(a)*l*.64;
    base.push([x+u,y+v]);top.push([x+u*dx+off,y+v*dx-h*(.89+r()*.19)]);
  }
  poly(c,base,f.ink);
  const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  for(let i=n-1;i>=0;i--){
    const j=(i+1)%n,A=base[i],B=base[j],P=top[i],Q=top[j];
    if(i>n/2+1&&i<n-1)continue;
    const k=(.66-.32*cos(T*(i+.5)/n)+r()*.12)*lit;
    poly(c,[A,B,Q,P],rgb(f.stone,k*.84));
    poly(c,[A,B,lerp(B,Q,.21),lerp(A,P,.28)],f.ink+'51');
    if(h>9){
      const splits=Math.min(9,2+(h/7|0));
      for(let z=1;z<splits;z++){
        const t=z/splits;const left=lerp(A,P,t+r()*.05),right=lerp(B,Q,t-r()*.06);
        line(c,[left,right],f.ink+(z%3?'68':'9d'),.5+r()*1.7);
        if(z%2)line(c,[[left[0],left[1]-1.1],[right[0],right[1]-1]],f.dust+'3f',.8);
      }
      const fissure=r()*.68+.16,u=lerp(P,Q,fissure);
      poly(c,[u,lerp(P,Q,fissure+.09),lerp(lerp(P,A,.68),lerp(Q,B,.54),fissure*.82)],f.ink+'6c');
    }
    line(c,[A,P],k>.7?f.dust+'5e':f.ink+'75',.9);
  }
  const high=lit*(1.03+r()*.22);
  poly(c,top,rgb(f.stone,high));
  const mid=[x+off,y-h];
  for(let i=0;i<n;i++){
    const a=top[i],b=top[(i+1)%n];
    const scale=1-.16*cos(T*i/n)-.14*sin(T*i/n)+r()*.16;
    poly(c,[a,b,lerp(b,mid,.14+r()*.61),lerp(a,mid,.16+r()*.27)],rgb(f.stone,high*scale));
    line(c,[a,b],a[0]-x+a[1]-y+h<0?f.dust+'bb':f.ink+'85',w>20?1.6:.75);
    if(i%3===1&&w>13)line(c,[a,lerp(a,mid,.5),lerp(b,mid,.65)],f.ink+'72',1.1);
  }
  for(let m=0;m<w*.21;m++){
    const i=r()*n|0,a=lerp(top[i],mid,r()*.65+.2);
    c.fillStyle=m%2?f.ink+'62':f.dust+'85';
    c.fillRect(a[0],a[1],r()*4+.6,r()*1.5+.5);
  }
}
function outcrop(c,r,f,o){
  const x=o.x*48,y=o.y*32,w=o.r*48;
  spot(c,x,y,w*1.55,w*.96,f.ink+'da',f.ink+'00');
  const shade=[];
  for(let i=0;i<22;i++){
    const a=T*i/22,k=w*(.9+r()*.22);
    shade.push([x+cos(a)*k*1.16+w*.35,y+sin(a)*k*.69+w*.18])
  }
  poly(c,shade,'#180f2266');
  const chunks=[];
  for(let i=0;i<w*.19;i++){
    const a=T*r(),d=w*(.72+r()*.55);
    chunks.push([x+cos(a)*d,y+sin(a)*d*.66,w*(.06+r()*.14),w*(.04+r()*.12),.78+r()*.36]);
  }
  chunks.push([x,y+w*.15,w*.84,w*.53,.8],[x-w*.13,y+w*.05,w*.71,w*.76,1]);
  for(let i=0;i<7;i++){
    const a=T*i/7+r()*.3,k=w*(.58+r()*.18),d=w*(.26+r()*.29);
    chunks.push([x+k*cos(a),y+sin(a)*k*.64,d,w*(.23+r()*.39),.87+r()*.22]);
  }
  chunks.sort((a,b)=>a[1]+a[2]*.32-b[1]-b[2]*.32);
  for(const ch of chunks)slab(c,r,f,...ch);
  for(let i=0;i<w*.95;i++){
    const a=r()*T,d=w*(.98+r()*.57);
    flake(c,r,f,x+cos(a)*d,y+sin(a)*d*.66,1+r()*3.8)
  }
}
function brush(c,r,f,x,y,d) {
  disk(c,x+d*.71,y+2,d*1.19,d*.39,f.ink+'88');
  const a=r()*T;
  for(let j=0;j<9;j++){
    const t=a+j*2.1,m=d*(.48+r()*.64),u=x+m*cos(t),v=y+m*(sin(t)*.55-.9);
    line(c,[[x,y],[u,v]],f.brush[j>6?2:j%2],m*.18+.45);
    if(!(j%2))line(c,[[u,v],[u-m*.24,v-m*.19]],f.brush[3],.75)
  }
}
// Rusted crawler skeletons and abandoned steel ramp sections.
function wreck(c,r,f,x,y,size) {
  c.save();c.translate(x,y);c.scale(size,size*.68);c.rotate(r()*T);
  spot(c,0,0,60,48,f.ink+'e2',f.ink+'00');
  for(let k=0;k<32;k++){
    c.fillStyle=[f.ink+'96',f.metal,'#4a3931','#7d4732'][k&3];
    c.fillRect((r()-.5)*85,(r()-.5)*65,r()*6+1,r()*3+1)
  }
  for(let side=-1;side<=1;side+=2){
    c.save();c.translate(0,side*(11+3*r()));c.rotate((r()-.5)*.32);
    c.fillStyle='#322b2a';c.fillRect(-27,-3,47,8);
    for(let j=0;j<12;j++){c.fillStyle=j%3?f.metal:'#48362d';c.fillRect(-25+j*3.6,-2,2.1,5.1)}
    c.restore();
  }
  c.fillStyle='#392e2b';c.fillRect(-19,-9,38,20);
  c.fillStyle='#6c5040';c.fillRect(-21,-9,30,17);
  c.fillStyle='#b18356';c.fillRect(-22,-10,24,2);
  c.fillStyle='#44342c';c.fillRect(-17,-5,23,11);
  for(let k=0;k<4;k++){c.fillStyle=f.metal;c.fillRect(-15+5*k,-7,2,10)}
  poly(c,[[4,0],[14,-12],[24,-6],[11,10]],'#9e5735');
  line(c,[[14,-11],[22,-6]],'#e8ac69',1.9);
  for(let k=0;k<4;k++)disk(c,-15+r()*30,-10+r()*20,6,4,'#170f175c');
  c.restore();
}
function tracks(c,r,f,x,y){
  c.save();c.translate(x,y);c.scale(1,.667);c.rotate(T*r());
  const bend=(r()-.5)*140;
  for(const dx of [-8,8]){
    c.beginPath();c.moveTo(dx,-100);c.bezierCurveTo(dx+18,-26,dx+4,80,dx+bend,136);
    c.strokeStyle=f.ink+'1d';c.lineWidth=5;c.stroke();
    c.strokeStyle=f.ink+'36';c.lineWidth=4.4;c.setLineDash([1.7,3.2]);c.stroke();c.setLineDash([]);
  }
  c.restore();
}
function fissure(c,r,f,x,y,d){
  let a=T*r(),path=[[x,y]],z=7+r()*9|0;
  for(let i=0;i<z;i++){
    a+=r()-.5;x+=cos(a)*d;y+=sin(a)*d*.67;path.push([x,y]);
    if(r()>.62)line(c,[[x,y],[x+d*cos(a+1.2),y+d*.77*sin(a+1.2)],[x+2*d*cos(a+.95),y+d*1.6*sin(a+.95)]],f.ink+'5c',.9);
  }
  line(c,path.map(([x,y])=>[x+1,y+1]),f.dust+'34',1.8);
  line(c,path,f.ink+'51',r()*1.7+.4);
}
// The prepared material is optional. A continuous land mask is also used
// by the local fallback, so game rules never depend on a successful download.
const lithology=['ochre','basalt','ochre','moss','frost','basalt','frost','moss','basalt','moss','moss']
async function mineral(url,timeout,signal){
  if(signal?.aborted)return null
  const controller=new AbortController()
  const abort=()=>controller.abort()
  signal?.addEventListener('abort',abort,{once:true})
  const cancel=setTimeout(abort,timeout)
  try{
    const response=await fetch(url,{signal:controller.signal})
    if(response.ok){
      const picture=await createImageBitmap(await response.blob())
      if(!controller.signal.aborted)return picture
      picture.close?.()
    }
  }catch{ /* The procedural painter remains fully playable offline. */ }
  finally{clearTimeout(cancel);signal?.removeEventListener('abort',abort)}
  return null
}
// A baked surface is safe only while every physical landmark agrees. Its
// identity omits the match seed and armies, never collision geometry.
export function reachSceneID(plan){
  const layout=JSON.stringify([plan.starts,plan.rocks,plan.ore,plan.entities,bridgesFor(10)],(_,v)=>typeof v==='number'?Math.round(v*1e5):v)
  let h=2166136261
  for(const str of [reachChart,layout])for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619)
  return (h>>>0).toString(16)
}
// Only the exact static layout can bypass the traditional painter.
// Quantise subpixel variations across math libraries before hashing.
export function plateID(plan){
 const json=JSON.stringify(plan,(_,v)=>typeof v==='number'?Math.round(v*1e5):v)
 let a=2166136261,b=5381
 for(let j=0;j<json.length;j++){
  const x=json.charCodeAt(j)
  a=Math.imul(a^x,16777619)
  b=Math.imul(b,33)^x
 }
 return (a>>>0).toString(16)+'-'+(b>>>0).toString(16)
}
export async function terrainMaterial(map,plan,sourceOnly=false,variant='C',signal){
  if(typeof createImageBitmap!=='function')return null
  if(map===10){
    if(!plan||reachSceneID(plan)!=='a8201374')return null
    // One image already contains the geology, fixed service roads, outcrops
    // and pads. Hand the decoded image directly to the scene, with no copy.
    const baked=await mineral('/coasts/reach-a8201374-3179b9ad.webp',5100,signal)
    if(baked?.width===4092&&baked.height===2728)return {baked}
    baked?.close()
    return null
  }
  if(plan&&!sourceOnly){
    const match=fieldPlates[plateID(plan)]
    if(match?.[0]===map){
      // Alternatives are authorized only for the exact registered default.
      const alternate=map===0&&match[1]===emberPlates.C&&(variant==='A'||variant==='B')
      const baked=await mineral('/coasts/'+(alternate?emberPlates[variant]:match[1]),5100,signal)
      const w=map===9?4800:3840
      if(baked?.width===w&&baked.height*3===2*w)return {baked}
      baked?.close?.()
    }
  }
  const [plate,ground,crags]=await Promise.all([
    map>=3?mineral('/coasts/'+map+'.webp',3600,signal):null,
    mineral('/geology/'+lithology[map]+'.webp',2900,signal),
    mineral('/geology/crags.webp',2900,signal)
  ])
  return {plate,ground,crags,close(){for(const img of [plate,ground,crags])img?.close()}}
}
// Feather the ends of one selected photographic material. Overlap patches at
// independently seeded offsets so no edge, mirror line or tile grid survives.
// This pass runs once in the terrain worker, before roads and landmarks.
function mineralSurface(c,source,map){
  const W=c.canvas.width,H=c.canvas.height,n=600
  const tile=canvas(n,n),g=tile.getContext('2d')
  g.drawImage(source,0,0,n,n)
  const mask=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2)
  mask.addColorStop(0,'#fff');mask.addColorStop(.58,'#fff');mask.addColorStop(1,'#fff0')
  g.globalCompositeOperation='destination-in'
  g.fillStyle=mask;g.fillRect(0,0,n,n)
  const r=rand(439+map*979),depth=coastGrid(map),size=Math.sqrt(depth?.length||0)
  const thick=map===10?.27:map===5||map===1?.39:map===0||map===2?.42:.55
  const unit=size?W/size:12,step=Math.round(72/unit)
  c.save();c.scale(1,2/3)
  for(let y=0,row=0;y<H*1.5+300;y+=275,row++){
    for(let x=-(row%2)*166;x<W+300;x+=330){
      const u=x+r()*72-36,v=y+r()*72-36,twist=(r()-.5)*1.7,scale=.95+r()*.34
      if(depth){
        let dry=false
        for(let dy=-3;dy<=3&&!dry;dy++)for(let dx=-3;dx<=3;dx++){
          const ix=Math.floor(u/unit)+dx*step,iy=Math.floor(v/unit)+dy*step
          if(ix>=0&&ix<size&&iy>=0&&iy<size&&depth[ix+iy*size]>0){dry=true;break}
        }
        if(!dry)continue
      }
      c.save();c.translate(u,v);c.rotate(twist);c.scale(scale,scale)
      c.globalAlpha=thick*(.46+.78*r());c.drawImage(tile,-n/2,-n/2);c.restore()
    }
  }
  c.restore()
  tile.width=tile.height=1
}
// Expose the original surf, wet sand and ice shelves where the inland
// texture meets water. Use a low resolution shoreline mask and one
// reusable stamp rather than allocating a second battlefield bitmap.
function strand(c,plate,depth){
  const n=Math.sqrt(depth.length),d=new Uint8Array(depth.length)
  for(let i=0;i<d.length;i++)d[i]=depth[i]>0?7:0
  for(let i=0;i<d.length;i++)if(d[i])d[i]=Math.min(d[i],i%n?d[i-1]+1:7,i>=n?d[i-n]+1:7)
  for(let i=d.length-1;i>=0;i--)if(d[i])d[i]=Math.min(d[i],(i+1)%n?d[i+1]+1:7,i<d.length-n?d[i+n]+1:7)
  const mask=canvas(n,n),m=mask.getContext('2d'),img=m.createImageData(n,n)
  const fall=[0,255,244,200,124,58,14,0]
  for(let i=0;i<d.length;i++){
    let k=d[i]
    if(!k&&(d[i-1]||d[i+1]||d[i-n]||d[i+n]))k=1
    img.data[4*i+3]=fall[k]
  }
  m.putImageData(img,0,0)
  const W=c.canvas.width,H=c.canvas.height,b=n===960?48:32,w=b*W/n,h=b*H/n
  const stamp=canvas(w,h),g=stamp.getContext('2d')
  for(let j=0;j<n;j+=b)for(let i=0;i<n;i+=b){
    let shore=false
    for(let y=j;y<Math.min(n,j+b)&&!shore;y++)for(let x=i;x<Math.min(n,i+b);x++){
      const k=d[y*n+x]
      if(k&&k<7){shore=true;break}
    }
    if(!shore)continue
    const x=i*W/n,y=j*H/n
    g.globalCompositeOperation='copy';g.drawImage(plate,-x,-y,W,H)
    g.globalCompositeOperation='destination-in';g.drawImage(mask,-x,-y,W,H)
    c.drawImage(stamp,x,y)
  }
  mask.width=mask.height=stamp.width=stamp.height=1
}
function ridge(c,sprite,rock,i,map){
  const r=rock.r*48,x=rock.x*48,y=rock.y*32
  const k=map===4||map===6?2:map===0||map===2||map===5?3:i%2
  const w=sprite.width/2,h=sprite.height/2
  const width=r*2.14,height=r*(1.54+(i%3)*.09)
  // Grounded cast and contact shadows. Peak height is visual only.
  spot(c,x+r*.34,y+r*.16,r*1.46,r*.84,'#0a1015f1','#09101700')
  spot(c,x,y+.18*r,r*1.24,r*.65,'#111014ef','#07111100')
  c.drawImage(sprite,k%2*w,(k>>1)*h,w,h,x-width*.5,y-height*.62,width,height)
}
// Even an exhausted deposit occupies its seam until the crystals grow back.
function seam(c,o,r){
  c.save();c.translate(o.x*48,o.y*32)
  spot(c,0,0,43,27,'#101f24e6','#081b1c00')
  disk(c,0,0,22,12,'#0d2727ad')
  for(let i=0;i<32;i++){
    const a=i*2.4,d=12+23*r(),x=cos(a)*d,y=sin(a)*d*.59,w=2+r()*4
    poly(c,[[x-w,y],[x,y-w*.87],[x+w,y-.6],[x+1,y+w*.44]],i%3?'#1a3437':'#335c5e')
    line(c,[[x-w,y],[x,y-w*.87],[x+w,y-.6]],i%4?'#90ab9f90':'#76efe3c2',1)
  }
  c.restore()
}
function landMask(c,grid,margin){
  const {width:W,height:H}=c.canvas
  // Merge runs along each scan line, then issue one clip.
  const n=Math.sqrt(grid.length)
  c.beginPath()
  for(let y=0;y<n;y++){
    for(let x=0;x<n;){
      if(grid[x+n*y]<margin){x++;continue}
      const left=x
      while(x<n&&grid[x+n*y]>=margin)x++
      c.rect(left*W/n,y*H/n,(x-left)*W/n,H/n)
    }
  }
  c.clip()
}
function emergencySea(c,grid){
  const {width:W,height:H}=c.canvas
  const side=Math.sqrt(grid.length),surf=canvas(side,side),g=surf.getContext('2d')
  const img=g.createImageData(side,side)
  for(let i=0;i<grid.length;i++){
    const k=4*i,d=grid[i],v=Math.max(0,1+d*.3),foam=Math.max(0,1+2*d)**2
    if(d>=0)continue
    img.data[k]=12+v*6+foam*75;img.data[k+1]=27+v*23+foam*85
    img.data[k+2]=41+v*28+foam*95;img.data[k+3]=255
  }
  g.putImageData(img,0,0)
  c.drawImage(surf,0,0,W,H)
}
// A fringe of wet stone over the existing waterline. Each cluster sits on
// a land cell facing the sea. Leave the approaches to all crossings clear.
function margin(c,grid,map,f,W,H){
  const side=Math.sqrt(grid.length),r=rand(map*515+301),spans=bridgesFor(map)
  const ice=map===4||map===6
  const stone=ice?{...f,stone:[159,186,200],dust:'#ffffff'}:f
  const chips=[]
  for(let y=2;y<side-2;y++)for(let x=2;x<side-2;x++){
    const i=y*side+x
    if(grid[i]<0||grid[i-1]>0&&grid[i+1]>0&&grid[i-side]>0&&grid[i+side]>0)continue
    if(r()>.37)continue
    const u=(x+.5)*W/side,v=(y+.5)*H/side
    if(spans.some(b=>Math.hypot(b.x*48-u,b.y*48-v*1.5)<b.length*24+32))continue
    const dx=grid[i-1]-grid[i+1],dy=grid[i-side]-grid[i+side]
    const theta=Math.atan2(dy,dx),nx=cos(theta),ny=sin(theta)
    const w=5+r()**3*16
    spot(c,u+nx*6,v+ny*4+3,w*1.7,w*1.1,'#0f191fa6','#0b111800')
    for(let j=0;j<4;j++){
      const a=(r()-.5)*w*2,b=(r()-.3)*w
      chips.push([u+a*ny-b*nx,v-(a*nx+b*ny)*.67,(j===0?.68:.18)*w+r()*2])
    }
    if(ice&&r()<.25){
      const x=u+nx*30,y=v+ny*20
      for(let j=0;j<4;j++)flake(c,r,stone,x+r()*24,y+r()*15,1+r()*5)
    }
  }
  chips.sort((a,b)=>a[1]-b[1])
  for(const [x,y,w] of chips){
    flake(c,r,stone,x,y,w)
    if(w>5){
      flake(c,r,stone,x-2,y-1,w*.72)
      line(c,[[x-w,y],[x-w*.5,y-w*.48],[x+w*.26,y-w*.67]],stone.dust+'9a',.86)
    }
  }
}
function abutments(c,spans){
  for(const b of spans){
    c.save();c.translate(b.x*48,b.y*32);c.scale(1,2/3);c.rotate(b.a)
    const w=b.width*24,l=b.length*24
    for(let i=0;i<2;i++){
      c.rotate(Math.PI)
      const foot=c.createLinearGradient(l,0,l+50,0)
      foot.addColorStop(0,'#11181bdd');foot.addColorStop(1,'#1a212300')
      c.fillStyle=foot;c.fillRect(l-12,-w,w*.67,w*2)
      for(const k of [-1,1]){
        for(let j=0;j<4;j++){
          const x=l-1+j*11,y=k*(w-18)
          const points=[[x,y],[x+3,y+k*8],[x+10,y+k*8],[x+7,y]]
          poly(c,points,j%2?'#ebaa4ec0':'#1c1d20')
        }
      }
      for(let j=0;j<3;j++){
        const x=l+4+j*5
        line(c,[[x,-w+20],[x,w-20]],'#15191d',2)
        line(c,[[x+1,-w+20],[x+1,w-20]],'#bec7c767',1)
      }
    }
    c.restore()
  }
}
function cinders(c){
  const {width:W,height:H}=c.canvas
  const r=rand(1536)
  for(let i=0;i<86;i++){
    let x=r()*W,y=r()*H,theta=r()*T
    for(let j=0;j<14;j++){
      const u=x+cos(theta)*11,v=y+sin(theta)*7
      const d=8+r()**2*18
      spot(c,x,y,d,d*.65,'#e9551584','#ee430000')
      line(c,[[x,y],[u,v]],'#2c1411bd',3+r()*3)
      line(c,[[x,y],[u,v]],r()>.31?'#ff85387d':'#ffba5aa8',.85+r())
      x=u;y=v;theta+=(r()-.5)*1.51
    }
  }
}
// The navigation towers are part of the land painting, so only their moving
// light needs a draw call during play. They stand over existing rock masks.
function lighthouse(c,spotlight){
  const {x,y}=spotlight
  c.save();c.translate(x,y)
  poly(c,[[-19,57],[4,62],[97,89],[118,84],[43,61]],'#0b111b88')
  for(const [h,rad,col] of [[64,27,'#121a20'],[59,26,'#51504b'],[58,23,'#908577'],[57,22,'#353939'],[55,19,'#756a59']]){
    disk(c,0,h,rad,rad*.4,col)
  }
  const stone=c.createLinearGradient(-15,0,13,0)
  for(const [t,col] of [[0,'#5f6464'],[.2,'#d9d4b5'],[.45,'#b9aca0'],[.56,'#817971'],[.8,'#363d42'],[1,'#27333b']])stone.addColorStop(t,col)
  poly(c,[[-15,55],[-9,12],[9,12],[15,55],[9,59],[-6,59]],stone)
  for(let i=0;i<4;i++){
    const v=17+i*10,w=9+i*1.4
    line(c,[[-w,v],[-3,v+2],[w,v]],i===1?'#9b4628ca':'#1b28286e',i===1?8:1)
  }
  for(const h of [33,45]){
    c.fillStyle='#111718';c.fillRect(-5,h,3,5)
    c.fillStyle='#ccb388';c.fillRect(-4.5,h,1,4)
  }
  for(const [h,rad,col] of [[12,15,'#0b1519'],[9,17,'#343d43'],[8,17,'#a58e6a'],[7,16,'#4f4640'],[7,11,'#141a1e']]){
    disk(c,0,h,rad,rad*.38,col)
  }
  for(let i=0;i<12;i++){
    const a=i*T/12,u=cos(a)*16,v=sin(a)*6.3
    line(c,[[u,v-1],[u,v+7]],'#222629',1.5)
  }
  ellipse(c,0,-1,16.5,6.4,'#201f1f',1.45)
  ellipse(c,0,-1.6,16.5,6.4,'#e3c795',.65)
  c.fillStyle='#293738';c.fillRect(-9,-8,18,15)
  c.fillStyle='#fea751';c.fillRect(-8,-5,16,10)
  for(const u of [-6,-3,3,6]){
    c.fillStyle='#543720';c.fillRect(u,-6,1.6,12)
  }
  disk(c,0,-7,13,4.7,'#101d24')
  poly(c,[[-13,-8],[0,-18],[13,-8],[4,-4],[-5,-5]],'#783b2a')
  poly(c,[[-13,-8],[0,-18],[-4,-6]],'#cf8450')
  poly(c,[[0,-18],[13,-8],[5,-5]],'#381f1e')
  line(c,[[0,-17],[0,-27]],'#172226',1.75)
  disk(c,0,-25,1.8,1.8,'#f87a47')
  c.restore()
}
export function makeTerrain(s,material=null){
  const W=worldSize(s.map)*48,H=worldSize(s.map)*32
  // Keeping this under 16 megapixels on The Long Reach avoids a 338 MiB
  // allocation. Only the static background changes scale.
  // Main-thread recovery shares the canvas budget with the live scene.
  // Keep the full geometry but cap the scratch paint at 1920 × 1280.
  // WebKit can reset every canvas during a full-size unbaked coast
  // render, before the worker can report failure. Use the same compact
  // painter in that worker. Registered plates still bypass this path.
  const reach=s.map===10,wet=wetMap(s.map),ua=globalThis.navigator?.userAgent||''
  const appleCoast=wet&&/AppleWebKit/.test(ua)&&!/Chrom/.test(ua)
  const compact=!reach&&(appleCoast||typeof window!=='undefined'&&typeof document!=='undefined')
  const fallback=compact||reach&&!material?.plate,scale=compact?1920/W:fallback?.25:reach?5/12:1
  const world=canvas(W*scale,H*scale),c=world.getContext('2d',{alpha:false}),f=fields[s.map]||fields[0],r=rand(20261+199*s.map)
  if(material?.plate)c.drawImage(material.plate,0,0,world.width,world.height)
  else if(reach){
    // A missing plate still produces a navigable map. Avoid allocating a
    // second world-sized buffer for procedural noise on smaller devices.
    const relief=canvas(1920,1280),small=relief.getContext('2d',{alpha:false})
    surface(small,f,r);emergencySea(small,coastGrid(s.map))
    c.drawImage(relief,0,0,world.width,world.height)
    relief.width=relief.height=1
  }else{
    surface(c,f,r)
    if(wet)emergencySea(c,coastGrid(s.map))
  }
  c.save()
  if(wet&&!fallback)landMask(c,coastGrid(s.map),.1)
  if(material?.ground&&!compact){
    mineralSurface(c,material.ground,s.map)
    if(wet&&material.plate)strand(c,material.plate,coastGrid(s.map))
  }
  if(scale!==1)c.scale(scale,scale)
  if(s.map>=3)c.globalAlpha=.85
  const hubs=s.entities.filter(e=>e.type==='spire'),starts=s.starts||s.entities.filter(e=>e.type==='core');
  for(let i=0;i<(fallback?0:reach?430:145);i++)fissure(c,r,f,r()*W,r()*H,2+r()*7);
  for(const [a,b] of serviceRoads(s,bridgesFor(s.map),coastGrid(s.map)))road(c,r,f,a,b)
  for(let i=0;i<(fallback?0:reach?310:102);i++)tracks(c,r,f,W*r(),H*r());
  for(const b of starts)pad(c,r,f,b,true);
  for(const b of hubs)pad(c,r,f,b,false);
  for(let i=0;i<(fallback?0:reach?405:155);i++){
    const x=W*r(),y=H*r();
    if(starts.some(a=>Math.hypot(x-a.x*48,y-a.y*32)<145))continue;
    c.save();c.globalAlpha=.42
    crater(c,r,f,x,y,6+Math.pow(r(),2)*29);
    if(i%6===0){c.globalAlpha=.27;wreck(c,r,f,x+56,y+7,.55+r()*.38)}
    c.restore()
  }
  for(let n=0;n<(fallback?0:reach?1720:680);n++){
    const x=W*r(),y=H*r(),k=r();
    for(let j=0;j<4+r()*7;j++){
      const u=x+(r()-.5)*97,v=y+(r()-.5)*61;
      if(k<.22)brush(c,r,f,u,v,2+r()*6);
      else flake(c,r,f,u,v,.7+r()**3*4)
    }
  }
  c.restore()
  if(scale!==1)c.scale(scale,scale)
  if(wet){
    if(!fallback)margin(c,coastGrid(s.map),s.map,f,W,H)
    abutments(c,bridgesFor(s.map))
  }else if(s.map===5)cinders(c)
  // Cache hand-sized outcrops. Sand deposits, pebbles and directional
  // shadows around each one follow the same art direction at every zoom.
  for(const o of s.ore||[])seam(c,o,r)
  const rockAtlas=[];
  for(const [idx,rock] of s.rocks.slice().sort((a,b)=>a.y-b.y).entries()){
    if(material?.crags){ridge(c,material.crags,rock,idx,s.map);continue}
    const slot=(rock.r>1.78?6:0)+(idx%6);
    const radius=slot<6?68:111,bs=radius*4;
    if(!rockAtlas[slot]){
      const rockTile=canvas(bs,bs);
      outcrop(rockTile.getContext('2d'),rand(22671+slot*889+s.map*2349),f,{x:bs/96,y:bs/64,r:radius/48});
      rockAtlas[slot]=rockTile;
    }
    const extent=rock.r*96;
    c.drawImage(rockAtlas[slot],rock.x*48-extent,rock.y*32-extent,extent*2,extent*2);
  }
  if(s.map===9)for(const light of beacons)lighthouse(c,light)
  // Match the cold slate of the storm sequences and the copper caldera.
  // Grade the landscape alone so command colours stay true on every map.
  if(s.map>=3){
    const grade=c.createLinearGradient(0,0,W*.3,H)
    const ice=s.map===4||s.map===6
    if(s.map===5){
      grade.addColorStop(0,'#200d1e25');grade.addColorStop(.6,'#250d1309');grade.addColorStop(1,'#3c17252d')
    }else{
      grade.addColorStop(0,ice?'#10283d15':'#061a2620')
      grade.addColorStop(.52,ice?'#1e495a0d':'#04182418')
      grade.addColorStop(1,ice?'#18365420':'#0a17251e')
    }
    c.fillStyle=grade;c.fillRect(0,0,W,H)
  }
  // One grain pass across the painted structures and tracks.
  const grain=canvas(256,256),g=grain.getContext('2d'),im=g.createImageData(256,256);
  for(let i=0;i<im.data.length;i+=4){
    im.data[i]=im.data[i+1]=im.data[i+2]=r()<.55?0:255;
    im.data[i+3]=r()*(material?.ground?8:s.map>=3?12:20)|0;
  }
  if(scale!==1)c.resetTransform()
  // WebKit can invalidate a temporary canvas under GPU pressure. The
  // ground, roads and landmarks are complete even without the grain pass.
  g.putImageData(im,0,0)
  let pattern
  try{pattern=c.createPattern(grain,'repeat')}
  catch(error){if(error.name!=='InvalidStateError')throw error}
  if(pattern){c.fillStyle=pattern;c.fillRect(0,0,world.width,world.height)}
  return world;
}
const nodes=[];
function crystalSprite(seed,gold){
  const ink=(ice,amber)=>gold?amber:ice
  const sprite=canvas(106,100),c=sprite.getContext('2d'),r=rand(644+seed*99);
  c.translate(53,64);
  spot(c,0,0,51,34,ink('#0de4c795','#ff9b138c'),ink('#19e7a900','#ffa32200'));
  spot(c,4,0,37,21,'#17162b','#13233200');
  disk(c,3,0,19,8,'#1b3639ca');
  for(let j=0;j<32;j++){
    const a=r()*T,l=14+r()*15,d=.8+r()*3,x=l*cos(a),y=l*sin(a)*.58;
    poly(c,[[x-d,y],[x,y-d*1.5],[x+d,y],[x,y+d*.5]],j%2?ink('#195956','#94501e'):ink('#116f74','#995823'));
    line(c,[[x-d,y],[x,y-d*1.5]],j%3?ink('#6ecbbe','#ffd486'):ink('#1d7872','#bd6f1c'),1);
  }
  const group=[];
  for(let j=0;j<12;j++){
    const a=r()*T,l=j<10?r()*10+6:r()*7;
    const x=l*cos(a),y=l*sin(a)*.52;
    group.push([x,y,x*.34+(r()-.5)*8,(1-l/25)*(31+r()*14),2.6+r()*3]);
  }
  group.sort((a,b)=>a[1]-b[1]);
  for(const [x,y,u,h,d]of group){
    c.save();c.translate(x,y);c.rotate(Math.atan2(u,h));
    const a=[0,-h],b=[-d,-h*.66],e=[d*.82,-h*.75],k=[d*.13,-h*.55],m=[-d*.06,1];
    poly(c,[a,b,[-d*.66,0],m,[d*.71,0],e],ink('#033a48','#703708'));
    poly(c,[a,b,k],ink('#baffef','#fffadc'));
    poly(c,[a,k,e],ink('#4dffe6','#ffe274'));
    poly(c,[b,k,m,[-d*.63,0]],ink('#20c8aa','#f9ab2d'));
    poly(c,[k,m,[d*.72,0],e],h>16?ink('#109397','#d68a23'):ink('#17606f','#994210'));
    poly(c,[k,e,[d*.48,-h*.41]],ink('#25e0cf','#ffbc42'));
    line(c,[a,b,[-d*.63,-h*.18]],ink('#dffff9','#fffceb'),.85);
    line(c,[b,k,m],ink('#8fffe8','#ffed9d'),.9);
    line(c,[[d*.73,0],e,a],ink('#075760','#8e450f'),.7);
    line(c,[[0,1],[-d*.64,-2]],'#0e3b3b',1.1);
    c.restore();
  }
  spot(c,-2,-18,25,24,ink('#70ffe94d','#ffcb4b61'),ink('#40ffff00','#ffe18a00'));
  return sprite;
}
export function drawOre(ctx,o,t=0){
  if(!(o.amount>0))return;
  const j=(Math.abs(o.x*117+o.y*29)|0)%12;
  const key=j+(o.rich?12:0),sprite=nodes[key]||(nodes[key]=crystalSprite(j,o.rich));
  const ratio=Math.min(1,o.amount/(o.max||2400)),scale=.32+.68*Math.sqrt(ratio);
  ctx.drawImage(sprite,-53*scale,-64*scale,106*scale,100*scale);
  const k=(t*.46+j*1.318+o.y*.11)%1;
  if(k<.2){
    const d=sin(k*Math.PI*5)*scale,x=-7+j%5*3,y=-scale*(16+j%3*4);
    ctx.fillStyle='#e4ffff';ctx.fillRect(x-4*d,y-.6,8*d,1.2);ctx.fillRect(x-.5,y-5*d,1,10*d);
  }
}
