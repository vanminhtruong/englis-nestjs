import type { SeasonalEvent } from '../../../../utils/seasonalCalendar'
import { Mesh, TAU, add, blend, color, mul, polar, random, rot, type Color, type Vec } from './mesh'
import type { SceneTone } from './lighting'
import { addFirInterior } from './firFoliage'
import { addChristmasCord, addChristmasOrnaments } from './christmasDecor'
import { addChristmasSwags } from './christmasSwags'
import { addChristmasBaubles } from './christmasBaubles'

export type SeasonalModelId = SeasonalEvent['id']
const gold=color(0xe6ae52), brightGold=color(0xffd37c), brass=color(0xa55d2c)
const ruby=color(0xaf2438), red=color(0xd7374d), cream=color(0xfaf0d4), snow=color(0xe5f2ef)
const fir=color(0x165240), mint=color(0x368473), jade=color(0x176e68), wood=color(0x693b2c)
const navy=color(0x243b61), rose=color(0xe55e90), pink=color(0xf8a9bc), plum=color(0x753c72)

function pedestal(m: Mesh, surface: Color, trim=gold, r=1.02, y=-1.13) {
  m.tube([0,y-.14,0],[0,y-.105,0],r*.94,r,surface,40,.36)
  m.tube([0,y-.105,0],[0,y-.079,0],r,r,trim,40,.56)
  m.tube([0,y-.079,0],[0,y-.023,0],r,r,surface,40,.32)
  m.tube([0,y-.023,0],[0,y,0],r,r*.96,surface,40,.2,false)
  // Concentric receivers keep the ground shadows local rather than stretching them
  // across a few coarse triangles from the center of the display.
  for(let i=0;i<40;i++) for(let j=0;j<9;j++){
    const a=i*TAU/40,b=(i+1)*TAU/40,p=r*.96*j/9,q=r*.96*(j+1)/9
    m.quad(polar(p,y,a),polar(p,y,b),polar(q,y,b),polar(q,y,a),blend(surface,trim,.021+j*.003),.28)
  }
}

function present(m: Mesh, p: Vec, s: number, body: Color, ribbon: Color, h: number) {
  const local=(v:Vec)=>add(p,rot(mul(v,s),h))
  m.box(p,[s,s*.78,s*.87],body,h,.2)
  m.box(local([0,.40,0]),[s*1.04,s*.10,s*.93],body,h,.28)
  m.box(local([0,.021,0]),[s*.15,s*.86,s*.948],ribbon,h,.56)
  m.box(local([0,.021,0]),[s*1.054,s*.862,s*.152],ribbon,h,.56)
  for (const side of [-1,1]) {
    const loop=(t:number)=>local([side*(.05+.18*Math.sin(t/2)),.463+.10*Math.sin(t),.10*Math.sin(t/2)])
    for(let i=0;i<10;i++) m.tube(loop(i*TAU/10),loop((i+1)*TAU/10),s*.026,s*.026,ribbon,5,.65,false)
  }
}

