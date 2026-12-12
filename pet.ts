import * as T from 'three'
import {rover} from './rover'
import {moves} from './repertoire'
import {choreography} from './motion'
export function makePet(){
 const root=rover()
 root.name='Luna'
 const joint=(parent:T.Object3D,name:string,x=0,y=0,z=0)=>{
  const node=new T.Group();node.name=name;parent.add(node);node.position.set(x,y,z);return node
 }
 const parts=[...root.children]
 const turn=joint(root,'Turn'),body=joint(turn,'Suspension',0,1.26),head=joint(body,'Gimbal',0,1.97,.84)
 const dish=joint(body,'Dish',0,1.2,-1.32)
 const wheels:T.Group[]=[]
 for(const p of parts){
  const [name,side,z]=p.name.split(' ')
  let target=body
  if(name==='Drive'){
   target=joint(turn,'Wheel'+wheels.length,+side*1.657,.636,+z)
   wheels.push(target)
  }else if(name==='Stereo')target=head
  else if(name==='High')target=dish
  else if(name==='Rocker')target=turn
  target.attach(p)
  p.userData.origin=p.position.toArray()
  p.name=T.PropertyBinding.sanitizeNodeName(p.name)
 }
 const eyes=[joint(head,'EyeL',-.477,0,.644),joint(head,'EyeR',.477,0,.644)],smiles=joint(head,'Smile',0,0,.648)
 const led=new T.MeshStandardMaterial({color:0xbaffff,emissive:0x36ddff})
 for(const s of [-1,1]){
  const ring=new T.Mesh(new T.TorusGeometry(.145,.025,10,48),led)
  const eye=eyes[s===1?1:0];eye.add(ring)
  const dot=new T.Mesh(new T.SphereGeometry(.035,12,10),led)
  eye.add(dot);dot.position.set(.05,.055,0)
  const smile=new T.Mesh(new T.TorusGeometry(.124,.027,10,32,Math.PI),led)
  smiles.add(smile);smile.position.set(s*.477,-.05,0)
 }
 // Sample the same joint curves for the web player and downloadable animation clips.
 const bones=[turn,body,head,...eyes,smiles,dish,...wheels]
 const {clamp}=T.MathUtils
 function pose(p:ReturnType<ReturnType<typeof choreography>['sample']>){
  turn.rotation.y=p.angle;turn.position.set(0,p.jump,p.travel)
  body.position.y=1.26+clamp(p.rise,-.13,.13)
  body.rotation.set(p.lean,0,p.roll)
  head.rotation.set(clamp(-.12+p.pitch,-.94,.57),clamp(.41+p.yaw,-1.29,1.43),p.tilt,'YXZ')
  dish.rotation.y=p.dish
  eyes.forEach((eye,i)=>{
   eye.scale.setScalar(Math.max(.001,1-p.smile))
   eye.scale.y*=clamp(1-p.closed-(i?p.wink:0),.06,1)
  })
  smiles.scale.setScalar(Math.max(.001,p.smile))
  wheels.forEach(w=>w.rotation.x=(p.travel-p.angle*w.position.x)/.636)
 }
 const clips=moves.map(move=>{
  const {duration,sample}=choreography(move),steps=Math.ceil(duration*30)
  const times=Array.from({length:steps+1},(_,i)=>i*duration/steps)
  const tracks:T.KeyframeTrack[]=[]
  const channels=bones.flatMap(b=>['position','quaternion','scale'].map(key=>({b,key:key as 'position'|'quaternion'|'scale',values:[] as number[]})))
  for(const time of times){
   pose(sample(time))
   for(const {b,key,values} of channels) values.push(...b[key].toArray())
  }
  for(const {b,key,values} of channels){
   const Track=key==='quaternion'?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack
   tracks.push(new Track(b.name+'.'+key,times,values).optimize())
  }
  return new T.AnimationClip(move,duration,tracks)
 })
 pose(choreography('Idle').sample(0))
 const shift=new T.Vector3()
 function separate(a:number){
  for(const p of parts)p.position.fromArray(p.userData.origin).addScaledVector(shift.fromArray(p.userData.shift),a)
  root.position.y=.19*a
 }
 return {root,clips,separate,turn,wheels}
}
