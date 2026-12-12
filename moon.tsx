import {useMemo,useRef} from 'react'
import {useFrame,useThree} from '@react-three/fiber'
import {useTexture} from '@react-three/drei'
import * as T from 'three'
import {MarsSky,Meteors,Field,type GameState} from './game'
import {nearby,stamp,flushLater,marks} from './tracks'
export {clearTracks,switchGround} from './tracks'
import {driveSound} from './sound'
declare const MAPS:Record<string,string>
const {sin,cos,hypot,PI}=Math, V=T.Vector3
const smooth=T.MathUtils.smoothstep
let seed=1428
function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
const noiseData=Float32Array.from({length:65536},random)
function noise(x:number,z:number){
 const i=Math.floor(x),j=Math.floor(z),a=smooth(x-i,0,1),b=smooth(z-j,0,1)
 const row=(k:number)=>noiseData[(i+k*256)&65535]*(1-a)+noiseData[(i+1+k*256)&65535]*a
 return row(j)*(1-b)+row(j+1)*b
}
export const radius=128
// Smooth local relief across the entire playable disk. The steep rim starts outside it.
function elevation(x:number,z:number,mars:boolean){
 const r=hypot(x,z)
 if(r<10)return -.012
 const dunes=(noise(x/27,z/27)-.5)*2.4+(noise(x/12,z/12)-.5)*.55
 const q=Math.round(x/24),p=Math.round(z/24)
 const d=hypot(x-q*24-6*(noise(q,p)-.5),z-p*24-6*(noise(p,q)-.5))
 const crater=-.84*(1-smooth(d,0,6))+.16*Math.exp(-((d-6)**2)/3)
 const h=mars?dunes*1.48+.35*sin(x*.18+z*.08):dunes+crater
 if(r<133)return -.012+smooth(r,10,26)*h
 const rough=noise(x/19,z/19)+.12*noise(x/6,z/6)+.05*noise(x/2,z/2)
 const wall=mars?4+smooth(rough,.32,.44)*8+smooth(rough,.51,.54)*12+smooth(rough,.72,.77)*9:3+rough*12
 return -.012+h+smooth(r,133,176)*wall
}
function heightAt(x:number,z:number,mars:boolean){
 const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j
 const h=(u:number,v:number)=>elevation(i+u,j+v,mars)
 return a+b<=1?h(0,0)*(1-a-b)+h(1,0)*a+h(0,1)*b:h(1,1)*(a+b-1)+h(1,0)*(1-b)+h(0,1)*(1-a)
}
export function groundLevel(x:number,z:number,mars:boolean){return heightAt(x,z,mars)+.012}
function terrain(mars:boolean){
 const g=new T.PlaneGeometry(404,404,404,404);g.rotateX(-PI/2)
 const p=g.attributes.position,uv=g.attributes.uv,colors=[]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),h=elevation(x,z,mars)
  p.setY(i,h);uv.setXY(i,x/6,z/6)
  const c=(.61+.43*noise(x*.43,z*.43)+.18*noise(x*1.4,z*1.4))*(1-.28*smooth(hypot(x,z),133,185))
  if(mars){
   const layer=.82+.11*sin(h*6)+.08*sin(h*18)
   colors.push(c*1.75*layer,c*.55*layer,c*.25*layer)
  }else colors.push(c*.93,c*.96,c)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 return g
}
function stones(map:T.Texture,normalMap:T.Texture,mars:boolean){
 const g=new T.DodecahedronGeometry(1,0),a=g.attributes.position
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),y=a.getY(i),z=a.getZ(i),d=.64+noise(x*7+y,z*5)*.56
  a.setXYZ(i,x*d,y*d*.72,z*d)
 }
 g.computeVertexNormals()
 const rocks=new T.InstancedMesh(g,new T.MeshStandardMaterial({roughness:1,map,normalMap,color:mars?0xef8552:0xffffff}),6900)
 const obj=new T.Object3D()
 for(let i=0;i<rocks.count;i++){
  const t=random()*PI*2,d=2.9+random()**.65*148,x=d*cos(t),z=d*sin(t)
  const r=.014+random()**5*(d<132?.24:1.16)
  obj.position.set(x,heightAt(x,z,mars)-r*.17,z);obj.rotation.set(random(),t,random())
  obj.scale.set(r*(1+random()),r,r);obj.updateMatrix();rocks.setMatrixAt(i,obj.matrix)
  rocks.setColorAt(i,new T.Color().setScalar(.34+.37*random()))
 }
 rocks.castShadow=rocks.receiveShadow=true
 return rocks
}
function Space(){
 const [earth,clouds]=useTexture([MAPS['earth.jpg'],MAPS['clouds.png']])
 const {size}=useThree()
 const stars=useMemo(()=>{
  const p=[],c=[]
  for(let i=0;i<17500;i++){
   const t=2*PI*random(),y=random()*.93,l=Math.sqrt(1-y*y),v=.04+random()**6*.93
   p.push(cos(t)*l*450,y*450,sin(t)*l*450);c.push(v*.81,v*.88,v)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  return g
 },[])
 const aspect=size.width/size.height,theta=.726-Math.atan(.159*aspect)
 const uniforms=useMemo(()=>({tex:{value:earth},cloud:{value:clouds}}),[earth,clouds])
 return <>
 <points geometry={stars}><pointsMaterial vertexColors size={1.2} sizeAttenuation={false}/></points>
 <mesh position={[-360*sin(theta),aspect<.9?54:38,-360*cos(theta)]} rotation={[.2,-1.06,.29]} scale={aspect<.9?17:15.52}>
 <sphereGeometry args={[1,80,56]}/>
 <shaderMaterial uniforms={uniforms} vertexShader={`
 varying vec2 vUv;varying vec3 n;
 void main(){vUv=uv;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `} fragmentShader={`
 varying vec2 vUv;varying vec3 n;uniform sampler2D tex,cloud;
 void main(){
 vec3 N=normalize(n);float sun=dot(N,normalize(vec3(-.87,.4,.23)));
 vec3 base=texture2D(tex,vUv).rgb;
 float cover=texture2D(cloud,vUv).a;
 vec3 color=mix(base*vec3(.79,1.16,1.48),vec3(.99),min(1.,cover*1.32));
 color*=.045+1.12*pow(max(0.,sun),.5);
 color+=vec3(.23,.6,1.)*pow(1.-abs(N.z),2.4)*smoothstep(-.5,.3,sun);
 gl_FragColor=vec4(color,1.);
 }`}/>
 </mesh></>
}
export const held=new Set<string>()
export const roverNav={offset:new V(),goal:new V(),moving:false,heading:0,roll:0,clock:0,manual:false,follow:true,speed:0}

export function home(){held.clear();roverNav.offset.setScalar(0);roverNav.moving=roverNav.manual=false;roverNav.heading=roverNav.roll=roverNav.speed=0}
export function steer(rig:T.Group,wheels:T.Group[],dt:number){
 const n=roverNav,dx=n.goal.x-n.offset.x,dz=n.goal.z-n.offset.z,d=hypot(dx,dz)
 const drive=Number(held.has('ArrowUp'))-Number(held.has('ArrowDown'))
 const steer=Number(held.has('ArrowLeft'))-Number(held.has('ArrowRight'))
 let distance=0
 if(held.size){
  n.moving=false;n.manual=true;n.heading+=steer*dt*2.25
  const before=n.offset.clone()
  n.offset.addScaledVector(new V(sin(n.heading),0,cos(n.heading)),drive*dt*10).clampLength(0,radius)
  distance=drive*before.distanceTo(n.offset)
 }else if(n.moving||!n.manual){
  const target=n.moving?Math.atan2(dx,dz):0
  const delta=Math.atan2(sin(target-n.heading),cos(target-n.heading))
  n.heading+=T.MathUtils.clamp(delta,-3.7*dt,3.7*dt)
  if(n.moving&&Math.abs(delta)<.16){
   distance=Math.min(d,dt*Math.min(22,1+3*d))
   n.offset.addScaledVector(new V(dx,0,dz),distance/Math.max(d,.0001))
   if(d<.035){n.moving=false;n.manual=true}
  }
 }
 if(dt&&(distance||steer)){
  n.roll+=distance/.636;n.clock-=dt
  if(n.clock<=0){driveSound();n.clock=.88}
 }
 n.speed=dt?Math.abs(distance/dt):0
 rig.rotation.y=n.heading
 wheels.forEach(w=>w.children[0].rotation.x=n.roll-n.heading*w.position.x/.636)
}
function traces(mars:boolean){
 const height=(x:number,z:number)=>heightAt(x,z,mars)
 const grit=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({color:mars?0xc46c43:0xa19f9f,roughness:1}),640)
 grit.frustumCulled=false
 const particles=Array.from({length:640},()=>({p:new V(),v:new V(),s:0}))
 let idx=0,prevY=0,contact=false,lastOffset=new V()
 const old=Array.from({length:6},()=>new V()),mat=new T.Object3D(),pt=new V()
 return {marks,grit,step(turn:T.Group,wheels:T.Group[],dt:number,jet:boolean){
  if(lastOffset.distanceTo(roverNav.offset)>2.5)contact=false
  nearby(roverNav.offset,height)
  let stamped=false
  lastOffset.copy(roverNav.offset)
  const y=turn.position.y,land=prevY>.025&&y<=.025
  prevY=y
  turn.updateWorldMatrix(true,false)
  wheels.forEach((wheel,i)=>{
   pt.copy(wheel.position).applyMatrix4(turn.matrixWorld).add(roverNav.offset);pt.y=-.006
   const d=pt.distanceTo(old[i])
   if(y<.025&&(land||contact&&d>.124)){
    const amount=contact?Math.min(22,Math.ceil(d/.15)):1
    for(let j=1;j<=amount;j++){
     mat.position.lerpVectors(old[i],pt,j/amount)
     stamp(mat.position.x,mat.position.z,turn.rotation.y+roverNav.heading,height)
     stamped=true

    }
   }
   if(!contact||d>.124)old[i].copy(pt)
   const count=land?52:jet?3:contact&&y<.025&&d>.065?2:0
   for(let j=0;j<count;j++){
    const b=particles[idx++%640],t=random()*6.28,r=.24+random()*(land?2.3:1.15)
    b.p.copy(pt);b.p.y=height(b.p.x,b.p.z)+.035;b.v.set(r*cos(t),(.17+random())*(land?1.65:.81),r*sin(t))
    b.s=.008+random()*.038
   }
  })
  if(stamped){
   flushLater()
  }
  contact=y<.025
  let total=0
  for(const b of particles){
   if(!b.s)continue
   b.v.y-=3.8*dt;b.p.addScaledVector(b.v,dt)
   if(b.p.y<height(b.p.x,b.p.z)){b.s=0;continue}
   mat.position.copy(b.p);mat.scale.setScalar(b.s);mat.updateMatrix();grit.setMatrixAt(total++,mat.matrix)
  }
  grit.count=total;grit.instanceMatrix.needsUpdate=true
 }}
}
export function Moon({turn,wheels,go,paused,jet,game}:{game:GameState,turn:T.Group,wheels:T.Group[],go:()=>void,paused:()=>boolean,jet:()=>boolean}){
 const [map,normal]=useTexture([MAPS['diff.jpg'],MAPS['nor_gl.jpg']])
 for(const tex of [map,normal]){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8}
 map.colorSpace=T.SRGBColorSpace
 const mars=game.level===1
 const ground=useMemo(()=>terrain(mars),[mars]),rocks=useMemo(()=>stones(map,normal,mars),[map,normal,mars]),fx=useMemo(()=>traces(mars),[mars])
 const border=useMemo(()=>{
  const g=new T.RingGeometry(radius-.15,radius,512).rotateX(-Math.PI/2)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setY(i,groundLevel(p.getX(i),p.getZ(i),mars)+.045)
  return g
 },[mars])
 const group=useRef<T.Group>(null!),target=useRef<T.Mesh>(null!)
 useFrame((_,dt)=>{
  group.current.position.copy(roverNav.offset).negate()
  group.current.position.y=-groundLevel(roverNav.offset.x,roverNav.offset.z,mars)
  target.current.visible=roverNav.moving
  target.current.position.copy(roverNav.goal);target.current.position.y=groundLevel(roverNav.goal.x,roverNav.goal.z,mars)+.05
  if(!paused())fx.step(turn,wheels,Math.min(.1,dt),jet())
 })
 return <>{mars?<MarsSky paused={paused}/>:<><Space/><Meteors paused={paused}/></>}<group ref={group}>
 {!game.studio&&<Field key={game.level} game={game}/>}
 <mesh geometry={border}><meshBasicMaterial color="#ff8055" transparent opacity={.6}/></mesh>
 <mesh geometry={ground} receiveShadow onClick={e=>{
  if(e.delta>5||game.studio)return
  roverNav.goal.copy(e.point).add(roverNav.offset);roverNav.goal.y=0;roverNav.goal.clampLength(0,radius)
  if(roverNav.offset.distanceTo(roverNav.goal)>.25){go();roverNav.manual=false;roverNav.moving=true}
 }}>
 <meshStandardMaterial map={map} normalMap={normal} normalScale={new T.Vector2(1.15,1.15)} roughness={1} vertexColors envMapIntensity={.28}/>
 </mesh>
 <primitive object={rocks}/><primitive object={fx.marks}/><primitive object={fx.grit}/>
 <mesh ref={target} rotation-x={-PI/2}><ringGeometry args={[.32,.38,48]}/><meshBasicMaterial color="#ff6831"/></mesh>
 </group></>
}
