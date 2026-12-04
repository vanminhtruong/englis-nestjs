import { add, blend, color, cross, mul, random, sub, TAU, unit, type Color, type Mesh, type Vec } from './mesh'

// Longitude zero faces the viewer. Latitude runs from the blossom end to the stem.
type UV = [number, number]
type Sample = { p: Vec; n: Vec; tint: Color }
type Cut = [angle: number, upper: number, lower: number][]

const halfPi = Math.PI / 2
const orange = color(0xe86c2d), amber = color(0xffb554), umber = color(0x693b2c)
const flesh = color(0xff9c49), gold = color(0xffd37c)
const candle = color(0xfffbeb), flame = color(0xfbbf24)
const rindShade = blend(orange, umber, .64)
const rindLight = blend(orange, amber, .39)
const bark = blend(umber, color(0x165240), .42)
const cork = blend(umber, gold, .48)
const green = color(0x176e68), olive = blend(green, cork, .56)

const eye: Cut = [
  [.12,.205,.205], [.19,.258,.156], [.31,.356,.135], [.47,.488,.155],
  [.59,.580,.210], [.68,.549,.273], [.74,.511,.353], [.805,.522,.465], [.84,.540,.540],
]
const nose: Cut = [
  [-.143,-.111,-.111], [-.103,-.052,-.132], [-.030,.087,-.105],
  [.007,.130,-.090], [.064,.019,-.102], [.115,-.065,-.124], [.143,-.110,-.110],
]
// Each change in the upper or lower edge becomes a sharp tooth, even on a small canvas.
const smile: Cut = [
  [-.89,-.072,-.072], [-.79,-.170,-.300], [-.65,-.235,-.419], [-.56,-.260,-.478],
  [-.53,-.362,-.499], [-.418,-.386,-.541], [-.405,-.288,-.548], [-.285,-.320,-.580],
  [-.245,-.330,-.471], [-.145,-.341,-.485], [-.133,-.342,-.607], [-.010,-.350,-.618],
  [.035,-.451,-.616], [.135,-.443,-.607], [.147,-.334,-.606], [.293,-.303,-.577],
  [.326,-.293,-.479], [.407,-.273,-.454], [.427,-.264,-.526], [.564,-.230,-.462],
  [.711,-.167,-.351], [.809,-.109,-.235], [.890,-.048,-.048],
]
const cuts: Cut[] = [smile, nose, eye, eye.map(([a, hi, lo]): Cut[number] => [-a, hi, lo]).reverse()]

function ribPhase(a: number, h: number) {
  return 11*a + .46*Math.sin(2*a+.4) + .18*Math.cos(3*a-1.2) + .35*h*Math.sin(a+.3)
}

function surface(a: number, t: number): Vec {
  const h = Math.sin(t), w = Math.max(0, Math.cos(t))
  const phase = ribPhase(a,h)
  const groove = (.5-.5*Math.cos(phase))**3
  const radius = w**.78 * (1.015 + .017*Math.cos(3*a+.58) + .020*Math.cos(phase) - .090*groove + .005*Math.sin(phase*2+.55*h))
  // Broad shoulders fold down into a shallow bowl around the stalk.
  const y = -.256 + .90*h - .232*Math.max(h,0)**9 + .062*Math.max(-h,0)**13 - .05*Math.max(-h,0)**2
    + w*w*(.020*Math.sin(2*a-.7) + .018*h*Math.cos(phase))
  return [1.035*radius*Math.sin(a), y, .885*radius*Math.cos(a)]
}

function sample(a: number, t: number): Sample {
  const p = surface(a,t)
  const e = .001
  const outward = cross(sub(surface(a+e,t),surface(a-e,t)), sub(surface(a,t+e),surface(a,t-e)))
  const n: Vec = Math.abs(t) >= halfPi-.0001 ? [0, Math.sign(t), 0] : unit(outward)
  const phase = ribPhase(a,Math.sin(t))
  const groove = (.5-.5*Math.cos(phase))**3
  const wash = .79-.49*groove + .095*Math.sin(t) + .052*Math.sin(4*a-2*t) + .025*Math.cos(19*a+t)
  return {p,n,tint:blend(rindShade,rindLight,wash)}
}

function smoothTri(m: Mesh, a: Sample, b: Sample, c: Sample, polish: number) {
  m.tri(a.p,b.p,c.p,a.tint,polish,[a.n,b.n,c.n],[a.tint,b.tint,c.tint])
}

