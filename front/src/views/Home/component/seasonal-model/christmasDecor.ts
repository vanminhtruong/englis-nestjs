import { Mesh, TAU, add, blend, color, polar, rot, type Vec } from './mesh'

import type { SwagObstacle } from './christmasSwags'

const spruceWire=color(0x343831), socket=color(0x302b27), copper=color(0xa67943)
const antique=color(0xc49754), ruby=color(0xab3338), red=color(0xc44c4e)
const ivory=color(0xf2dfbd), flax=color(0xdbba91), spruce=color(0x426d57)
const frost=color(0xd7f0ed), ice=color(0x83c3d6), glacier=color(0x578da9), silver=color(0xbedbd9)

export function addChristmasCord(mesh:Mesh, cloth:(radius:number,angle:number)=>Vec) {
  const point=(x:number,z:number,lift=0):Vec=>{
    const surface=cloth(Math.hypot(x,z),Math.atan2(z,x))
    return [x,surface[1]+lift,z]
  }
  const cable=(curve:readonly (readonly [number,number])[],t:number):Vec=>{
    const a=1-t, weights=[a*a*a,3*a*a*t,3*a*t*t,t*t*t]
    let x=0,z=0
    for(let i=0;i<4;i++){ x+=curve[i]![0]*weights[i]!;z+=curve[i]![1]*weights[i]! }
    return point(x,z,.016+.013*Math.sin(t*Math.PI)**2)
  }
  const curves=[
    [[.055,.095],[.195,.10],[.10,.60],[.296,.656]],
    [[.296,.656],[.50,.725],[.568,.499],[.655,.495]],
  ] as const
  for(const curve of curves) for(let i=0;i<16;i++){
    const a=cable(curve,i/16),b=cable(curve,(i+1)/16)
    mesh.tube(a,b,.011,.011,spruceWire,7,.49,false)
    if(i%4===0)mesh.contact([a[0],a[1]-.019,a[2]],.08,.046,.35)
  }

  // A small raised inline controller resting on the cloth. Its cap is the
  // actual anchor used to project the accessible browser button.
  const base=point(.751,.495,.030)
  const yaw=-.12
  const at=(v:Vec)=>add(base,rot(v,yaw))
  mesh.contact(point(.752,.493),.17,.105,.53)
  mesh.box(base,[.198,.052,.113],socket,yaw,.41)
  mesh.box(at([0,.025,0]),[.18,.012,.103],blend(socket,copper,.53),yaw,.55)
  mesh.box(at([.004,.032,0]),[.157,.017,.087],blend(socket,copper,.19),yaw,.52)
  mesh.box(at([-.017,.042,.001]),[.087,.016,.064],blend(socket,copper,.28),yaw,.39)
  mesh.tube(at([-.123,-.009,0]),at([-.095,-.002,0]),.015,.018,spruceWire,8,.42)
  mesh.tube(at([.098,-.003,0]),at([.139,-.013,-.002]),.015,.011,spruceWire,8,.42)
  mesh.ellipsoid(at([.052,.043,.007]),[.011,.006,.010],copper,.77,10,6,v=>rot(v,yaw))
  const glyph=(a:number):Vec=>at([-.018+.014*Math.cos(a),.051,.004+.015*Math.sin(a)])
  for(let i=0;i<11;i++) mesh.tube(glyph(-.91+i*5.02/11),glyph(-.91+(i+1)*5.02/11),.0016,.0016,ivory,4,.49,false)
  mesh.tube(at([-.018,.051,-.015]),at([-.018,.051,.001]),.0016,.0016,ivory,4,.48,false)
  mesh.anchorControl(at([0,.046,0]))
}

type OrnamentType='cane'|'stocking'|'bell'|'flake'|'bow'|'cone'|'icicle'|'crystals'|'frostBall'|'hook'|'taffy'|'peppermint'

