import { GLOW_STRIDE, type SceneMesh } from './lighting'
import type { ChaseCue } from './christmasChase'
import type { Vec } from './mesh'
import { packSceneVertices } from './packedScene'
import { createHalloweenBatLayer } from './halloweenBats'

const project = `
uniform vec4 uTurns;
vec3 turn(vec3 v) {
  float z = v.z*uTurns.y-v.x*uTurns.x;
  return vec3(v.x*uTurns.y+v.z*uTurns.x,v.y*uTurns.w+z*uTurns.z,z*uTurns.w-v.y*uTurns.z);
}`;

const vertexShader = `
attribute vec3 aPosition,aNormal;
attribute vec4 aMaterial;
#ifndef HALLOWEEN_MESH
attribute vec4 aSequence,aBounce;
uniform vec2 uChase;
#endif
uniform float uDark;
uniform vec3 uKeyTint,uFillTint;
varying mediump vec3 vColor;
${project}
void main() {
  vec3 p = turn(aPosition*2.);
  vec3 n = turn(aNormal);
  float key = max(0.,dot(n,vec3(-.438,.794,.420)));
  float bounce = max(0.,dot(n,vec3(.706,.397,-.586)));
  float sheen = max(0.,dot(n,vec3(-.237,.43,.871)));
  float sheen2 = sheen*sheen;
  float sheen4 = sheen2*sheen2;
  float sheen8 = sheen4*sheen4;
  float glint = mix(sheen4*.46,sheen8*sheen8,aMaterial.a)*aMaterial.a;
  float edge = max(0.,1.-abs(n.z));
  float sky = mix(.40,.46,uDark) + .14*(n.y*.5+.5);
  float height = clamp(.92+aPosition.y*.24,.74,1.12);
  vec3 material=aMaterial.rgb;
  float emission=clamp((aMaterial.a-.97)*34.,0.,1.);
#ifndef HALLOWEEN_MESH
  if(uChase.x<0.){
    material=mix(aSequence.rgb,aMaterial.rgb,uChase.y);
    if(aSequence.a>0.){
      material=mix(aSequence.rgb*.23,aMaterial.rgb,uChase.y);
      emission=uChase.y;
    }
  }else if(uChase.x>0. && (aSequence.a>0. || aBounce.y+aBounce.w>.001)){
    material=aSequence.rgb;
    // The two strongest nearby fixtures are baked into the receiver buffer.
    // Animate a single light without recalculating light attenuation per vertex.
    float echo=0.;
    if(abs(aBounce.x-uChase.x)<.0015) echo=aBounce.y;
    if(abs(aBounce.z-uChase.x)<.0015) echo=aBounce.w;
    material+=vec3(1.,.86,.61)*echo*uChase.y*(.21+.79*material);
    if(aSequence.a>0.){
      float power=(abs(aSequence.a-uChase.x)<.0015) ? uChase.y : 0.;
      material=mix(aMaterial.rgb*.23,max(material,aMaterial.rgb),power);
      emission=power;
    }
  }
#endif
  vec3 diffuse = material*(vec3(sky)+uKeyTint*.53*key+uFillTint*.21*bounce)*height;
  vec3 lit = diffuse+uKeyTint*glint*.33+uFillTint*edge*edge*bounce*(.085+.073*uDark);
  vColor=clamp(mix(lit,max(lit,material),emission),0.,1.);
  gl_Position=vec4(p.xy*.677,-.248*p.z,1.-.105*p.z);
}`;

const fragmentShader = `
precision mediump float;
varying vec3 vColor;
void main() { gl_FragColor=vec4(vColor,1.); }`;

const glowVertexShader = `
attribute vec4 aLight,aPigment;
attribute float aOrder;
uniform float uPixels;
uniform vec2 uGlowCue;
varying mediump vec4 vLight;
${project}
void main() {
  vec3 p=turn(aLight.xyz);
  float depth=1.-.105*p.z;
  gl_Position=vec4(p.xy*.677,-.248*(p.z+.014+.26*aLight.w),depth);
  gl_PointSize=max(1.,uPixels*aLight.w*.677/depth);
  vLight=aPigment;
  if(uGlowCue.x < -1.5) vLight.a*=uGlowCue.y;
  else if(uGlowCue.x!=0. && aOrder>0.){
    float energy=(uGlowCue.x<0.||abs(aOrder-uGlowCue.x)<.1) ? uGlowCue.y : 0.;
    vLight.a*=energy;
    if(energy<.001) gl_Position=vec4(2.,2.,0.,1.);
  }
}`;

