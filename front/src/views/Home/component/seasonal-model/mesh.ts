import { bakeLighting, neutralTone, packGlows, type SceneLight, type SceneMesh, type SceneTone, type SoftShadow } from './lighting'

export type Vec = [number, number, number]
export type Color = Vec
type Point = { p: Vec; n: Vec }

export const TAU = Math.PI * 2
export const add = (a: Vec, b: Vec): Vec => [a[0]+b[0], a[1]+b[1], a[2]+b[2]]
export const sub = (a: Vec, b: Vec): Vec => [a[0]-b[0], a[1]-b[1], a[2]-b[2]]
export const mul = (v: Vec, s: number): Vec => [v[0]*s, v[1]*s, v[2]*s]
export const cross = (a: Vec, b: Vec): Vec => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]
export const unit = (v: Vec): Vec => mul(v, 1 / (Math.hypot(...v) || 1))
export const rot = (v: Vec, a: number): Vec => [v[0]*Math.cos(a)+v[2]*Math.sin(a), v[1], v[2]*Math.cos(a)-v[0]*Math.sin(a)]
export const polar = (radius: number, y: number, a: number): Vec => [radius*Math.cos(a), y, radius*Math.sin(a)]
export const color = (rgb: number): Color => [(rgb >> 16 & 255)/255, (rgb >> 8 & 255)/255, (rgb & 255)/255]
export const blend = (a: Color, b: Color, t: number): Color => add(mul(a, 1-t), mul(b, t))

export function random(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525)+1013904223) >>> 0) / 4294967296)
}

export class Mesh {
  private data: number[] = []
  private lamps: SceneLight[] = []
  private shadows: SoftShadow[] = []
  private control?: Vec
  private emitters: {start:number; end:number; order:number}[] = []

  constructor(private tone: SceneTone = neutralTone) {}

  light(position:Vec, pigment:Color, reach:number, intensity:number, halo=0, order=0) {
    this.lamps.push({position,pigment,reach,intensity,halo,order})
  }

  anchorControl(position:Vec) { this.control=position }

  fairyBulb(position:Vec,pigment:Color,order:number) {
    const start=this.data.length/10
    this.ellipsoid(position,[.016,.024,.016],pigment,1,8,6)
    this.emitters.push({start,end:this.data.length/10,order})
    this.light(position,pigment,.205,.42,.084,order)
  }

  // Project a feathered area shadow onto an upward-facing surface.
  contact(center:Vec, width:number, depth:number, opacity=.4, casterHeight=0) {
    this.shadows.push({
      x:center[0]+.38*casterHeight,y:center[1],z:center[2]-.25*casterHeight,
      width:width+.25*casterHeight,depth:depth+.21*casterHeight,
      opacity:opacity/(1+casterHeight*.65),
    })
  }

  tri(a: Vec, b: Vec, c: Vec, pigment: Color, polish = .08, normals?: [Vec, Vec, Vec], tints?: [Color, Color, Color]) {
    const flat = normals?.[0] ?? unit(cross(sub(b,a),sub(c,a)))
    this.data.push(...a,...flat,...(tints?.[0] ?? pigment),polish,
      ...b,...(normals?.[1] ?? flat),...(tints?.[1] ?? pigment),polish,
      ...c,...(normals?.[2] ?? flat),...(tints?.[2] ?? pigment),polish)
  }

  quad(a: Vec,b: Vec,c: Vec,d: Vec,pigment: Color,polish = .08) {
    this.tri(a,b,c,pigment,polish)
    this.tri(a,c,d,pigment,polish)
  }

  box(center: Vec, dimensions: Vec, pigment: Color, heading = 0, polish = .1) {
    const [x,y,z] = mul(dimensions,.5)
    const p = ([[ -x,-y,z ],[ x,-y,z ],[ x,y,z ],[ -x,y,z ],[ -x,-y,-z ],[ x,-y,-z ],[ x,y,-z ],[ -x,y,-z ]] as Vec[])
      .map(v => add(center,rot(v,heading)))
    const faces = [[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]] as const
    for (const [a,b,c,d] of faces) this.quad(p[a]!,p[b]!,p[c]!,p[d]!,pigment,polish)
  }

