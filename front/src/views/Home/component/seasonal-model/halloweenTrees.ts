import { add, blend, color, cross, mul, rot, sub, TAU, unit, type Color, type Mesh, type Vec } from './mesh'

type Knot = [x: number, y: number, z: number, radius: number]
const heartwood = color(0xa55d2c)
const barkShade = blend(color(0x292524),color(0x693b2c),.42)
const barkLight = blend(heartwood,color(0xfaf0d4),.28)
const position = ([x,y,z]: Knot): Vec => [x,y,z]
const dot = (a:Vec,b:Vec) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2]

/** Sweep one continuous, fluted branch around its curved centreline. */
function branch(mesh:Mesh, path:Knot[], sides:number, phase:number, broken=false, distant=false) {
  const p=path.map(position)
  const steps=distant ? (sides>=8 ? 2 : 1) : (sides>=10 ? 4 : 2)
  let side:Vec=[0,0,1]
  let previous:{p:Vec;n:Vec;c:Color}[]=[]
  for(let j=0;j<=(p.length-1)*steps;j++){
    const k=Math.min(Math.floor(j/steps),p.length-2), t=j/steps-k
    const start=p[k]!, end=p[k+1]!
    const m0=mul(sub(end,p[Math.max(0,k-1)]!),.40)
    const m1=mul(sub(p[Math.min(p.length-1,k+2)]!,start),.40)
    const t2=t*t,t3=t2*t
    const center=add(add(mul(start,2*t3-3*t2+1),mul(end,3*t2-2*t3)),
      add(mul(m0,t3-2*t2+t),mul(m1,t3-t2)))
    const axis=unit(add(add(mul(start,6*t2-6*t),mul(end,6*t-6*t2)),
      add(mul(m0,3*t2-4*t+1),mul(m1,3*t2-2*t))))
    // Transport the previous ring so a bend cannot flip the bark ridges.
    if(Math.abs(dot(side,axis))>.97) side=Math.abs(axis[1])<.75 ? [0,1,0] : [1,0,0]
    side=unit(sub(side,mul(axis,dot(side,axis))))
    const up=cross(axis,side), radius=path[k]![3]*(1-t)+path[k+1]![3]*t
    const ring=Array.from({length:sides},(_,i)=>{
      const a=i/sides*TAU
      const n=add(mul(side,Math.cos(a)),mul(up,Math.sin(a)))
      const grain=Math.cos(5*a+.62*(k+t)+phase)
      const r=radius*(1+.11*grain+.055*Math.sin(3*a+phase))
      const moon=.12*(1+Math.cos(a+phase))
      return {p:add(center,mul(n,r)),n,c:blend(barkShade,barkLight,.20+moon+.18*grain)}
    })
    if(previous.length) for(let i=0;i<sides;i++){
      const next=(i+1)%sides
      const a=previous[i]!,b=previous[next]!,c=ring[next]!,d=ring[i]!
      mesh.tri(a.p,b.p,c.p,a.c,.19,[a.n,b.n,c.n],[a.c,b.c,c.c])
      mesh.tri(a.p,c.p,d.p,a.c,.19,[a.n,c.n,d.n],[a.c,c.c,d.c])
    }
    if(j===(p.length-1)*steps) for(let i=0;i<sides;i++){
      const a=ring[i]!,b=ring[(i+1)%sides]!
      mesh.tri(center,a.p,b.p,broken?heartwood:a.c,.15,[axis,axis,axis])
    }
    previous=ring
  }
}

