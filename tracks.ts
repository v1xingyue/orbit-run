import * as T from 'three'
import {load,save} from './sound'
const size=768,width=28,ratio=size/width
type Tile={canvas:HTMLCanvasElement,texture:T.CanvasTexture,mesh:T.Mesh,dirty:boolean,touched:number}
const tiles=new Map<string,Tile>(),pending=new Map<string,string>(),known=new Set<string>()
export const marks=new T.Group()
let level=0,version=0,timer=0,frame=0
function failure(){window.dispatchEvent(new Event('trackerror'))}
const db=new Promise<IDBDatabase>((resolve,reject)=>{
 const req=indexedDB.open('orbit-tracks',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('tiles')
 req.onsuccess=()=>resolve(req.result)
 req.onerror=reject
})
function store(key:string,data:string){
 pending.set(key,data)
 db.then(d=>{
  const tx=d.transaction('tiles','readwrite')
  tx.objectStore('tiles').put(data,key)
  tx.oncomplete=()=>{if(pending.get(key)===data)pending.delete(key);known.add(key)}
  tx.onabort=failure
 }).catch(failure)
}
const init=db.then(d=>{
 const req=d.transaction('tiles').objectStore('tiles').getAllKeys()
 req.onsuccess=()=>{for(const k of req.result)known.add(String(k))}
}).catch(failure)
const id=(x:number,z:number)=>level+':'+x+':'+z
function persist(){
 for(const [k,t] of tiles)if(t.dirty){
  const data=t.canvas.toDataURL('image/png')
  store(k,data);t.dirty=false
  if(k===id(0,0))save(level?'tracksMars':'tracks',data)
 }
}
window.addEventListener('pagehide',persist)
document.addEventListener('visibilitychange',()=>{if(document.hidden)persist()})
function dispose(k:string){
 const t=tiles.get(k)!
 marks.remove(t.mesh);t.mesh.geometry.dispose();(t.mesh.material as T.Material).dispose();t.texture.dispose();tiles.delete(k)
}
export function switchGround(next:number){
 persist();version++
 for(const k of tiles.keys())dispose(k)
 level=next
}
export function clearTracks(){
 version++;window.clearTimeout(timer)
 for(const k of tiles.keys())dispose(k)
 const prefix=level+':'
 for(const k of [...known,...pending.keys()])if(k.startsWith(prefix)){known.delete(k);pending.delete(k)}
 save(level?'tracksMars':'tracks','')
 db.then(d=>d.transaction('tiles','readwrite').objectStore('tiles').delete(IDBKeyRange.bound(prefix,prefix+'~'))).catch(failure)
}
type Height=(x:number,z:number)=>number
function tile(x:number,z:number,height:Height){
 const k=id(x,z),old=tiles.get(k)
 if(old){old.touched=frame;return old}
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size
 const ink=canvas.getContext('2d')!,texture=new T.CanvasTexture(canvas)
 texture.anisotropy=4;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
 const g=new T.PlaneGeometry(width,width,width,width);g.rotateX(-Math.PI/2)
 const a=g.attributes.position
 for(let i=0;i<a.count;i++)a.setY(i,height(a.getX(i)+x*width,a.getZ(i)+z*width)+.009)
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,opacity:.71,polygonOffset:true,polygonOffsetFactor:-1}))
 mesh.position.set(x*width,0,z*width);marks.add(mesh)
 const t={mesh,texture,canvas,dirty:false,touched:frame}
 tiles.set(k,t)
 const generation=version
 function restore(src:string){
  if(!src)return
  const img=new Image()
  img.onload=()=>{
   if(version!==generation||tiles.get(k)!==t)return
   ink.save();ink.globalCompositeOperation='destination-over';ink.drawImage(img,0,0,size,size);ink.restore()
   texture.needsUpdate=true
  }
  img.src=src
 }
 const cached=pending.get(k)
 if(cached)restore(cached)
 else if(x===0&&z===0)restore(load<string>(level?'tracksMars':'tracks',''))
 else db.then(d=>{
  const req=d.transaction('tiles').objectStore('tiles').get(k)
  req.onsuccess=()=>restore(req.result)
 }).catch(failure)
 return t
}
export function nearby(position:T.Vector3,height:Height){
 frame++
 const x=Math.round(position.x/width),z=Math.round(position.z/width)
 for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
  const key=id(i,j)
  if(tiles.has(key)||known.has(key)||pending.has(key)||(!i&&!j))tile(i,j,height)
 }
 for(const [k,t] of tiles)if(t.touched<frame-15){if(t.dirty)persist();dispose(k)}
}
export function stamp(x:number,z:number,theta:number,height:Height){
 for(let i=Math.round((x-.32)/width);i<=Math.round((x+.32)/width);i++){
  for(let j=Math.round((z-.32)/width);j<=Math.round((z+.32)/width);j++){
   const t=tile(i,j,height),ink=t.canvas.getContext('2d')!
   ink.save();ink.translate(size/2+(x-width*i)*ratio,size/2+(z-width*j)*ratio);ink.rotate(-theta)
   for(const side of [-1,1]){
    ink.save();ink.rotate(side*.22);ink.fillStyle='rgba(9,10,15,.57)'
    ink.fillRect(side===1?0:-.27*ratio,-1.12,.27*ratio,2.24)
    ink.fillStyle='rgba(226,224,212,.27)';ink.fillRect(side===1?0:-.27*ratio,1.12,.27*ratio,.64)
    ink.restore()
   }
   ink.restore();t.dirty=true;t.texture.needsUpdate=true
  }
 }
}
export function flushLater(){
 window.clearTimeout(timer);timer=window.setTimeout(persist,700)
}
