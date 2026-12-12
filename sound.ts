import {sequence,type Base,type Move} from './repertoire'
declare const SAMPLES:Record<string,string>
export type Cue=[number,string,number?,number?]
const landing=(t:number,g=1):Cue[]=>[[t,'thud',.77*g,.72],[t+.009,'clank',.34*g,1.11],[t+.024,'piston',.33*g,.94]]
const launch=(t:number):Cue[]=>[[t-.09,'piston',.42,.84],[t-.018,'jet',.72,1.15],[t,'lift',.22,.86]]
// Cue times are fractions of each action so overlays and tempo changes stay aligned.
const score:Record<Base,Cue[]>={
 Idle:[[.19,'tick',.18],[.69,'tick',.12]],Nod:[[.1,'servo'],[.26,'tick'],[.58,'servo',.36,1.13],[.76,'tick']],
 Scout:[[.06,'servo'],[.34,'roll'],[.47,'servo',.43,.9],[.73,'curious',.26]],
 Spin:[[.03,'motor',.53,.8],[.42,'motor',.5,1.16],[.86,'brake']],
 Happy:[[.05,'cheer'],[.26,'switch'],[.47,'servo',.35,1.2],[.75,'switch']],
 Sleep:[[.06,'roll',.13,.69],[.6,'hiss',.11,.64]],
 Blink:[[.28,'tick'],[.61,'tick',.36,1.1]],Wink:[[.22,'switch'],[.6,'tick']],
 Smile:[[.14,'cheer',.4,1.12],[.75,'tick',.24]],Shock:[[.05,'alert'],[.16,'hiss'],[.57,'roll',.26]],
 Shy:[[.05,'drop'],[.22,'roll',.26],[.64,'servo',.31]],Yawn:[[.1,'charge',.27,.91],[.7,'hiss',.28,.73]],
 Shake:[[.04,'servo'],[.32,'piston'],[.55,'servo'],[.78,'piston']],
 Tilt:[[.13,'servo'],[.37,'curious'],[.71,'piston',.28]],Sky:[[.07,'servo'],[.24,'scan',.3,.8],[.72,'piston']],
 Sniff:[[.07,'servo'],[.29,'hiss',.29,1.48],[.55,'hiss',.3,1.42],[.81,'tick']],
 Track:[[.06,'scan',.29],[.36,'servo'],[.68,'servo',.29,1.2]],Listen:[[.07,'servo'],[.33,'radio',.31],[.7,'switch']],
 Bow:[[.06,'piston',.4,.83],[.32,'tick'],[.55,'servo',.36,.8]],Stretch:[[.05,'servo',.34,.72],[.37,'motor',.22],[.77,'hiss']],
 Duck:[[.02,'hiss'],[.19,'piston'],[.63,'servo']],Sway:[[.06,'motor',.25],[.51,'servo',.39,.82]],
 Bounce:[[.15,'clank',.37],[.48,'clank',.38,1.19],[.81,'clank',.42,.89]],
 Tremble:[[.05,'alert',.24],[.21,'clank',.25,1.3],[.42,'clank',.3,1.21],[.64,'clank',.3,1.35]],
 Approach:[[.02,'roll'],[.41,'tick'],[.56,'roll',.46,1.2]],Retreat:[[.03,'motor',.42,1.15],[.58,'roll']],
 Brake:[[.02,'motor',.39,1.32],[.39,'brake',.72,.78],[.47,'piston']],
 Pivot:[[.03,'roll'],[.32,'brake'],[.54,'motor',.46,1.3]],
 Slalom:[[.02,'motor',.44,.93],[.41,'brake',.39],[.5,'motor',.38,1.2],[.87,'piston',.28]],
 Rock:[[.04,'roll',.41,1.18],[.28,'servo'],[.5,'roll'],[.76,'servo',.3,1.3]],
 Radar:[[.04,'servo'],[.17,'scan'],[.54,'radio'],[.72,'servo',.28]],Signal:[[.05,'switch'],[.18,'radio'],[.52,'scan',.33]],
 Charge:[[.02,'piston'],[.05,'charge',.58],[.69,'hiss'],[.86,'switch']],
 Hop:[...launch(.19),[.53,'hiss',.21,.84],...landing(.77)],
 Groove:[[.02,'switch'],[.26,'clank'],[.51,'alert',.32],[.76,'piston']],
 Salute:[[.04,'servo'],[.39,'switch'],[.64,'cheer',.29]],
 Hover:[...launch(.105),[.2,'hover',.49,.9],[.68,'jet',.38,.86],...landing(.89,.78)],
 Spring:[...launch(.11),...landing(.45),[.49,'hiss',.46,1.24],...landing(.74,.79),[.78,'hiss',.32,1.44],...landing(.95,.58)],
 AirSpin:[...launch(.15),[.22,'motor',.52,.81],[.64,'hiss',.3],...landing(.85)],
 Leap:[...launch(.22),[.46,'jet',.36,1.23],...landing(.72),[.8,'roll',.33,1.55]]
}
const samples=SAMPLES
export const names:Record<string,string>={servo:'伺服转动',piston:'活塞回位',thud:'重落地',clank:'金属撞击',jet:'点火推进',hiss:'气阀',hover:'悬浮引擎',motor:'电机',roll:'车轮滚动',radio:'无线电',scan:'扫描',charge:'蓄能',switch:'机械开关',tick:'轻扣',brake:'刹车',alert:'警报',cheer:'欢呼',curious:'疑问',lift:'升起',drop:'下降'}
export function load<T>(key:string,init:T):T{
 try{return JSON.parse(localStorage.getItem('luna.'+key)||'null')??init}catch{return init}
}
export function save(key:string,v:unknown){
 try{localStorage.setItem('luna.'+key,JSON.stringify(v));return true}catch{return false}
}
const overrides=load<Partial<Record<Move,Cue[]>>>('sound',{})
export function configured(m:Move){return overrides[m]!==undefined}
export function editSound(m:Move,c?:Cue[]){
 if(c)overrides[m]=c
 else delete overrides[m]
 return save('sound',overrides)
}
export function soundList(m:Move):Cue[]{
 if(overrides[m])return overrides[m]!.map(c=>[...c] as Cue)
 const list:Cue[]=[],steps=sequence(m),length=steps[steps.length-1].end
 for(const {action,accent,start,duration} of steps){
  for(const id of [action,accent]){
   if(!id)continue
   for(const [u,key,g=.42,r=1] of overrides[id]??score[id])list.push([(start+duration*u)/length,key,g*(id===accent?.42:1),r])
  }
 }
 return list.sort((a,b)=>a[0]-b[0])
}
export async function audition([,id,g,r]:Cue){
 if(!enabled)await enableAudio(true)
 await ready
 silence();sound(id,g,r)
}
export function driveSound(){sound('roll',.32,1.08)}

