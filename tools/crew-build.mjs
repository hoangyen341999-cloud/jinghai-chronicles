// Optional companion for the portable HTML. Everything except Node built-ins
// must be bundled so the host does not need the source tree or node_modules.
import {build} from 'esbuild'
import {readFileSync,mkdirSync,renameSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
const root=fileURLToPath(new URL('..',import.meta.url))
const version=JSON.parse(readFileSync(join(root,'package.json'))).version
const output=join(root,'gallery','同游服务.mjs')
const banner=[
 '// 鲸海纪元 · 剑气长城 · 凌霄篇 v'+version,
 '// 放在本版 HTML 旁，安装 Node.js 24 后可直接运行。',
 '// 可信局域网同游用 node 同游服务.mjs --lan --open',
 '// 单机多窗口测试用 node 同游服务.mjs --open',
 '// 只向可信好友分享邀请，勿把 HTTP 端口直接开放到公网。'
].join('\n')
const result=await build({
 absWorkingDir:root,entryPoints:['tools/server.mjs'],bundle:true,platform:'node',format:'esm',
 target:'node22',charset:'utf8',legalComments:'inline',write:false,metafile:true,
 banner:{js:banner},outfile:output
})
for(const part of Object.values(result.metafile.outputs)){
 for(const dependency of part.imports){
  if(!dependency.path.startsWith('node:'))throw Error('同游服务仍依赖外部文件 '+dependency.path)
 }
}
if(result.outputFiles.length!==1)throw Error('同游服务应为单个文件')
mkdirSync(join(root,'gallery'),{recursive:true})
const temp=output+'.'+process.pid+'.tmp'
writeFileSync(temp,result.outputFiles[0].contents)
renameSync(temp,output)
console.log('gallery/同游服务.mjs · '+result.outputFiles[0].contents.byteLength+' 字节 · 独立服务')
