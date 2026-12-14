const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist');
fs.mkdirSync(out, {recursive:true});
function copy(source,target){
  if(fs.statSync(source).isDirectory()){
    fs.mkdirSync(target,{recursive:true});
    for(const name of fs.readdirSync(source))copy(path.join(source,name),path.join(target,name));
  }else fs.writeFileSync(target,fs.readFileSync(source));
}
for (const name of ['index.html','ru.html','kk.html','admin.html','admin.webmanifest','admin-sw.js','assets','js','css']) copy(path.join(root,name),path.join(out,name));
console.log('Static pages built in dist/');
