import {useState,useMemo,useRef,useLayoutEffect,Suspense} from 'react'
import {createRoot} from 'react-dom/client'
import {Canvas,useFrame,useThree} from '@react-three/fiber'
import {OrbitControls} from '@react-three/drei'
import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
import {enableAudio,scoreMove,setVolume,silence,syncAudio} from './sound'
import {Controls,initialKeys,keyFor,keyOf,type Keys} from './controls'
import {Moon,steer,roverNav,home,held,clearTracks,groundLevel} from './moon'
import {save,collectSound} from './sound'
import {switchGround} from './moon'
import {levels,progress,record,Radar,type GameState} from './game'
import {makePet} from './pet'
import {moves,shuffle,baseKeys,showKeys,label,sequence,type Move} from './repertoire'
const pet=makePet(),model=pet.root
// Independent axle pivots keep driving rotation local to each animated wheel.
for(const wheel of pet.wheels){
 const axle=new T.Group()
 axle.add(...wheel.children.slice())
 wheel.add(axle)
}
const mixer=new T.AnimationMixer(model)
const actions=pet.clips.map(c=>mixer.clipAction(c))
let current=actions[0].play()
function play(name:Move){
 scoreMove(name)
 const next=actions[moves.indexOf(name)]
 const loop=name==='Idle'||name==='Sleep'
 if(next!==current)current.fadeOut(.23)
 next.reset().setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1)
 next.clampWhenFinished=true
 if(next!==current)next.fadeIn(.23)
 current=next.play()
}
const bag=shuffle()

const first:Move="Idle"
play(first)
const timing={paused:false,progress:null as HTMLDivElement|null,detail:null as HTMLElement|null}
let timeline=sequence(first)
function updateProgress(){
 const time=current.time
 if(timing.progress)timing.progress.style.transform='scaleX('+time/current.getClip().duration+')'
 if(timing.detail){
  const i=Math.max(0,timeline.findIndex(s=>s.end>=time)),step=timeline[i]
  const text=timeline.length===1?'基础动作':(i+1)+' / '+timeline.length+'　'+label(step.action)+(step.accent?' + '+label(step.accent):'')
  if(timing.detail.textContent!==text)timing.detail.textContent=text
 }
}

