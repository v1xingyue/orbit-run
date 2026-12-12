import {useMemo,useRef} from 'react'
import {useFrame, type ThreeEvent} from '@react-three/fiber'
import * as T from 'three'
import {roverNav,groundLevel,radius} from './moon'
import {load,save} from './sound'
export const levels=[
 {name:'月球静海',en:'MARE TRANQUILLITATIS',item:'月冰晶体',color:'#62edff',points:[[-6,1],[-32,-50],[27,-103],[113,-9],[-45,106]]},
 {name:'火星峡谷',en:'VALLES MARINERIS',item:'赤铁晶体',color:'#ffdd72',points:[[1,-7],[52,-38],[95,64],[-40,110],[-114,-26]]}
]
export function progress(id:number){return load<number[]>('gems'+id,[])}
export function record(id:number,v:number[]){save('gems'+id,v)}
export interface GameState{level:number;found:number[];pickup:(index:number)=>void;drive:(x:number,z:number)=>void;studio:boolean;paused:()=>boolean}
export function Radar({game}:{game:GameState}){

 const level=levels[game.level]

 return <div className="radar" aria-label="采集雷达" onClick={e=>{
  const r=e.currentTarget.getBoundingClientRect(),v=new T.Vector2(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2).multiplyScalar(radius/(r.width*.46)).clampLength(0,radius)
  game.drive(v.x,v.y)
 }}><div className="sweep"/><span>N</span>
 {level.points.map(([x,z],i)=>game.found.includes(i)?null:<button key={i} aria-label={'导航至晶体 '+(i+1)} title="点击自动导航" onClick={e=>{e.stopPropagation();game.drive(x,z)}} style={{left:50+x*46/radius+'%',top:50+z*46/radius+'%'}}/>)}
 <div className="cursor" id="roverPos"/><div className="destination" id="destination"/><div id="telemetry"/></div>
}
function glowTexture(){
 const c=document.createElement('canvas');c.width=c.height=96
 const ctx=c.getContext('2d')!,grad=ctx.createRadialGradient(48,48,0,48,48,48)
 grad.addColorStop(0,'white');grad.addColorStop(.23,'#ffffff93');grad.addColorStop(1,'#ffffff00')
 ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);return new T.CanvasTexture(c)
}
const glow=glowTexture()
const blend={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
function Shard({game,index}:{game:GameState;index:number}){
 const level=levels[game.level],color=level.color,[x,z]=level.points[index]
 const gem=useRef<T.Group>(null!),wave=useRef<T.Mesh<T.RingGeometry,T.MeshBasicMaterial>>(null!),clock=useRef(index*.47)
 useFrame((_,dt)=>{
  if(game.paused())return
  const t=clock.current+=dt
  gem.current.rotation.y=t*1.8;gem.current.position.y=.89+Math.sin(t*2.7)*.115
  const f=(t*.62)%1
  wave.current.scale.setScalar(.45+.61*f);wave.current.material.opacity=1-f
 })
 function click(e:ThreeEvent<MouseEvent>){e.stopPropagation();if(e.delta<5)game.drive(x,z)}
 return <group position={[x,groundLevel(x,z,game.level===1),z]} onClick={click}>
 <group ref={gem}>
 <mesh scale={[.315,.55,.315]}><octahedronGeometry/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.57} metalness={.3} flatShading/></mesh>
 <mesh scale={[.326,.56,.326]}><octahedronGeometry/><meshBasicMaterial color="white" wireframe/></mesh>
 <sprite scale={[2,2,1]} raycast={()=>{}}><spriteMaterial map={glow} color={color} {...blend} opacity={.55}/></sprite>
 </group>
 <mesh rotation-x={-Math.PI/2} position-y={.018}><ringGeometry args={[.47,.51,48]}/><meshBasicMaterial color={color}/></mesh>
 <mesh ref={wave} rotation-x={-Math.PI/2} position-y={.011}><ringGeometry args={[.98,1,64]}/><meshBasicMaterial {...blend} color={color}/></mesh>
 <mesh position-y={1.55}><cylinderGeometry args={[.008,.06,3.1,10]}/><meshBasicMaterial {...blend} opacity={.49} color={color}/></mesh>
 <mesh position-y={.82}><cylinderGeometry args={[.52,.52,1.68]}/><meshBasicMaterial transparent opacity={0} depthWrite={false}/></mesh>
 </group>
}
export function Field({game}:{game:GameState}){
 const lvl=levels[game.level],burst=useRef<T.Group>(null!),age=useRef(2),last=useRef(-1)
 const particles=useMemo(()=>Array.from({length:48},(_,i)=>new T.Vector3(Math.sin(i*2.4),.5+Math.random()*2,Math.cos(i*2.4)).multiplyScalar(.7+Math.random()*1.3)),[])
 useFrame((_,dt)=>{
  const pos=roverNav.offset,ui=document.getElementById('roverPos')
  if(ui){ui.style.left=50+pos.x*46/radius+'%';ui.style.top=50+pos.z*46/radius+'%';ui.style.transform='translate(-50%,-50%) rotate('+(-roverNav.heading)+'rad)'}
  const marker=document.getElementById('destination'),info=document.getElementById('telemetry')
  if(marker){
   marker.style.display=roverNav.moving?'block':'none';marker.style.left=50+roverNav.goal.x*46/radius+'%';marker.style.top=50+roverNav.goal.z*46/radius+'%'
  }
  if(info){
   const dist=pos.distanceTo(roverNav.goal)
   info.textContent=roverNav.moving?'导航中 · '+Math.ceil(dist)+' m':pos.length()>127.9?'已到达边界':'R '+Math.floor(pos.length())+' / 128 m'
  }
  if(game.paused())return
  if(game.found.length===0&&age.current>1)last.current=-1
  lvl.points.forEach(([x,z],i)=>{
   if(!game.found.includes(i)&&last.current!==i&&Math.hypot(x-pos.x,z-pos.z)<1.78){
    age.current=0;last.current=i;burst.current.position.set(x,groundLevel(x,z,game.level===1)+.92,z);game.pickup(i)
   }
  })
  const t=age.current+=dt
  burst.current.visible=t<1
  if(t<1)burst.current.children.forEach((p,i)=>{
   p.position.copy(particles[i]).multiplyScalar(t*1.8);p.position.y-=t*t*2.6;p.scale.setScalar(.095*(1-t))
  })
 })
 return <>{lvl.points.map((_,i)=>game.found.includes(i)?null:<Shard key={i} game={game} index={i}/>)}
 <group ref={burst}>{particles.map((_,i)=><sprite key={i}><spriteMaterial map={glow} color={lvl.color} {...blend}/></sprite>)}</group></>
}
export function Meteors({paused}:{paused:()=>boolean}){
 const ref=useRef<T.Group>(null!),time=useRef(0)
 useFrame((_,dt)=>{
  if(!paused())time.current+=dt
  ref.current.children.forEach((o,i)=>{
   const t=(time.current+i*3.6)%7
   o.visible=t<1.75
   o.position.set(-65+29*t,22-12*t,-35-31*t+i*28)
  })
 })
 return <group ref={ref}>{[0,1].map(i=><group key={i}>
 <sprite scale={[1.35,1.35,1]}><spriteMaterial {...blend} map={glow} color="#bdedff"/></sprite>
 <mesh rotation={[0,0,0]} ref={m=>{if(m)m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-29,12,31).normalize())}}>
 <cylinderGeometry args={[.001,.078,13,6,1,false]} onUpdate={g=>{if(!g.userData.moved){g.translate(0,6.5,0);g.userData.moved=true}}}/><meshBasicMaterial {...blend} color="#c0defe" opacity={.8}/></mesh>
 </group>)}</group>
}
export function MarsSky({paused}:{paused:()=>boolean}){
 const wind=useRef<T.Points>(null!),vortex=useRef<T.Points>(null!),time=useRef(0)
 const [sand,spiral]=useMemo(()=>{
  const dust=new T.BufferGeometry(),column=new T.BufferGeometry(),a=[],b=[]
  for(let i=0;i<1400;i++){
   a.push(Math.random()*38-19,Math.random()**2*3.2,Math.random()*38-19)
   const y=Math.random()*7,r=(.26+y*.23)*(.5+Math.random()*.56),q=i*2.4+y
   b.push(Math.cos(q)*r+.12*y,y,Math.sin(q)*r)
  }
  dust.setAttribute('position',new T.Float32BufferAttribute(a,3));column.setAttribute('position',new T.Float32BufferAttribute(b,3));return [dust,column]
 },[])
 useFrame((_,dt)=>{
  if(paused())return
  const t=time.current+=dt
  const p=sand.attributes.position
  for(let i=0;i<p.count;i++)p.setX(i,((p.getX(i)+19+dt*(2+i%5))%38)-19)
  p.needsUpdate=true;vortex.current.rotation.y=-t*1.68
 })
 return <>
 <fog attach="fog" args={['#d88c62',28,234]}/>
 <mesh><sphereGeometry args={[480,48,32]}/><shaderMaterial side={T.BackSide} vertexShader={`
 varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`} fragmentShader={`
 varying vec3 v;void main(){vec3 n=normalize(v);float d=distance(n,normalize(vec3(-.43,.112,-.91)));
 vec3 sky=mix(vec3(.99,.65,.39),vec3(.32,.105,.127),smoothstep(-.11,.38,n.y));
 sky+=vec3(.48,.53,.38)*exp(-d*8.)+vec3(.8,.9,1.)*(1.-smoothstep(.025,.028,d));
 gl_FragColor=vec4(sky,1.);}`}/></mesh>
 <points ref={wind} geometry={sand}><pointsMaterial map={glow} transparent depthWrite={false} opacity={.62} size={.07} color="#ffde9d"/></points>
 <points ref={vortex} geometry={spiral} position={[-27,0,-8]}><pointsMaterial map={glow} transparent depthWrite={false} opacity={.2} size={.8} color="#e29a5c"/></points>
 </>
}
