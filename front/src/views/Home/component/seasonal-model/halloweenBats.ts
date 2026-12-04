/** One static mesh for the flock. The GPU bends the wing joints and flies each bat. */
function batVertices() {
  type V = [number, number, number]
  const out:number[]=[]
  const bats=[
    [0.16,.33,.95,1.15], [1.48,.35,.81,1.20], [2.66,.29,.98,1.12],
    [3.84,.34,.82,1.23], [4.82,.29,.94,1.12], [5.59,.36,.77,1.22],
  ]
  for(const [phase,size,altitude,radius] of bats){
    const vertex=(p:V,tone:number)=>out.push(...p,tone,phase!,size!,altitude!,radius!)
    const tri=(a:V,b:V,c:V,tone:number)=>{vertex(a,tone);vertex(b,tone);vertex(c,tone)}
    const ellipsoid=(x:number,y:number,z:number,rx:number,ry:number,rz:number)=>{
      const point=(i:number,j:number):V=>{
        const a=i*Math.PI/4,b=j*Math.PI/5
        return [x+Math.cos(a)*Math.sin(b)*rx,y+Math.cos(b)*ry,z+Math.sin(a)*Math.sin(b)*rz]
      }
      for(let j=0;j<5;j++)for(let i=0;i<8;i++){
        const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1)
        const t=.14+.18*Math.sin(j*Math.PI/5)+.12*Math.cos(i*Math.PI/4)
        if(j)tri(a,b,d,t)
        if(j<4)tri(b,c,d,t)
      }
    }
    ellipsoid(0,0,-.018,.061,.056,.136)
    ellipsoid(0,.021,.082,.058,.066,.067)
    for(const side of [-1,1]){
      const pt=(x:number,y:number,z:number):V=>[side*x,y,z]
      const ear=pt(.074,.207,.102), base=pt(.026,.052,.104), rim=pt(.080,.054,.071)
      tri(base,rim,ear,.62);tri(rim,pt(.037,.051,.041),ear,.30)
      tri(pt(.039,.066,.102),pt(.065,.072,.086),pt(.057,.135,.093),.84)
      const brow=pt(.048,.071,.151), inner=pt(.021,.060,.150), outer=pt(.051,.061,.148)
      tri(inner,outer,pt(.036,.054,.152),1.32)
      tri(inner,brow,outer,.18)
      tri(pt(.028,.014,.143),pt(.042,.013,.141),pt(.033,-.007,.152),.92)
      const shoulder=pt(.045,.001,.041), elbow=pt(.170,.006,.105)
      const wrist=pt(.271,.023,.247), thumb=pt(.289,.031,.274)
      const fingers=[pt(.669,.009,.042),pt(.528,-.012,-.116),pt(.366,-.022,-.179),pt(.223,-.016,-.190),pt(.055,.004,-.161)]
      const start=[wrist,wrist,elbow,shoulder,shoulder]
      const notch=[pt(.495,.009,.044),pt(.371,.002,-.018),pt(.241,-.002,-.045),pt(.132,.009,-.071)]
      tri(shoulder,elbow,pt(.092,-.009,-.079),.31)
      tri(elbow,wrist,pt(.421,-.018,.028),.41)
      tri(wrist,fingers[0]!,pt(.421,-.018,.028),.20)
      tri(elbow,pt(.421,-.018,.028),pt(.092,-.009,-.079),.37)
      for(let j=0;j<4;j++){
        const a=fingers[j]!,b=fingers[j+1]!,n=notch[j]!,r=start[j]!
        const center:V=[(a[0]+b[0]+r[0])/3,-.027,(a[2]+b[2]+r[2])/3]
        const bent=(u:V,v:V):V=>[(u[0]+v[0])*.5,(u[1]+v[1])*.5+.003,(u[2]+v[2])*.5+.013]
        const aRim=bent(a,n),bRim=bent(n,b)
        tri(r,a,center,.23+j*.04);tri(a,aRim,center,.16+j*.034)
        tri(aRim,n,center,.19+j*.034);tri(n,bRim,center,.27+j*.035)
        tri(bRim,b,center,.31+j*.036);tri(b,r,center,.39+j*.035)
        const bone=(u:V,v:V,w:number)=>{
          const ridge:V=[(u[0]+v[0])/2,u[1]+.006,(u[2]+v[2])/2+w]
          tri(u,ridge,[v[0],v[1]+.005,v[2]],.66)
        }
        bone(r,a,.008)
      }
      tri(elbow,wrist,pt(.239,.015,.151),.60);tri(wrist,thumb,pt(.298,.023,.222),.67)
      tri(pt(.031,0,-.079),fingers[4]!,pt(.021,-.014,-.231),.36)
    }
  }
  return new Float32Array(out)
}

