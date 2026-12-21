import {readdir,readFile,mkdir,writeFile,cp,rm} from 'node:fs/promises';
const assets={};
async function walk(folder,prefix=''){for(const f of await readdir(folder,{withFileTypes:true})){const source=folder+'/'+f.name,path=prefix+'/'+f.name;if(f.isDirectory())await walk(source,path);else if(/\.(webp|png)$/.test(f.name)){assets[path]={type:f.name.endsWith('.png')?'image/png':'image/webp',base64:(await readFile(source)).toString('base64')}}else{const type=f.name.endsWith('.js')?'application/javascript':f.name.endsWith('.css')?'text/css':f.name.endsWith('.webmanifest')?'application/manifest+json':'text/html';assets[path]={type:type+'; charset=utf-8',body:await readFile(source,'utf8')}}}}
await walk('web');
// Reuse identical resources in archived builds without changing their public URLs.
const paths=new Map(),aliases={};
for(const [path,asset] of Object.entries(assets)){
 const content=asset.base64||asset.body;
 if(paths.has(content)){
  aliases[path]=paths.get(content);
  delete assets[path]
 }else paths.set(content,path)
}
const server=(await readFile('worker/index.js','utf8')).replace('__ASSETS__',()=>JSON.stringify(assets)+'; for(const [path,key] of Object.entries('+JSON.stringify(aliases)+')) ASSETS[path]=ASSETS[key]');
await rm('dist',{recursive:true,force:true});await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});await writeFile('dist/server/index.js',server);await cp('.openai/hosting.json','dist/.openai/hosting.json');await cp('drizzle','dist/drizzle',{recursive:true});
console.log('Worker bundled',Object.keys(assets).length,'assets');
