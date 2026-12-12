import {chromium} from 'playwright-core'
const browser=await chromium.launch({executablePath:process.env.HOME+'/Library/Caches/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1280,height:820}})
await page.goto('file://'+process.cwd()+'/index.html')
await page.getByText('腾空秀').click()
await page.waitForFunction(()=>{
const v=parseFloat(document.querySelector('.progress div').style.transform.slice(7))
if(v>.192&&v<.26){document.querySelector('nav button:nth-of-type(3)').click();return true}
})
await page.screenshot({path:'flight.png'})
await browser.close()