function christmas(m:Mesh) {
  const rand=random(2634)
  const bark=color(0x564031), twigs=color(0x3d5131)
  const greens=[color(0x18382c),color(0x224433),color(0x2a503a),color(0x305b42),color(0x3c674b),color(0x4d7658)]
  const litNeedle=color(0x769774), shade=color(0x142c25)
  const silver=color(0xc7c1aa), antique=color(0xbd8a49), oxblood=color(0x81373b)
  // Folded tree skirt and stitched hem, rather than a toy display pedestal.
  const skirt=(r:number,a:number):Vec=>{
    const pleat=.017*Math.sin(a*15)+.012*Math.cos(a*8+.6)
    return polar(r*(1+(pleat*2)*r),-1.055+.12*Math.exp(-r*11)+pleat*Math.sin(Math.PI*r/.99),a)
  }
  addChristmasCord(m,skirt)
  const rug=color(0x713437)
  for(let i=0;i<72;i++) for(let j=0;j<9;j++) {
    const a=i*TAU/72,b=(i+1)*TAU/72,r=j*.11,q=(j+1)*.11
    m.quad(skirt(r,a),skirt(r,b),skirt(q,b),skirt(q,a),blend(rug,oxblood,.3+.28*Math.cos(a*15)),.18)
    if(j===8) m.tube(skirt(.974,a),skirt(.974,b),.006,.006,antique,3,.45,false)
  }
  m.tube([.031,-1.06,-.014],[-.013,.47,.018],.059,.035,bark,11,.1)
  m.tube([-.013,.47,.018],[.016,1.28,0],.035,.009,bark,9,.08)
  for(let i=0;i<13;i++) {
    const a=i*TAU/13
    m.tube(add([.031,-1.01,-.014],polar(.058,0,a)),add([.026,-.76,-.011],polar(.051,0,a+.06)),.003,.003,blend(bark,antique,.12),3,.12,false)
  }

  const crown = (u:number) => .875*Math.pow(Math.max(.012,1-u),.79)+.009
  addFirInterior(m,crown,greens,shade,twigs)
  // Core and gifts cast separate soft footprints on the cloth.
  m.contact([.02,-1.04,0],.72,.63,.46,.41)
  m.contact([.04,-1.045,0],.46,.41,.48)
  m.contact([-.51,-1.05,.43],.24,.23,.50)
  m.contact([.45,-1.05,.43],.195,.19,.47)
  m.contact([.33,-1.05,-.51],.24,.23,.48)
  m.contact([-.49,-1.05,-.24],.18,.16,.42)

  const globes: Vec[]=[]
  const swagWhorls:Vec[][]=Array.from({length:16},()=>[])
  // Real fir sprays: branch whorls overlap, with forked twigs and separately lit needles.
  for(let layer=0;layer<16;layer++){
    const u=layer/16, h=-.84+2.19*u
    const branches=Math.ceil(16-7*u), envelope=crown(u)
    for(let i=0;i<branches;i++){
      const a=i*TAU/branches+layer*1.27+(rand()-.5)*.30
      const len=envelope*(.82+rand()*.32)
      const y=h+(rand()-.5)*(.09+.046*(1-u))
      const swing=(rand()-.5)*.38
      const stem = (t:number) => polar(len*t+.014, y-.128*(1-u)*t-.025*Math.sin(t*Math.PI)+(.047+.037*u)*t*t*t, a+swing*t)
      const twigCount=6+(layer<7 ? 2 : 0)
      let prior=stem(.10)
      const branchTone=greens[1+Math.floor(rand()*4)]!
      for(let j=0;j<twigCount;j++){
        const t=.20+.76*j/twigCount
        const p=stem(t)
        const width=.009*len*(1.25-t)
        m.quad(prior,add(prior,polar(width,.001,a+1.57)),add(p,polar(width*.63,.001,a+1.57)),p,twigs,.16)
        prior=p
        for(const side of [-1,1]){
          const b=a+swing*t+side*(.61+rand()*.39)
          const spread=(.28-.17*t)*len+.033*(1-u)
          const twigLength=spread*(.76+rand()*.48)
          const rise=(rand()-.45)*.089+(1-t)*.040
          const tip=add(p,polar(twigLength,rise,b))
          const fork=(x:number)=>add(p,polar(twigLength*x,rise*x*x,b+side*.24*x*x))
          const bristle=greens[2+Math.floor(rand()*4)]!
          // These small, darker foliage wedges occupy only the interior of each tuft.
          // Individual needles fill out the visible silhouette, not flat skirt tiers.
          const tuft=fork(.47), tuftEnd=fork(.93)
          m.quad(p,add(tuft,polar(twigLength*.125,.002,b+1.57)),tuftEnd,add(tuft,polar(twigLength*.125,.011,b-1.57)),
            blend(branchTone,shade,.28+.21*(1-t)),.10)
          for(let k=0;k<5;k++){
            const f=.20+k*.165
            const foot=fork(f)
            const sign=k%2===0 ? 1 : -1
            const angle=b+sign*(.45+rand()*1.20)
            const length=(.036+.076*(1-f))*Math.sqrt(len+.14)*(.78+rand()*.42)
            const edge=add(foot,polar(length,(rand()-.40)*.063,angle))
            const base=add(foot,polar(length*.074,.0005,angle+1.57))
            const mid=add(foot,polar(length*.33,.009+rand()*.006,angle))
            const c=blend(bristle,rand()<.15 ? litNeedle : branchTone,rand()*.53)
            m.tri(base,edge,mid,c,.20)
            if((k+j)%4===0) m.tri(mid,edge,add(foot,polar(length*.065,-.002,angle-1.57)),blend(c,shade,.19),.16)
          }
          if((j===twigCount-1 || j===twigCount-2) && rand()<.12 && layer<13) {
            globes.push(add(tip,polar(.020,-.043,a+side*.28)))
          }
        }
      }
      const apex=stem(1.025), last=stem(.86)
      swagWhorls[layer]!.push(stem(.986))
      m.tri(last,apex,add(last,polar(.012,.002,a+1.57)),blend(branchTone,litNeedle,.25),.21)
    }
  }

  const bulbAnchors:Vec[]=[]
  const bulbPigment=color(0xffdc9c)
  let last: Vec | undefined
  for(let i=0;i<140;i++){
    const f=i/140,u=.05+f*.86
    const a=f*TAU*5.35+.52
    const p=polar(crown(u)*.888+.022,-.84+2.19*u-.119-.031*Math.sin(a*2.12),a)
    if(last) m.tube(last,p,.004,.004,twigs,3,.12,false)
    if(i%3===1){
      const b=add(p,polar(.031+.016*(1-u),-.019,a))
      m.ellipsoid(p,[.011,.013,.011],twigs,.25,6,4)
      m.tube(p,b,.005,.004,twigs,5,.17,false)
      m.fairyBulb(b,bulbPigment,Math.floor(i/3)+1)
      bulbAnchors.push(b)
    }
    last=p
  }
  const obstacles=addChristmasOrnaments(m,crown,bulbAnchors)
  for(const center of bulbAnchors)obstacles.push({center,radius:.062,weight:4.1})
  const ornaments=[oxblood, color(0x9f4136), antique, silver, color(0x438b75)]
  for(let i=0;i<globes.length;i++){
    if(i%3===2 || i>43) continue
    const p=globes[i]!, r=.028+.017*rand()
    const pigment=ornaments[i%ornaments.length]!
    obstacles.push({center:p,radius:r+.018,weight:1.2})
    m.ellipsoid(p,[r,r*1.037,r],pigment,.88,12,8)
    m.tube(add(p,[0,r*.83,0]),add(p,[0,r*1.20,0]),r*.35,r*.34,antique,7,.72)
    m.tube(add(p,[0,r*1.17,0]),add(p,[0,r*1.52,0]),.002,.002,brass,4,.47,false)
  }

  m.tube([.01,1.24,0],[.01,1.41,0],.017,.015,bark,8,.19)
  m.star([.01,1.49,0],.166,.059,color(0xffca72),5,.44,.993)
  m.light([.01,1.49,0],color(0xffcd76),.56,.93,.335)
  m.light([.01,1.37,.022],color(0xffbd66),.32,.41)
  m.ellipsoid([.01,1.49,.044],[.024,.024,.008],cream,1,10,7)
  present(m,[-.51,-.93,.43],.31,color(0x8c372f),antique,.24)
  present(m,[.45,-.97,.43],.23,color(0x344c42),silver,-.43)
  present(m,[.33,-.92,-.51],.30,color(0xc4a67d),oxblood,.38)
  present(m,[-.49,-.98,-.24],.195,oxblood,silver,-.31)
  // Small clusters on the actual cloth surface. Keep the cable route and the
  // in-world rocker clear on the front-right side.
  const gifts: readonly [number,number,number,Color,Color,number][]=[
    [-.16,.77,.185,color(0x39716b),antique,-.36],
    [-.39,.70,.147,color(0xd3b183),ruby,.32],
    [-.72,.25,.19,color(0xb84746),silver,-.42],
    [-.66,-.42,.17,color(0x2f514b),color(0xc08c59),.20],
    [-.36,-.59,.225,color(0x843d46),silver,-.29],
    [-.09,-.74,.18,color(0xc5b186),fir,.37],
    [.61,-.55,.19,color(0x3a5b67),silver,-.14],
    [.70,-.22,.19,color(0xa83d3c),antique,.23],
    [.76,.11,.15,color(0x467361),cream,-.36],
  ]
  for(const [x,z,size,body,ribbon,turn] of gifts){
    const ground=skirt(Math.hypot(x,z),Math.atan2(z,x))[1]
    m.contact([x,ground,z],size*.85,size*.74,.39)
    present(m,[x,ground+size*.39+.004,z],size,body,ribbon,turn)
  }
  m.contact([-.543,-.790,.404],.095,.087,.32)
  present(m,[-.543,-.736,.404],.125,color(0xc4a37d),jade,-.21)
  const strandClearance=addChristmasSwags(m,swagWhorls,obstacles,crown)
  addChristmasBaubles(m,swagWhorls,[...obstacles,...strandClearance],crown)
}