let ctx:AudioContext,master:GainNode,ready:Promise<void>|undefined,enabled=false,volume=.68
const buffers=new Map<string,AudioBuffer>(),voices=new Set<AudioBufferSourceNode>()
let cues:Cue[]=[],last=-1
function sound(id:string,gain=.42,rate=1){
 const buffer=buffers.get(id)
 if(!enabled||!buffer||ctx.state!=='running')return
 const source=ctx.createBufferSource(),level=ctx.createGain()
 source.buffer=buffer;source.playbackRate.value=rate*(.977+Math.random()*.046)
 level.gain.value=gain
 source.connect(level).connect(master);voices.add(source)
 source.onended=()=>voices.delete(source)
 source.start()
}
export function setVolume(v:number){
 volume=v
 if(master)master.gain.setTargetAtTime(enabled?v:0,ctx.currentTime,.015)
}
export async function enableAudio(on:boolean){
 enabled=on
 if(!on){silence();setVolume(volume);return}
 if(!ctx){
  ctx=new AudioContext()
  master=ctx.createGain()
  const limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-12;limiter.ratio.value=6;limiter.attack.value=.003
  master.connect(limiter).connect(ctx.destination)
  ready=Promise.all(Object.entries(samples).map(async ([name,data])=>{
   const raw=Uint8Array.from(atob(data),s=>s.charCodeAt(0))
   buffers.set(name,await ctx.decodeAudioData(raw.buffer))
  })).then(async()=>{
   await catalog
   for(const [id,file] of localFiles){
    try{buffers.set(id,await ctx.decodeAudioData(await file.arrayBuffer()))}catch{continue}
   }
  })
 }
 setVolume(volume)
 await Promise.all([ctx.resume(),ready])
 if(on&&enabled)sound('switch',.45)
}
export function silence(){
 for(const source of voices)source.stop()
 voices.clear()
}
export function scoreMove(m:Move){
 silence();last=-1
 const steps=sequence(m),length=steps[steps.length-1].end
 cues=soundList(m).map(([u,key,g,r])=>[u*length,key,g,r])
}
export function syncAudio(t:number){
 if(t<last)last=-1
 for(const [at,key,g,r] of cues)if(at>last&&at<=t&&t-at<.18)sound(key,g,r)
 last=t
}

// Imported clips stay on this device. Store binary audio separately from the track mask.
interface ClipFile{id:string;name:string;file:Blob}
function files(){
 return new Promise<IDBDatabase>((resolve,reject)=>{
  const request=indexedDB.open('luna-soundbank',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('clips',{keyPath:'id'})
  request.onsuccess=()=>resolve(request.result)
  request.onerror=()=>reject(request.error)
 })
}
const localFiles=new Map<string,Blob>()
export const catalog=files().then(db=>new Promise<void>((resolve,reject)=>{
 const req=db.transaction('clips').objectStore('clips').getAll()
 req.onsuccess=()=>{
  for(const row of req.result as ClipFile[]){localFiles.set(row.id,row.file);names[row.id]=row.name}
  db.close();resolve()
 }
 req.onerror=()=>reject(req.error)
})).catch(()=>{})
export async function importClip(file:File){
 if(!ctx)await enableAudio(true)
 const raw=await file.arrayBuffer()
 const audio=await ctx.decodeAudioData(raw)
 const id='user-'+crypto.randomUUID(),name='自选 · '+file.name
 const db=await files()
 await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction('clips','readwrite')
  tx.oncomplete=()=>resolve()
  tx.onabort=()=>reject(tx.error)
  tx.objectStore('clips').put({id,name,file})
 })
 db.close()
 buffers.set(id,audio);localFiles.set(id,file);names[id]=name
 return id
}
export function collectSound(final:boolean){sound('cheer',.63,final?1.38:1);sound('scan',.33,1.55)}