const batVertexShader = (projection:string)=>`
attribute vec4 aBatShape,aBatFlight;
uniform float uFlightTime,uBatDark;
varying mediump vec3 vBatColor;
${projection}
void main() {
  float t=uFlightTime;
  float phase=aBatFlight.x;
  float heading=phase+t*(.43+.045*sin(phase));
  vec3 p=aBatShape.xyz;
  float span=abs(p.x);
  float wing=smoothstep(.045,.58,span);
  // Outer wing trails the shoulder on the upstroke; the body bobs and banks.
  float stroke=sin(t*(16.+sin(phase)*2.2)+phase*4.1-wing*1.1);
  float fold=stroke*(wing*.70+.19);
  p.y+=sin(fold)*span*.83;
  p.x*=mix(1.,cos(fold),wing*.94);
  p.z+=wing*(.065*stroke-.045*stroke*stroke);
  float bank=.24*sin(heading*1.5+phase);
  p.xy=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*p.xy;
  p*=aBatFlight.y;
  float w=cos(heading), s=sin(heading);
  vec3 q=vec3(w,sin(heading*1.8+phase)*.065,s*.86)*aBatFlight.w;
  q.y+=aBatFlight.z+.045*sin(t*5.+phase*2.);
  q.xz+=mat2(w,s,-s,w)*p.xz;
  q.y+=p.y;
  vec3 v=turn(q);
  gl_Position=vec4(v.xy*.677,-.248*v.z,1.-.105*v.z);
  vec3 ink=mix(vec3(.060,.056,.052),vec3(.18,.16,.14),uBatDark);
  vec3 rim=mix(vec3(.39,.26,.15),vec3(.57,.38,.22),uBatDark);
  float edge=aBatShape.w*(.61+.16*stroke+.16*sin(heading));
  vBatColor=aBatShape.w>1.1 ? vec3(1.,.58,.14) : mix(ink,rim,edge*(.35+.65*edge));
}`
const batFragmentShader=`
precision mediump float;
varying vec3 vBatColor;
void main(){gl_FragColor=vec4(vBatColor,1.);}`

export function createHalloweenBatLayer(
  gl:WebGLRenderingContext,projection:string,
  createProgram:(vertex:string,fragment:string)=>WebGLProgram|undefined,
  vao:OES_vertex_array_object|null,
) {
  const program=createProgram(batVertexShader(projection),batFragmentShader)
  if(!program)return
  const buffer=gl.createBuffer()
  if(!buffer){gl.deleteProgram(program);return}
  const array=vao?.createVertexArrayOES()
  const shape=gl.getAttribLocation(program,'aBatShape'), flight=gl.getAttribLocation(program,'aBatFlight')
  const time=gl.getUniformLocation(program,'uFlightTime'), dark=gl.getUniformLocation(program,'uBatDark')
  const turns=gl.getUniformLocation(program,'uTurns')
  const data=batVertices()
  const bind=()=>{
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    gl.enableVertexAttribArray(shape);gl.vertexAttribPointer(shape,4,gl.FLOAT,false,32,0)
    gl.enableVertexAttribArray(flight);gl.vertexAttribPointer(flight,4,gl.FLOAT,false,32,16)
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
  if(array){vao?.bindVertexArrayOES(array);bind();vao?.bindVertexArrayOES(null)}
  return {
    render(sy:number,cy:number,sp:number,cp:number,darkMode:boolean,timeMs:number){
      gl.useProgram(program)
      if(array)vao?.bindVertexArrayOES(array)
      else {vao?.bindVertexArrayOES(null);bind()}
      gl.uniform4f(turns,sy,cy,sp,cp)
      gl.uniform1f(dark,darkMode?1:0)
      gl.uniform1f(time,timeMs*.001)
      gl.drawArrays(gl.TRIANGLES,0,data.length/8)
      if(!array){gl.disableVertexAttribArray(shape);gl.disableVertexAttribArray(flight)}
    },
    dispose(){
      if(array)vao?.deleteVertexArrayOES(array)
      gl.deleteBuffer(buffer);gl.deleteProgram(program)
    },
  }
}