function fireworks(m:Mesh) {
  pedestal(m,navy,brightGold,.93)
  const burst=(p:Vec,r:number,ink:Color,count:number)=>{
    m.ellipsoid(p,[r*.096,r*.096,r*.096],cream,1,10,5)
    m.light(p,ink,r*.57,.73,r*.37)
    m.contact([p[0]*.55,-1.13,p[2]*.55],r*.88,r*.76,.15,.24)
    for(let i=0;i<count;i++) {
      const y=1-2*(i+.5)/count, angle=i*2.39996
      const v=polar(Math.sqrt(1-y*y),y,angle), d=r*(.77+(i%6)*.045)
      const start=add(p,mul(v,d*.25)), end=add(p,mul(v,d))
      const middle=add(add(p,mul(v,d*.72)),[0,-.022-(i%3)*.007,0])
      m.tube(start,middle,.003,.014,blend(ink,navy,.21),5,.72,false)
      m.tube(middle,end,.014,.003,ink,5,.99,false)
      m.ellipsoid(end,[.018,.021,.018],i%3?ink:cream,1,6,4)
      if(i%5===0)m.light(end,ink,.10,.36,.071)
    }
  }
  burst([.12,.61,0],.7,brightGold,38)
  burst([-.59,-.17,.21],.42,color(0xc0b7f5),23)
  burst([.47,-.34,-.36],.40,color(0x53bbda),23)
  for(let i=0;i<13;i++) {
    const a=i*2.39996, p=polar(.38+(i%6)*.087,-.88+(i%4)*.37,a)
    m.star(p,.043+(i%3)*.014,.036,i%2?brightGold:pink,4,.33)
  }
}