const glowFragmentShader = `
precision mediump float;
varying vec4 vLight;
void main() {
  vec2 p=gl_PointCoord*2.-1.;
  float q=max(0.,1.-dot(p,p));
  float falloff=q*q;
  float opacity=falloff*(.16+.14*falloff)*vLight.a;
  gl_FragColor=vec4(vLight.rgb*opacity,opacity);
}`;

export function startRenderer(canvas: HTMLCanvasElement, candleScene=false, detailedTree=false) {
  const gl = canvas.getContext('webgl', {
    alpha:true, antialias:!candleScene, depth:true, powerPreference:candleScene || detailedTree ? 'high-performance' : 'low-power', preserveDrawingBuffer:false
  })
  if (!gl) return undefined
  const programFrom = (vertex: string, fragment: string) => {
    const program=gl.createProgram()
    if (!program) return undefined
    for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const) {
      const shader=gl.createShader(type)
      if (!shader) { gl.deleteProgram(program); return undefined }
      gl.shaderSource(shader,source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);gl.deleteProgram(program);return undefined
      }
      gl.attachShader(program,shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if (gl.getProgramParameter(program,gl.LINK_STATUS)) return program
    gl.deleteProgram(program)
    return undefined
  }
  // Halloween never uses the per-vertex Christmas light transition attributes.
  const program=programFrom(candleScene ? '#define HALLOWEEN_MESH\n'+vertexShader : vertexShader,fragmentShader)
  const glow=programFrom(glowVertexShader,glowFragmentShader)
  const buffer=gl.createBuffer(), glowBuffer=gl.createBuffer(), sequenceBuffer=gl.createBuffer()
  if (!program || !glow || !buffer || !glowBuffer || !sequenceBuffer) {
    if(program) gl.deleteProgram(program)
    if(glow) gl.deleteProgram(glow)
    if(buffer) gl.deleteBuffer(buffer)
    if(glowBuffer) gl.deleteBuffer(glowBuffer)
    if(sequenceBuffer) gl.deleteBuffer(sequenceBuffer)
    return undefined
  }
  const vao=gl.getExtension('OES_vertex_array_object')
  const meshArray=vao?.createVertexArrayOES(), glowArray=vao?.createVertexArrayOES()
  const meshLayout=[
    ['aPosition',3,gl.SHORT,0],['aNormal',3,gl.SHORT,6],['aMaterial',4,gl.UNSIGNED_BYTE,12],
  ] as const
  const glowLayout=[['aLight',4,gl.FLOAT,0],['aPigment',4,gl.FLOAT,16],['aOrder',1,gl.FLOAT,32]] as const
  const attribs=(p:WebGLProgram,layout:readonly (readonly [string,number,number,number])[]) =>
    layout.map(([name,size,type,offset])=>({location:gl.getAttribLocation(p,name),size,type,offset}))
  const meshAttribs=attribs(program,meshLayout), glowAttribs=attribs(glow,glowLayout)
  const bind = (target:WebGLBuffer,stride:number,attributes:typeof meshAttribs,normalized:boolean) => {
    gl.bindBuffer(gl.ARRAY_BUFFER,target)
    for(const {location,size,type,offset} of attributes){
      gl.enableVertexAttribArray(location)
      gl.vertexAttribPointer(location,size,type,normalized,stride,offset)
    }
  }
  if(vao && meshArray && glowArray){
    vao.bindVertexArrayOES(meshArray);bind(buffer,16,meshAttribs,true)
    vao.bindVertexArrayOES(glowArray);bind(glowBuffer,GLOW_STRIDE*4,glowAttribs,false)
    vao.bindVertexArrayOES(null)
  }

  const sequenceLocation=gl.getAttribLocation(program,'aSequence')
  const chaseUniform=gl.getUniformLocation(program,'uChase')
  const bounceLocation=gl.getAttribLocation(program,'aBounce')
  const glowCue=gl.getUniformLocation(glow,'uGlowCue')
  const turns=gl.getUniformLocation(program,'uTurns'), dark=gl.getUniformLocation(program,'uDark')
  const tint=gl.getUniformLocation(program,'uKeyTint'), fill=gl.getUniformLocation(program,'uFillTint')
  const glowTurns=gl.getUniformLocation(glow,'uTurns'), glowPixels=gl.getUniformLocation(glow,'uPixels')
  gl.clearColor(0,0,0,0)
  gl.enable(gl.DEPTH_TEST)
  // Candle bloom adds light over the ivory core and the surrounding darker rind.
  if(candleScene) gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_COLOR,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  else gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  let vertices=0, points=0, hasSequence=false
  let elementBuffer:WebGLBuffer|null=null
  let indexed=false
  let sequenceEnabled=false
  let bats:ReturnType<typeof createHalloweenBatLayer>
  let batSetup=false
  function bindSequence(enabled:boolean) {
    sequenceEnabled=enabled
    if(sequenceLocation<0 || bounceLocation<0) return
    if(!enabled) {
      gl!.disableVertexAttribArray(sequenceLocation);gl!.disableVertexAttribArray(bounceLocation)
      return
    }
    gl!.bindBuffer(gl!.ARRAY_BUFFER,sequenceBuffer)
    gl!.enableVertexAttribArray(sequenceLocation);gl!.enableVertexAttribArray(bounceLocation)
    gl!.vertexAttribPointer(sequenceLocation,4,gl!.UNSIGNED_BYTE,true,8,0)
    gl!.vertexAttribPointer(bounceLocation,4,gl!.UNSIGNED_BYTE,true,8,4)
  }
  return {
    upload(scene: SceneMesh) {
      const {glows,tone,sequence,packed,indices}=scene
      // Keep the 16-byte vertex stride and upload only on an event change.
      if(indices) elementBuffer??=gl.createBuffer()
      indexed=!!(indices && elementBuffer)
      vertices=indexed ? indices!.length : scene.vertices.length/10
      const stream=packed && (!indices || indexed) ? packed : packSceneVertices(scene.vertices)
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
      gl.bufferData(gl.ARRAY_BUFFER,stream,gl.STATIC_DRAW)
      points=glows.length/GLOW_STRIDE
      hasSequence=!!sequence
      if(vao && meshArray && glowArray) vao.bindVertexArrayOES(meshArray)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexed ? elementBuffer : null)
      if(indexed) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices!,gl.STATIC_DRAW)
      if(sequence) {
        gl.bindBuffer(gl.ARRAY_BUFFER,sequenceBuffer)
        gl.bufferData(gl.ARRAY_BUFFER,sequence,gl.STATIC_DRAW)
      }
      bindSequence(false)
      gl.bindBuffer(gl.ARRAY_BUFFER,glowBuffer)
      gl.bufferData(gl.ARRAY_BUFFER,glows,gl.STATIC_DRAW)
      gl.useProgram(program)
      gl.uniform3f(tint,...tone.key)
      gl.uniform3f(fill,...tone.fill)
    },
    render(yaw: number,pitch: number,darkMode: boolean,cue?:ChaseCue,timeMs=0) {
      const sy=Math.sin(yaw), cy=Math.cos(yaw), sp=Math.sin(pitch), cp=Math.cos(pitch)
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.useProgram(program)
      if(vao && meshArray && glowArray) vao.bindVertexArrayOES(meshArray)
      else bind(buffer,16,meshAttribs,true)
      const enabled=!!cue && hasSequence
      if(sequenceEnabled!==enabled || !(vao && meshArray && glowArray)) bindSequence(enabled)
      gl.uniform4f(turns,sy,cy,sp,cp)
      gl.uniform1f(dark,darkMode ? 1:0)
      if(chaseUniform) gl.uniform2f(chaseUniform,enabled ? cue!.order/255 : 0,enabled ? cue!.gain : 0)
      if(indexed){
        if(!(vao && meshArray && glowArray)) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elementBuffer)
        gl.drawElements(gl.TRIANGLES,vertices,gl.UNSIGNED_SHORT,0)
      }else gl.drawArrays(gl.TRIANGLES,0,vertices)
      if(points){
        gl.useProgram(glow)
        if(vao && meshArray && glowArray) vao.bindVertexArrayOES(glowArray)
        else{
          for(const {location} of meshAttribs) gl.disableVertexAttribArray(location)
          if(sequenceLocation>=0) gl.disableVertexAttribArray(sequenceLocation)
          if(bounceLocation>=0) gl.disableVertexAttribArray(bounceLocation)
          bind(glowBuffer,GLOW_STRIDE*4,glowAttribs,false)
        }
        gl.uniform4f(glowTurns,sy,cy,sp,cp)
        gl.uniform1f(glowPixels,canvas.width)
        if(candleScene){
          const gain=1.91+.17*Math.sin(timeMs*.0047)+.11*Math.sin(timeMs*.0113)
          gl.uniform2f(glowCue,-2,gain)
        }else gl.uniform2f(glowCue,hasSequence ? cue?.order??0 : 0,cue?.gain??1)
        gl.depthMask(false)
        gl.enable(gl.BLEND)
        gl.drawArrays(gl.POINTS,0,points)
        gl.disable(gl.BLEND)
        gl.depthMask(true)
        if(!(vao && meshArray && glowArray)) for(const {location} of glowAttribs) gl.disableVertexAttribArray(location)
      }
      if(candleScene){
        if(!batSetup){batSetup=true;bats=createHalloweenBatLayer(gl,project,programFrom,vao)}
        bats?.render(sy,cy,sp,cp,darkMode,timeMs)
      }
    },
    dispose() {
      bats?.dispose()
      if(elementBuffer) gl.deleteBuffer(elementBuffer)
      if (meshArray) vao?.deleteVertexArrayOES(meshArray)
      if (glowArray) vao?.deleteVertexArrayOES(glowArray)
      gl.deleteBuffer(buffer);gl.deleteBuffer(glowBuffer);gl.deleteBuffer(sequenceBuffer)
      gl.deleteProgram(program);gl.deleteProgram(glow)
    }
  }
}

