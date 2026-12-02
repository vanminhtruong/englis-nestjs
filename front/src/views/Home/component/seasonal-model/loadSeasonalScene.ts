import workerUrl from './christmasModel.worker.ts?worker&url'
import type { SceneMesh } from './lighting'
import type { SeasonalModelId } from './models'
import { packSceneVertices } from './packedScene'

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
function isTree(scene:SceneMesh|undefined):scene is SceneMesh {
  return !!scene && scene.vertices instanceof Float32Array && scene.vertices.length>0 &&
    scene.vertices.length%10===0 && scene.glows instanceof Float32Array &&
    scene.sequence instanceof Uint8Array && scene.sequence.length===scene.vertices.length/10*8 &&
    scene.packed instanceof ArrayBuffer && scene.packed.byteLength===scene.vertices.length/10*16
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

function buildOffThread():Promise<SceneMesh>{
  return new Promise((resolve,reject)=>{
    let worker:Worker
    try{worker=new Worker(workerUrl,{type:'module',name:'home-christmas-model'})}
    catch(error){reject(error);return}
    const timer=setTimeout(()=>fail(new Error('Christmas model worker did not respond')),7500)
    function close(){clearTimeout(timer);worker.terminate()}
    function fail(error:unknown){close();reject(error)}
    worker.onerror=fail
    worker.onmessageerror=fail
    worker.onmessage=(event:MessageEvent<SceneMesh>)=>{
      if(!isTree(event.data)){fail(new Error('Incomplete Christmas geometry'));return}
      close();resolve(event.data)
    }
    worker.postMessage(null)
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
  try{scene=await buildOffThread();mark('worker')}
  catch{
    const {buildSeasonalModel}=await import('./models')
    scene=buildSeasonalModel('christmas')
    scene.packed=packSceneVertices(scene.vertices)
    mark('main-thread-fallback')
  }
  void saveTree(scene).then(saved=>{if(saved)mark('cache-written')})
  return scene
}

export function loadSeasonalScene(id:SeasonalModelId):Promise<SceneMesh>{
  if(id!=='christmas')return import('./models').then(({buildSeasonalModel})=>buildSeasonalModel(id))
  christmas??=loadTree().catch(error=>{christmas=undefined;throw error})
  return christmas
}
