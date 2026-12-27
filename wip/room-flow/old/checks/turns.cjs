// Serial so that animation frame checks do not race other browser instances.
const {execFileSync}=require('node:child_process');
for(const size of [[320,640],[360,740],[390,844],[412,915]]) {
  execFileSync(process.execPath,['route-tests.cjs',...size.map(String)], {cwd:__dirname,stdio:'inherit'});
}