function lantern(m:Mesh,p:Vec,size:number,pigment:Color) {
  const at=(a:number,h:number,r:number)=>add(p,polar(r*size,h*size,a))
  m.ellipsoid(p,[size*.72,size*.54,size*.72],blend(pigment,red,.13),.29,36,18,v=>v,.055)
  for(let i=0;i<12;i++) {
    const a=i*TAU/12
    for(let j=0;j<9;j++){
      const k=j*Math.PI/9,l=(j+1)*Math.PI/9
      m.tube(at(a,.53*Math.cos(k),.761*Math.sin(k)),at(a,.53*Math.cos(l),.761*Math.sin(l)),size*.016,size*.016,blend(pigment,gold,.28),4,.52)
    }
  }
  for(const s of [-1,1]) {
    m.tube(at(0,s*.49,0),at(0,s*.59,0),size*.23,size*.22,gold,18,.72)
    m.tube(at(0,s*.59,0),at(0,s*.63,0),size*.17,size*.17,brass,18,.6)
  }
  m.tube(at(0,-.63,0),at(0,-.94,0),.023,.015,gold,7,.7)
  for(let i=0;i<8;i++) m.tube(at(i*TAU/8,-.85,.055),at(i*TAU/8,-1.08,.095),.008,.005,brightGold,4,.4)
}

function blossom(m:Mesh,p:Vec,s:number,pigment:Color) {
  for(let i=0;i<5;i++) {
    const a=i*TAU/5, d=add(p,polar(s*.61,0,a))
    m.ellipsoid(d,[s*.59,s*.16,s*.34],pigment,.26,10,6,v=>rot(v,-a))
    m.ellipsoid(add(p,polar(s*.32,s*.09,a)),[s*.26,s*.08,s*.14],blend(pigment,cream,.28),.2,8,4,v=>rot(v,-a))
  }
  m.ellipsoid(add(p,[0,s*.11,0]),[s*.28,s*.15,s*.28],gold,.64,10,6)
}

function tet(m:Mesh) {
  pedestal(m,ruby,gold,1.02)
  lantern(m,[-.16,.40,-.08],1.09,ruby)
  m.light([-.16,.25,.684],color(0xff9250),.69,.67,.158)
  m.light([-.19,.07,-.24],color(0xffb66b),.59,.43)
  m.contact([-.11,-1.13,-.03],.67,.55,.47,.53)
  m.contact([.44,-1.13,.53],.34,.20,.36)
  m.tube([-.16,1.07,-.08],[-.16,1.30,-.08],.021,.017,brass,7,.6)
  const leaves=[[-.88,.32,.13],[-.89,.77,.1],[-.66,1.05,.12],[-.42,1.14,.15],[.74,.26,.02],[.92,.58,.08],[.90,.93,.06]] as Vec[]
  for(const [i,p] of leaves.entries()) {
    const x=p[0],y=p[1]
    m.tube([x*.53,-.98,p[2]-.06],[x*.84,y*.68,p[2]],.024,.014,wood,6)
    m.tube([x*.84,y*.68,p[2]],p,.015,.008,wood,6)
    blossom(m,p,.135+(i%3)*.02,i%2?brightGold:pink)
  }
  const p:Vec=[.44,-.66,.57], h=.27
  m.box(p,[.47,.69,.079],red,h,.24)
  m.box(add(p,rot([0,.22,.038],h)),[.45,.18,.023],ruby,h,.36)
  m.star(add(p,rot([0,.006,.058],h)),.14,.045,brightGold)
  m.ellipsoid([-.32,-.97,.52],[.147,.145,.147],color(0xf18f36),.54,14,9)
  m.ellipsoid([-.57,-.976,.38],[.128,.126,.128],color(0xf9a54b),.46,14,9)
}

