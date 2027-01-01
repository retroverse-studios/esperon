// Plays the built page in Chrome, in two sizes of window, and leaves pictures: pnpm build, then node tests/look.mjs OUT
// Set CHROME to its path if it is elsewhere. It stops with an error if anything is wrong.
import http from 'node:http'; import { fileURLToPath } from 'node:url'; import nodePath from 'node:path';
import { spawn } from 'node:child_process'; import fs from 'node:fs';
const out=process.argv[2];
const SIZES={wide:[1280,850],phone:[390,844]}, only=process.env.SIZE;
if(!only){const d=await Promise.all(Object.keys(SIZES).map(SIZE=>new Promise(r=>spawn(process.execPath,process.argv.slice(1),{stdio:'inherit',env:{...process.env,SIZE}}).on('exit',r))));process.exit(d.some(Boolean)?1:0)}
const [w,h]=SIZES[only], nap=n=>new Promise(r=>setTimeout(r,n)), dir=fs.mkdtempSync(out+'/chrome-');
const c=spawn(process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run','about:blank'],{stdio:['ignore','ignore','pipe']});
setTimeout(()=>{console.log('BAD  timeout');c.kill();process.exit(1)},55000).unref();
const url=await new Promise(r=>{let s='';c.stderr.on('data',d=>{s+=d;const m=s.match(/ws:\/\/\S+/);if(m)r(m[0])})}), base=url.replace('ws:','http:').replace(/\/devtools.*/,'');
let bad=0; const ok=(t,x)=>{console.log(t?'ok  ':'BAD ',only,x);if(!t)bad++};
const t=await(await fetch(base+'/json/new?about:blank',{method:'PUT'})).json(), ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
let id=0; const wait=new Map(), errs=[]; ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)wait.get(m.id)?.(m);if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.exception?.description);if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errs.push(m.params.args.map(a=>a.value).join(' '))};
const send=(method,params={})=>new Promise(r=>{wait.set(++id,r);ws.send(JSON.stringify({id,method,params}))}), ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});return r.result.exceptionDetails?'ERR '+r.result.exceptionDetails.exception?.description:r.result.result?.value};
const shot=async n=>fs.writeFileSync(`${out}/${only}-${n}.png`,Buffer.from((await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width:w,height:await ev('document.documentElement.scrollHeight'),scale:1}})).result.data,'base64'));
const until=async(x,n=250)=>{for(let k=0;k<n;k++){if(await ev(x)===true)return true;await nap(150)}return false};
await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<700});

const root=fileURLToPath(new URL(process.env.DIST??'../dist/',import.meta.url)), KIND={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg'};
const server=http.createServer((q,r)=>{const f=nodePath.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':KIND[nodePath.extname(f)]??'application/octet-stream'});r.end(b)})});
await new Promise(r=>server.listen(0,'127.0.0.1',r)); const site=`http://127.0.0.1:${server.address().port}/`;
const fits=async x=>ok(await ev('document.documentElement.scrollWidth')<=w,x+' fits the window');
const press=(t,k=0)=>ev(`[...document.querySelectorAll('button')].filter(b=>b.textContent.trim().startsWith(${JSON.stringify(t)}))[${k}].click()`);
const go=async(u,x)=>{await send('Page.navigate',{url:'about:blank'});await send('Page.navigate',{url:u});ok(await until(`!!document.querySelector('${x}')`),x+' opens');await nap(300)};
const tell=async v=>{await ev(`(()=>{const s=document.querySelector('.voice select');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(s,${JSON.stringify(v)});s.dispatchEvent(new Event('change',{bubbles:true}))})()`);await nap(60)};
const who=()=>ev(`[...document.querySelectorAll('.voice option')].map(o=>o.value)`), chosen=()=>ev(`document.querySelector('.voice select').value`), text=x=>ev(`[...document.querySelectorAll(${JSON.stringify(x)})].map(e=>e.innerText).join(' / ')`);
const paper=async(x,most)=>{const pdf=Buffer.from((await send('Page.printToPDF',{preferCSSPageSize:true})).result.data,'base64');fs.writeFileSync(`${out}/${only}-paper.pdf`,pdf);const n=(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)??[]).length;ok(n<=most,`${x} prints on ${n}`)};
/** Has every voice tell what is on the page. What is in `still` must not change. */
const all=async(name,still)=>{const heard=new Set(),list=await who(),was=await text(still);let same=true,wide='';for(const v of list){await tell(v);heard.add(await text('.told .words'));same&&=await text(still)===was;if(await ev('document.documentElement.scrollWidth')>w)wide+=v+' '}ok(list.length===12&&heard.size===12&&same&&!wide,`twelve voices tell ${name}, each in its own words, with the same cards ${wide}`)};
// two cards, taken from the fan, in the voice that was chosen before
await go(site,'.ways'); await ev(`localStorage.setItem('esperon-voice','pirate')`); await go(site,'.ways'); await fits('the front');
await press('Two cards'); await nap(200); await press('Deal them for me'); await nap(300); const said=await text('.said'); await press('Read more'); await nap(600);
ok(await chosen()==='pirate'&&await text('.reading h1')===said,'a pirate says the same pair before and after it is read'); await shot('pair'); await all('a pair','.reading h2, .used, .board'); 
// nine cards from the cartridge, three, and the whole pack
const cases=JSON.parse(fs.readFileSync(new URL('cases.json',import.meta.url),'utf8'));
await go(site+'#'+cases[0].code,'.parts'); await all('the cartridge’s nine','.parts .name, .parts .small, .used'); await tell('grandma'); await shot('nine'); await fits('nine cards'); await paper('a reading',1);
const said9=await text('.told .words'); await press('Save'); await nap(150); await go(site,'.shelf li'); await ev(`document.querySelector('.shelf li button').click()`); await nap(300); ok(await text('.told .words')===said9,'a saved reading opens with the same voice');
await go(site,'.ways'); await press('All 36'); await nap(200); await ev(`document.querySelector('.who button').click()`); await nap(900); await all('the whole pack','.parts .name, .parts .small, .used'); await tell('robot'); await shot('all'); await fits('all 36');
await go(site+'#card-14','.one'); ok(/A trick,/.test(await text('.one'))||/trick/i.test(await text('.one .words')),'a card’s own page keeps the house words');
ok(!errs.length,'no errors '+errs.join('; ')); ws.close();c.kill();server.close();await nap(200);fs.rmSync(dir,{recursive:true,force:true,maxRetries:5});process.exit(bad?1:0);
