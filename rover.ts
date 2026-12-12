import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
type XYZ=[number,number,number]
const pi=Math.PI,h=pi/2,V=T.Vector3
const paint=(color:string,metalness=.22,roughness=.38)=>new T.MeshStandardMaterial({color,metalness,roughness})
export function rover(){
 const root=new T.Group(), white=paint('#f6f2e8'),red=paint('#ff421b',.22,.29),dark=paint('#222630'),rubber=paint('#161920',0,.8),tread=paint('#30333a',.05,.7),silver=paint('#a5afbb',.84,.27),gold=paint('#efa33e',.64),glass=paint('#070f1a',.52,.15),blue=paint('#16476b',.66,.1),light=paint('#b3faff')
 light.emissive.set('#63dfff')
 let g:T.Group
 function part(name:string,x=0,y=0,z=0){
  g=new T.Group();g.name=name;g.userData.shift=[x,y,z];root.add(g)
 }
 function add(geo:T.BufferGeometry,m:T.MeshStandardMaterial,x:number,y:number,z:number,rot:XYZ=[0,0,0]){
  const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(...rot);g.add(o);return o
 }
 function box(m:T.MeshStandardMaterial,x:number,y:number,z:number,a:number,b:number,c:number,r=.03,rot?:XYZ){
  return add(r?new RoundedBoxGeometry(a,b,c,1,r):new T.BoxGeometry(a,b,c),m,x,y,z,rot)
 }
 function cyl(m:T.MeshStandardMaterial,x:number,y:number,z:number,r:number,l:number,axis='y',n=40){
  return add(new T.CylinderGeometry(r,r,l,n),m,x,y,z,axis==='x'?[0,0,h]:axis==='z'?[h,0,0]:[0,0,0])
 }
 function bar(m:T.MeshStandardMaterial,a:XYZ,b:XYZ,r:number){
  const d=new V(...b).sub(new V(...a)),p=new V(...a).addScaledVector(d,.5)
  cyl(m,p.x,p.y,p.z,r,d.length(),'y',16).quaternion.setFromUnitVectors(new V(0,1,0),d.normalize())
 }
 function line(m:T.MeshStandardMaterial,r:number,...points:XYZ[]){
  add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new V(...p))),32,r,8,false),m,0,0,0)
 }
 function label(txt:string,x:number,y:number,z:number,w:number,angle=0,color='#21252a'){
  const c=document.createElement('canvas');c.width=1024;c.height=256
  const ctx=c.getContext('2d')!;ctx.fillStyle=color;ctx.font='1000 205px Helvetica Neue,Arial';ctx.textAlign='center';ctx.fillText(txt,512,201,996)
  const m=paint('#ffffff');m.map=new T.CanvasTexture(c);m.map.colorSpace=T.SRGBColorSpace;m.alphaTest=.4
  add(new T.PlaneGeometry(w,w/4),m,x,y,z,[0,angle,0])
 }
 part('Chassis')
 box(dark,0,1.11,0,2.06,.58,3.54,.18)
 box(silver,0,.92,0,1.91,.24,3.24,.1)
 box(red,0,1.38,0,2.27,.28,3.8,.12)
 box(dark,0,1.49,0,2.28,.09,3.77)
 box(white,0,1.73,0,2.34,.49,3.91,.14)
 box(dark,0,1.717,1.949,2,.315,.08,.04)
 box(white,0,1.72,1.996,.98,.29,.06)
 label('LUNA–06',0,1.72,2.028,.82)
 for(const s of [-1,1]){
  part("Bumper "+s);box(red,s*.79,1.72,1.99,.48,.285,.1,.05)
  box(glass,s*.79,1.72,2.04,.39,.21,.06)
  for(let j=-1;j<=1;j++)box(light,s*.79+j*.104,1.72,2.075,.064,.128,.02,.009)
  line(silver,.045,[s*.94,1.26,1.69],[s*.91,1.2,1.97],[s*.66,1.18,2.02],[s*.56,1.34,1.88])
  label('06',s*1.171,1.747,1.06,1.18,s*h)
  for(let j=0;j<9;j++) box(dark,s*1.17,1.74,-1.56+j*.102,.025,.223,.053,.01,[.26,0,0])
  for(let j of [-.54,.5,1.55,-1.7])cyl(silver,s*1.17,1.76,j,.046,.04,'x',6)
  for(let j=0;j<3;j++)box(red,s*1.17,1.74,.05+j*.14,.016,.26,.076,0,[.4,0,0])
  box(dark,s*.74,1.67,-1.945,.61,.24,.08)
  box(red,s*.74,1.67,-1.99,.48,.12,.03)
  part('Rocker '+s,.37*s,-.12)
  for(const z of [-1.52,0,1.52]){
   const a:XYZ=[s*1.23,1.23,z>0?.55:-.62],b:XYZ=[s*1.27,.634,z]
   bar(silver,a,b,.116);bar(dark,[s*1.14,1.08,z*.54],b,.073)
   cyl(dark,s*1.27,.64,z,.212,.32,'x')
   if(z!==0){
    cyl(gold,s*1.21,1.22,a[2],.158,.37,'x')
    cyl(dark,s*1.4,1.22,a[2],.105,.035,'x')
    cyl(silver,s*1.42,1.22,a[2],.069,.038,'x',6)
   }
   bar(gold,[s*1.28,1.28,z*.8],[s*1.28,.79,z],.058)
  }
  line(red,.029,[s*1.26,1.2,.62],[s*1.32,1,.98],[s*1.33,.95,1.34],[s*1.29,.63,1.53])
  for(const z of [-1.52,0,1.52]){
   part('Drive '+s+' '+z,s*1.04,-.19,z*.24)
   const X=(v:number)=>s*(1.657+v),y=.636
   cyl(rubber,X(0),y,z,.589,.527,'x',64)
   for(let j=0;j<28;j++){
    const t=j*pi/14
    for(const k of [-1,1]){
     const o=box(tread,X(k*.136),y+.598*Math.cos(t),z+.598*Math.sin(t),.296,.076,.092,.013)
     o.rotation.set(t,k*.29,0)
    }
   }
   for(const [a,r,m] of [[.263,.531,tread],[.274,.457,rubber],[.28,.42,silver],[.294,.38,white],[.305,.301,dark],[.319,.233,red],[.332,.157,rubber],[.352,.106,silver]] as const)cyl(m,X(a),y,z,r,.036,'x',56)
   for(let j=0;j<12;j++){
    const t=j*pi/6
    cyl(dark,X(.32),y+.343*Math.cos(t),z+.343*Math.sin(t),.024,.022,'x',6)
    if(j%2===0)cyl(silver,X(.34),y+.194*Math.cos(t),z+.194*Math.sin(t),.021,.022,'x',6)
   }
  }
  part('Deck trim '+s,0,.26)
  for(const z of [-1.55,.24,1.52])box(red,s*.918,1.986,z,.27,.075,.43)
  for(const z of [-.86,.92])line(silver,.032,[s*.99,1.95,z-.38],[s*.99,2.12,z-.31],[s*.99,2.12,z+.31],[s*.99,1.95,z+.38])
 }
 part('Power pack',0,.55,-.42)
 box(dark,0,2.01,-.96,1.53,.16,1.54)
 box(white,0,2.13,-.96,1.46,.23,1.48,.075)
 for(let i=0;i<12;i++)box(dark,-.55+i*.1,2.244,-.69,.064,.035,.68,.01)
 for(const s of [-1,1]){
  box(red,s*.616,2.14,-1.45,.26,.26,.39)
  cyl(dark,s*.93,2.12,-1.61,.083,.31)
  cyl(silver,s*.93,2.56,-1.61,.019,.85)
  cyl(red,s*.93,2.99,-1.61,.037,.106)
 }
 part('High gain dish',0,1,-.9)
 cyl(dark,0,2.46,-1.32,.16,.48)
 const dish=new T.Group();g.add(dish);dish.position.set(0,2.72,-1.32);dish.rotation.set(.75,0,-.24)
 const profile=Array.from({length:25},(_,i)=>new T.Vector2(i*.026,.00038*i*i))
 const shell=new T.Mesh(new T.LatheGeometry(profile,64),white.clone());shell.material.side=T.DoubleSide;dish.add(shell)
 const rim=new T.Mesh(new T.TorusGeometry(.624,.024,8,64),silver);rim.rotation.x=h;rim.position.y=.219;dish.add(rim)
 for(const [r,y,l,m] of [[.045,.2,.43,dark],[.09,.42,.135,red]] as const){
  const o=new T.Mesh(new T.CylinderGeometry(r,r,l),m);dish.add(o);o.position.y=y
 }
 part('Mast',0,.56,.35)
 for(const [r,y,l,m] of [[.485,2,.07,dark],[.4,2.07,.111,red],[.329,2.16,.12,silver],[.241,2.32,.25,dark],[.185,2.62,.45,white],[.206,2.78,.1,red],[.29,2.88,.11,dark]] as const)cyl(m,0,y,.83,r,l)
 line(gold,.039,[.31,2.07,.77],[.36,2.42,.56],[.25,2.69,.48],[.16,2.96,.64])
 part('Stereo vision',0,1.25,.72)
 box(white,0,3.23,.84,1.85,.728,.82,.19)
 box(red,0,3.23,1.111,1.824,.704,.348,.158)
 box(glass,0,3.23,1.246,1.71,.603,.208,.1)
 for(const s of [-1,1]){
  cyl(dark,s*.923,3.23,.815,.198,.062,'x')
  cyl(red,s*.954,3.23,.815,.142,.048,'x')
  for(const [r,z,m] of [[.278,1.357,dark],[.241,1.39,silver],[.22,1.41,glass],[.173,1.43,blue],[.133,1.445,glass]] as const)cyl(m,s*.477,3.23,z,r,.045,'z',64)
 }
 for(let j=-1;j<=1;j++)cyl(j===0?red:silver,0,3.23+j*.098,1.359,.029,.02,'z')
 box(dark,0,3.602,.82,.8,.04,.285)
 for(let i=0;i<6;i++)box(silver,-.3+i*.12,3.625,.82,.048,.014,.226,0)
 for(const group of root.children){
  group.updateMatrixWorld(true)
  const batches=new Map<T.Material,T.BufferGeometry[]>()
  group.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry
   geo.applyMatrix4(o.matrixWorld)
   if(!batches.has(o.material))batches.set(o.material,[])
   batches.get(o.material)!.push(geo)
  })
  group.clear()
  batches.forEach((geos,m)=>{
   const mesh=new T.Mesh(mergeGeometries(geos),m)
   mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
  })
 }
 return root
}