// A single still frame of the same mesh when WebGL is blocked or context is lost.
export function renderStill(canvas: HTMLCanvasElement, scene: SceneMesh, yaw: number, pitch: number, dark: boolean, chase=false, sealEdges=false) {
  const {vertices:mesh,glows,tone,sequence}=scene
  const ctx=canvas.getContext('2d')
  if (!ctx) return
  const w=canvas.width, h=canvas.height, sin=Math.sin(yaw), cos=Math.cos(yaw), si=Math.sin(pitch), co=Math.cos(pitch)
  const faces: { j:number; depth:number }[]=[]
  const flat = new Float32Array(mesh.length/10*3)
  for(let i=0,j=0;i<mesh.length;i+=10,j+=3){
    const x=mesh[i]!,y=mesh[i+1]!,z=mesh[i+2]!, z1=z*cos-x*sin, zz=z1*co-y*si
    const p=.677/(1-.105*zz)
    flat[j]=(1+(x*cos+z*sin)*p)*w/2
    flat[j+1]=(1-(y*co+z1*si)*p)*h/2;flat[j+2]=zz
    if(j%9===6) faces.push({j:j-6,depth:(flat[j-4]!+flat[j-1]!+zz)/3})
  }
  faces.sort((a,b)=>a.depth-b.depth)
  ctx.clearRect(0,0,w,h)
  if(sealEdges) {
    ctx.save()
    ctx.lineJoin='round'
    ctx.lineWidth=.80
  }
  for(const {j} of faces) {
    const a=flat[j]!,b=flat[j+1]!,c=flat[j+3]!,d=flat[j+4]!,e=flat[j+6]!,f=flat[j+7]!
    if(Math.abs((c-a)*(f-b)-(e-a)*(d-b))<.08) continue
    const i=j/3*10,nx=mesh[i+3]!,ny=mesh[i+4]!,nz=mesh[i+5]!,t=nz*cos-nx*sin
    const u=ny*co+t*si, v=t*co-ny*si
    const shade=(dark ? .54 : .49)+.16*(u*.5+.5)+.46*Math.max(0,-.438*(nx*cos+nz*sin)+.794*u+.420*v)
    const material=i/10*8, isBulb=chase && !!sequence?.[material+3]
    const emission=isBulb ? 0 : Math.min(1,Math.max(0,(mesh[i+9]!-.97)*31))
    const channel=(k:number)=>{
      const c=chase && sequence ? sequence[material+k-6]!/255 : mesh[i+k]!
      return Math.min(255,Math.round(c*(isBulb?.23:1)*(shade*(1-emission)+emission)*255))
    }
    ctx.fillStyle=`rgb(${channel(6)*(.83+.17*tone.key[0])} ${channel(7)*(.83+.17*tone.key[1])} ${channel(8)*(.83+.17*tone.key[2])})`
    ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.lineTo(e,f);ctx.closePath()
    // Adjacent antialiased paths can expose the back of a recessed opening.
    if(sealEdges) { ctx.strokeStyle=ctx.fillStyle; ctx.stroke() }
    ctx.fill()
  }
  if(sealEdges) ctx.restore()
  ctx.save()
  if(sealEdges) ctx.globalCompositeOperation='screen'
  for(let i=0;i<glows.length;i+=GLOW_STRIDE) {
    if(chase && glows[i+8]) continue
    const x=glows[i]!,y=glows[i+1]!,z=glows[i+2]!,q=z*cos-x*sin,depth=q*co-y*si
    if(depth<-.06 && (sealEdges || glows[i+3]!<.16)) continue
    const p=.677/(1-.105*depth), cx=(1+(x*cos+z*sin)*p)*w/2,cy=(1-(y*co+q*si)*p)*h/2
    const r=glows[i+3]!*p*w/2
    const pigment=[0,1,2].map(c=>Math.round(glows[i+4+c]!*255)).join(' ')
    const g=ctx.createRadialGradient(cx,cy,0,cx,cy,r)
    g.addColorStop(0,`rgb(${pigment} / ${glows[i+7]!* .38})`)
    g.addColorStop(.45,`rgb(${pigment} / ${glows[i+7]!* .12})`)
    g.addColorStop(1,`rgb(${pigment} / 0)`)
    ctx.fillStyle=g
    ctx.fillRect(cx-r,cy-r,r*2,r*2)
  }
  ctx.restore()
}

