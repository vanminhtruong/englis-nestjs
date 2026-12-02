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
