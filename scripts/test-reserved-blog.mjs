import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=process.cwd();
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'seriewa-preview-'));
try{
 fs.mkdirSync(path.join(temp,'blog'),{recursive:true});fs.mkdirSync(path.join(temp,'.seriewa'),{recursive:true});
 for(const p of ['blog/index.html','index.html','sitemap.xml'])fs.copyFileSync(p,path.join(temp,p));
 fs.cpSync('.seriewa/blog-queue',path.join(temp,'.seriewa/blog-queue'),{recursive:true});
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const queue=fs.readdirSync('.seriewa/blog-queue').filter(x=>x.endsWith('.json')).flatMap(x=>JSON.parse(fs.readFileSync('.seriewa/blog-queue/'+x)).articles).filter(x=>process.env.TEST_DATE?x.date===process.env.TEST_DATE:x.date>today).sort((a,b)=>a.date.localeCompare(b.date));
 assert(queue.length,'No queued future articles');
 const run=d=>execFileSync(process.execPath,[path.join(root,'scripts/publish-reserved-blog.mjs'),'--dry-run','--test-date='+d],{env:{...process.env,SERIEWA_REPO_ROOT:temp,SERIEWA_UPDATE_RESULT_FILE:path.join(temp,'result.json')},stdio:'pipe'});
 const initial=fs.readFileSync(path.join(temp,'blog/index.html'),'utf8').match(/class="blog-card"/g).length;
 for(const a of queue){
  run(a.date);
  const html=fs.readFileSync(path.join(temp,'blog',a.slug,'index.html'),'utf8');
  assert(html.includes('"datePublished": "'+a.date+'"'));
  assert(html.includes('https://lin.ee/b8IfUOO'));
 }
 const list=path.join(temp,'blog/index.html');
 assert.equal(fs.readFileSync(list,'utf8').match(/class="blog-card"/g).length,initial+queue.length);
 const before=fs.readFileSync(list,'utf8');
 run(queue.at(-1).date);assert.equal(fs.readFileSync(list,'utf8'),before,'rerun must not change listing');
 assert.throws(()=>run('2099-01-01'));
 console.log('Passed: '+queue.length+' queued articles, local SEO/JSON-LD/LINE, duplicate retry, empty queue');
}finally{fs.rmSync(temp,{recursive:true,force:true})}
