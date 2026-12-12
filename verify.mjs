import fs from 'node:fs'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const result=await build({entryPoints:['repertoire.ts'],bundle:true,format:'esm',write:false})
const {moves,baseKeys,showKeys,sequence,label,shuffle}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const buf=fs.readFileSync('LUNA-Pet.glb')
assert.equal(buf.readUInt32LE(8),buf.length)
const end=20+buf.readUInt32LE(12),g=JSON.parse(buf.subarray(20,end))
assert.equal(baseKeys.length,40);assert.equal(showKeys.length,27)
assert.deepEqual(g.animations.map(a=>a.name),moves)
function values(id){
 const a=g.accessors[id],view=g.bufferViews[a.bufferView]
 return new Float32Array(buf.buffer,buf.byteOffset+end+8+(a.byteOffset||0)+(view.byteOffset||0),a.count*({SCALAR:1,VEC3:3,VEC4:4}[a.type]))
}
const signatures=new Set()
for(const animation of g.animations){
 const duration=sequence(animation.name).at(-1).end
 assert.equal(animation.channels.length,39)
 const signature=[]
 for(const c of animation.channels){
  assert(g.nodes[c.target.node])
  const sampler=animation.samplers[c.sampler],t=values(sampler.input),v=values(sampler.output)
  assert.equal(t[0],0)
  assert(Math.abs(t.at(-1)-duration)<.0001)
  assert(t.every((x,i)=>!i||x>t[i-1]))
  assert(v.every(Number.isFinite))
  if(c.target.path==='translation'&&g.nodes[c.target.node].name==='Turn'&&['AirSpin','Leap','Hover','Hop','Spring'].includes(animation.name)){
   const y=v.filter((_,i)=>i%3===1)
   assert(Math.max(...y)>1.5)
   assert(y[0]===0&&y.at(-1)===0)
   console.log(animation.name,Math.max(...y))
  }
  if(c.target.path==='rotation'){
   for(let i=0;i<v.length;i+=4)assert(Math.abs(Math.hypot(...v.subarray(i,i+4))-1)<.001)
  }
  if(v.length>8)signature.push(v.join(','))
 }
 assert(signature.length)
 signatures.add(signature.join('|'))
}
assert.equal(signatures.size,67)
let last
for(let i=0;i<100;i++){
 const bag=shuffle(last)
 assert.notEqual(bag[0],last)
 assert.equal(new Set(bag).size,27)
 last=bag.at(-1)
}
const total=showKeys.reduce((t,m)=>t+sequence(m).at(-1).end,0)
console.log('Validated 67 distinct GLB animations, 100 shuffle rounds, show length',total)
let text='# LUNA-06 动作清单\n\n随机连演一轮约 '+Math.round(total)+' 秒。每轮打乱 27 套表演的顺序。箭头表示先后顺序，加号表示两个动作同时播放。\n'
for(const [title,list] of [['27 套组合表演',showKeys],['40 组基础动作',baseKeys]]){
 text+='\n## '+title+'\n\n|编号|名称|GLB 动画名|秒|'+(list===showKeys?'编排':'播放方式')+'|\n|---|---|---|---:|---|\n'
 list.forEach((m,i)=>{
  const seq=sequence(m)
  text+='|'+[i+1,label(m),m,seq.at(-1).end.toFixed(2),list===showKeys?seq.map(s=>label(s.action)+(s.accent?' + '+label(s.accent):'')).join(' → '):['Idle','Sleep'].includes(m)?'循环':'单次'].join('|')+'|\n'
 })
}
fs.writeFileSync('动作清单.md',text)
