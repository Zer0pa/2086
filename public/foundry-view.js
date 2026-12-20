// Single-model, on-demand GPU renderer. Mesh descriptions are shared with
// the offline Forge compiler. Sixteen probes see a unit from the upper
// hemisphere. Changing the camera does not invalidate any light sample.
import {buildMesh} from './castings.js'
const tau=2*Math.PI
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const axis=(a,z)=>{
 const c=Math.cos(a),s=Math.sin(a),f=Math.sqrt(1-z*z)
 return [-s,-z*c,c*f, c,-z*s,s*f, 0,f,z]
}
const probes=Array.from({length:16},(_,i)=>axis(2.39996323*i,(i+.5)/16))
export function casting(type){
 const {faces}=buildMesh(type,0)
 const min=[Infinity,Infinity,0],max=[-Infinity,-Infinity,0]
 let count=0
 for(const [,v] of faces){
  count+=v.length-2
  for(const p of v)for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[k]);max[k]=Math.max(max[k],p[k])}
 }
 const center=max.map((v,i)=>(v+min[i])*.5)
 let radius=0
 for(const [,v] of faces)for(const p of v)radius=Math.max(radius,gap(p,center))
 // One exact altitude per vertex. Two flag bits recover the omitted fan
 // diagonals. RGB8 and the flags plus biased material share one word.
 const data=new Float32Array((count+2)*3*8)
 const bytes=new Uint8Array(data.buffer)
 let slot=0
 function put(p,nx,ny,nz,h,c,tag){
  data[slot++]=(p[0]-center[0])/radius
  data[slot++]=(p[1]-center[1])/radius
  data[slot++]=(p[2]-center[2])/radius
  data[slot++]=nx;data[slot++]=ny;data[slot++]=nz
  data[slot++]=h
  const i=slot++*4
  bytes[i]=c>>16;bytes[i+1]=c>>8;bytes[i+2]=c;bytes[i+3]=tag
 }
 function polygon(m,v){
  const color=m===-7?0x18435a:m<0?0xffffff:m
  const mat=m===0x294557?-7:m===0x151b21?1:m===0x9b9487?2:
    [0x949d9d,0x647077,0x8b9192,0x687375,0xc8c4b3].includes(m)?3:m>=0?0:m
  for(let j=2;j<v.length;j++){
   const a=v[0],b=v[j-1],c=v[j]
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
   const ex=c[0]-a[0],ey=c[1]-a[1],ez=c[2]-a[2]
   const x=dy*ez-dz*ey,y=dz*ex-dx*ez,z=dx*ey-dy*ex
   const area=Math.hypot(x,y,z)
   if(area<.000001)continue
   const nx=x/area,ny=y/area,nz=z/area
   const tag=mat+10+(j===v.length-1?0:32)+(j===2?0:64)
   put(a,nx,ny,nz,area/gap(b,c)/radius,color,tag)
   put(b,nx,ny,nz,j===v.length-1?area/gap(c,a)/radius:0,color,tag)
   put(c,nx,ny,nz,j===2?area/gap(a,b)/radius:0,color,tag)
  }
 }
 for(const f of faces)polygon(f[0],f[1])
 const vertices=slot/8
 polygon(-10,[[-24,-24],[24,-24],[24,24],[-24,24]].map(([x,y])=>[center[0]+radius*x,center[1]+radius*y,0]))
 return {data:data.subarray(0,slot),vertices,radius,center,span:max.map((v,i)=>v-min[i])}
}
const depthVS=`#version 300 es
layout(location=0) in vec3 pos;
uniform mat3 basis;
void main(){gl_Position=vec4((basis*pos)*vec3(.95,.95,-.95),1.);}
`
const drawVS=`#version 300 es
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in float altitude;
layout(location=3) in vec4 paint;
uniform mat3 view;
uniform vec2 fit,offset;
out vec3 p,n,col,edge;
flat out int m;
void main(){
 p=pos;n=normal;col=paint.rgb;
 int code=int(round(paint.a*255.));
 m=(code&31)-10;
 edge=vec3(0.);
 edge[gl_VertexID%3]=altitude;
 if((code&32)!=0)edge.y=4.;
 if((code&64)!=0)edge.z=4.;
 gl_Position=vec4((view*pos)*vec3(fit,-.04),1.);gl_Position.xy+=offset;
}
`
const shade=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 p,n,col,edge;
flat in int m;
out vec4 fragment;
uniform mat3 view,dirs[17];
uniform vec3 team,key;
uniform vec2 resolution;
uniform float ground;
uniform sampler2DShadow visibility;
uniform sampler2D grain;
float sat(float x){return clamp(x,0.,1.);}
vec2 noise(vec2 a){return texture(grain,a/256.).rg;}
float signal(vec3 v){
 vec3 q=floor(v),f=fract(v);f=f*f*(3.-2.*f);
 vec2 g=noise(q.xy+vec2(37.,71.)*q.z+f.xy+.5);
 return mix(g.r,g.g,f.z);
}
float solar(vec3 world,vec3 N){
 vec3 d=dirs[16]*(world+.0017*N);
 vec2 uv=d.xy*.475+.5;
 if(max(abs(d.x),abs(d.y))>1.04)return 1.;
 float light=0.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)
   light+=texture(visibility,vec3((uv+vec2(i,j)*.00127)*vec2(.5,1.)+vec2(.5,0.),.5012-d.z*.475));
 return light/9.;
}
float sky(vec3 world,vec3 N){
 float sum=0.,weight=0.;
 for(int i=0;i<16;i++){
  vec3 a=dirs[i]*(world+.007*N);
  vec2 uv=(a.xy*.475+.5+vec2(i%4,i/4))*vec2(.125,.25);
  float w=max(0.,(dirs[i]*N).z+.18);
  float v=max(abs(a.x),abs(a.y))>1.?1.:texture(visibility,vec3(uv,.504-a.z*.475));
  sum+=w*v;weight+=w;
 }
 return mix(.15,1.,sum/max(.9,weight));
}
vec3 film(vec3 a){
 a=max(a,vec3(0.));
 return pow(clamp((a*(2.51*a+.03))/(a*(2.43*a+.59)+.14),0.,1.),vec3(.45455));
}
float line(float v,float w){float g=max(.0003,fwidth(v));return 1.-smoothstep(w,w+g,abs(v));}
void main(){
 vec2 xy=gl_FragCoord.xy/resolution-.5;
 vec3 eye=transpose(view)*vec3(0.,0.,1.);
 vec3 N=dot(eye,n)<0.?-n:n;
 float occ=m==-10&&dot(p.xy,p.xy)>1.1025?1.:sky(p,N),sun=solar(p,N);
 float fog=1.-smoothstep(.28,.82,length(xy));
 float dust=signal(p*42.),fine=signal(p*183.);
 if(m==-10){
  float r=length(p.xy);
  occ=mix(occ,1.,smoothstep(.82,1.05,r));
  float seam=min(abs(fract(p.x*1.5+.5)-.5),abs(fract(p.y*1.5+.5)-.5));
  float pad=1.-smoothstep(.96,.966,r);
  float theta=atan(p.y,p.x);
  float ruler=line(sin(48.*theta),.04)*smoothstep(.94,.945,r)*(1.-smoothstep(.972,.975,r));
  float ring=line(r-.986,.0018)+.32*line(r-.924,.0013)+.68*ruler;
  float spot=exp(-.58*r*r);
  vec3 base=mix(vec3(.025,.048,.063),vec3(.235,.286,.312),spot);
  base*=.62+.24*dust+.14*fine+.2*pad-.34*line(seam,.0015);
  base+=vec3(.16,.19,.19)*ring;
  base*=mix(1.,.18+.82*occ,spot)*mix(1.,.50+.50*sun,spot);
  base+=vec3(.075,.052,.036)*exp(-2.*dot(p.xy-key.xy,p.xy-key.xy));
  fragment=vec4(base*(.69+.31*fog),1.);return;
 }
 bool glass=m==-7,paint=m==-1||m==-6,metal=m==3;
 vec3 base=paint?team:col;
 vec3 H=normalize(eye+key);
 float NV=sat(dot(N,eye)),NL=sat(dot(N,key)),NH=sat(dot(N,H)),VH=sat(dot(eye,H));
 float e=min(min(edge.x,edge.y),edge.z);
 float chip=.0017+.0026*fine+.0011*dust;
 float lip=1.-smoothstep(0.,chip+fwidth(e)*.35,e);
 float abrasion=smoothstep(.38,.82,1.-fine*.68-.32*dust)*lip;
 float streak=signal(p*vec3(105.,105.,9.));
 float grime=sat(.44*(1.-streak)+.47*max(0.,1.-3.5*(p.z-ground))+.43*(1.-occ));
 float rough=glass?.135:m==1?.8:metal?.36:paint?.34:.55;
 rough=clamp(rough+.17*(fine-.46)+.19*(grime-.32),.11,.9);
 base=pow(base,vec3(2.12))*(.76+.34*dust+.19*(fine-.5));
 if(!glass){
  float runoff=signal(vec3(p.xy*91.,p.z*5.));
  float coat=signal(p*8.8)*.6+signal(p*22.)*.24+runoff*.16;
  float wear=smoothstep(.47,.88,coat*.58+grime*.43+fine*.14);
  base*=.92+.16*coat-.31*wear;
  base=mix(base,vec3(.135,.072,.028),.36*grime*wear);
  base*=1.-.24*smoothstep(.66,.93,runoff)*streak;
  base=mix(base,vec3(.30,.28,.25),abrasion*.46);
 }
 vec3 R=reflect(-eye,N);
 float top=smoothstep(.04,.83,R.z);
 float window=pow(sat(dot(R,normalize(vec3(-.4,.82,.45)))),14.);
 float strip=pow(sat(dot(R,normalize(vec3(-.92,-.2,.31)))),25.);
 float bar=pow(sat(1.-abs(R.z-.26)),20.);
 vec3 env=mix(vec3(.105,.071,.042),vec3(.34,.64,.91),top)+
    vec3(1.34,1.72,2.1)*(2.4*window+.5*bar)+vec3(1.7,1.2,.76)*strip;
 float a=rough*rough,k=pow(rough+1.,2.)*.125;
 float D=(a*a)/max(.00007,3.14159*pow(NH*NH*(a*a-1.)+1.,2.));
 float G=.25/max(.02,(NV*(1.-k)+k)*(NL*(1.-k)+k));
 vec3 f0=metal?mix(vec3(.08),base,.55):vec3(glass?.135:.04);
 vec3 F=f0+(1.-f0)*pow(1.-VH,5.);
 vec3 A=vec3(.166,.209,.26)*(.64+.35*N.z)*occ*occ+vec3(.031,.022,.013)*sat(.5-.5*N.z);
 vec3 rgb=base*A+base*vec3(1.32,1.08,.81)*NL*sun;
 rgb+=min(F*D*G,vec3(2.5))*NL*sun*vec3(2.6,2.4,2.2);
 rgb+=env*(f0+(1.-f0)*pow(1.-NV,4.))*(1.-rough*.84)*occ;
 float rim=pow(sat(dot(N,normalize(vec3(-.45,.8,.4)))),3.);
 rgb+=vec3(.105,.24,.37)*rim*(.22+pow(1.-NV,2.))*occ;
 rgb+=vec3(1.,.95,.83)*lip*(.008+.077*sun*NL+.043*rim)*occ;
 if(glass)rgb+=vec3(.002,.047,.084)*(1.-NV)+vec3(.006,.031,.048)*occ;
 if(m==-2)rgb=team*2.6;
 if(m==-3||m==-5)rgb=vec3(3.9,1.47,.29)*(.17+.83*NV)*(1.-.72*lip);
 if(m==-4)rgb=vec3(2.6,.086,.008)*(.2+.8*NV);
 fragment=vec4(film(rgb*1.1),1.);
}
`

// The GPU only works on changes. Rebuild the sky visibility for a new
// casting, and just one tile for a lighting change. The floor receives
// shadows but never enters the shadow atlas.
export function forgeLens(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:false,powerPreference:'low-power'})
 if(!gl)throw Error('WebGL 2 unavailable')
 const g=gl
 function program(vs,fs){
  const p=g.createProgram()
  for(const [t,s] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){
   const h=g.createShader(t)
   g.shaderSource(h,s);g.compileShader(h);g.attachShader(p,h);g.deleteShader(h)
   if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(h))
  }
  g.linkProgram(p)
  if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p))
  return p
 }
 const shadow=program(depthVS,'#version 300 es\nprecision highp float;void main(){}')
 const scene=program(drawVS,shade)
 const location=name=>g.getUniformLocation(scene,name)
 const u=Object.fromEntries(['view','fit','offset','dirs[0]','team','key','resolution','ground','visibility','grain'].map(x=>[x,location(x)]))
 const axisLoc=g.getUniformLocation(shadow,'basis')
 g.enable(g.DEPTH_TEST)
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer())
 for(const [i,size,offset] of [[0,3,0],[1,3,12],[2,1,24],[3,4,28]]){
  g.enableVertexAttribArray(i)
  g.vertexAttribPointer(i,size,i===3?g.UNSIGNED_BYTE:g.FLOAT,i===3,32,offset)
 }
 const texture=(unit,wrap)=>{
  g.activeTexture(g.TEXTURE0+unit)
  g.bindTexture(g.TEXTURE_2D,g.createTexture())
  for(const p of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,p,g.LINEAR)
  for(const p of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,p,wrap)
 }
 texture(0,g.CLAMP_TO_EDGE)
 const vis=g.getParameter(g.TEXTURE_BINDING_2D)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE)
 g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT24,2048,1024,0,g.DEPTH_COMPONENT,g.UNSIGNED_INT,null)
 const frame=g.createFramebuffer()
 g.bindFramebuffer(g.FRAMEBUFFER,frame)
 g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,vis,0)
 g.drawBuffers([g.NONE]);g.readBuffer(g.NONE)
 if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('No depth target')
 texture(1,g.REPEAT)
 let seed=7159
 const noise=new Uint8Array(256*256*2)
 for(let i=0;i<65536;i++)noise[i*2]=(seed=Math.imul(1664525,seed)+1013904223)>>>24
 for(let y=0;y<256;y++)for(let x=0;x<256;x++)noise[(x+y*256)*2+1]=noise[((x+37)%256+((y+71)%256)*256)*2]
 g.texImage2D(g.TEXTURE_2D,0,g.RG8,256,256,0,g.RG,g.UNSIGNED_BYTE,noise)
 let current,shape,light
 return (kind,turn,elev,scale,color,azimuth,offset=[0,0])=>{
  const change=current!==kind
  if(change){
   shape=casting(kind)
   g.bufferData(g.ARRAY_BUFFER,shape.data,g.STATIC_DRAW)
   shape.data=null;current=kind
  }
  if(change||azimuth!==light){
   g.bindFramebuffer(g.FRAMEBUFFER,frame)
   g.useProgram(shadow);g.enable(g.SCISSOR_TEST)
   const dirs=probes.concat([axis(azimuth,.72)])
   for(let i=change?0:16;i<17;i++){
    const size=i===16?1024:256,x=i===16?1024:256*(i%4),y=i===16?0:256*(i>>2)
    g.viewport(x,y,size,size);g.scissor(x,y,size,size);g.clear(g.DEPTH_BUFFER_BIT)
    g.uniformMatrix3fv(axisLoc,false,dirs[i]);g.drawArrays(g.TRIANGLES,0,shape.vertices)
   }
   g.disable(g.SCISSOR_TEST);g.bindFramebuffer(g.FRAMEBUFFER,null)
   g.useProgram(scene)
   g.uniformMatrix3fv(u['dirs[0]'],false,dirs.flat())
   g.uniform3fv(u.key,dirs[16].filter((_,i)=>i%3===2))
   g.uniform1i(u.visibility,0);g.uniform1i(u.grain,1)
   g.uniform1f(u.ground,-shape.center[2]/shape.radius)
   light=azimuth
  }
  const {width:w,height:h}=canvas
  g.viewport(0,0,w,h);g.clearColor(.016,.034,.045,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
  g.uniformMatrix3fv(u.view,false,axis(turn,Math.sin(elev)))
  const s=Math.min(w*.89,h*.96)*scale
  g.uniform2fv(u.offset,offset);g.uniform2f(u.fit,s/w,s/h);g.uniform2f(u.resolution,w,h)
  g.uniform3fv(u.team,[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255))
  g.drawArrays(g.TRIANGLES,0,shape.vertices+6)
  return shape.vertices/3
 }
}
