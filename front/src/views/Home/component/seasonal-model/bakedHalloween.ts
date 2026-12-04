import type { SceneMesh } from './lighting'
import { packIndexedScene } from './packedScene'

const signature = 0x314c4148 // HAL1
const headerBytes = 40

/** The build writes the same indexed vertex stream that WebGL already consumes. */
export function encodeHalloweenScene(scene: SceneMesh): ArrayBuffer {
  const { packed, indices } = packIndexedScene(scene.vertices)
  if (!indices) throw new Error('Halloween scene exceeds the 16-bit index budget')
  const glowOffset = headerBytes
  const vertexOffset = glowOffset + scene.glows.byteLength
  const indexOffset = vertexOffset + packed.byteLength
  const bytes = new ArrayBuffer(indexOffset + indices.byteLength)
  new Uint32Array(bytes,0,4).set([signature,packed.byteLength,indices.length,scene.glows.length])
  new Float32Array(bytes,16,6).set([...scene.tone.key,...scene.tone.fill])
  new Float32Array(bytes,glowOffset,scene.glows.length).set(scene.glows)
  new Uint8Array(bytes,vertexOffset,packed.byteLength).set(new Uint8Array(packed))
  new Uint16Array(bytes,indexOffset).set(indices)
  return bytes
}

function expandVertices(packed:ArrayBuffer, indices:Uint16Array) {
  const words=new Int16Array(packed), colors=new Uint8Array(packed)
  const vertices=new Float32Array(indices.length*10)
  for(let i=0;i<indices.length;i++){
    const source=indices[i]!, dest=i*10
    for(let j=0;j<3;j++){
      vertices[dest+j]=words[source*8+j]!/16383
      vertices[dest+3+j]=words[source*8+3+j]!/32767
    }
    for(let j=0;j<4;j++)vertices[dest+6+j]=colors[source*16+12+j]!/255
  }
  return vertices
}

export function decodeHalloweenScene(bytes:ArrayBuffer):SceneMesh {
  if(bytes.byteLength<headerBytes)throw new Error('Incomplete Halloween scene')
  const header=new Uint32Array(bytes,0,4)
  const vertexBytes=header[1]!, indexCount=header[2]!, glowCount=header[3]!
  const vertexOffset=headerBytes+glowCount*4, indexOffset=vertexOffset+vertexBytes
  if(header[0]!==signature || !vertexBytes || vertexBytes%16 || !indexCount || indexCount%3 ||
    glowCount%10 || bytes.byteLength!==indexOffset+indexCount*2)throw new Error('Invalid Halloween scene')
  const packed=bytes.slice(vertexOffset,indexOffset), indices=new Uint16Array(bytes,indexOffset,indexCount)
  const t=new Float32Array(bytes,16,6)
  let expanded:Float32Array|undefined
  return {
    packed,indices,glows:new Float32Array(bytes,headerBytes,glowCount),
    tone:{key:[t[0]!,t[1]!,t[2]!],fill:[t[3]!,t[4]!,t[5]!]},
    // Canvas 2D needs expanded triangles only if WebGL is unavailable or loses its context.
    get vertices(){return expanded??=expandVertices(packed,indices)},
  }
}
