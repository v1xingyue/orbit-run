import {build} from 'esbuild'
import fs from 'node:fs'
const result=await build({entryPoints:['main.tsx'],bundle:true,minify:true,write:false,jsx:'automatic',define:{MAPS:JSON.stringify(Object.fromEntries(fs.readdirSync('assets').map(n=>[n,'data:image/'+(n.endsWith('png')?'png':'jpeg')+';base64,'+fs.readFileSync('assets/'+n,'base64')]))),SAMPLES:JSON.stringify(Object.fromEntries(fs.readdirSync('audio').filter(n=>n.endsWith('.mp3')).map(n=>[n.slice(0,-4),fs.readFileSync('audio/'+n,'base64')]))),'process.env.NODE_ENV':'"production"'}})
fs.writeFileSync('index.html',fs.readFileSync('page.html','utf8').replace('</style>',()=>fs.readFileSync('lunar.css','utf8')+'</style>').replace('/*APP*/',()=>result.outputFiles[0].text))