const state={scale:1,reset:0}
function Scene({spin,explode,wire,studio,tap,done,go,game}:{game:GameState;go:()=>void,studio:boolean,tap:()=>void,done:()=>void,spin:boolean,explode:boolean,wire:boolean}){
 const {gl,scene,camera,size}=useThree(),amount=useRef(0),last=useRef(-1)
 useLayoutEffect(()=>{
  const pm=new T.PMREMGenerator(gl),room=new RoomEnvironment(),env=pm.fromScene(room,.04)
  scene.environment=env.texture;scene.environmentIntensity=.47;room.dispose();pm.dispose()
  return ()=>env.dispose()
 },[])
 useLayoutEffect(()=>model.traverse(o=>{if(o instanceof T.Mesh)o.material.wireframe=wire}),[wire])
 useLayoutEffect(()=>{
  const finish=({action}:{action:T.AnimationAction})=>{if(action===current)done()}
  mixer.addEventListener('finished',finish)
  return ()=>mixer.removeEventListener('finished',finish)
 },[done])
 const ao=useMemo(()=>{
  const c=document.createElement('canvas');c.width=c.height=128
  const ctx=c.getContext('2d')!,r=ctx.createRadialGradient(64,64,1,64,64,64)
  r.addColorStop(0,'#151218');r.addColorStop(.5,'#15121869');r.addColorStop(1,'#15121800');ctx.fillStyle=r;ctx.fillRect(0,0,128,128)
  return new T.CanvasTexture(c)
 },[])
 const air=useRef(0),jets=useRef<T.Group>(null!),ring=useRef<T.Mesh<T.RingGeometry,T.MeshBasicMaterial>>(null!)
 const previous=useRef(0),impact=useRef(1)
 const rig=useRef<T.Group>(null!),drag=useRef(false)
 const shadows=useRef<T.Group>(null!)
 useFrame((_,dt)=>{
  const k=1-Math.exp(-7*dt),a=amount.current+=(Number(explode)-amount.current)*k
  if(!studio&&!timing.paused)mixer.update(Math.min(dt,.15))
  if(!studio){
   updateProgress()
   if(!timing.paused)syncAudio(current.time)
  }
  const beat=timeline.find(x=>x.end>=current.time)
  const flight=!studio&&beat&&['Hop','AirSpin','Leap','Spring','Hover'].includes(beat.action)
  air.current+=((flight?1:0)-air.current)*(1-Math.exp(-dt*6))
  const y=pet.turn.position.y
  if(y<.06&&previous.current>=.06&&flight)impact.current=0
  previous.current=y
  if(!timing.paused)impact.current=Math.min(1,impact.current+dt*2.1)
  ring.current.visible=impact.current<1&&!studio
  ring.current.position.z=pet.turn.position.z
  ring.current.scale.setScalar(1.3+1.84*Math.sqrt(impact.current))
  ring.current.material.opacity=.32*(1-impact.current)**2
  jets.current.visible=!!flight&&y>.02&&beat?.action==='Hover'
  jets.current.position.set(0,y+.9,pet.turn.position.z)
  jets.current.scale.y=Math.min(1,y*2)*(.94+.075*Math.sin(current.time*65))
  jets.current.rotation.y=pet.turn.rotation.y
  pet.separate(a)
  steer(rig.current,pet.wheels,timing.paused?0:Math.min(.1,dt))
  const {x,z}=roverNav.offset,h=roverNav.heading
  const slope=(a:number,b:number)=>(groundLevel(x+a,z+b,!!game.level)-groundLevel(x-a,z-b,!!game.level))/3.2
  const sx=slope(1.6*Math.cos(h),-1.6*Math.sin(h)),sz=slope(1.6*Math.sin(h),1.6*Math.cos(h))
  rig.current.rotation.set(-Math.atan(sz),h,Math.atan(sx),'YXZ')
  shadows.current.rotation.y=pet.turn.rotation.y
  shadows.current.children.forEach((o,i)=>{if(o instanceof T.Mesh)o.material.opacity=(i?.79:.42)/(1+pet.turn.position.y*5)})
  shadows.current.position.z=pet.turn.position.z
  shadows.current.children.forEach((o,i)=>{if(i)o.position.set(Math.sign(o.position.x)*(1.66+a*1.04),.005,([0,-1,0,1,-1,0,1][i])*(1.52+.365*a))})
  const aspect=size.width/size.height, narrow=aspect<.88
  const height=Math.max(studio?7.7:9.2+1.45*air.current,(narrow?9.4:9.7)/aspect)*(1+.42*a)
  if(last.current!==state.reset){last.current=state.reset;camera.position.set(8.4,studio?6.2:3.92,9.45);camera.lookAt(0,1.66,0);camera.zoom=7.76/height}
  if(!studio&&!drag.current&&roverNav.follow&&(held.size||roverNav.moving)&&!timing.paused){
   const yaw=Math.atan2(camera.position.x,camera.position.z)
   const target=h+(held.has('ArrowDown')?0:Math.PI)
   const next=yaw+Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw))*(1-Math.exp(-4*dt))
   camera.position.set(Math.sin(next)*11.8,camera.position.y+(6.4-camera.position.y)*k,Math.cos(next)*11.8)
   camera.lookAt(0,1.66,0)
  }
  camera.zoom+=(7.76/height*state.scale-camera.zoom)*k
  if(camera instanceof T.PerspectiveCamera)camera.setViewOffset(size.width,size.height,-size.width*(narrow?0:.008),-size.height*(narrow?0+.035*air.current:.052+.063*air.current),size.width,size.height)
  camera.updateProjectionMatrix()
 })
 return <>
 <OrbitControls onStart={()=>drag.current=true} onEnd={()=>drag.current=false} target={[0,1.66,0]} enablePan={false} enableZoom={false} autoRotate={spin} autoRotateSpeed={1.45} minPolarAngle={.22} maxPolarAngle={1.53}/>
 <directionalLight position={[-5,5,7]} color={game.level?"#ffdfbf":"#ebf1ff"} intensity={game.level?4.2:3.75} castShadow shadow-radius={2} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-mapSize={[1536,1536]} shadow-normalBias={.015} shadow-bias={-.00015} shadow-camera-near={.1} shadow-camera-far={21}/>
 <directionalLight position={[5,4,-5]} color={game.level?"#ff945a":"#94baff"} intensity={game.level?1.36:.69}/>
 <Moon game={game} turn={pet.turn} wheels={pet.wheels} go={go} paused={()=>timing.paused||studio} jet={()=>jets.current.visible}/>
 <group ref={rig}><primitive object={model} onClick={(e:{delta:number})=>{(e as {delta:number,stopPropagation:()=>void}).stopPropagation();if(!studio&&e.delta<5)tap()}}/>
 <mesh ref={ring} rotation-x={-Math.PI/2} position-y={.014}><ringGeometry args={[.966,1,96]}/><meshBasicMaterial color="#bc7950" transparent depthWrite={false}/></mesh>
 <group ref={jets}>{[-1,1].flatMap(x=>[-1,1].map(z=><group key={x+','+z} position={[x*.84,0,z*1.21]}>
 <mesh position-y={-.67}><cylinderGeometry args={[.19,.012,1.34,20]}/><meshBasicMaterial transparent opacity={.45} color="#21bcff" depthWrite={false}/></mesh>
 <mesh position-y={-.48}><cylinderGeometry args={[.125,.006,.96,20]}/><meshBasicMaterial color="#e0ffff"/></mesh>
 </group>))}</group>
 <group ref={shadows}>{[0,-1,-1,-1,1,1,1].map((x,i)=><mesh key={i} position={[x,.003,0]} rotation-x={-Math.PI/2}><planeGeometry args={i?[1.43,1.59]:[6.3,6.6]}/><meshBasicMaterial color="#1a1820" transparent map={ao} opacity={i?.79:.42} depthWrite={false}/></mesh>)}</group></group>
 </>
}
async function download(){
 const {root:copy,clips}=makePet()
 const data=await new GLTFExporter().parseAsync(copy,{binary:true,animations:clips}) as ArrayBuffer
 const a=document.createElement('a');a.download='LUNA-Pet.glb';a.href=URL.createObjectURL(new Blob([data]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
const paths={
 settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 4h4v4H7zM13 10h4v4h-4zM7 16h4v4H7z',
 audio:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
 flight:'M12 18V3m-6 6 6-6 6 6M4 16v4h16v-4',

 library:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 shuffle:'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q3 0 5-4m4-5q2-3 4-3h3m-3-3 3 3-3 3',
 pause:'M7 5h3v14H7zM14 5h3v14h-3z',
 play:'M6 4v16l13-8z',
 next:'M4 5v14l11-7zM19 5v14',
 close:'M5 5l14 14M19 5 5 19',

 Idle:'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M9 10v1m6-1v1m-6 3q3 3 6 0',
 Nod:'M6 5l6 6 6-6M6 13l6 6 6-6',
 Scout:'M2 12Q12 -3 22 12Q12 27 2 12M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 Spin:'M4 9a9 9 0 0 1 16 0m0-5v5h-5M20 15a9 9 0 0 1-16 0m0 5v-5h5',
 Happy:'M12 21 4 13C-2 6 7 0 12 7 17 0 26 6 20 13Z',
 Sleep:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11M15 3v6m-3-3h6',

 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 rotate:'M5 16a10 5 0 1 1 6 1M7 14l4 3-4 3M12 4v8',
 split:'m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5',
 wire:'m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M12 2v10l9 5M12 12l-9 5',
 reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',mouse:'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0zM12 6v4'}
function icon(name:keyof typeof paths){return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>}
function zoom(v:number){state.scale=T.MathUtils.clamp(state.scale*v,.55,3)}
function App(){
 const [spin,S]=useState(false),[explode,E]=useState(false),[wire,W]=useState(false)
 const [studio,show]=useState(false),[move,select]=useState<Move>(first)
 const [auto,setAuto]=useState(false),[paused,setPaused]=useState(false)
 const [library,open]=useState(false),[complex,tab]=useState(true)
 const [audible,setAudible]=useState(false),[vol,setVol]=useState(.68),[error,setError]=useState(false)
 const [keys,changeKeys]=useState(initialKeys),[editing,edit]=useState(false)
 const prior=useRef(false)
 function showEditor(){
  prior.current=timing.paused;pause(true);edit(true)
 }
 function leaveEditor(){
  edit(false);scoreMove(move);pause(prior.current)
 }
 function updateKeys(k:Keys){changeKeys(k);if(!save('keys',k))alert('浏览器不允许本地保存，本次按键修改仅在当前页面生效。')}
 const choice=useRef(false)
 function audio(on:boolean){
  choice.current=true;setAudible(on);setError(false)
  enableAudio(on).catch(()=>{setError(true);setAudible(false)})
 }
 useLayoutEffect(()=>{
  const unlock=(e:Event)=>{if(!choice.current&&!(e.target as Element).closest('.audio'))audio(true)}
  document.addEventListener('click',unlock,true)
  return ()=>document.removeEventListener('click',unlock,true)
 },[])
 function pause(value:boolean){if(value)silence();timing.paused=value;setPaused(value)}
 function trigger(name:Move,random=false){
  roverNav.moving=false;pause(false);setAuto(random);select(name);timeline=sequence(name);play(name);updateProgress()
 }
 function advance(){
  if(!bag.length)bag.push(...shuffle(move))
  if(bag[0]===move&&bag.length>1)bag.push(bag.shift()!)
  trigger(bag.shift()!,true)
 }
 const heldSince=useRef(new Map<string,number>())
 const [warning,warn]=useState(false),[manual,driving]=useState(false)
 function press(code:string){
  if(!choice.current)audio(true)
  if(code==='Space'){trigger('Hop');return}
  if(!held.size&&move!=='Hop')trigger('Idle')
  heldSince.current.set(code,performance.now());held.add(code);driving(true)
 }
 function release(code:string){
  const started=heldSince.current.get(code)??0
  const stop=()=>{if(heldSince.current.get(code)!==started)return;held.delete(code);if(!held.size)driving(false)}
  const remaining=120-(performance.now()-started)
  if(remaining>0)window.setTimeout(stop,remaining);else stop()
 }
 useLayoutEffect(()=>{
  const stop=()=>{held.clear();driving(false)}
  const up=(e:KeyboardEvent)=>{if(held.has(e.code))release(e.code)}
  const failed=()=>warn(true)
  window.addEventListener('trackerror',failed)
  window.addEventListener('keyup',up)
  window.addEventListener('blur',stop)
  return ()=>{window.removeEventListener('trackerror',failed);window.removeEventListener('keyup',up);window.removeEventListener('blur',stop)}
 },[])
 useLayoutEffect(()=>{if(editing||studio||library){held.clear();driving(false)}},[editing,studio,library])
 useLayoutEffect(()=>{
  const close=(e:KeyboardEvent)=>{
   if(editing||won)return
   if(e.key==='Escape'){open(false);return}
   if(studio||library||/SELECT|TEXTAREA/.test((e.target as HTMLElement)?.tagName))return
   if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.code==='Space'||e.code.startsWith('Arrow'))){
    e.preventDefault();if(!e.repeat)press(e.code);return
   }
   if(e.repeat)return
   const key=keyOf(e)
   if(key&&keys[key]){e.preventDefault();if(!choice.current)audio(true);trigger(keys[key])}
  }
  window.addEventListener('keydown',close)
  return ()=>window.removeEventListener('keydown',close)
 })
 function toggle(){
  home();open(false);S(false);E(false);W(false);show(!studio)
  current.stop();mixer.stopAllAction();trigger('Idle');mixer.update(0)
  state.scale=1;state.reset++
 }
 const [follow,setFollow]=useState(true)
 const [level,setLevel]=useState(0),[found,setFound]=useState(()=>progress(0)),[notice,flash]=useState(''),[won,win]=useState(false)
 const noticeTimer=useRef(0)
 const world=levels[level]
 function toast(t:string){flash(t);clearTimeout(noticeTimer.current);noticeTimer.current=window.setTimeout(()=>flash(''),1900)}
 function travel(id:number){
  if(id===level)return
  home();switchGround(id);setLevel(id);setFound(progress(id));win(false)
  S(false);E(false);W(false);show(false);mixer.stopAllAction();trigger('Idle');mixer.update(0)
  state.scale=1;state.reset++;toast('已抵达 · '+levels[id].name)
 }
 function restart(){record(level,[]);setFound([]);win(false);home();trigger('Idle');toast('任务已重启')}
 const game:GameState={level,found,studio,paused:()=>timing.paused||studio,
  pickup(i){
   if(found.includes(i))return
   const next=[...found,i],complete=next.length===world.points.length
   setFound(next);record(level,next);collectSound(complete)
   if(complete){held.clear();driving(false);roverNav.moving=false;win(true)}
   else toast(world.item+'　+1')
  },
  drive(x,z){
   trigger('Idle');roverNav.goal.set(x,0,z);roverNav.moving=true;roverNav.manual=false
  }
 }
 const dist=useRef(0)
 return <><main className={(level?"mars":"luna")+(studio?" studio":"")} onWheel={e=>zoom(Math.exp(-e.deltaY*.0014))} onPointerDown={()=>S(false)} onTouchStart={e=>{dist.current=0}} onTouchMove={e=>{if(e.touches.length===2){const a=e.touches[0],b=e.touches[1],d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(dist.current)zoom(d/dist.current);dist.current=d}}}>
 <Canvas frameloop={editing?"demand":"always"} shadows={{type:T.PCFShadowMap}} camera={{position:[8.4,3.14,9.45],fov:34,near:.09,far:540}} dpr={[1,2]} gl={{antialias:true}}><Suspense fallback={null}><Scene game={game} go={()=>{if(!studio)trigger("Idle");else roverNav.goal.copy(roverNav.offset)}} {...{spin,explode,wire,studio}} done={()=>auto?advance():trigger("Idle")} tap={()=>trigger(move==="Sleep"?"Nod":"Happy")}/></Suspense></Canvas></main>
 <header><div className="row"><svg width="41" height="34" viewBox="0 0 44 36" fill="#ff4923"><circle cx="22" cy="18" r="13"/><ellipse cx="22" cy="18" rx="22" ry="6" transform="rotate(-32 22 18)" fill="none" stroke="#ff4923" strokeWidth="2.5"/><path d="M9 22Q24 19 34 8Q29 18 11 25" fill="#f5f5f2"/></svg>ORBIT RUN</div><div className="row">{!studio&&<button className="switch setup" onClick={showEditor}>{icon('settings')}按键与音效</button>}<button className="switch" onClick={toggle}>{studio?"宠物模式":"模型模式"}</button>{studio&&<button onClick={download}>{icon('download')}下载 GLB</button>}</div></header>
 <div className="worlds">{levels.map((l,i)=><button key={i} aria-pressed={level===i} onClick={()=>travel(i)}><span className={'planet p'+i}/>{l.name}</button>)}</div>
 {!studio&&<><div className="quest" style={{'--gem':world.color} as React.CSSProperties}>
 <small>MISSION　0{level+1}</small>
 <h2>{found.length===5?'探索完成':'收集'+world.item}</h2>
 <div className="milestones">{world.points.map((_,i)=><span key={i} className={i<found.length?'filled':''}/>)}<b>{found.length} / 5</b></div>
 {found.length===5?<button onClick={restart}>重新挑战</button>:<div className="hint">驶近晶体采集 · 点击雷达导航</div>}</div>
 <Radar game={game}/>
 <button className="viewtoggle" aria-pressed={follow} onClick={()=>{roverNav.follow=!follow;setFollow(!follow)}}>{follow?'跟随视角':'自由视角'}</button>
 {notice&&<div key={notice} className="notice">{notice}</div>}
 {won&&<div className="overlay victory"><section><small>MISSION COMPLETE</small><h2>{world.name}探索完成</h2><p>已集齐 5 枚{world.item}</p><div className="row"><button onClick={()=>win(false)}>继续探索</button><button className="on" onClick={()=>travel(1-level)}>前往{levels[1-level].name}</button></div></section></div>}</>}
 <article><small>{studio?'MODEL NO. 001':'LUNAR ROVER　/　01'}</small><h1>LUNA-06</h1><h2> {studio?'六轮月球探测车':'月面探索模式'}</h2>{!studio&&<section><p aria-live="polite"><b/>{paused?'已暂停':manual?'手动驾驶':auto?'随机连演':move==='Sleep'?'点我叫醒':move==='Idle'?'点我互动':'正在播放'}<strong>{label(move)}</strong><kbd>{keyFor(keys,move)}</kbd></p><div className="progress"><div ref={el=>{timing.progress=el}}/></div><em ref={el=>{timing.detail=el}}/></section>}</article>
 {!studio&&<div className="audio"><button aria-pressed={audible} onClick={()=>{if(vol===0){setVol(.68);setVolume(.68)}audio(!audible)}}>{icon(audible?'audio':'mute')}{error?'重试音效':audible?'音效已开':'开启音效'}</button>
 <input aria-label="音量" type="range" min="0" max="1" step=".02" value={vol} onChange={e=>{const v=Number(e.target.value);setVol(v);setVolume(v);if((v>0)!==audible)audio(v>0)}}/></div>}
 <aside>{!studio&&<><button aria-label="复位" onClick={()=>{home();trigger("Idle");state.scale=1;state.reset++}}>{icon("reset")}</button><i/></>}<button aria-label="放大" onClick={()=>zoom(1.2)}>{icon('plus')}</button><i/><button aria-label="缩小" onClick={()=>zoom(1/1.2)}>{icon('minus')}</button></aside>
  {!studio&&<div className="driving">
 <div className="pad">{[['ArrowUp','↑','前进'],['ArrowLeft','←','左转'],['ArrowDown','↓','后退'],['ArrowRight','→','右转']].map(([code,arrow,title])=><button key={code} title={title} aria-label={title}
 onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);press(code)}}
 onLostPointerCapture={()=>release(code)} onPointerCancel={()=>release(code)}>{arrow}</button>)}</div>
 <button className="jump" onClick={()=>press('Space')}>空格 · 跳跃</button>
 <button className="erase" onClick={()=>{if(confirm('清除已经保存的全部月面轮印？'))clearTracks()}}>清除轨迹</button>
 </div>}
 {warning&&<div className="warning">浏览器无法保存轨迹，当前页面仍会显示轮印。</div>}
 {!studio&&editing&&<Controls keys={keys} update={updateKeys} move={move} close={leaveEditor} activate={()=>{if(!audible){if(!vol){setVol(.68);setVolume(.68)}audio(true)}}} run={m=>{edit(false);trigger(m)}}/>}
 {!studio&&!editing&&<div className="hotkeys">{'QWERTY'.split('').map(k=><button key={k} onClick={()=>trigger(keys[k])}><kbd>{k}</kbd>{label(keys[k])}</button>)}</div>}
 {!studio&&library&&<div className="overlay" onClick={()=>open(false)}>
 <section className="library" aria-label="动作库" onClick={e=>e.stopPropagation()}>
 <div className="row"><h3>动作库</h3><button aria-label="关闭" onClick={()=>open(false)}>{icon('close')}</button></div>
 <div className="tabs">{[false,true].map(c=><button key={+c} className={complex===c?'selected':''} onClick={()=>tab(c)}>{c?'组合表演 · '+showKeys.length:'基础动作 · '+baseKeys.length}</button>)}</div>
 <div className="grid" key={+complex}>{(complex?showKeys:baseKeys).map((m,i)=><button key={m} className={m===move?'active':''} title={sequence(m).map(s=>label(s.action)).join(' → ')} onClick={()=>{trigger(m);open(false)}}><kbd>{keyFor(keys,m)}</kbd>{label(m)}</button>)}</div>
 </section></div>}
 {!studio?<nav className="pet">
 <button onClick={()=>open(!library)} aria-expanded={library}>{icon('library')}动作库</button><i/>
 <button className={auto?'on':''} aria-pressed={auto} onClick={()=>auto?trigger('Idle'):advance()}>{icon('shuffle')}{auto?'停止连演':'随机连演'}</button>
 <button onClick={()=>pause(!paused)}>{icon(paused?'play':'pause')}{paused?'继续':'暂停'}</button>
 <button onClick={advance}>{icon('next')}下一组</button><i/>
 <button onClick={()=>trigger('AirShow')}>{icon('flight')}腾空秀</button>
 </nav>:<nav>{([['rotate','自动旋转',spin,S],['split','爆炸视图',explode,E],['wire','线框模式',wire,W]] as const).map(([id,label,on,set])=><button key={id} aria-pressed={on} className={on?'on':''} onClick={()=>set(!on)}>{icon(id)}{label}</button>)}<i/><button onClick={()=>{S(false);E(false);W(false);state.scale=1;state.reset++}}>{icon('reset')}复位</button></nav>}</>
}
createRoot(document.querySelector('#root')!).render(<App/>)
