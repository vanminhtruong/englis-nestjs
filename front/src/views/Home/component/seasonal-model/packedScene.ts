/** The WebGL layout is shared by the loader, worker and renderer. */
export function packSceneVertices(model:Float32Array):ArrayBuffer {
  const vertices=model.length/10
  const packed=new ArrayBuffer(vertices*16)
  const vectors=new Int16Array(packed), pigment=new Uint8Array(packed)
  for(let v=0;v<vertices;v++){
    const source=v*10,dest=v*8
    vectors[dest]=Math.round(model[source]!*16383)
    vectors[dest+1]=Math.round(model[source+1]!*16383)
    vectors[dest+2]=Math.round(model[source+2]!*16383)
    vectors[dest+3]=Math.round(model[source+3]!*32767)
    vectors[dest+4]=Math.round(model[source+4]!*32767)
    vectors[dest+5]=Math.round(model[source+5]!*32767)
    for(let c=0;c<4;c++)pigment[v*16+12+c]=Math.round(model[source+6+c]!*255)
  }
  return packed
}

/** Share only byte-identical vertices, preserving every normal, colour and cut edge. */
export function packIndexedScene(model:Float32Array):{packed:ArrayBuffer; indices?:Uint16Array} {
  const packed=packSceneVertices(model), source=new Uint32Array(packed)
  const count=source.length/4, indices=new Uint16Array(count)
  const unique=new Uint32Array(Math.min(count,65536)*4)
  const slots=new Uint32Array(2**Math.ceil(Math.log2(Math.max(2,Math.min(65536,count)*2))))
  const mask=slots.length-1
  let used=0
  for(let i=0;i<count;i++){
    const p=i*4, a=source[p]!, b=source[p+1]!, c=source[p+2]!, d=source[p+3]!
    const hash=Math.imul(a^Math.imul(b,31),0x9e3779b1)^Math.imul(c^d,0x85ebca6b)
    let slot=(hash^(hash>>>16))&mask
    while(slots[slot]){
      const q=(slots[slot]!-1)*4
      if(unique[q]===a && unique[q+1]===b && unique[q+2]===c && unique[q+3]===d) break
      slot=(slot+1)&mask
    }
    if(!slots[slot]){
      if(used===65536)return {packed}
      const q=used*4
      unique[q]=a;unique[q+1]=b;unique[q+2]=c;unique[q+3]=d
      slots[slot]=++used
    }
    indices[i]=slots[slot]!-1
  }
  return {packed:unique.buffer.slice(0,used*16),indices}
}
