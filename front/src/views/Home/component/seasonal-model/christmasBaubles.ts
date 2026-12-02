import { TAU, add, blend, color, polar, type Color, type Mesh, type Vec } from './mesh'
import type { SwagObstacle } from './christmasSwags'

const brass=color(0xb68145), gold=color(0xd4a353)
const decorations:readonly Color[]=[
  color(0xa52838),color(0xd0aa68),color(0x4f8680),color(0xdad8c4),
  color(0xba4146),color(0x6f987e),color(0xe2be72),color(0x7599aa),
]
const goldenAngle=2.399963
const distance=(a:Vec,b:Vec)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])

export function addChristmasBaubles(
  mesh:Mesh,
  whorls:readonly Vec[][],
  obstacles:SwagObstacle[],
  crown:(u:number)=>number,
) {
  let added=0
  for(const [level,branches] of whorls.entries()){
    if(!branches.length)continue
    const slots=level<=6?6:level<=11?5:3
    const scale=level/16
    const use=new Set<number>()
    for(let slot=0;slot<slots;slot++){
      const target=(slot*TAU/slots+goldenAngle*level*.61)%TAU
      const radius=(.028+.009*((slot*5+level*3)%7)/6)*(1-scale*.56)
      let best:{center:Vec;branch:Vec;index:number;r:number;cost:number}|undefined
      for(const [index,branch] of branches.entries()){
        const angle=Math.atan2(branch[2],branch[0])
        const angleGap=Math.acos(Math.max(-1,Math.min(1,Math.cos(angle-target))))
        if(angleGap>1.05)continue
        const tip=Math.hypot(branch[0],branch[2])
        for(const [shift,drop,f] of [[0,.064,1],[.095,.088,1],[-.095,.073,1],[.15,.109,.91],[-.14,.046,.86]] as const){
          const r=radius*f
          const y=Math.max(-.99+r,branch[1]-drop*(1-scale*.48))
          const offset=Math.min(.938,Math.max(tip+.013,crown(scale)*.985)+.024)
          const center=polar(offset,y,angle+shift)
          let cost=angleGap*.33 + Math.abs(shift)*.52 + (1-f)*.25 + (use.has(index)?.38:0)
          for(const item of obstacles){
            const limit=item.radius+r+.009
            if(Math.abs(item.center[1]-y)>=limit)continue
            const d=distance(center,item.center)
            if(d<limit)cost+=(1-d/limit)*(item.weight??1)*3.1
          }
          if(!best||cost<best.cost)best={center,branch,index,r,cost}
        }
      }
      if(!best)continue
      const {center,branch,index,r}=best
      use.add(index)
      const pigment=decorations[(slot*3+level*5+added)%decorations.length]!
      const cap=add(center,[0,r*.87,0])
      const tip=add(center,[0,r*1.23,0])
      mesh.ellipsoid(center,[r,r*1.015,r],pigment,added%5===0?.73:.91,level<10?9:8,level<10?6:4)
      mesh.tube(cap,tip,r*.32,r*.27,added%3===0?brass:gold,6,.75,false)
      mesh.tube(tip,branch,.0016,.0012,brass,4,.46,false)
      if(added%5===1 && level<11){
        // One fine, inset brass stripe on occasional lacquered baubles.
        const stripe=blend(pigment,gold,.65)
        for(let i=0;i<10;i++){
          const p=add(center,polar(r*1.006,.084*r,i*TAU/10))
          const q=add(center,polar(r*1.006,.084*r,(i+1)*TAU/10))
          mesh.tube(p,q,.0011,.0011,stripe,3,.73,false)
        }
      }
      obstacles.push({center,radius:r+.016,weight:1.6})
      added++
    }
  }
  return added
}
