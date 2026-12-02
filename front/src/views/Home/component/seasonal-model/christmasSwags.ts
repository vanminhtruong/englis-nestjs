import { TAU, blend, color, polar, type Mesh, type Vec } from './mesh'

export interface SwagObstacle {
  center:Vec
  radius:number
  weight?:number
}

const antiqueGold=color(0xb58448), champagne=color(0xe8c98a), paleGold=color(0xf4dfac)
const layout=[{layer:5,loops:5},{layer:8,loops:4},{layer:11,loops:4},{layer:14,loops:4}]
const samples=22
const curveTension=1.7
const curveEdge=Math.cosh(curveTension)
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
const distance=(a:Vec,b:Vec)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])

function clearance(p:Vec,obstacles:readonly SwagObstacle[]) {
  let penalty=0
  for(const {center:[x,y,z],radius,weight=1} of obstacles){
    const dy=p[1]-y
    if(Math.abs(dy)>=radius)continue
    const dx=p[0]-x,dz=p[2]-z
    const squared=dx*dx+dy*dy+dz*dz
    if(squared<radius*radius)penalty+=(1-squared/(radius*radius))*weight
  }
  return penalty
}

function swagPath(a:Vec,b:Vec,scale:number,crown:(u:number)=>number) {
  const a0=Math.atan2(a[2],a[0]),a1=Math.atan2(b[2],b[0])
  const sweep=(a1-a0+TAU)%TAU
  const r0=Math.hypot(a[0],a[2]),r1=Math.hypot(b[0],b[2])
  const width=Math.sin(sweep/2)*(r0+r1)
  const drop=Math.min(.302,Math.max(.122,width*.68+.026))*scale
  return (t:number):Vec=>{
    // The exact same branch tip terminates one span and begins the next.
    if(t<=0)return a
    if(t>=1)return b
    const sag=(curveEdge-Math.cosh(curveTension*(2*t-1)))/(curveEdge-1)
    const y=lerp(a[1],b[1],t)-drop*sag
    const r=lerp(r0,r1,t)
    const drape=crown(Math.max(0,Math.min(.988,(y+.84)/2.19)))*1.035
    const bulge=Math.max(.025+.030*r,drape-r)*sag**.6
    return polar(Math.min(.967,r+bulge),y,a0+sweep*t)
  }
}

type SwagTier={peaks:Vec[];paths:((t:number)=>Vec)[];score:number;attachments?:Vec[]}

function topStrand(whorl:readonly Vec[], loops:number, obstacles:readonly SwagObstacle[], crown:(u:number)=>number) {
  const median=(values:number[])=> {
    values.sort((a,b)=>a-b)
    const mid=Math.floor(values.length/2)
    return values.length%2 ? values[mid]! : (values[mid-1]!+values[mid]!)/2
  }
  const height=median(whorl.map(point=>point[1]))
  const radius=median(whorl.map(point=>Math.hypot(point[0],point[2])))
  const spacing=TAU/loops
  const front=Math.PI/2-.29
  let best:SwagTier|undefined
  for(const shift of [0,.075,-.075,.15,-.15]){
    const peaks=Array.from({length:loops},(_,i)=>polar(radius,height,front+(i-.5)*spacing+shift))
    const paths=peaks.map((peak,i)=>swagPath(peak,peaks[(i+1)%loops]!,1,crown))
    const attachments=peaks.map(peak=>whorl.reduce((nearest,branch)=>
      distance(peak,branch)<distance(peak,nearest)?branch:nearest))
    let score=Math.abs(shift)*2
    for(let i=0;i<loops;i++){
      score+=distance(peaks[i]!,attachments[i]!)
      for(let sample=1;sample<12;sample++)score+=clearance(paths[i]!(sample/12),obstacles)
    }
    if(!best||score<best.score)best={peaks,paths,score,attachments}
  }
  return best
}

export function addChristmasSwags(mesh:Mesh,whorls:readonly Vec[][],obstacles:readonly SwagObstacle[],crown:(u:number)=>number) {
  const reservations:SwagObstacle[]=[]
  for(const {layer,loops} of layout){
    const whorl=whorls[layer]
    if(!whorl || whorl.length<loops)continue
    const isTop=layer===14
    let best:SwagTier|undefined=isTop ? topStrand(whorl,loops,obstacles,crown) : undefined
    for(let offset=0;!isTop && offset<whorl.length;offset++){
      const peaks=Array.from({length:loops},(_,i)=>whorl[(offset+Math.floor(i*whorl.length/loops))%whorl.length]!)
      for(const factor of [1,.92,1.07]){
        const paths=peaks.map((point,i)=>swagPath(point,peaks[(i+1)%loops]!,factor,crown))
        let score=Math.abs(factor-1)*1.6
        for(const path of paths)for(let s=1;s<12;s++)score+=clearance(path(s/12),obstacles)
        if(!best||score<best.score)best={peaks,paths,score}
      }
    }
    if(!best)continue

    // Single champagne-gold strand per tier, with even bead spacing regardless
    // of how deep or wide the individual U hangs.
    const size=layer<=8 ? 1 : .82
    const beadGap=.0235*size
    const bead=(p:Vec,r:number,highlight:boolean)=>
      mesh.ellipsoid(p,[r,r*.94,r],highlight?paleGold:champagne,.83,5,3)
    for(const [i,peak] of best.peaks.entries()){
      bead(peak,.0098*size,true)
      // Connect the balanced outer loop to the nearest real twig, with the
      // short support sitting back in the foliage.
      const branch=best.attachments?.[i]
      if(branch && distance(branch,peak)>.004)
        mesh.tube([branch[0]*.91,branch[1],branch[2]*.91],peak,.0021*size,.0021*size,antiqueGold,4,.58,false)
    }
    for(const path of best.paths){
      const poly=Array.from({length:samples+1},(_,i)=>path(i/samples))
      for(let i=0;i<=samples;i+=4)reservations.push({center:poly[i]!,radius:.029,weight:2.1})
      const lengths=[0]
      for(let i=1;i<poly.length;i++){
        const p=poly[i-1]!,q=poly[i]!
        lengths.push(lengths[i-1]!+distance(p,q))
        if(i%2===0)mesh.tube(poly[i-2]!,q,.0026*size,.0026*size,antiqueGold,4,.69,false)
      }
      const total=lengths[samples]!,separation=total/Math.max(2,Math.round(total/beadGap))
      for(let n=1,k=1;n*separation<total-separation*.4;n++){
        const offset=n*separation
        while(k<samples&&lengths[k]!<offset)k++
        const f=(offset-lengths[k-1]!)/(lengths[k]!-lengths[k-1]!)
        const p=poly[k-1]!,q=poly[k]!
        bead([lerp(p[0],q[0],f),lerp(p[1],q[1],f),lerp(p[2],q[2],f)],
          (n%5===0?.0093:.0078)*size,n%4===0)
      }
    }
  }
  return reservations
}
