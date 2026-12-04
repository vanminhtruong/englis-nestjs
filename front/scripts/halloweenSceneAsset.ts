import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import type { Plugin } from 'vite'
import { encodeHalloweenScene } from '../src/views/Home/component/seasonal-model/bakedHalloween'
import { buildSeasonalModel } from '../src/views/Home/component/seasonal-model/models'

export function halloweenSceneAsset():Plugin {
  const bytes=gzipSync(new Uint8Array(encodeHalloweenScene(buildSeasonalModel('halloween'))),{level:9})
  const hash=createHash('sha256').update(bytes).digest('hex').slice(0,16)
  const fileName='assets/halloween-'+hash+'.mesh.gz'
  let base='/'
  return {
    name:'home-halloween-scene',
    config:()=>({define:{__HALLOWEEN_MESH_FILE__:JSON.stringify(fileName)}}),
    configResolved(config){base=config.base},
    generateBundle(){this.emitFile({type:'asset',fileName,source:bytes})},
    configureServer(server){
      server.middlewares.use((req,res,next)=>{
        const path=req.url?.split('?')[0]
        if(path!==base+fileName && path!=='/'+fileName)return next()
        res.setHeader('Content-Type','application/octet-stream')
        res.setHeader('Content-Encoding','gzip')
        res.setHeader('Cache-Control','public,max-age=31536000,immutable')
        res.end(bytes)
      })
    },
    transformIndexHtml:{
      order:'post',
      handler(_html,ctx){
        const modules=ctx.bundle ? Object.values(ctx.bundle)
          .filter(chunk=>chunk.type==='chunk' &&
            ['HomeView','DefaultLayout','SeasonalHeroModel'].includes(chunk.name))
          .map(chunk=>base+chunk.fileName) : [
            base+'src/views/Home/HomeView.vue',base+'src/layouts/DefaultLayout.vue',
            base+'src/views/Home/component/SeasonalHeroModel.vue',
          ]
        return [{tag:'script',injectTo:'head-prepend' as const,children:`
          try {
            const home=new URL(${JSON.stringify(base)},location.href).pathname.replace(/\\/$/,'')
            if(location.pathname.replace(/\\/$/,'')===home && localStorage.getItem('vocabmaster.seasonal-preview')==='halloween'){
              const hint=(rel,url,kind)=>{
                const link=document.createElement('link')
                link.rel=rel;link.href=url;link.crossOrigin='anonymous'
                if(kind)link.as=kind
                document.head.appendChild(link)
              }
              hint('preload',${JSON.stringify(base+fileName)},'fetch')
              for(const url of ${JSON.stringify(modules)})hint('modulepreload',url)
            }
          } catch {}
        `}]
      },
    },
  }
}