/** Only the moving point is repainted on the low-cost static 2D fallback. */
export function paintStillCue(canvas:HTMLCanvasElement,scene:SceneMesh,yaw:number,pitch:number,cue?:ChaseCue){
  const ctx=canvas.getContext('2d')
  if(!ctx) return
  const w=canvas.width,h=canvas.height
  ctx.clearRect(0,0,w,h)
  if(!cue || cue.order<1 || cue.gain<=0 || !scene.sequence) return
  const g=scene.glows,i=(cue.order-1)*GLOW_STRIDE
  const c=Math.cos(yaw),s=Math.sin(yaw),co=Math.cos(pitch),si=Math.sin(pitch)
  const x=g[i]!,y=g[i+1]!, z=g[i+2]!, q=z*c-x*s, depth=q*co-y*si
  if(q<-.005) return
  const p=.677/(1-.105*depth),cx=(1+(x*c+z*s)*p)*w/2,cy=(1-(y*co+q*si)*p)*h/2
  const r=g[i+3]!*p*w/2
  const pigment=[0,1,2].map(k=>Math.round(g[i+4+k]!*255)).join(' ')
  const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,r)
  glow.addColorStop(0,`rgb(${pigment} / ${cue.gain})`)
  glow.addColorStop(.2,`rgb(${pigment} / ${cue.gain*.7})`)
  glow.addColorStop(.36,`rgb(${pigment} / ${cue.gain*.19})`)
  glow.addColorStop(1,`rgb(${pigment} / 0)`)
  ctx.fillStyle=glow
  ctx.fillRect(cx-r,cy-r,r*2,r*2)
}

/** CSS-space projection of the actual modeled rocker, used only for its hit target. */
export function projectControl(v:Vec,yaw:number,pitch:number) {
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
  const z=v[2]*cy-v[0]*sy, depth=z*cp-v[1]*sp
  const factor=.677/(1-.105*depth)
  return {x:50+50*(v[0]*cy+v[2]*sy)*factor,y:50-50*(v[1]*cp+z*sp)*factor,depth}
}
