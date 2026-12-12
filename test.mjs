import {chromium} from 'playwright-core'
const browser=await chromium.launch({executablePath:process.env.HOME+'/Library/Caches/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1280,height:820}})
page.on('pageerror',console.error);page.on('console',m=>console.log(m.text().slice(0,200)))
await page.addInitScript(()=>{
 window.testAudio={decoded:0,played:0,peak:0}
 const decode=AudioContext.prototype.decodeAudioData, start=AudioBufferSourceNode.prototype.start
 AudioContext.prototype.decodeAudioData=async function(...args){const buf=await decode.apply(this,args);window.testAudio.decoded++;return buf}
 AudioBufferSourceNode.prototype.start=function(...args){
  if(!this.context.meter){
   const meter=this.context.createAnalyser()
   const connect=AudioNode.prototype.connect
   this.context.meter=meter
   const data=new Float32Array(2048)
   setInterval(()=>{meter.getFloatTimeDomainData(data);window.testAudio.peak=Math.max(window.testAudio.peak,...data)},16)
  }
  window.testAudio.played++
  return start.apply(this,args)
 }
 const connect=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(dest,...args){
  if(dest instanceof AudioDestinationNode){
   const meter=this.context.createAnalyser(),data=new Float32Array(2048)
   connect.call(this,meter)
   setInterval(()=>{meter.getFloatTimeDomainData(data);window.testAudio.peak=Math.max(window.testAudio.peak,...data)},20)
  }
  return connect.call(this,dest,...args)
 }
})
await page.goto('file://'+process.cwd()+'/index.html')
const snap=async name=>{await page.waitForTimeout(1300);await page.screenshot({path:'/tmp/'+name+'.png'})}
const click=async name=>page.getByRole('button',{name,exact:true}).click({timeout:9000})
const title=()=>page.locator('strong').innerText()
await click('开启音效')
await click('腾空秀')
await page.waitForFunction(()=>document.querySelector('.progress div').style.transform.includes('scaleX(0.2'))
await click('暂停')
await snap('flight')
console.log(await page.evaluate(()=>window.testAudio))
await click('继续')
await click('随机连演')
const initial=await title()
await page.waitForFunction(n=>document.querySelector('strong').innerText!==n,initial,{timeout:45000})
console.log(initial,await title())
await click('暂停')
const n=await title()
await click('继续')
await click('下一组')
if(n===await title())throw Error('repeat')
await click('停止连演')
await click('动作库')
await snap('library')
if(await page.locator('.grid button').count()!==27)throw Error('show count')
await click('基础动作 · 40')
if(await page.locator('.grid button').count()!==40)throw Error('base count')
await page.locator('.grid button',{hasText:'睡觉'}).click()
await page.waitForTimeout(900)
await page.mouse.click(675,363)
console.log('wake',await title())
await click('随机连演')
await page.setViewportSize({width:390,height:844});await snap('mobile')
await click('动作库')
await click('组合表演 · 27')
await page.locator('.grid button',{hasText:'准备登月'}).click()
await snap('show')
console.log(await page.evaluate(()=>window.testAudio))
await click('音效已开')
const before=await page.evaluate(()=>window.testAudio.played)
await click('腾空秀')
await page.waitForTimeout(1800)
if(await page.evaluate(()=>window.testAudio.played)!==before)throw Error('mute')
console.log('mute passed')
await click('模型模式');await click('爆炸视图');await click('宠物模式')
const dl=page.waitForEvent('download');await click('下载 GLB');await (await dl).saveAs('LUNA-Pet.glb')
await browser.close()