function clipLatitude(polygon: UV[], height: number, above: boolean) {
  const clipped: UV[] = []
  let previous = polygon[polygon.length-1]!
  for (const point of polygon) {
    const prevIn = above ? previous[1]>=height : previous[1]<=height
    const nextIn = above ? point[1]>=height : point[1]<=height
    if (prevIn !== nextIn) {
      const f = (height-previous[1])/(point[1]-previous[1])
      clipped.push([previous[0]+f*(point[0]-previous[0]),height])
    }
    if (nextIn) clipped.push(point)
    previous=point
  }
  return clipped
}

function lanternShell(m: Mesh) {
  const angles = new Set(Array.from({length:166},(_,i) => (i/165-.5)*TAU))
  for (const cut of cuts) for (const [a] of cut) angles.add(a)
  const columns = [...angles].sort((a,b) => a-b)
  const bands = 38
  const row = (j: number) => (j/bands-.5)*Math.PI
  const samples = new Map<number,Sample>()
  function vertex([a,t]: UV) {
    const key = Math.round((a+Math.PI)*1e5)*400000+Math.round((t+halfPi)*1e5)
    let v = samples.get(key)
    if (!v) { v=sample(a,t); samples.set(key,v) }
    return v
  }

  for (let i=1;i<columns.length;i++) {
    const a=columns[i-1]!, b=columns[i]!, middle=(a+b)/2
    function skin(lowA: number, lowB: number, highA: number, highB: number) {
      const low=Math.min(lowA,lowB), high=Math.max(highA,highB)
      for (let j=0;j<bands;j++) {
        const y=row(j), z=row(j+1)
        if (z<=low || y>=high) continue
        let polygon: UV[]
        if (y>=Math.max(lowA,lowB) && z<=Math.min(highA,highB)) {
          polygon=[[a,y],[b,y],[b,z],[a,z]]
        } else {
          polygon=clipLatitude([[a,lowA],[b,lowB],[b,highB],[a,highA]],y,true)
          if (!polygon.length) continue
          polygon=clipLatitude(polygon,z,false)
        }
        if (polygon.length<3) continue
        const [first,...fan]=polygon.map(vertex)
        for (let k=1;k<fan.length;k++) {
          const p=fan[k-1]!, q=fan[k]!
          if (first!==p && p!==q && first!==q) smoothTri(m,first!,p,q,.22)
        }
      }
    }

    function cavity(loA: number, loB: number, hiA: number, hiB: number) {
      // The cut wall leads back to an amber interior. All four openings share the lamp.
      const inset = (angle: number, t: number, depth: number): Vec => {
        const p=vertex([angle,t]).p
        return [p[0]-depth*.62*Math.sin(angle),p[1]+depth*.13,p[2]-depth*Math.cos(angle)]
      }
      for (const [ta,tb,isTop] of [[loA,loB,false],[hiA,hiB,true]] as const) {
        const lipA=inset(a,ta,0), lipB=inset(b,tb,0)
        const bevelA=inset(a,ta,.022), bevelB=inset(b,tb,.022)
        const deepA=inset(a,ta,.128), deepB=inset(b,tb,.128)
        // Slanted walls have visible thickness from either side of the orbit.
        const wall = isTop ? blend(umber,flesh,.48) : blend(flesh,flame,.71)
        const rim = isTop ? blend(orange,flame,.61) : blend(flame,candle,.52)
        if (!isTop) {
          m.quad(lipA,lipB,bevelB,bevelA,rim,.26)
          m.quad(bevelA,bevelB,deepB,deepA,wall,.14)
        } else {
          m.quad(lipB,lipA,bevelA,bevelB,rim,.26)
          m.quad(bevelB,bevelA,deepA,deepB,wall,.14)
        }
      }
      const lamp = (angle: number, lo: number, hi: number, v: number): Sample => {
        const t=lo+(hi-lo)*v
        const edge=Math.sin(Math.PI*(.04+.92*v))
        const heat=Math.min(1,(hi-lo)*17)*Math.pow(edge,.62)
        return {p:inset(angle,t,.128),n:[0,0,1],tint:blend(flame,candle,.14+.86*heat)}
      }
      for (const [v,w] of [[0,.13],[.13,.39],[.39,.68],[.68,.89],[.89,1]] as const) {
        const p=lamp(a,loA,hiA,v), q=lamp(b,loB,hiB,v)
        const r=lamp(b,loB,hiB,w), s=lamp(a,loA,hiA,w)
        smoothTri(m,p,q,r,1); smoothTri(m,p,r,s,1)
      }
    }

    let floorA=-halfPi, floorB=-halfPi
    for (const cut of cuts) {
      const end=cut.findIndex(([x])=>x>middle)
      if (end<1) continue
      const start=cut[end-1]!, finish=cut[end]!
      const at=(x:number,k:1|2)=>start[k]+(finish[k]-start[k])*(x-start[0])/(finish[0]-start[0])
      const loA=at(a,2), loB=at(b,2), hiA=at(a,1), hiB=at(b,1)
      skin(floorA,floorB,loA,loB)
      cavity(loA,loB,hiA,hiB)
      floorA=hiA; floorB=hiB
    }
    skin(floorA,floorB,halfPi,halfPi)
  }
}

