import workerUrl from './christmasModel.worker.ts?worker&url'
import type { SceneMesh } from './lighting'
import type { SeasonalModelId } from './models'
import { packIndexedScene, packSceneVertices } from './packedScene'
import { decodeHalloweenScene } from './bakedHalloween'

declare const __HALLOWEEN_MESH_FILE__:string

const databaseName='vocabmaster-home-models'
const storeName='seasonal'
// Bump for tree changes in dev. Bundled builds also include the worker asset's
// content hash, so a new deployment cannot serve a previous tree's geometry.
const revision='christmas-crown-20261202-linked-swags-baubles-v6:'+workerUrl

function openCache():Promise<IDBDatabase|undefined>{
  return new Promise(resolve=>{
    if(typeof indexedDB==='undefined'){resolve(undefined);return}
    let request:IDBOpenDBRequest
    try{request=indexedDB.open(databaseName,1)}catch{resolve(undefined);return}
    request.onupgradeneeded=()=>{
      const db=request.result
      if(!db.objectStoreNames.contains(storeName))db.createObjectStore(storeName)
    }
    request.onblocked=()=>resolve(undefined)
    request.onerror=()=>resolve(undefined)
    request.onsuccess=()=>resolve(request.result)
  })
}

interface CachedTree {revision:string;scene:SceneMesh}
function isPackedScene(scene:SceneMesh|undefined):scene is SceneMesh {
  return !!scene && scene.vertices instanceof Float32Array && scene.vertices.length>0 &&
    scene.vertices.length%30===0 && scene.glows instanceof Float32Array &&
    scene.packed instanceof ArrayBuffer && (scene.indices
      ? scene.indices instanceof Uint16Array && scene.indices.length===scene.vertices.length/10 &&
        scene.packed.byteLength>0 && scene.packed.byteLength%16===0 && scene.packed.byteLength<=65536*16
      : scene.packed.byteLength===scene.vertices.length/10*16)
}
function isTree(scene:SceneMesh|undefined):scene is SceneMesh {
  return isPackedScene(scene) && !scene.indices && scene.sequence instanceof Uint8Array &&
    scene.sequence.length===scene.vertices.length/10*8
}
async function readTree():Promise<SceneMesh|undefined>{
  const db=await openCache()
  if(!db)return
  try{
    return await new Promise<SceneMesh|undefined>(resolve=>{
      const tx=db.transaction(storeName,'readonly')
      const request=tx.objectStore(storeName).get('christmas')
      request.onerror=()=>resolve(undefined)
      tx.onabort=()=>resolve(undefined)
      request.onsuccess=()=>{
        const entry=request.result as CachedTree|undefined
        resolve(entry?.revision===revision && isTree(entry.scene)?entry.scene:undefined)
      }
    })
  }catch{return undefined}
  finally{db.close()}
}
async function saveTree(scene:SceneMesh){
  const db=await openCache()
  if(!db)return false
  try{
    return await new Promise<boolean>(resolve=>{
      const tx=db.transaction(storeName,'readwrite')
      tx.oncomplete=()=>resolve(true)
      tx.onabort=()=>resolve(false)
      tx.onerror=()=>resolve(false)
      tx.objectStore(storeName).put({revision,scene} satisfies CachedTree,'christmas')
    })
  }catch{return false /* Storage does not block the live scene. */}
  finally{db.close()}
}

function buildOffThread(id:'christmas'|'halloween'):Promise<SceneMesh>{
  return new Promise((resolve,reject)=>{
    let worker:Worker
    try{worker=new Worker(workerUrl,{type:'module',name:'home-'+id+'-model'})}
    catch(error){reject(error);return}
    const timer=setTimeout(()=>fail(new Error(id+' model worker did not respond')),7500)
    function close(){clearTimeout(timer);worker.terminate()}
    function fail(error:unknown){close();reject(error)}
    worker.onerror=fail
    worker.onmessageerror=fail
    worker.onmessage=(event:MessageEvent<SceneMesh>)=>{
      const valid=id==='christmas' ? isTree(event.data) : isPackedScene(event.data)
      if(!valid){fail(new Error('Incomplete '+id+' geometry'));return}
      close();resolve(event.data)
    }
    worker.postMessage(id)
  })
}

let christmas:Promise<SceneMesh>|undefined
const mark=(markName:string)=>performance.mark('christmas-scene:'+markName)

async function loadTree():Promise<SceneMesh>{
  mark('requested')
  // Never let a blocked IndexedDB request miss the first frame indefinitely.
  const warm=await Promise.race([readTree(),new Promise<undefined>(resolve=>setTimeout(resolve,410))])
  if(warm){mark('cache');return warm}
  let scene:SceneMesh
  try{scene=await buildOffThread('christmas');mark('worker')}
  catch{
    const {buildSeasonalModel}=await import('./models')
    scene=buildSeasonalModel('christmas')
    scene.packed=packSceneVertices(scene.vertices)
    mark('main-thread-fallback')
  }
  void saveTree(scene).then(saved=>{if(saved)mark('cache-written')})
  return scene
}

const markHalloween=(name:string)=>performance.mark('halloween-scene:'+name)

async function fetchHalloweenScene():Promise<SceneMesh> {
  markHalloween('requested')
  const url=import.meta.env.BASE_URL+__HALLOWEEN_MESH_FILE__
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),3500)
  try{
    const response=await fetch(url,{cache:'force-cache',signal:controller.signal})
    if(!response.ok)throw new Error('Halloween geometry returned '+response.status)
    let bytes=await response.arrayBuffer()
    markHalloween('downloaded')
    // Static hosts may serve gzip as a file or decode it in the HTTP layer.
    const signature=new Uint8Array(bytes,0,Math.min(2,bytes.byteLength))
    if(signature[0]===0x1f && signature[1]===0x8b){
      const decoded=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      bytes=await new Response(decoded).arrayBuffer()
    }
    const scene=decodeHalloweenScene(bytes)
    markHalloween('baked')
    return scene
  }finally{clearTimeout(timeout)}
}

let halloween:Promise<SceneMesh>|undefined
export function loadSeasonalScene(id:SeasonalModelId):Promise<SceneMesh>{
  if(id==='halloween'){
    halloween??=fetchHalloweenScene().catch(async()=>{
        const scene=await buildOffThread(id)
        markHalloween('worker')
        return scene
      })
      .catch(async()=>{
        const {buildSeasonalModel}=await import('./models')
        const scene=buildSeasonalModel(id)
        markHalloween('main-thread-fallback')
        return Object.assign(scene,packIndexedScene(scene.vertices))
      })
      .catch(error=>{halloween=undefined;throw error})
    return halloween
  }
  if(id!=='christmas')return import('./models').then(({buildSeasonalModel})=>buildSeasonalModel(id))
  christmas??=loadTree().catch(error=>{christmas=undefined;throw error})
  return christmas
}
