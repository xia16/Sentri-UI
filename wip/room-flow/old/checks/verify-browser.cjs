// Exercise the exact review document offline. Keep the timed lane tests serial.
const {execFileSync}=require('node:child_process');
for(const file of ['layout.cjs','audit.cjs','turns.cjs','swipe.cjs','review.cjs']){
 console.log(file);
 execFileSync(process.execPath,[file],{cwd:__dirname,stdio:'inherit'});
}