function stemLeaf(m:Mesh,p:Vec,s:number,a:number,pigment:Color) {
  const direction=polar(s,s*.62,a), tip=add(p,direction), mid=add(p,mul(direction,.47)), spine=add(mid,[0,.043,0])
  const left=add(mid,polar(s*.22,0,a+Math.PI/2)),right=add(mid,polar(s*.22,0,a-Math.PI/2))
  m.tri(p,left,spine,pigment,.36);m.tri(left,tip,spine,pigment,.36)
  m.tri(p,spine,right,blend(pigment,mint,.25),.36);m.tri(right,spine,tip,blend(pigment,mint,.3),.36)
}
function bouquet(m:Mesh) {
  pedestal(m,plum,brightGold,.76)
  m.contact([0,-1.13,0],.43,.42,.51)
  m.light([-.46,.98,-.31],color(0xffdbe1),1.09,.23)
  m.light([.27,-.36,.43],color(0xffb5cd),.78,.16)
  m.tube([0,-1.12,0],[0,-.77,0],.30,.38,plum,24,.56)
  m.tube([0,-.77,0],[0,-.57,0],.38,.29,color(0x9c558a),24,.66)
  m.tube([0,-.57,0],[0,-.53,0],.29,.31,gold,24,.7)
  for(const y of [-1.056,-.911,-.750]) {
    m.tube([0,y,0],[0,y+.014,0],.31+(1-Math.abs(y+.77)*3)*.065,.31+(1-Math.abs(y+.77)*3)*.065,blend(plum,gold,.24),32,.54,false)
  }
  for(let i=0;i<7;i++) {
    const a=i*2.39996,r=i===0?.03:.35+i*.042, p=polar(r,.55+(i%4)*.19,a)
    const mid=mul(add([0,-.55,0],p),.5)
    m.tube([0,-.57,0],mid,.026,.021,fir,8,.2)
    m.tube(mid,p,.021,.017,jade,8,.24)
    stemLeaf(m,mid,.48,a-.6,fir)
    for(let j=0;j<6;j++){
      const angle=j*TAU/6+i
      const petal=add(p,polar(.125,.055,angle))
      m.ellipsoid(petal,[.108,.233,.114],[ruby,rose,pink][i%3]!,.43,14,9,v=>rot([v[0]+v[1]*.26,v[1],v[2]],-angle))
    }
    m.ellipsoid(add(p,[0,.10,0]),[.098,.154,.098],i%2?rose:brightGold,.31,12,7)
  }
}

function drum(m:Mesh) {
  const bronze=color(0xa37243), patina=color(0x316e67)
  pedestal(m,patina,brass,1.04)
  m.contact([0,-1.13,0],.80,.74,.61)
  m.light([-.60,.83,.42],color(0xffca85),1.09,.31)
  m.light([.59,-.63,-.38],color(0x9acac1),.61,.23)
  m.tube([0,-1.10,0],[0,-.98,0],.69,.67,bronze,40,.53)
  m.tube([0,-.98,0],[0,-.23,0],.67,.43,bronze,40,.53)
  m.tube([0,-.23,0],[0,.48,0],.43,.81,bronze,40,.56)
  m.tube([0,.48,0],[0,.53,0],.85,.86,brass,48,.61)
  m.tube([0,.53,0],[0,.57,0],.86,.83,gold,48,.55)
  const starPts:Vec[]=Array.from({length:24},(_,i)=>polar(i%2?.14:.48,.58,i*TAU/24))
  for(let i=0;i<24;i++) m.tri([0,.59,0],starPts[(i+1)%24]!,starPts[i]!,i%2?brass:bronze,.61)
  for(let track=0;track<3;track++) {
    const r=.55+track*.095
    for(let i=0;i<38;i++) {
      const a=i*TAU/38
      m.tube(polar(r,.575,a),polar(r,.575,a+TAU/38),.012,.012,patina,5,.35)
      if(track===1) m.tube(polar(r-.026,.58,a),polar(r+.026,.58,a+.04),.012,.011,brass,5,.55)
    }
  }
  for(let i=0;i<32;i++) {
    const a=i*TAU/32
    m.tube(polar(.657,-.9,a),polar(.45,-.24,a+.05),.010,.012,brass,4,.52)
    m.ellipsoid(polar(.814,.43,a),[.018,.032,.018],patina,.46,6,4)
  }
  m.tube([-.82,-.95,.28],[-.49,.60,.61],.033,.040,wood,10,.52)
  m.ellipsoid([-.49,.60,.61],[.081,.085,.08],bronze,.65,12,6)
}

function dove(m:Mesh) {
  pedestal(m,jade,gold,1.03)
  m.contact([0,-1.13,0],.23,.27,.56)
  m.contact([0,-1.13,-.08],.80,.44,.24,.70)
  m.light([-.61,.85,.32],color(0xffedce),1.1,.20)
  m.light([.48,-.14,-.29],color(0xa7d8da),.78,.19)
  m.tube([0,-1.1,0],[0,-.57,0],.18,.115,brass,24,.7)
  for(let i=0;i<8;i++) {
    const p=polar(.63,-.91,i*TAU/8)
    m.star(p,.093,.048,brightGold,4,.41)
  }
  m.ellipsoid([0,-.17,0],[.31,.44,.38],cream,.37,24,14,v=>[v[0],v[1]*.91-v[2]*.41,v[1]*.41+v[2]*.91])
  m.ellipsoid([0,.17,.29],[.187,.197,.174],snow,.49,20,12)
  m.tube([0,.161,.42],[0,.112,.61],.071,.005,gold,8,.55)
  for(const s of [-1,1]) {
    m.ellipsoid([s*.123,.211,.401],[.025,.025,.020],navy,.68,10,6)
    for(let k=0;k<11;k++) {
      const f=k/10, p:Vec=[s*(.42+f*.60), .16+f*.63,-.13-f*.09], angle=s*(.20+f*.78)
      m.ellipsoid(p,[.124,.35+f*.15,.064],blend(cream,snow,.36+f*.5),.28,12,7,
        v=>[v[0]*Math.cos(angle)+v[1]*Math.sin(angle),-v[0]*Math.sin(angle)+v[1]*Math.cos(angle),v[2]+v[1]*.24])
    }
    m.ellipsoid([s*.33,.13,-.1],[.24,.34,.12],snow,.43,18,8,v=>[v[0]+v[1]*s*.42,v[1],v[2]])
    for(let i=0;i<4;i++) m.ellipsoid([s*(.09+i*.052),-.36,-.37-i*.042],[.069,.069,.26],snow,.42,12,7,v=>[v[0]+v[2]*s*i*.14,v[1]+v[2]*.18,v[2]])
  }
  m.tube([-.19,.065,.59],[.29,.082,.63],.015,.011,fir,6,.36)
  stemLeaf(m,[.20,.083,.62],.25,2.45,jade)
}