  ellipsoid(center: Vec, radii: Vec, pigment: Color, polish = .1, steps = 16, bands = 10,
    orient: (v: Vec) => Vec = v => v, ripple = 0) {
    const at = (a: number,j: number): Point => {
      const t = j* Math.PI / bands
      const n: Vec = [Math.sin(t)*Math.cos(a), Math.cos(t), Math.sin(t)*Math.sin(a)]
      const ribs = 1 + ripple*Math.cos(a*10)
      const p: Vec = [n[0]*radii[0]*ribs,n[1]*radii[1],n[2]*radii[2]*ribs]
      return { p:add(center,orient(p)), n:unit(orient([n[0]/radii[0],n[1]/radii[1],n[2]/radii[2]])) }
    }
    for(let j=0;j<bands;j++) for(let i=0;i<steps;i++) {
      const a=at(i*TAU/steps,j), b=at((i+1)*TAU/steps,j)
      const c=at((i+1)*TAU/steps,j+1), d=at(i*TAU/steps,j+1)
      if (j) this.tri(a.p,b.p,c.p,pigment,polish,[a.n,b.n,c.n])
      if (j!==bands-1) this.tri(a.p,c.p,d.p,pigment,polish,[a.n,c.n,d.n])
    }
  }

  tube(a: Vec, b: Vec, ra: number, rb: number, pigment: Color, steps = 8, polish = .12, capped = true) {
    const axis = unit(sub(b,a))
    const right=unit(cross(Math.abs(axis[1])>.9 ? [1,0,0] : [0,1,0],axis))
    const up=cross(axis,right)
    for (let i=0;i<steps;i++) {
      const t=i*TAU/steps, u=(i+1)*TAU/steps
      const n=add(mul(right,Math.cos(t)),mul(up,Math.sin(t))), m=add(mul(right,Math.cos(u)),mul(up,Math.sin(u)))
      const p=add(a,mul(n,ra)), q=add(a,mul(m,ra)), r=add(b,mul(m,rb)), s=add(b,mul(n,rb))
      const taper = (ra-rb)/(Math.hypot(...sub(b,a)) || 1)
      const v=unit(add(n,mul(axis,taper))), w=unit(add(m,mul(axis,taper)))
      this.tri(p,q,r,pigment,polish,[v,w,w]);this.tri(p,r,s,pigment,polish,[v,w,v])
      if(capped && ra) this.tri(a,q,p,pigment,polish)
      if(capped && rb) this.tri(b,s,r,pigment,polish)
    }
  }

  // Solid raised relief. The outline must be ordered around a star-shaped contour.
  relief(outline: [number,number][], center: Vec, depth: number, pigment: Color, polish=.2) {
    const [cx,cy,cz]=center
    const front: Vec=[cx,cy,cz+depth*.65], back: Vec=[cx,cy,cz-depth*.65]
    for(let i=0;i<outline.length;i++) {
      const [x,y]=outline[i]!, [u,v]=outline[(i+1)%outline.length]!
      const a:Vec=[cx+x,cy+y,cz+depth*.5], b:Vec=[cx+u,cy+v,cz+depth*.5]
      const c:Vec=[cx+u,cy+v,cz-depth*.5], d:Vec=[cx+x,cy+y,cz-depth*.5]
      this.tri(front,a,b,pigment,polish)
      this.tri(back,c,d,pigment,polish)
      this.quad(b,a,d,c,pigment,polish)
    }
  }

  star(p: Vec, radius: number, depth: number, pigment: Color, spikes=5, inset=.43, polish=.65) {
    const points: [number,number][]=Array.from({length:spikes*2},(_,i)=>{
      const t=Math.PI/2+i*Math.PI/spikes, r=radius*(i%2 ? inset:1)
      return [r*Math.cos(t),r*Math.sin(t)]
    })
    this.relief(points,p,depth,pigment,polish)
  }

  finish(): SceneMesh {
    let bottom=Infinity, top=-Infinity, extent=0
    for(let i=0;i<this.data.length;i+=10) {
      bottom=Math.min(bottom,this.data[i+1]!); top=Math.max(top,this.data[i+1]!)
      extent=Math.max(extent,Math.hypot(this.data[i]!,this.data[i+2]!))
    }
    const scale=2.55/Math.max(top-bottom,extent*2), center=(top+bottom)/2
    const data=new Float32Array(this.data)
    const sequence = this.emitters.length ? new Uint8Array(data.length/10*8) : undefined
    bakeLighting(data,this.lamps,this.shadows,sequence)
    if(sequence)for(const {start,end,order} of this.emitters)
      for(let v=start;v<end;v++)sequence[v*8+3]=order
    for(let i=0;i<data.length;i+=10) {
      data[i]=data[i]!*scale
      data[i+1]=(data[i+1]!-center)*scale
      data[i+2]=data[i+2]!*scale
    }
    const control:Vec|undefined=this.control && [this.control[0]*scale,(this.control[1]-center)*scale,this.control[2]*scale]
    return { vertices:data, glows:packGlows(this.lamps,center,scale), tone:this.tone, sequence, control }
  }
}
