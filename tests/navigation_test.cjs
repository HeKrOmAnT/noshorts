// Test actual JS redirect logic in an isolated VM and static DNR regex semantics.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict'), path=require('node:path');
const root=path.resolve(__dirname,'../extension');
const source=fs.readFileSync(path.join(root,'filter.js'),'utf8');
const rules=JSON.parse(fs.readFileSync(path.join(root,'rules.json'),'utf8'));
async function run(initial, next, shorts=true){
  let redirect=null, hidden=false, paused=false, interval=null;
  const location=new URL(initial);location.replace=(url)=>{redirect=url;};
  const document={get baseURI(){return location.href;},documentElement:{setAttribute(k){if(k==='data-ns-blocked')hidden=true;},removeAttribute(k){if(k==='data-ns-blocked')hidden=false;},toggleAttribute(){}},querySelectorAll(sel){return sel==='video'?[{pause(){paused=true;}}]:[];},addEventListener(){}};
  const context={chrome:{storage:{local:{get:async()=>({shorts})},onChanged:{addListener(){}}}},URL,location,document,window:{addEventListener(){}},MutationObserver:class{observe(){}},setTimeout(){},setInterval(fn){interval=fn;}};
  vm.runInNewContext(source,context);
  await Promise.resolve(); await Promise.resolve();
  if(next){location.href=next;interval();}
  return {redirect,hidden,paused};
}
const cases=[
 ['https://www.youtube.com/shorts/abc','https://www.youtube.com/'],
 ['https://m.youtube.com/shorts?x=1','https://m.youtube.com/'],
 ['https://youtube.com/feed/shorts','https://youtube.com/'],
 ['https://www.youtube.com/@abc/shorts?x=1','https://www.youtube.com/@abc/videos'],
 ['https://www.youtube.com/channel/UCabc/shorts','https://www.youtube.com/channel/UCabc/videos'],
 ['https://www.youtube.com/c/abc/shorts','https://www.youtube.com/c/abc/videos'],
 ['https://www.youtube.com/user/abc/shorts','https://www.youtube.com/user/abc/videos'],
 ['https://www.youtube.com/watch?v=abc',null],
 ['https://www.youtube.com/results?search_query=shorts',null],
 ['https://www.youtube.com/@abc/videos',null],
 ['https://www.youtube.com/shortstory',null],
 ['https://example.com/shorts/abc',null],
 ['https://www.youtube.com.evil.example/shorts/abc',null],
];
(async()=>{for(const [url,expected] of cases){
  const r=await run(url);assert.equal(r.redirect,expected,url);assert.equal(r.hidden,Boolean(expected),url);assert.equal(r.paused,Boolean(expected),url);
  const match=rules.find(rule=>new RegExp(rule.condition.regexFilter,'i').test(url));
  assert.equal(Boolean(match),Boolean(expected),`DNR regex: ${url}`);
  if(match){const d=match.action.redirect;const destination=d.url??url.replace(new RegExp(match.condition.regexFilter,'i'),d.regexSubstitution.replace(/\\(\d)/g,'$$$1'));assert.equal(destination,d.url?'https://www.youtube.com/':expected);}
}
assert.equal((await run('https://www.youtube.com/watch?v=normal','https://www.youtube.com/shorts/spa')).redirect,'https://www.youtube.com/');
assert.equal((await run('https://www.youtube.com/shorts/abc',null,false)).redirect,null);
assert.equal((await run('https://www.youtube.com/watch?v=normal','https://www.youtube.com/shorts/spa',false)).redirect,null);
console.log('Disabled direct/SPA guard passed');
console.log('13 URL cases, static rule regex semantics and SPA URL-change guard passed (VM, not Chrome DNR runtime).');

})().catch(e=>{console.error(e);process.exitCode=1});
