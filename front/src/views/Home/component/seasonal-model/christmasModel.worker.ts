import { buildSeasonalModel } from './models'
import { packSceneVertices } from './packedScene'
import type { SceneMesh } from './lighting'

const worker=self as unknown as {
  onmessage:(()=>void)|null
  postMessage:(scene:SceneMesh, transfer:ArrayBuffer[])=>void
}

worker.onmessage=()=>{
  const scene=buildSeasonalModel('christmas')
  const packed=packSceneVertices(scene.vertices)
  scene.packed=packed
  const transfer=[scene.vertices.buffer as ArrayBuffer,scene.glows.buffer as ArrayBuffer,packed]
  if(scene.sequence) transfer.push(scene.sequence.buffer as ArrayBuffer)
  worker.postMessage(scene,transfer)
}
