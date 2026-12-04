import { add, blend, color, random, rot, type Color, type Mesh, type Vec } from './mesh'

type Point = [number,number]

export function addHalloweenGrave(mesh:Mesh) {
  const base:Vec=[-1.48,-1.129,.40]
  const angle=.18
  const world=(x:number,y:number,z:number)=>add(base,rot([x,y,z],angle))
  const grit=random(13487)
  const earth=color(0x33261b), darkEarth=color(0x271e16)
  const granite=color(0x777268), wear=color(0xa29b8a), cut=color(0x3a3730)
  mesh.contact(world(0,0,.34),.38,.60,.50,.16)
  mesh.ellipsoid(world(0,.017,.37),[.262,.079,.46],earth,.035,22,10,v=>rot(v,angle),.054)
  for(let i=0;i<19;i++){
    const x=(grit()-.5)*.43,z=.24+grit()*.44
    const mound=Math.max(0,1-(x/.26)**2-((z-.37)/.46)**2)
    if(mound<.13)continue
    const y=.016+Math.sqrt(mound)*.076
    const s=.008+grit()*.017
    mesh.ellipsoid(world(x,y,z),[s,s*.58,s*.88],blend(earth,wear,grit()*.30),.035,5,4)
  }
  mesh.box(world(0,.039,.002),[.422,.076,.244],darkEarth,angle,.06)
  mesh.box(world(0,.073,0),[.377,.045,.197],blend(granite,cut,.41),angle,.09)

  const outline:Point[]=[
    [-.171,.093],[.174,.093],[.181,.199],[.172,.413],[.168,.508],
    [.152,.557],[.115,.599],[.069,.618],[.055,.639],[-.010,.670],
    [-.043,.642],[-.081,.621],[-.094,.607],[-.125,.593],[-.158,.552],
    [-.181,.510],[-.170,.471],[-.185,.450],[-.177,.294],[-.178,.201],
  ]
  const detail=outline.flatMap((a,i)=>{
    const b=outline[(i+1)%outline.length]!
    return [a,[(a[0]+b[0])*.5,(a[1]+b[1])*.5] as Point]
  })
  const center:Point=[-.003,.35]
  const facing=rot([0,0,1],angle), back=rot([0,0,-1],angle)
  const mixPoint=(p:Point,t:number):Point=>[center[0]+(p[0]-center[0])*t,center[1]+(p[1]-center[1])*t]
  const shade=(x:number,y:number,salt:number):Color=>{
    const grain=.5+.22*Math.sin(x*96+y*65+salt)+.15*Math.cos(y*183-x*110)
    return blend(blend(granite,wear,grain*.42),earth,Math.max(0,.29-y*.45))
  }
  const sample=(p:Point,t:number)=>{
    const [x,y]=mixPoint(p,t)
    return {v:world(x,y,.079),c:shade(x,y,t*9)}
  }
  for(const [i,a] of detail.entries()){
    const b=detail[(i+1)%detail.length]!
    const aIn=mixPoint(a,.92), bIn=mixPoint(b,.92)
    const shallow=.058+.003*Math.sin(i*1.3)
    mesh.quad(world(b[0],b[1],shallow),world(a[0],a[1],shallow),world(a[0],a[1],-.051),world(b[0],b[1],-.051),blend(granite,cut,.37+.16*Math.sin(i*1.2)),.055)
    const edge=shade(a[0],a[1],i*.5)
    mesh.quad(world(aIn[0],aIn[1],.079),world(a[0],a[1],shallow),world(b[0],b[1],shallow),world(bIn[0],bIn[1],.079),blend(edge,wear,.22),.14)
    mesh.tri(world(center[0],center[1],-.051),world(b[0],b[1],-.051),world(a[0],a[1],-.051),blend(granite,cut,.34),.08,[back,back,back])
    for(let r=0;r<5;r++){
      const u=r*.184,v=(r+1)*.184
      const sa=sample(a,u),sb=sample(b,u),sc=sample(b,v),sd=sample(a,v)
      if(r)mesh.tri(sa.v,sb.v,sd.v,granite,.1,[facing,facing,facing],[sa.c,sb.c,sd.c])
      mesh.tri(sb.v,sc.v,sd.v,granite,.1,[facing,facing,facing],[sb.c,sc.c,sd.c])
    }
  }

  // A narrow highlight beside each inscription stroke gives the cut a chiseled edge.
  function incision(path:Point[],width:number,ink:Color){
    for(let i=0;i<path.length-1;i++){
      const [x,y]=path[i]!, [nx,ny]=path[i+1]!
      const l=Math.hypot(nx-x,ny-y)||1, dx=(ny-y)*width/l,dy=(x-nx)*width/l
      mesh.quad(world(x-dx,y-dy,.0797),world(nx-dx,ny-dy,.0797),world(nx+dx,ny+dy,.0797),world(x+dx,y+dy,.0797),ink,.04)
      mesh.quad(world(x+dx,y+dy,.080),world(nx+dx,ny+dy,.080),world(nx+dx*1.42,ny+dy*1.42,.080),world(x+dx*1.42,y+dy*1.42,.080),wear,.11)
    }
  }
  incision([[0,.432],[0,.559]],.011,cut)
  incision([[-.043,.507],[.043,.507]],.010,cut)
  incision([[-.085,.300],[-.085,.390],[-.050,.390],[-.044,.367],[-.055,.350],[-.085,.350]],.0046,cut)
  incision([[-.066,.350],[-.038,.302]],.0046,cut)
  incision([[-.013,.390],[.018,.390]],.0043,cut)
  incision([[.002,.390],[.002,.303]],.0043,cut)
  incision([[-.013,.303],[.018,.303]],.0043,cut)
  incision([[.044,.302],[.044,.390],[.078,.390],[.090,.376],[.087,.355],[.044,.355]],.0046,cut)
  incision([[-.165,.457],[-.129,.438],[-.133,.411],[-.108,.403],[-.094,.373]],.0034,cut)
  incision([[.160,.230],[.127,.250],[.123,.218],[.093,.192],[.092,.165]],.0029,cut)
  for(let i=0;i<17;i++){
    const x=(grit()-.5)*.26,y=.119+grit()*.11
    const r=.002+grit()*.005
    mesh.tri(world(x-r,y,.0798),world(x+r,y-.002,.0798),world(x+.001,y+r,.0798),blend(earth,color(0x5a5332),grit()),.04,[facing,facing,facing])
  }
}
