import type { Color, Vec } from './mesh'

export interface SceneLight {
  position: Vec
  pigment: Color
  reach: number
  intensity: number
  halo: number
  order: number
}
export interface SoftShadow {
  x: number
  z: number
  y: number
  width: number
  depth: number
  opacity: number
}
export interface SceneTone {
  key: Color
  fill: Color
}
export interface SceneMesh {
  vertices: Float32Array
  glows: Float32Array
  tone: SceneTone
  sequence?: Uint8Array
  control?: Vec
  packed?: ArrayBuffer
  indices?: Uint16Array
}

export const neutralTone: SceneTone = { key:[1,.91,.79], fill:[.47,.64,.78] }
const bandHeight = .24

// The materials, fixture lights and their receivers rotate together. Bake the
// light transport at model creation so rotation has no shadow-map/light loops.
export function bakeLighting(vertices: Float32Array, lamps: SceneLight[], shadows: SoftShadow[], receivers?:Uint8Array) {
  if (!lamps.length && !shadows.length) return
  const bands = new Map<number,SceneLight[]>()
  for (const lamp of lamps) {
    for(let y=Math.floor((lamp.position[1]-lamp.reach)/bandHeight);
      y<=Math.floor((lamp.position[1]+lamp.reach)/bandHeight);y++) {
      const strip=bands.get(y)
      if(strip) strip.push(lamp)
      else bands.set(y,[lamp])
    }
  }
  const shadowBands=new Map<number,SoftShadow[]>()
  for(const shadow of shadows){
    for(let band=Math.floor((shadow.y-.008)/bandHeight);band<=Math.floor((shadow.y+.10)/bandHeight);band++){
      const strip=shadowBands.get(band)
      if(strip)strip.push(shadow)
      else shadowBands.set(band,[shadow])
    }
  }
  const noLights:SceneLight[]=[], noShadows:SoftShadow[]=[]
  for(let i=0;i<vertices.length;i+=10){
    const x=vertices[i]!,y=vertices[i+1]!,z=vertices[i+2]!
    const nx=vertices[i+3]!,ny=vertices[i+4]!,nz=vertices[i+5]!
    const band=Math.floor(y/bandHeight)
    let shadow=1, r=0, g=0, b=0, steadyR=0, steadyG=0, steadyB=0
    let order1=0,order2=0,energy1=0,energy2=0
    if(ny>=.14)for(const s of shadowBands.get(band)??noShadows){
      const dy=y-s.y
      if(dy<-.008 || dy>.10) continue
      const dx=(x-s.x)/s.width,dz=(z-s.z)/s.depth, distance=dx*dx+dz*dz
      if(distance>=1) continue
      const edge=1-distance
      shadow *= 1-s.opacity*edge*edge*(1-Math.max(0,dy)*8)
    }
    for(const l of bands.get(band) ?? noLights){
      const dx=l.position[0]-x,dy=l.position[1]-y,dz=l.position[2]-z
      if(Math.abs(dx)>l.reach || Math.abs(dz)>l.reach) continue
      const sq=dx*dx+dy*dy+dz*dz, cutoff=l.reach*l.reach
      if(sq>=cutoff) continue
      const face=Math.max(0,(nx*dx+ny*dy+nz*dz)/Math.sqrt(Math.max(sq,.00001)))
      const edge=1-sq/cutoff
      const energy=l.intensity*edge*edge*(.18+.82*face)/(1+sq*26)
      if(receivers && l.order){
        if(energy>energy1){order2=order1;energy2=energy1;order1=l.order;energy1=energy}
        else if(energy>energy2){order2=l.order;energy2=energy}
      }
      const lr=l.pigment[0]*energy, lg=l.pigment[1]*energy, lb=l.pigment[2]*energy
      if(receivers && !l.order){steadyR+=lr;steadyG+=lg;steadyB+=lb}
      r+=lr;g+=lg;b+=lb
    }
    const red=vertices[i+6]!,green=vertices[i+7]!,blue=vertices[i+8]!
    if(receivers){
      // Bake the selective-light baseline and fully lit colors together. The
      // fround keeps the same precision as the former Float32 material copy.
      const j=i/10*8
      receivers[j]=Math.round(Math.fround(Math.min(1,red*shadow+steadyR*(.21+red*.79)))*255)
      receivers[j+1]=Math.round(Math.fround(Math.min(1,green*shadow+steadyG*(.21+green*.79)))*255)
      receivers[j+2]=Math.round(Math.fround(Math.min(1,blue*shadow+steadyB*(.21+blue*.79)))*255)
      receivers[j+4]=order1;receivers[j+5]=Math.round(energy1*255)
      receivers[j+6]=order2;receivers[j+7]=Math.round(energy2*255)
    }
    vertices[i+6]=Math.min(1,red*shadow+r*(.21+red*.79))
    vertices[i+7]=Math.min(1,green*shadow+g*(.21+green*.79))
    vertices[i+8]=Math.min(1,blue*shadow+b*(.21+blue*.79))
  }
}

export const GLOW_STRIDE = 10

export function packGlows(lamps:SceneLight[], center:number, scale:number) {
  const points: number[]=[]
  for(const {position:[x,y,z],pigment,halo,intensity,order,reach} of lamps) {
    if(halo<=0) continue
    points.push(x*scale,(y-center)*scale,z*scale,halo*scale,...pigment,Math.min(1,intensity),order,reach*scale)
  }
  return new Float32Array(points)
}