function deadTree(mesh:Mesh, base:Vec, heading:number, height:number, width:number, twist:number, distant=false) {
  const world=(p:Vec)=>add(base,rot([p[0]*width,p[1]*height,p[2]*width],heading))
  const limb=(path:Knot[], sides:number, salt:number, broken=false)=>{
    const knots=path.map(([x,y,z,r]):Knot=>[...world([x,y,z]),r*width])
    branch(mesh,knots,distant ? Math.max(4,Math.round(sides*.62)) : sides,twist+salt,broken,distant)
  }
  const bole:Knot[]=[
    [0,-.008,0,.145],[-.055,.25,.035,.102],[.047,.57,-.012,.084],
    [.11,.93,.050,.068],[-.056,1.24,.083,.057],
    [.068,1.54,.003,.047],[.18,1.78,-.069,.035],[.15,2.00,.028,.022],
    [.27,2.17,.054,.013],[.33,2.34,-.018,.002],
  ]
  bole.forEach((k,i)=>{k[0]+=.055*Math.sin(twist+i*.84)*Math.min(i,1); k[2]+=.046*Math.sin(i*.73+twist)*Math.min(i,1)})
  limb(bole,16,0)
  for(let i=0;i<7;i++){
    const a=i*TAU/7+twist, length=.20+.065*(1+Math.sin(2*a))
    const root=(r:number,y:number,d:number,s:number):Knot=>[r*Math.cos(a+d),y,r*Math.sin(a+d),s]
    limb([root(.035,.17,0,.073),root(.105,.065,.06,.052),root(length*.72,.018,-.13,.032),root(length,.007,-.27,.004)],8,a)
  }
  // Fork at different heights and depths; some boughs sweep down before their tips turn up.
  const forks=[
    {index:2,dir:.07,run:.68,lift:.44,dip:-.11},
    {index:3,dir:2.60,run:.53,lift:.67,dip:.08},
    {index:4,dir:-.56,run:.64,lift:.59,dip:-.08},
    {index:5,dir:3.42,run:.46,lift:.50,dip:.04},
    {index:6,dir:.64,run:.42,lift:.43,dip:.01},
    {index:7,dir:2.82,run:.27,lift:.37,dip:.05},
  ]
  for(const [i,f] of forks.entries()){
    const origin=position(bole[f.index]!), a=f.dir+.29*Math.sin(i+twist)
    const at=(distance:number,y:number,bend:number,r:number):Knot=>[
      origin[0]+distance*Math.cos(a+bend),origin[1]+y,origin[2]+distance*Math.sin(a+bend),r,
    ]
    const bend=.26*Math.cos(i*1.71+twist), run=f.run*(.91+.12*Math.sin(i+twist))
    const radius= .058-i*.006
    const arm=[at(0,0,0,radius),at(run*.27,.14,.12,radius*.82),at(run*.57,.22+f.dip,bend,radius*.61),
      at(run*.76,f.lift*.65,-.10,radius*.37),at(run*.94,f.lift*.72,.05,radius*.17),
      at(run,f.lift,-.08,.0025)]
    limb(arm,10,i)
    for (const j of [1,2,3]) {
      const joint=position(arm[j]!), length=run*(.73-j*.10), sign=(i+j)%2 ? 1 : -1
      const direction=a+sign*(.65+.27*j), lift=.13+.20*length
      const twig=(d:number,y:number,turn:number,r:number):Knot=>[
        joint[0]+d*Math.cos(direction+turn),joint[1]+y,joint[2]+d*Math.sin(direction+turn),r,
      ]
      const child=[twig(0,0,0,radius*(.55-j*.068)),twig(length*.43,lift*.50,sign*.23,.016),
        twig(length*.78,lift*.57,sign*.06,.010),twig(length,lift*1.22,-sign*.38,.0023)]
      limb(child,7,i+j)
      const tip=position(child[1]!),step=rot([length*.46,lift*.77,0],-direction+sign*1.05)
      const mid=add(tip,mul(step,.63)), end=add(tip,step)
      limb([[...tip,.011],[mid[0],mid[1]-.024,mid[2],.006],[...end,.0018]],5,i-j)
    }
  }
  // Split snag exposes lighter heartwood among the living-width bark ridges.
  const joint=position(bole[3]!)
  limb([[...joint,.047],[joint[0]-.07,joint[1]+.08,joint[2]+.13,.036],
    [joint[0]-.096,joint[1]+.14,joint[2]+.17,.026]],9,4,true)
  mesh.contact([base[0],base[1],base[2]],.25*width,.20*width,.52)
}

export function addHalloweenTrees(mesh:Mesh) {
  // A horseshoe around the clearing. Trunks are staggered in depth, with
  // evenly spaced silhouettes from the scene's opening camera.
  deadTree(mesh,[-1.94,-1.13,.68],Math.PI+.40,1.03,.89,.52)
  deadTree(mesh,[-1.83,-1.13,-1.25],2.61,.84,.54,1.39,true)
  deadTree(mesh,[-1.31,-1.13,-1.82],1.79,.99,.56,5.80,true)
  deadTree(mesh,[-.66,-1.13,-2.22],.22,.89,.57,3.22)
  deadTree(mesh,[.11,-1.13,-2.22],.81,1.02,.52,4.70,true)
  deadTree(mesh,[.87,-1.13,-2.05],-.76,.87,.53,4.16,true)
  deadTree(mesh,[2.06,-1.13,-.36],-.32,1.00,.89,2.15)
}
