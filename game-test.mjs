import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.HOME+'/Library/Caches/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1320,height:840}})
page.on('pageerror',console.error)
page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,400))})
await page.goto('file://'+process.cwd()+'/index.html')
const click=async name=>page.getByRole('button',{name,exact:true}).click()
const snap=async name=>{await page.waitForTimeout(1450);await page.screenshot({path:'/tmp/game-'+name+'.png'})}
await page.waitForTimeout(1600)
await snap('moon')
await click('火星峡谷');await snap('mars')
await page.setViewportSize({width:390,height:844});await snap('phone')
await click('月球静海');await snap('phone2')
for(const name of ['月球静海','火星峡谷']){
 await click(name)
 for(let i=1;i<=5;i++){
  if(await page.getByRole("button",{name:"导航至晶体 "+i}).count())await click("导航至晶体 "+i)
  await page.waitForFunction(n=>document.querySelector('.milestones b').textContent.split(" ")[0]>=n,i,{timeout:150000})
  console.log(name,i)
 }
 await snap('done')
 await click('继续探索')
}
await page.reload();assert.equal(await page.locator('.milestones b').innerText(),'5 / 5')
await click('火星峡谷');assert.equal(await page.locator('.milestones b').innerText(),'5 / 5')
await click('重新挑战');assert.equal(await page.locator('.milestones b').innerText(),'0 / 5')
await browser.close()