export function addChristmasOrnaments(mesh:Mesh,crown:(u:number)=>number,lamps:readonly Vec[]) {
  const fixtures: readonly [OrnamentType,number,number,number][]=[
    ['cane',.27,1.12,1.04],['stocking',.42,1.84,.94],['bell',.52,.80,.83],['flake',.66,1.41,.72],
    ['bow',.22,2.52,.84],['cane',.49,2.68,.86],['cone',.33,.17,.92],['stocking',.19,-.20,.95],
    ['bell',.40,-1.22,1.00],['cane',.28,-2.18,.98],['flake',.55,-2.67,.82],
    ['stocking',.30,3.02,.88],['cane',.73,-.21,.67],['bow',.60,-.74,.84],
    ['cone',.23,-2.88,.88],['bell',.53,3.61,.83],['flake',.36,2.97,.76],
    // Distribute ice over the full turn. Longer shapes hang in lower boughs.
    ['icicle',.17,.80,1.01],['icicle',.31,1.64,.88],['icicle',.49,1.12,.85],
    ['icicle',.62,.59,.78],['icicle',.27,2.32,.93],['icicle',.43,3.07,.93],
    ['icicle',.19,-1.05,1.02],['icicle',.38,-2.52,.93],['icicle',.55,-1.91,.82],
    ['icicle',.68,-2.93,.75],
    ['flake',.37,.56,.95],['flake',.51,1.94,.99],['flake',.25,1.95,.89],
    ['flake',.70,2.17,.71],['flake',.46,-.69,.94],['flake',.35,-1.68,.93],
    ['flake',.60,3.18,.83],
    ['crystals',.24,.34,.81],['crystals',.52,2.38,.79],['crystals',.37,-.05,.88],
    ['crystals',.26,-1.56,.92],['crystals',.46,-2.94,.84],['crystals',.68,-.91,.69],
    ['frostBall',.31,2.68,.98],['frostBall',.56,1.43,.86],['frostBall',.29,-.63,.99],
    ['frostBall',.42,-1.96,.86],['frostBall',.63,-2.26,.77],
    ['cane',.33,-2.95,.87],['stocking',.33,-.90,.86],['bow',.47,1.56,.76],
    ['bell',.17,2.06,.94],['stocking',.57,-1.28,.73],['bow',.52,-2.31,.83],
    // Stagger the sweets and stockings between cold ornaments without
    // stacking one ornament directly above another in the same view.
    ['cane',.21,1.50,.92],['cane',.39,.49,.85],['cane',.56,2.14,.79],
    ['cane',.46,-.44,.87],['cane',.39,-1.56,.91],['cane',.60,-2.64,.76],
    ['stocking',.22,1.88,.91],['stocking',.39,1.18,.83],['stocking',.29,.56,.86],
    ['stocking',.49,-.98,.80],['stocking',.39,-2.33,.92],['stocking',.58,3.01,.72],
    ['hook',.32,1.85,.91],['hook',.54,1.02,.78],['hook',.42,2.56,.87],
    ['hook',.28,.18,.91],['hook',.55,-.26,.82],['hook',.27,-1.20,.96],
    ['hook',.47,-1.77,.85],['hook',.65,-3.03,.72],
    ['taffy',.31,1.43,1.03],['taffy',.46,.99,.88],['taffy',.23,2.23,.96],
    ['taffy',.60,2.24,.82],['taffy',.24,-.07,.94],['taffy',.33,-1.45,1.01],
    ['taffy',.47,-2.68,.94],['taffy',.32,3.16,.89],
    ['peppermint',.26,1.22,.87],['peppermint',.49,1.44,.88],['peppermint',.34,2.28,.91],
    ['peppermint',.35,-.29,.91],['peppermint',.56,-1.63,.84],['peppermint',.24,-2.61,.90],
    // Smaller ornaments climb right up into the narrow crown.
    ['cane',.76,.91,.53],['hook',.84,1.20,.45],['stocking',.68,1.62,.52],
    ['taffy',.81,2.37,.54],['peppermint',.73,2.88,.58],['bell',.78,.19,.55],
    ['icicle',.77,1.97,.55],['flake',.84,-.16,.51],['frostBall',.76,-1.40,.55],
    ['cane',.83,-1.22,.50],['hook',.87,-2.60,.45],['taffy',.74,-2.06,.59],
    ['stocking',.70,-.51,.55],['peppermint',.83,-3.07,.51],['bow',.87,2.79,.47],
    ['crystals',.79,3.49,.53],['flake',.89,.81,.44],['taffy',.92,-.56,.40],
    ['peppermint',.92,2.89,.38],['hook',.94,1.48,.36],['bow',.94,-2.18,.37],
    ['flake',.976,.65,.31],['hook',.981,1.90,.28],['peppermint',.971,2.92,.29],
    ['cane',.977,-.60,.32],['taffy',.980,-1.83,.31],['frostBall',.965,-2.72,.33],
    ['stocking',.123,.46,.77],['taffy',.114,1.02,.82],['cane',.128,1.78,.79],
    ['peppermint',.136,2.30,.78],['hook',.131,2.94,.77],['icicle',.124,-2.38,.68],
    ['bell',.139,-1.92,.76],['bow',.121,-1.01,.81],['frostBall',.135,-.39,.74],
    ['cane',.66,1.87,.56],['hook',.70,.21,.53],['taffy',.62,-2.70,.65],
    // A dense, miniature cluster around the apex. The same physical
    // clearance solver keeps the golden topper and the wire bulbs open.
    ['taffy',.815,.54,.49],['stocking',.879,.94,.41],['frostBall',.968,1.24,.27],
    ['hook',.963,.14,.29],['cane',.885,1.95,.38],['peppermint',.910,2.37,.39],
    ['icicle',.864,-.19,.39],['flake',.904,-.97,.38],['bow',.972,-1.30,.28],
    ['taffy',.868,-1.58,.45],['hook',.921,-2.12,.32],['frostBall',.913,-2.54,.34],
    ['stocking',.895,3.28,.36],['peppermint',.793,-3.09,.48],['flake',.964,2.52,.31],
    ['bell',.872,2.75,.40],
  ]
  const obstacles:SwagObstacle[]=[]
  const lengths:Record<OrnamentType,number>={
    cane:.24,stocking:.19,bell:.16,flake:.16,bow:.16,cone:.19,icicle:.245,crystals:.235,
    frostBall:.14,hook:.18,taffy:.112,peppermint:.13,
  }
  const offsets=[0,.14,-.14,.27,-.27,.41,-.41,.58,-.58,.73,-.73]
  for(const [style,originalHeight,originalAngle,baseScale] of fixtures){
    const showFront=style==='stocking'||style==='taffy'||style==='peppermint'
    const atBranch=(h:number,a:number)=>polar(crown(h)*(showFront?1.034:.998),-.84+h*2.19-.105,a)
    const clearance=(p:Vec,a:number,scale:number)=>{
      const c=Math.cos(a),s=Math.sin(a), length=lengths[style]*scale
      let overlap=0
      for(const lamp of lamps){
        const dy=lamp[1]-p[1]
        if(dy>.057 || dy < -length-.026)continue
        const dx=lamp[0]-p[0], dz=lamp[2]-p[2]
        const sideways=Math.abs(-dx*s+dz*c), depth=dx*c+dz*s
        const margin=.029+scale*(style==='taffy'||style==='stocking'?.087:.068)
        if(sideways>=margin || depth>.091 || depth<-.111) continue
        const cappedHeight=Math.max(0,-length-dy,dy-.037)
        overlap+=(1-sideways/margin)*(1-Math.min(1,cappedHeight/.026))
      }
      return overlap
    }

    // Find a nearby twig that keeps its ornament's projected footprint away
    // from the actual cord bulbs. Keep choices object-space, not view-facing.
    let height=originalHeight, angle=originalAngle, scale=baseScale
    let best=Infinity
    for(const factor of [1,.87]){
      for(const hOffset of [0,.020,-.024]){
        const h=Math.min(.984,Math.max(.108,originalHeight+hOffset))
        for(const d of offsets){
          const a=originalAngle+d,p=atBranch(h,a)
          const blocked=clearance(p,a,baseScale*factor)
          const score=blocked*7+Math.abs(d)*.28+Math.abs(hOffset)*3+((1-factor)*.52)
          if(score<best){ best=score;height=h;angle=a;scale=baseScale*factor }
        }
      }
      if(best<.15)break
    }
    const center=atBranch(height,angle)
    const length=lengths[style]*scale
    obstacles.push({center:[center[0],center[1]-length*.38,center[2]],radius:Math.max(.026,length*.37),weight:.82})
    obstacles.push({center:[center[0],center[1]-length*.74,center[2]],radius:Math.max(.021,length*.28),weight:.56})
    const heading=Math.PI/2-angle
    const at=(x:number,y:number,z=0):Vec=>add(center,rot([x*scale,y*scale,z*scale],heading))
    const smear=(x:number,y:number,z:number,rx:number,ry:number,rz:number,pigment:Vec,polish=.32)=>
      mesh.ellipsoid(at(x,y,z),[rx*scale,ry*scale,rz*scale],pigment,polish,scale<.60?8:10,scale<.60?5:7,v=>rot(v,heading))
    const twigLine=(a:Vec,b:Vec,ra:number,rb:number,ink:Vec,sides=6,polish=.53)=>
      mesh.tube(a,b,ra*scale,rb*scale,ink,scale<.60?Math.min(sides,6):sides,polish,false)

    // A real wire J hook curls around the branch above each hanging ornament.
    const h=(t:number)=>at(.013*Math.cos(t),.033+.018*Math.sin(t),-.021+.009*Math.cos(t))
    for(let i=0;i<7;i++)twigLine(h(i*.70),h((i+1)*.70),.0031,.0031,antique,5,.75)
    twigLine(h(0),at(.013,-.018,-.004),.003,.003,antique,5,.68)

    const crystal=(x:number,y:number,z:number,width:number,length:number,lean:number)=>{
      // Six facets, a beveled shoulder and a long asymmetrical point.
      const ring=(f:number,a:number,r:number)=>at(x+lean*f+r*Math.cos(a),y-length*f,z+r*Math.sin(a))
      const cap=at(x,y+.012,z), tip=at(x+lean,y-length,z+.004)
      for(let k=0;k<6;k++){
        const a=k*TAU/6,b=(k+1)*TAU/6, tone=k%3===0?frost:k%3===1?ice:silver
        const p=ring(.07,a,width*.78), q=ring(.07,b,width*.78)
        const r=ring(.31,a,width),u=ring(.31,b,width)
        const v=ring(.73,a,width*.47),w=ring(.73,b,width*.47)
        mesh.tri(cap,p,q,blend(tone,frost,.35),.82)
        mesh.quad(p,r,u,q,tone,.91)
        mesh.quad(r,v,w,u,blend(tone,glacier,.29),.93)
        mesh.tri(v,tip,w,blend(tone,ice,.53),.94)
      }
    }

    if(style==='taffy'){
      const wrapper=angle<0?blend(spruce,ice,.36):height>.42?red:ruby
      const seam=blend(wrapper,ivory,.62)
      smear(0,-.076,.021,.046,.028,.029,wrapper,.81)
      twigLine(at(-.013,-.075,.045),at(.014,-.075,.045),.0038,.0038,seam,5,.75)
      for(const side of [-1,1]){
        // Fan-folded paper at both twists, giving the candy a real depth edge.
        const knot=at(side*.038,-.076,.023), fold=at(side*.059,-.071,.030)
        const a=at(side*.083,-.052,.012),b=at(side*.087,-.078,.018),c=at(side*.079,-.095,.011)
        mesh.tri(knot,a,fold,seam,.63);mesh.tri(fold,a,b,wrapper,.76)
        mesh.tri(fold,b,c,blend(wrapper,ivory,.22),.58);mesh.tri(knot,fold,c,wrapper,.61)
        mesh.tri(knot,c,b,blend(wrapper,socket,.28),.51);mesh.tri(knot,b,a,wrapper,.61)
      }
    }else if(style==='peppermint'){
      twigLine(at(0,-.083,.009),at(0,-.083,.041),.043,.043,ivory,18,.73)
      for(const side of [-1,1]){
        const z=side===1?.042:.008
        const center=at(0,-.083,z)
        const curl=(a:number,r:number)=>at(r*Math.cos(a+(r/.043)*.52),-.083+r*Math.sin(a+(r/.043)*.52),z)
        for(let k=0;k<18;k++){
          const a=k*TAU/18,b=(k+1)*TAU/18, finish=k%3===0?red:ivory
          const x=curl(a,.020), y=curl(b,.020), p=curl(a,.043), q=curl(b,.043)
          if(side===1){
            mesh.tri(center,x,y,finish,.73);mesh.quad(x,p,q,y,finish,.72)
          }else{
            mesh.tri(center,y,x,finish,.73);mesh.quad(y,q,p,x,finish,.72)
          }
        }
      }
    }else if(style==='hook'){
      const brass=blend(antique,ivory,.24)
      const top=(f:number)=>at(.036*f,-.034-.088*f,.023)
      for(let i=0;i<6;i++)twigLine(top(i/6),top((i+1)/6),.0073,.0073,i===2||i===3?red:brass,7,.84)
      const curve=(a:number)=>at(.002+.034*Math.cos(a),-.122+.046*Math.sin(a),.024)
      for(let i=0;i<12;i++){
        twigLine(curve(-i*3.47/12),curve(-(i+1)*3.47/12),.0074,.0074,i%4===1?copper:brass,7,.86)
      }
      smear(-.030,-.106,.025,.008,.009,.008,brass,.83)
    }else if(style==='icicle'){
      crystal(-.007,-.025,.026,.027,.219,.018)
      crystal(.020,-.063,.030,.013,.120,-.004)
      twigLine(at(.004,-.018,.024),at(.004,-.036,.026),.004,.005,silver,5,.73)
    }else if(style==='crystals'){
      crystal(-.020,-.052,.025,.024,.161,-.021)
      crystal(.016,-.026,.029,.026,.192,.016)
      crystal(.040,-.074,.018,.016,.122,.025)
      crystal(-.034,-.079,.012,.015,.108,-.022)
    }else if(style==='frostBall'){
      smear(0,-.089,.025,.043,.044,.044,blend(ice,silver,.57),.83)
      twigLine(at(0,-.027,.024),at(0,-.048,.025),.011,.013,silver,8,.72)
      for(const y of [-.113,-.071]){
        const radius=.043*Math.sqrt(1-((y+.089)/.045)**2)
        const p=(a:number)=>at(radius*Math.cos(a),y+.004*Math.sin(4*a),.025+radius*Math.sin(a))
        for(let k=0;k<12;k++)twigLine(p(k*TAU/12),p((k+1)*TAU/12),.0025,.0025,frost,4,.54)
      }
    }else if(style==='cane'){
      // Alternating opaque glaze bands on a genuine tubular candy cane.
      const arc=(t:number)=>at(-.027+.057*Math.cos(t),-.071+.058*Math.sin(t),.015)
      for(let i=0;i<13;i++) {
        const a=arc(i*Math.PI/13),b=arc((i+1)*Math.PI/13)
        twigLine(a,b,.016,.016,i%4<2?ivory:red,7,.63)
      }
      for(let i=0;i<9;i++){
        const y=-.070-.017*i
        twigLine(at(.030,y,.015),at(.030,y-.017,.015),.016,.016,i%4<2?red:ivory,7,.63)
      }
      smear(.030,-.224,.015,.015,.012,.015,ivory,.58)
    }else if(style==='stocking'){
      // Curved wool toe, fur cuff, heel stitching and small knitted ribs.
      smear(0,-.089,0,.042,.081,.027,ruby,.16)
      smear(-.030,-.158,.006,.064,.032,.028,ruby,.16)
      smear(-.075,-.157,.013,.023,.024,.023,blend(ruby,flax,.35),.18)
      mesh.box(at(0,-.037,.002),[.10*scale,.038*scale,.063*scale],ivory,heading,.14)
      for(let j=0;j<5;j++) {
        const x=-.042+j*.021
        twigLine(at(x,-.048,.035),at(x+.003,-.023,.035),.0028,.0028,flax,4,.11)
        twigLine(at(-.027,-.070-j*.016,.026),at(-.024,-.078-j*.016,.027),.0019,.0019,blend(ruby,ivory,.46),4,.15)
      }
    }else if(style==='bell'){
      twigLine(at(0,-.031),at(0,-.056),.011,.019,antique,10,.73)
      twigLine(at(0,-.055),at(0,-.113),.019,.041,antique,12,.78)
      twigLine(at(0,-.112),at(0,-.129),.041,.054,copper,12,.66)
      twigLine(at(0,-.129),at(0,-.137),.054,.055,antique,12,.83)
      twigLine(at(0,-.08),at(.008,-.147,.002),.004,.004,copper,6,.65)
      smear(.008,-.149,.004,.012,.012,.012,antique,.76)
    }else if(style==='flake'){
      for(let ray=0;ray<6;ray++){
        const d=ray*TAU/6,xy=(r:number,a:number)=>at(r*Math.sin(a),-.092+r*Math.cos(a),.014)
        twigLine(xy(0,d),xy(.073,d),.0051,.0024,frost,5,.73)
        twigLine(xy(.043,d),xy(.060,d),.0028,.0023,ice,4,.81)
        for(const sign of [-1,1]){
          const x=.037*Math.sin(d)+.019*Math.sin(d+sign*.94)
          const y=.037*Math.cos(d)+.019*Math.cos(d+sign*.94)
          twigLine(xy(.035,d),at(x,y-.092,.014),.003,.0018,frost,4,.49)
        }
      }
    }else if(style==='bow'){
      for(const side of [-1,1]){
        const knot=at(0,-.074,.004), edge=at(side*.059,-.045,.004), end=at(side*.068,-.095,.007)
        const fold=at(side*.032,-.067,.020)
        mesh.tri(knot,edge,fold,red,.37);mesh.tri(fold,edge,end,ruby,.42);mesh.tri(knot,fold,end,red,.45)
        mesh.tri(knot,at(side*.033,-.092,.023),at(side*.023,-.159,.016),ruby,.37)
      }
      smear(0,-.075,.012,.015,.015,.011,ruby,.48)
    }else{
      twigLine(at(0,-.026),at(0,-.171),.008,.004,copper,7,.21)
      for(let j=0;j<6;j++) for(let n=0;n<5;n++){
        const a=n*TAU/5+j*.72
        const radius=(.19+.75*Math.sin(Math.PI*(j+.85)/7))*.034
        const p=at(radius*Math.cos(a),-.065-j*.02,radius*Math.sin(a))
        const q=at((radius+.013)*Math.cos(a),-.084-j*.02,(radius+.013)*Math.sin(a))
        mesh.tri(p,q,add(p,rot(polar(.017,-.008,a+.97),heading)),blend(copper,flax,.23+.09*(n%3)),.18)
      }
    }
    if(style==='bell'||style==='cane'){
      // Grazing evergreen rim gives the attachment a little shade and depth.
      twigLine(at(.010,.040,-.030),at(.018,.044,-.006),.0027,.0021,spruce,4,.2)
    }
  }
  obstacles.push(...addMerryLettering(mesh,crown,lamps))
  return obstacles
}

