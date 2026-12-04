import { buildSeasonalModel } from './models'
import { packIndexedScene, packSceneVertices } from './packedScene'
import type { SceneMesh } from './lighting'

const worker=self as unknown as {
  onmessage:((event:MessageEvent<'christmas'|'halloween'>)=>void)|null
  postMessage:(scene:SceneMesh, transfer:ArrayBuffer[])=>void
}

worker.onmessage=({data})=>{
  const scene=buildSeasonalModel(data==='halloween' ? 'halloween' : 'christmas')
  const geometry=data==='halloween' ? packIndexedScene(scene.vertices) : {packed:packSceneVertices(scene.vertices)}
  Object.assign(scene,geometry)
  const transfer=[scene.vertices.buffer as ArrayBuffer,scene.glows.buffer as ArrayBuffer,geometry.packed]
  if(scene.indices) transfer.push(scene.indices.buffer as ArrayBuffer)
  if(scene.sequence) transfer.push(scene.sequence.buffer as ArrayBuffer)
  worker.postMessage(scene,transfer)
}