function flag(m:Mesh) {
  pedestal(m,ruby,gold,1.07)
  m.contact([-.91,-1.13,0],.22,.27,.59)
  m.contact([-.11,-1.13,-.12],.76,.41,.25,.61)
  m.light([-.65,.96,.08],color(0xffcfa3),1.05,.23)
  m.tube([-.91,-1.13,0],[-.91,1.29,0],.036,.031,brass,12,.74)
  m.ellipsoid([-.91,1.31,0],[.077,.08,.077],brightGold,.81,14,8)
  const z=(x:number,y:number)=>.15*Math.sin((x+.91)*4.7+y*.89)+.06*(x+.91)
  const trim=(x:number)=>.095*Math.sin((x+.84)*3)
  const at=(i:number,j:number):Vec=>{
    const x=-.88+1.90*i/36,y=-.29+j*1.32/21+trim(x)
    return [x,y,z(x,y)]
  }
  for(let i=0;i<36;i++)for(let j=0;j<21;j++){
    const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1)
    const grain=.022*Math.sin(i*4.17)*Math.cos(j*5.71)
    const pigment=blend(ruby,red,.42+.24*Math.cos(i*.40)+grain)
    // Render both sides of the cloth with a tiny fabric thickness.
    const back:Vec=[0,0,-.0015]
    m.quad(a,b,c,d,pigment,.29)
    m.quad(add(d,back),add(c,back),add(b,back),add(a,back),pigment,.27)
  }
  for(const sign of [-1,1]) {
    const center:Vec=[.05,.39,z(.05,.39)+sign*.018]
    const edge=(i:number,f:number):Vec=>{
      const a=Math.PI/2+i*Math.PI/5,r=(i%2?.155:.365)*f
      const x=center[0]+r*Math.cos(a),y=center[1]+r*Math.sin(a)
      return [x,y,z(x,y)+sign*.018]
    }
    for(let i=0;i<10;i++){
      const a=edge(i,.45),b=edge(i+1,.45),c=edge(i+1,1),d=edge(i,1)
      if(sign>0){m.tri(center,a,b,brightGold,.33);m.quad(a,d,c,b,brightGold,.33)}
      else{m.tri(center,b,a,brightGold,.33);m.quad(b,c,d,a,brightGold,.33)}
    }
  }
  for(let j=0;j<3;j++) m.tube([-.91,-1.07+j*.055,0],[-.91,-1.044+j*.055,0],.064,.064,gold,15,.75)
}

function midAutumn(m:Mesh) {
  pedestal(m,navy,gold,1)

  m.contact([-.26,-1.13,.23],.55,.47,.33,.30)
  m.light([.36,.67,-.18],color(0xffd1a0),.97,.47,.27)
  m.light([-.29,.13,.60],color(0xffaf58),.62,.64,.29)
  m.ellipsoid([.36,.68,-.49],[.51,.51,.23],color(0xf9c977),.37,32,20)
  const rand=random(1518)
  for(let i=0;i<18;i++) {
    const x=rand()*.69-.35,y=rand()*.67-.335
    const z=.23*Math.sqrt(Math.max(0,1-(x*x+y*y)/.26))
    const r=.023+rand()*.045
    m.ellipsoid([.36+x,.68+y,-.49+z],[r,r*.7,.012],color(0xebad5e),.12,9,5)
  }
  const p:Vec=[-.29,.13,.37]
  m.star(p,.83,.23,red,5,.45)
  m.star(add(p,[0,0,.122]),.66,.034,brightGold,5,.44)
  m.star(add(p,[0,0,.145]),.48,.03,color(0xf18a4b),5,.47,.995)
  for(let i=0;i<10;i++) {
    const a=Math.PI/2+i*Math.PI/5,b=Math.PI/2+(i+1)*Math.PI/5
    const r=i%2?.368:.813, q=i%2?.813:.368
    for(const z of [-.12,.13]) {
      const v:Vec=[p[0]+r*Math.cos(a),p[1]+r*Math.sin(a),p[2]+z]
      const w:Vec=[p[0]+q*Math.cos(b),p[1]+q*Math.sin(b),p[2]+z]
      m.tube(v,w,.017,.017,gold,5,.78)
    }
  }
  m.tube([-.29,-.24,.46],[-.29,-.92,.46],.018,.015,brass,9,.64)
  for(let i=0;i<8;i++) m.tube([-.29,-.77,.46],add([-.29,-.98,.46],polar(.071,0,i*TAU/8)),.009,.006,ruby,5,.48)
  for(let i=0;i<4;i++) m.star(polar(.96,-.46+(i%3)*.51,i*2.39996),.073,.045,brightGold,4,.34)
}

