// Daylight on bare metal has a broader response than the dyed undercoat.
// Desaturate the highlights separately so a bright edge never turns into
// luminous faction paint. Use the decode passes the two atlases already
// perform. There is no framebuffer sampling or per-frame colour cache.
export function enamel60(p,j,r,g,b){
 const y=.25*r+.64*g+.11*b
 const knee=Math.max(0,y-156)
 // Soft blue skylight reaches recesses where direct light cannot.
 // Preserve the contrasting hue of the owner band at command zoom.
 const bounce=Math.max(0,1-y/115)
 const k=.797-.0033*knee
 const value=1+y*.997-.261*knee+7*bounce*bounce
 const shade=value-k*y
 p[j]=shade+k*r+y*.016
 p[j+1]=shade+k*g+1
 p[j+2]=shade+k*b+4-y*.044+1.7*bounce
}
// Keep factory and unit markings distinct at command scale. The small ETA,
// selection and health markers continue to use the full team palette.
const paint={'#3eddd5':'#50b9b5','#ff774a':'#e37850','#cca0ff':'#bd93da'}
export const pigment60=color=>paint[color]||color