function stalk(m: Mesh) {
  const slices=24, levels=12
  const center=(t:number):Vec=>[.035*t+.28*t*t,.418+.61*t-.095*t*t,-.07*t+.035*Math.sin(t*Math.PI)]
  const skin=(t:number, a:number):Vec=>{
    const radius=(.079+.098*(1-t)**4-.018*t)*(1+.21*Math.cos(6*a-.9*t))
    const tangent=unit([.035+.56*t,.61-.19*t,-.07+.035*Math.PI*Math.cos(t*Math.PI)])
    const side=unit(cross(tangent,[0,0,1])), back=cross(side,tangent)
    return add(center(t),add(mul(side,radius*Math.cos(a)),mul(back,radius*Math.sin(a))))
  }
  for(let i=0;i<slices;i++) {
    const a=i*TAU/slices,b=(i+1)*TAU/slices
    for(let j=0;j<levels;j++) {
      const t=j/levels,u=(j+1)/levels
      const fiber=.40+.19*Math.cos(6*(a+b)/2-.9*t)+.19*t
      m.quad(skin(t,b),skin(t,a),skin(u,a),skin(u,b),blend(bark,cork,fiber),.18)
    }
    const tip=center(1), p=skin(1,a), q=skin(1,b)
    const inside=(v:Vec)=>add(tip,mul(sub(v,tip),.70))
    m.quad(p,inside(p),inside(q),q,blend(bark,cork,.64),.16)
    m.tri(tip,inside(q),inside(p),blend(cork,gold,.21+.10*Math.cos(3*a)),.15)
  }

  // A tapering vine coils clear of the shoulder, with a broad lobed leaf on the other side.
  const curl=(t:number):Vec=>{
    if (t<.5) {
      const u=t*2
      return [-.026-.49*u,.480+.213*u*(2-u),.07+.115*u]
    }
    const u=(t-.5)*2, a=u*TAU*1.30, r=.127-.085*u
    return [-.516-r*Math.sin(a),.82-r*Math.cos(a),.185+.045*u]
  }
  for(let i=0;i<34;i++) {
    const t=i/34,u=(i+1)/34
    m.tube(curl(t),curl(u),.022-.017*t,.022-.017*u,olive,6,.22,false)
  }
  const leafPoint=(u:number,v:number):Vec=>[
    .35+.49*u-.035*v, .756-.20*u-.245*v+.042*Math.sin(Math.PI*u)-.030*v*v,
    .15+.16*u+.26*v+.018*Math.cos(4*v),
  ]
  const hub=leafPoint(0,0)
  m.tube([.094,.673,.015],[.21,.733,.086],.019,.014,olive,7,.22,false)
  m.tube([.21,.733,.086],hub,.014,.011,olive,7,.22,false)

  // Five palm-shaped lobes spread from one petiole. The small sinuses separate the veins.
  const margin:UV[]=[
    [-.15,-.035],[-.29,-.14],[-.29,-.26],[-.37,-.44],[-.17,-.45],[-.13,-.53],
    [.035,-.44],[.12,-.32],[.17,-.57],[.26,-.60],[.36,-.84],[.44,-.63],
    [.54,-.67],[.53,-.49],[.61,-.50],[.55,-.29],[.75,-.32],[.77,-.23],
    [.85,-.21],[.86,-.11],[1.04,.018],[.84,.14],[.84,.21],[.75,.21],
    [.70,.31],[.54,.27],[.59,.45],[.50,.42],[.52,.60],[.43,.57],
    [.39,.76],[.25,.59],[.17,.60],[.11,.43],[.065,.35],[-.09,.50],
    [-.16,.46],[-.27,.53],[-.25,.32],[-.33,.29],[-.24,.16],[-.14,.08],
  ]
  for(let i=0;i<margin.length;i++) {
    const [u,v]=margin[i]!,[x,y]=margin[(i+1)%margin.length]!
    const inner=leafPoint(u*.52,v*.52), next=leafPoint(x*.52,y*.52)
    const outer=leafPoint(u,v), tip=leafPoint(x,y)
    const tint=blend(green,olive,.34+.10*Math.sin(i*.8)+.09*u)
    m.tri(hub,next,inner,tint,.22)
    m.quad(inner,next,tip,outer,blend(tint,olive,.15),.17)
  }
  for(const index of [3,10,20,30,37]) {
    const [u,v]=margin[index]!
    const vein=(a:number,b:number)=>add(leafPoint(a,b),[0,.004,.004])
    const mid=vein(.5*u,.5*v)
    m.tube(hub,mid,.010,.0065,olive,5,.2,false)
    m.tube(mid,vein(u,v),.0065,.0016,olive,5,.2,false)
    for(const side of [-2,2]) {
      const [x,y]=margin[(index+side+margin.length)%margin.length]!
      m.tube(mid,vein(.86*x,.86*y),.0045,.0014,blend(green,olive,.74),4,.16,false)
    }
  }
}