function lotus(m:Mesh) {
  pedestal(m,jade,gold,1.06)
  m.contact([0,-1.04,0],.68,.47,.38,.23)
  m.light([-.5,.55,.07],color(0xffd5df),1.12,.26)
  m.light([.45,-.64,.38],color(0x9ddad2),.79,.21)
  for(const r of [.41,.61,.81]) for(let i=0;i<44;i++){
    const a=i*TAU/44
    const p=(t:number)=>polar(r+.012*Math.sin(t*5),-1.029- .034*r*r,t)
    m.tube(p(a),p(a+TAU/44),.004,.004,blend(jade,mint,.55),4,.61,false)
  }
  m.ellipsoid([0,-1.08,0],[.98,.046,.98],color(0x45a9a3),.80,40,8)
  for(let i=0;i<5;i++){
    const a=i*2.39996,p=polar(.50,-.97+(i%2)*.09,a)
    m.ellipsoid(p,[.34,.039,.18],blend(fir,mint,i/7),.48,18,8,v=>rot(v,-a))
    m.tube(add(p,polar(-.27,.034,a)),add(p,polar(.29,.033,a)),.007,.004,mint,5,.3)
  }
  m.tube([0,-1.03,0],[0,-.18,0],.058,.045,fir,12,.33)
  for(let ring=0;ring<4;ring++){
    const count=11-ring,r=.52-ring*.102
    for(let i=0;i<count;i++){
      const a=i*TAU/count+ring*.32
      const p=polar(r,-.10+ring*.12,a)
      const base=add(p,polar(-r*.68,-.21,a))
      const tip=add(p,polar(.26-ring*.059,.56+ring*.022,a))
      const mid=mul(add(base,tip),.5)
      const width=.175-ring*.026
      const at=(t:number,s:number)=>add(add(mul(base,1-t),mul(tip,t)),
        add(polar(Math.sin(t*Math.PI)*.18,.01,a),polar(Math.sin(t*Math.PI)*width*s,0,a+Math.PI/2)))
      for(let j=0;j<8;j++) for(let k=0;k<6;k++) {
        const x=at(j/8,k/3-1), y=at((j+1)/8,k/3-1), z=at((j+1)/8,(k+1)/3-1), w=at(j/8,(k+1)/3-1)
        const pigment=blend(blend(pink,cream,ring*.09),rose,.13+j*.089)
        m.quad(x,y,z,w,pigment,.37);m.quad(w,z,y,x,pigment,.37)
      }
      m.tube(base,mid,.012,.007,blend(rose,pink,.64),4,.39)
    }
  }
  m.ellipsoid([0,.40,0],[.141,.114,.141],brightGold,.55,18,11)
  for(let i=0;i<11;i++) m.ellipsoid(polar(.128,.47,i*TAU/11),[.024,.024,.024],gold,.6,8,5)
}

function halloween(m:Mesh) {
  pedestal(m,color(0x44324f),brass,1.10)
  const orange=color(0xe86c2d), hot=color(0xffb554), ink=color(0x36152a)
  m.contact([0,-1.13,0],1.04,.79,.54)
  m.contact([.76,-1.13,.32],.23,.20,.48)
  m.light([-.295,.06,.844],hot,.24,.67,.12)
  m.light([.295,.06,.844],hot,.24,.67,.12)
  m.light([0,-.42,.878],color(0xff9c49),.27,.73,.158)
  m.ellipsoid([0,-.23,0],[.98,.83,.79],orange,.48,70,26,v=>v,.091)
  m.tube([0,.56,0],[.072,.77,0],.102,.082,fir,8,.26)
  m.tube([.072,.77,0],[.23,.91,0],.082,.053,wood,8,.24)
  stemLeaf(m,[.08,.70,0],.42,-.14,jade)
  const face=(outline:[number,number][],pigment:Color,depth:number,x:number,y:number,sz=1)=>{
    const v=(a:number,b:number):Vec=>{
      const X=x+a*sz,Y=y+b*sz
      const angle=Math.acos(Math.min(.99,Math.max(-.99,X/.98)))
      return [X,Y,.79*Math.sqrt(Math.max(.01,1-(X/.98)**2-((Y+.23)/.83)**2))*(1+.091*Math.cos(angle*10))+.025+depth]
    }
    const center=v(0,0)
    outline.forEach(([a,b],i)=>{ const [x,y]=outline[(i+1)%outline.length]!;m.tri(center,v(a,b),v(x,y),pigment,pigment===hot?1:.24) })
  }
  for(const s of [-1,1]) {
    const shape:[number,number][]=[[-.17,-.075],[.166,-.075],[-s*.068,.162]]
    face(shape,ink,.07,s*.325,.045)
    face(shape,hot,.085,s*.325,.032,.73)
  }
  const mouth:[number,number][]=[[-.40,.04],[-.23,-.014],[-.16,.05],[-.105,-.028],[.15,-.028],[.21,.055],[.40,.05],[.28,-.13],[0,-.193],[-.28,-.126]]
  face(mouth,ink,.084,0,-.375);face(mouth,hot,.10,0,-.391,.69)
  present(m,[.76,-.995,.32],.22,plum,hot,-.21)
}