const lettering:Record<string,readonly (readonly (readonly [number,number])[])[]>={
  M:[[[0,0],[0,1],[.50,.46],[1,1],[1,0]]],
  E:[[[1,1],[0,1],[0,0],[1,0]],[[0,.52],[.77,.52]]],
  R:[[[0,0],[0,1],[.78,1],[1,.81],[1,.65],[.76,.52],[0,.52]],[[.53,.52],[1,0]]],
  Y:[[[0,1],[.5,.53],[1,1]],[[.5,.53],[.5,0]]],
  C:[[[1,.87],[.80,1],[.21,1],[0,.80],[0,.22],[.19,0],[.82,0],[1,.13]]],
  H:[[[0,0],[0,1]],[[1,0],[1,1]],[[0,.50],[1,.50]]],
  I:[[[.16,1],[.84,1]],[[.50,1],[.50,0]],[[.16,0],[.84,0]]],
  S:[[[1,.86],[.79,1],[.19,1],[0,.82],[.03,.64],[.83,.42],[1,.22],[.81,0],[.18,0],[0,.13]]],
  T:[[[0,1],[1,1]],[[.50,1],[.50,0]]],
  A:[[[0,0],[.5,1],[1,0]],[[.22,.43],[.78,.43]]],
}

function addMerryLettering(mesh:Mesh,crown:(u:number)=>number,lamps:readonly Vec[]) {
  const trim=color(0xdda75d), text=color(0xffe7b0)
  // Pick a front-facing branch with the least risk of screening the lights.
  let facing=1.23, h=.59, best=Infinity
  for(const u of [.59,.545,.64,.513,.67,.575])for(const a of [1.23,1.04,1.41,.91,1.60]){
    const p=polar(crown(u)*1.054,-.84+2.19*u-.095,a)
    const c=Math.cos(a),s=Math.sin(a)
    let blocks=0
    for(const l of lamps){
      if(Math.abs(l[1]-p[1])>.113)continue
      const dx=l[0]-p[0],dz=l[2]-p[2]
      if(Math.abs(-dx*s+dz*c)<.277 && dx*c+dz*s<.05 && dx*c+dz*s>-.15)blocks++
    }
    const score=3*blocks+Math.abs(u-.59)*2+Math.abs(a-1.23)*1.65
    if(score<best){best=score;h=u;facing=a}
  }
  const base=polar(crown(h)*1.054,-.84+2.19*h-.095,facing)
  const heading=Math.PI/2-facing
  const at=(x:number,y:number,z=0):Vec=>add(base,rot([x,y,z],heading))
  const letter=(word:string,y:number,step:number,width:number,height:number)=>{
    const start=-((word.length-1)*step+width)/2
    for(let i=0;i<word.length;i++) for(const path of lettering[word[i]!]??[]){
      for(let j=0;j+1<path.length;j++){
        const [ax,ay]=path[j]!,[bx,by]=path[j+1]!,x=start+i*step
        mesh.tube(at(x+ax*width,y+ay*height,.034),at(x+bx*width,y+by*height,.034),
          .0037,.0037,text,6,.78,false)
      }
    }
  }
  letter('MERRY',.016,.056,.041,.053)
  letter('CHRISTMAS',-.063,.047,.034,.050)
  // Thin wires behind the gold strokes support the two rows. No face,
// perimeter frame or background is drawn.
  mesh.tube(at(-.132,.018,.031),at(.131,.018,.031),.0011,.0011,trim,4,.48,false)
  mesh.tube(at(-.205,-.062,.031),at(.204,-.062,.031),.0011,.0011,trim,4,.48,false)
  for(const side of [-1,1]){
    mesh.tube(at(side*.12,.069,.032),at(side*.075,.121,-.02),.0023,.0023,trim,5,.69,false)
    mesh.tube(at(side*.12,.017,.032),at(side*.129,-.013,.032),.0014,.0014,trim,4,.51,false)
    mesh.tube(at(side*.075,.121,-.02),at(.018,.159,-.032),.0033,.0033,trim,5,.73,false)
  }
  const hook=(a:number)=>at(.019+.018*Math.cos(a),.170+.020*Math.sin(a),-.034)
  for(let k=0;k<10;k++)mesh.tube(hook(-.70+k*.49),hook(-.70+(k+1)*.49),.0039,.0039,trim,5,.76,false)
  return [-.165,-.055,.055,.165].map(x=>({center:at(x,.006,.034),radius:.071,weight:2.5}))
}
