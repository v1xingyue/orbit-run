import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.HOME+'/Library/Caches/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1024,height:768}})
page.on('pageerror',console.error)
await page.goto('file://'+process.cwd()+'/index.html')
const click=async name=>page.getByRole('button',{name,exact:true}).click()
const snap=async name=>{await page.waitForTimeout(1200);await page.screenshot({path:'/tmp/'+name+'.png'})}
const edge=async()=>{
 const r=await page.locator('.radar').boundingBox()
 await page.mouse.click(r.x+r.width*.5,r.y+r.height*.975)
 await page.waitForFunction(()=>document.querySelector('#telemetry').textContent==='已到达边界',null,{timeout:120000})
}
await edge();await snap('edge')
await click('跟随视角');await click('自由视角')
await page.keyboard.down('ArrowLeft')
await page.waitForTimeout(880);await page.keyboard.up('ArrowLeft');await snap('facing')
const tiles=()=>page.evaluate(()=>new Promise(ok=>{const r=indexedDB.open('orbit-tracks');r.onsuccess=()=>{const a=r.result.transaction('tiles').objectStore('tiles').getAllKeys();a.onsuccess=()=>ok(a.result)}}))
console.log(await tiles())
await click('火星峡谷')
await edge();await snap('marsedge')
console.log(await tiles())
await click('月球静海')
await page.reload();await edge()
console.log('restored',await tiles())
await browser.close()