function books(m:Mesh) {
  pedestal(m,navy,gold,1.08)
  m.contact([-.05,-1.13,0],.91,.72,.60)
  m.light([-.61,.43,.32],color(0xffd8b5),1.22,.26)
  m.light([.59,-.24,-.39],color(0xbed3ea),.79,.17)
  for(let i=0;i<4;i++) {
    const y=-.96+i*.26,p:Vec=[i%2?.079:-.052,y,0], a=[-.17,.21,-.24,.11][i]!
    const w=1.55-i*.17,d=1.15-i*.112,j=[navy,jade,ruby,color(0x476a8c)][i]!
    const local=(v:Vec)=>add(p,rot(v,a))
    m.box(p,[w,.196,d],cream,a,.25)
    m.box(local([0,.108,0]),[w+.074,.045,d+.078],j,a,.52)
    m.box(local([0,-.108,0]),[w+.074,.044,d+.078],j,a,.52)
    m.box(local([-w*.5,.001,0]),[.086,.219,d+.060],j,a,.59)
    const trim=blend(j,gold,.43)
    for(const y of [-.079,.079]) m.box(local([-w*.545,y,0]),[.014,.013,d*.93],trim,a,.52)
    for(let q=0;q<6;q++) {
      m.box(local([.032,-.069+q*.027,d*.501]),[w*.94,.006,.005],blend(cream,brass,.49),a,.11)
    }
    for(const z of [-.31,.31]) m.box(local([-w*.51,0,z]),[.097,.217,.035],gold,a,.65)
  }
  m.ellipsoid([-.14,.269,.06],[.29,.31,.285],ruby,.92,32,20,v=>v,.032)
  m.tube([-.14,.54,.06],[-.12,.698,.05],.021,.015,wood,8,.41)
  stemLeaf(m,[-.13,.615,.05],.27,-.4,jade)
  const a:Vec=[-.76,-.82,.52], b:Vec=[.68,-.65,.64], c:Vec=[.87,-.63,.659]
  m.tube(a,b,.048,.046,brightGold,6,.54)
  m.tube(b,c,.046,.012,wood,6,.22)
  m.tube(c,[.922,-.624,.665],.012,0,navy,6,.31)
  m.tube([-.87,-.833,.511],a,.05,.05,pink,8,.37)
}

const models = {
  christmas, newYear:fireworks, tet, womensDay:bouquet, hungKings:drum, aprilMay:dove, nationalDay:flag, midAutumn,
  vietnamWomensDay:lotus, halloween, teachersDay:books,
} satisfies Record<SeasonalModelId, (mesh: Mesh) => void>

const tones = {
  christmas: {key:[1,.9,.74], fill:[.48,.68,.62]},
  newYear: {key:[.87,.91,1], fill:[.62,.60,.91]},
  tet: {key:[1,.83,.61], fill:[.78,.50,.34]},
  womensDay: {key:[1,.92,.92], fill:[.66,.49,.68]},
  hungKings: {key:[1,.87,.61], fill:[.47,.66,.55]},
  aprilMay: {key:[1,.97,.88], fill:[.56,.75,.77]},
  nationalDay: {key:[1,.9,.78], fill:[.75,.43,.34]},
  midAutumn: {key:[1,.87,.65], fill:[.53,.60,.87]},
  vietnamWomensDay: {key:[1,.93,.89], fill:[.44,.69,.62]},
  halloween: {key:[1,.79,.56], fill:[.56,.46,.74]},
  teachersDay: {key:[1,.89,.72], fill:[.52,.65,.78]},
} satisfies Record<SeasonalModelId, SceneTone>

export function buildSeasonalModel(id:SeasonalModelId) {
  const mesh = new Mesh(tones[id])
  models[id](mesh)
  return mesh.finish()
}
