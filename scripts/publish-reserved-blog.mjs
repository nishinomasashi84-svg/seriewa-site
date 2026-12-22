import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root=path.resolve(process.env.SERIEWA_REPO_ROOT || process.cwd());
const scripts=path.dirname(fileURLToPath(import.meta.url));
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const exists=p=>fs.existsSync(path.join(root,p));
const write=(p,body)=>{const f=path.join(root,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,body)};
const json=p=>JSON.parse(read(p));
const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const args=process.argv.slice(2);
const testDate=args.find(x=>x.startsWith('--test-date='))?.split('=')[1];
const day=testDate||date;
const dry=args.includes('--dry-run');
if(testDate&&!dry) throw Error('Test date requires dry-run');
if(!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw Error('Invalid publication date');
const id='seriewa-daily-'+day.replaceAll('-','')+'-0800';
const resultPath='.seriewa/blog-results/'+id+'.json';
const out=process.env.SERIEWA_UPDATE_RESULT_FILE;
if(!out) throw Error('SERIEWA_UPDATE_RESULT_FILE required');
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
const slugRe=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const queueDir='.seriewa/blog-queue';
const queue=fs.readdirSync(path.join(root,queueDir)).filter(x=>/^\d{4}-\d{2}-\d{2}\.json$/.test(x)).flatMap(x=>json(queueDir+'/'+x).articles);
const dates=new Set(),slugs=new Set(),intents=new Set();
for(const a of queue){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(a.date)||dates.has(a.date))throw Error('Invalid or duplicate scheduled date '+a.date);
 if(!slugRe.test(a.slug)||slugs.has(a.slug))throw Error('Invalid or duplicate slug '+a.slug);
 if(!a.intent||intents.has(clean(a.intent)))throw Error('Missing or duplicate search intent '+a.intent);
 dates.add(a.date);slugs.add(a.slug);intents.add(clean(a.intent));
 if(!Array.isArray(a.paragraphs)||a.paragraphs.length<4||a.paragraphs.length>6||a.paragraphs.some(p=>typeof p!=='string'||p.length<65||p.length>700))throw Error('4–6 substantial paragraphs required '+a.slug);
 if(!a.title||!a.description||!a.region||!a.cta||!a.tags?.length||!a.sources?.length)throw Error('Incomplete article '+a.slug);
 if(!a.title.includes(a.region)||!a.description.includes(a.region)||!a.paragraphs[0].includes(a.region)||!/(個サル|フットサル)/.test(a.title))throw Error('Missing local SEO '+a.slug);
 if(!a.cta.includes('LINE'))throw Error('Missing LINE CTA '+a.slug);
 for(const s of a.sources){const u=new URL(s.url);if(u.protocol!=='https:'||!s.name)throw Error('Invalid source');}
}
const a=queue.find(x=>x.date===day);
if(!a)throw Error('No reserved article for '+day+'; no fallback fabricated');
if(exists(resultPath)){
 const r=json(resultPath);
 if(r.status==='live_verified'){
   if(r.slug!==a.slug) {console.log('Legacy or other daily post already verified; skipping reservation');}
   fs.writeFileSync(out,JSON.stringify({...r,already_verified:true}));process.exit(0);
 }
 if(r.slug!==a.slug||r.status!=='ready_to_publish')throw Error('Conflicting existing operation; stop');
 if(!exists(r.article_path)||!read('blog/index.html').includes('href="'+a.slug+'/"')||!read('sitemap.xml').includes(r.public_url))throw Error('Partial publish requires repair');
 fs.writeFileSync(out,JSON.stringify(r));console.log('Retry verification only');process.exit(0);
}
const blog=read('blog/index.html');
if(exists('blog/'+a.slug+'/index.html')||blog.includes('href="'+a.slug+'/"')||read('sitemap.xml').includes('/blog/'+a.slug+'/'))throw Error('Existing slug without receipt');
const titles=[...blog.matchAll(/<a class="blog-card"[^>]*>[\s\S]*?<h2>([\s\S]*?)<\/h2>/g)].map(m=>clean(m[1].replace(/<[^>]*>/g,'')));
if(titles.includes(clean(a.title)))throw Error('Exact duplicate title');
const title=a.title;
const payload={request_id:id,slug:a.slug,page_title:title,meta_description:a.description,category_label:'LOCAL FUTSAL',list_label:'LOCAL',intro:a.paragraphs[0],lead:a.paragraphs[1],list_title:title,list_description:a.description,topic_title:title,cta_eyebrow:'ENTRY & CONTACT',cta_title_lines:['参加の相談は公式LINEへ'],cta_text:a.cta,headline_lines:[title],tags:a.tags,sections:[{heading:a.headings?.[0]||'参加前に知っておきたいこと',paragraphs:[a.paragraphs[2]]},{heading:a.headings?.[1]||'当日に向けたヒント',paragraphs:a.paragraphs.slice(3)}]};
execFileSync(process.execPath,[path.join(scripts,'publish-blog-from-chatgpt.mjs')],{env:{...process.env,SERIEWA_REPO_ROOT:root,SERIEWA_BLOG_PAYLOAD:JSON.stringify(payload),SERIEWA_UPDATE_RESULT_FILE:out,SERIEWA_CLOUDINARY_RESULT_FILE:''},stdio:'inherit'});
const r=JSON.parse(fs.readFileSync(out,'utf8'));
let html=read(r.article_path);
const refs='<h2>参考資料・出典</h2>\n<ul>'+a.sources.map(s=>'<li><a href="'+escape(s.url)+'">'+escape(s.name)+'</a></li>').join('')+'</ul>\n<p><a href="/schedule/">最新の開催日程</a>・<a href="https://lin.ee/b8IfUOO">公式LINE</a></p>\n';
html=html.replace('<div class="blog-cta">',refs+'<div class="blog-cta">').replaceAll(r.display_date,day.replaceAll('-','.'));
write(r.article_path,html);
if(testDate)write('index.html',read('index.html').replace(r.display_date,day.replaceAll('-','.')));
r.display_date=day.replaceAll('-','.');
// Generate JSON-LD for only the new article, without rewriting historical pages.
execFileSync(process.execPath,[path.join(scripts,'generate-structured-data.mjs'),'--only-article='+r.article_path],{env:{...process.env,SERIEWA_REPO_ROOT:root,SERIEWA_PUBLICATION_DATE:day},stdio:'inherit'});
html=read(r.article_path);
if(!html.includes('BlogPosting')||!html.includes('https://lin.ee/b8IfUOO')||!html.includes('/schedule/')||!read('blog/index.html').includes('href="'+a.slug+'/"')||!read('index.html').includes('blog/'+a.slug+'/')||!read('sitemap.xml').includes(r.public_url))throw Error('Local post validation failed');
r.status='ready_to_publish';r.expected_title=title;r.expected_text=a.paragraphs[2];
write(resultPath,JSON.stringify(r,null,2)+'\n');
fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n');
console.log('Prepared '+r.public_url);
