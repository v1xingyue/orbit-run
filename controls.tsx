import {useState,useLayoutEffect,useRef} from 'react'
import {label,moves,sequence,type Move} from './repertoire'
import {catalog,importClip,audition,configured,editSound,load,names,save,soundList,type Cue} from './sound'
export type Keys=Record<string,Move>
const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890'.split('')
const slots=[...chars,...chars.map(k=>'⇧'+k)]
export function randomKeys(){
 const m=[...moves]
 for(let i=m.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[m[i],m[j]]=[m[j],m[i]]
 }
 return Object.fromEntries(m.map((a,i)=>[slots[i],a])) as Keys
}
export function initialKeys(){
 const keys=load<Keys>('keys',{})
 if(moves.every(m=>Object.values(keys).includes(m)))return keys
 const fresh=randomKeys();save('keys',fresh);return fresh
}
export function keyOf(e:KeyboardEvent){
 if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||! /^(Key[A-Z]|Digit[0-9])$/.test(e.code))return ''
 return (e.shiftKey?'⇧':'')+e.code.slice(-1)
}
export function keyFor(keys:Keys,m:Move){return Object.keys(keys).find(k=>keys[k]===m)||''}
interface Props{move:Move;keys:Keys;update:(keys:Keys)=>void;close:()=>void;run:(m:Move)=>void;activate:()=>void}
export function Controls({move,keys,update,close,run,activate}:Props){
 const [selected,set]=useState(move),[list,rows]=useState(()=>soundList(move)),[query,search]=useState(''),[warn,message]=useState(''),[capture,record]=useState(false)
 const picker=useRef<HTMLInputElement>(null)
 const [busy,wait]=useState(false),[,refresh]=useState(0)
 useLayoutEffect(()=>{void catalog.then(()=>refresh(1))},[])
 async function upload(file:File){
  activate();wait(true)
  try{
   const id=await importClip(file)
   message('已保存到本机音效库')
   change([...list,[.1,id,.45,1]])
  }catch{message('无法导入，请检查音频格式和浏览器的本地存储权限')}
  finally{wait(false)}
 }
 const key=keyFor(keys,selected),steps=sequence(selected),duration=steps[steps.length-1].end
 function select(m:Move){set(m);rows(soundList(m));record(false);message('')}
 function change(next?:Cue[]){
  if(!editSound(selected,next))message('浏览器未允许本地保存，本次修改仅在当前页面有效')
  rows(soundList(selected))
 }
 function assign(k:string){
  const result={...keys},other=keys[k]
  delete result[key]
  if(other&&key)result[key]=other
  result[k]=selected
  update(result);record(false)
  message(other&&other!==selected?'已和「'+label(other)+'」交换按键':'已绑定 '+k)
 }
 useLayoutEffect(()=>{
  function press(e:KeyboardEvent){
   if(e.key==='Escape'){capture?record(false):close();return}
   if(!capture||e.repeat)return
   const k=keyOf(e)
   if(k){e.preventDefault();assign(k)}
  }
  window.addEventListener('keydown',press)
  return ()=>window.removeEventListener('keydown',press)
 })
 return <div className="overlay" onClick={close}><section className="config" role="dialog" aria-label="动作设置" onClick={e=>e.stopPropagation()}>
 <div className="row"><h3>按键与音效</h3><button onClick={close} aria-label="关闭设置">✕</button></div>
 <div className="split">
 <div className="directory">
 <input value={query} onChange={e=>search(e.target.value)} placeholder="搜索动作或按键" aria-label="搜索动作或按键"/>
 <div className="moveList">{moves.filter(m=>label(m).includes(query)||keyFor(keys,m).toLowerCase().includes(query.toLowerCase())).map(m=><button key={m} className={m===selected?'selected':''} onClick={()=>select(m)}>{label(m)}<kbd>{keyFor(keys,m)}</kbd></button>)}</div>
 </div>
 <div className="editor">
 <div className="row"><h3>{label(selected)} <sub>{duration.toFixed(1)} s</sub></h3><button className="on" onClick={()=>run(selected)}>▶ 播放动作</button></div>
 <div className="binding"><button className="record" onClick={()=>record(!capture)}>{capture?'请按新组合键…':'绑定按键　'+key}</button>
 <select aria-label="选择按键" value={key} onChange={e=>assign(e.target.value)}>{slots.map(k=><option key={k} value={k}>{k}　{keys[k]?label(keys[k]):'空闲'}</option>)}</select>
 <button onClick={()=>{update(randomKeys());record(false);message('已重新随机分配全部按键')}}>随机全部</button></div>
 <div className="tip">{warn||'方向键驾驶，空格跳跃。字母、数字可配合 ⇧ Shift，按键冲突时自动交换。'}</div>
 <div className="row"><strong>音效轨道 · {list.length}</strong><div className="row"><input type="file" accept="audio/*" hidden ref={picker} onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file);e.target.value=''}}/>
 <button disabled={busy} onClick={()=>picker.current?.click()}>{busy?'导入中':'导入音效'}</button><button onClick={()=>change([])}>清空</button><button onClick={()=>change()}>恢复默认</button></div></div>
 <div className="tip">{configured(selected)?'自定义轨道':steps.length>1?'跟随基础动作配置，编辑后独立保存':'修改会同步到使用默认轨道的组合表演'} · 自动保存到本机</div>
 <div className="cues">
 {list.map(([u,s,g=.42,r=1],i)=>{
  function adjust(c:Cue){change(list.map((v,j)=>i===j?c:v))}
  return <div className="cue" key={i}>
   <select aria-label="音效" value={s} onChange={e=>adjust([u,e.target.value,g,r])}>{Object.entries(names).map(([k,n])=><option key={k} value={k}>{n}</option>)}</select>
   <button aria-label="试听" onClick={()=>{activate();void audition(list[i])}}>▶</button>
   <button aria-label="删除音效" onClick={()=>change(list.filter((_,j)=>j!==i))}>✕</button>
   <div className="sliders">{([['时间',u,0,.995,.005,(u*duration).toFixed(2)+'s'],['音量',g,0,1,.01,Math.round(g*100)+'%'],['音高',r,.5,2,.01,r.toFixed(2)+'×']] as const).map(([title,v,min,max,step,text],j)=><label key={title}>{title} {text}<input aria-label={title} type="range" {...{min,max,step}} value={v} onChange={e=>{const c:Cue=[u,s,g,r];c[[0,2,3][j]]=+e.target.value;adjust(c)}}/></label>)}</div>
  </div>
 })}
 <button className="add" onClick={()=>change([...list,[.1,'servo',.45,1]])}>＋ 添加音效</button></div>
 </div></div></section></div>
}