function rindDetails(m: Mesh) {
  // Score the removable lid into the shoulder. A small key notch interrupts the circular cut.
  const count=99
  const edge=(a:number,d:number)=>{
    const notch=Math.max(0,1-Math.abs(a-.77)/.17)
    const v=sample(a,1.01+.027*Math.sin(3*a)-.115*notch+d)
    return add(v.p,mul(v.n,.0025))
  }
  for(let i=0;i<count;i++) {
    const a=i/count*TAU-Math.PI, b=(i+1)/count*TAU-Math.PI
    m.quad(edge(a,0),edge(b,0),edge(b,.015),edge(a,.015),blend(umber,orange,.22),.16)
  }

  // Tiny, uneven freckles cluster on the shoulders and flanks. Leave the carved face clear.
  const scatter=random(3110)
  for(let i=0;i<86;i++) {
    const angle=scatter()*TAU-Math.PI, lat=(scatter()-.49)*2.38
    if(Math.abs(angle)<.95 && lat>-.65 && lat<.63) continue
    const base=sample(angle,lat)
    for(let k=0;k<3;k++) {
      const a=angle+(scatter()-.5)*.068,t=lat+(scatter()-.5)*.06
      const center=sample(a,t),p=add(center.p,mul(center.n,.0024))
      const tangent=unit([Math.cos(a),0,-Math.sin(a)]),vertical=unit(cross(center.n,tangent))
      const w=.002+.005*scatter(),h=w*(.51+.49*scatter())
      const tint=blend(base.tint,k===1?cork:umber,k===1?.41:.24)
      m.quad(sub(p,mul(tangent,w)),sub(p,mul(vertical,h)),add(p,mul(tangent,w)),add(p,mul(vertical,h)),tint,.14)
    }
  }

  // Fine longitudinal marks follow the rib curvature and stop at the knife cuts.
  for(let i=0;i<62;i++) {
    const angle=((i*.618033989)%1-.5)*TAU
    const start=-.95+1.70*scatter(), length=.12+.37*scatter()
    const width=.004+.004*scatter()
    const ink=i%3===0?umber:amber
    const tint=blend(sample(angle,start).tint,ink,i%3===0?.29:.24)
    const point=(t:number,side:number)=>{
      const a=angle+.012*Math.sin(4*t+i)+side*width*Math.sin(Math.PI*t)
      const v=sample(a,start+length*t)
      return add(v.p,mul(v.n,.003))
    }
    for(let j=0;j<6;j++) {
      const t=j/6,u=(j+1)/6
      const carved=cuts.some(cut=>{
        const index=cut.findIndex(([a])=>a>angle)
        if(index<1)return false
        const l=cut[index-1]!,r=cut[index]!,f=(angle-l[0])/(r[0]-l[0])
        return start+length*t<l[1]+f*(r[1]-l[1])+.040 &&
          start+length*u>l[2]+f*(r[2]-l[2])-.040
      })
      if(!carved) m.quad(point(t,-1),point(t,1),point(u,1),point(u,-1),tint,.18)
    }
  }
}

export function addCarvedPumpkin(m: Mesh) {
  lanternShell(m)
  rindDetails(m)
  stalk(m)
  // Cluster halos along the cuts. Depth testing hides each light when the shell turns away.
  const wick=(angle:number,latitude:number,reach:number,power:number,halo:number)=>{
    const v=sample(angle,latitude)
    m.light(add(v.p,mul(v.n,.034)),flesh,reach,power,halo)
  }
  for (const side of [-1,1]) {
    wick(side*.36,.26,.29,.82,.29)
    wick(side*.55,.36,.24,.58,.22)
    wick(side*.64,-.33,.20,.53,.20)
    wick(side*.33,-.44,.26,.71,.27)
  }
  wick(0,-.023,.23,.94,.22)
  wick(0,-.49,.33,.94,.34)
}
