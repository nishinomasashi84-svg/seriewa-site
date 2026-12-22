import fs from 'node:fs';
import path from 'node:path';
const file=process.env.SERIEWA_UPDATE_RESULT_FILE;
const r=JSON.parse(fs.readFileSync(file,'utf8'));
if(r.already_verified)process.exit(0);
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const base='https://seriew.com';
const checks=[
 [r.public_url,[esc(r.expected_title),esc(r.expected_text),'https://lin.ee/b8IfUOO','BlogPosting']],
 [base+'/blog/',['href="'+r.slug+'/"']],
 [base+'/', ['blog/'+r.slug+'/']],
 [base+'/sitemap.xml',[r.public_url]]
];
let err;
for(let i=0;i<24;i++){
 try{
  await Promise.all(checks.map(async ([url,needles])=>{
   const res=await fetch(url+'?seriewa_verify='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(12000)});
   if(!res.ok)throw Error(url+' HTTP '+res.status);
   const body=await res.text();if(!needles.every(x=>body.includes(x)))throw Error('Missing live content '+url);
  }));
  r.status='live_verified';r.verified_at=new Date().toISOString();
  fs.writeFileSync(path.join('.seriewa/blog-results',r.request_id+'.json'),JSON.stringify(r,null,2)+'\n');
  console.log('Verified article, LINE, title, body, listing, homepage, sitemap');process.exit(0);
 }catch(e){err=e;console.log(String(e));if(i<23)await new Promise(r=>setTimeout(r,10000));}
}
throw err;
