import { pathToFileURL } from "node:url";

const SITE = "https://seriew.com";
const API = "https://api.buffer.com";
const HANDLE = "seriewaa";
const fetchOptions = () => ({ redirect: "error", signal: AbortSignal.timeout(20000) });
const jpDate = (d = new Date()) => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit",
}).format(d);
const esc = JSON.stringify;
const clean = (s) => String(s || "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
const points = (s) => Array.from(s).length;
const clip = (s,n) => points(s) <= n ? s : Array.from(s).slice(0,n-1).join("")+"…";

export function findLatestCard(html) {
  const card = html.match(/<a\s+class="blog-card"\s+href="([a-z0-9]+(?:-[a-z0-9]+)*\/)"[^>]*>([\s\S]*?)<\/a>/);
  if (!card) throw new Error("No valid blog card found");
  const slug = card[1].slice(0,-1);
  const title = clean(card[2].match(/<h2>([\s\S]*?)<\/h2>/)?.[1]);
  const description = clean(card[2].match(/<p>([\s\S]*?)<\/p>/)?.[1]);
  if (!title || !description) throw new Error("Blog card title or description missing");
  return {slug,title,description,url:SITE+"/blog/"+slug+"/"};
}

export function verifyArticle(html, card, today) {
  const blocks = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  const articles = blocks.flatMap(b => {
    try { const j = JSON.parse(b[1]); return Array.isArray(j["@graph"]) ? j["@graph"] : [j]; } catch { return []; }
  }).filter(j => j["@type"] === "BlogPosting");
  const article = articles.find(j => String(j["@id"] || "").replace(/#.*$/,"").replace(/\/$/,"") === card.url.replace(/\/$/,""));
  if (!article || typeof article.datePublished !== "string") throw new Error("Cannot verify live BlogPosting identity/date");
  if (article.datePublished.slice(0,10) !== today) return false;
  return true;
}

export function composePost(card) {
  // Conservative X length: all non-URL code points counted at weight 2; one URL counts 23.
  const title = clip(clean(card.title), 72);
  const suffix = "\n#個サル #フットサル";
  const budget = 122 - points(title + suffix) - 2;
  const sentence = (clean(card.description).match(/^[^。！？!?]+[。！？!?]?/) || [""])[0];
  const body = budget > 14 && points(sentence) <= budget ? "\n"+sentence : "";
  const nonUrl = title+body+suffix;
  if (points(nonUrl)*2 + 24 > 280) throw new Error("Post would exceed X character budget");
  return nonUrl+"\n"+card.url;
}

export function isRightChannel(c) {
  if (!c || c.isDisconnected || c.isLocked || c.isQueuePaused || !["twitter","x"].includes(String(c.service).toLowerCase())) return false;
  if (String(c.name || "").trim().replace(/^@/,"").toLowerCase() !== HANDLE) return false;
  if (c.externalLink) {
    try {
      const u = new URL(c.externalLink.startsWith("http") ? c.externalLink : "https://"+c.externalLink);
      if (!["x.com","twitter.com","www.x.com","www.twitter.com"].includes(u.hostname.toLowerCase()) || u.pathname.replace(/\/$/,"").toLowerCase() !== "/"+HANDLE) return false;
    } catch { return false; }
  }
  return true;
}

export function isDuplicate(post,card,today) {
  // Do not auto-retry uncertain, queued, or failed attempts for the same article/day.
  const b = String(post.text || "");
  if (b.includes(card.url.replace(/\/$/,""))) return true;
  if (b.includes(SITE+"/blog/") && [post.createdAt,post.sentAt,post.dueAt].filter(Boolean).some(t => jpDate(new Date(t)) === today)) return true;
  return false;
}

export async function main({dryRun=false,fetcher=fetch,key=process.env.BUFFER_API_KEY,today=jpDate(),logger=console.log}={}) {
  const webpage = async (url) => {
    const res = await fetcher(url, {...fetchOptions(),headers:{"Cache-Control":"no-cache"}});
    // Public site may normalize a trailing slash. No cross-site redirect is accepted.
    if (!res.ok) throw new Error("Site returned HTTP "+res.status);
    return res.text();
  };
  const card = findLatestCard(await webpage(SITE+"/blog/"));
  const verified = verifyArticle(await webpage(card.url),card,today);
  if (!verified) { logger("SKIP: today's article is not yet live (JST "+today+")"); return {status:"not-live"}; }
  const title = composePost(card);
  logger("Post preview:\n"+title);
  if (!key) {
    if (dryRun) { logger("DRY RUN: BUFFER_API_KEY is not set; no API calls."); return {status:"preview"}; }
    throw new Error("BUFFER_API_KEY is not configured in GitHub Actions secrets");
  }
  const gql = async (query) => {
    const res = await fetcher(API,{method:"POST",redirect:"error",signal:AbortSignal.timeout(20000),headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({query})});
    if (!res.ok) throw new Error("Buffer HTTP "+res.status);
    const json = await res.json();
    if (json.errors?.length || !json.data) throw new Error("Buffer GraphQL request rejected: "+(json.errors?.map(e=>e.message).join("; ") || "missing data"));
    return json.data;
  };
  const orgs = (await gql("query { account { organizations { id } } }")).account.organizations;
  if (!orgs.length) throw new Error("No Buffer organization found");
  const matches = [];
  for (const org of orgs) {
    const result = await gql("query { channels(input: { organizationId: "+esc(org.id)+" }) { id name service externalLink isDisconnected isLocked isQueuePaused } }");
    for (const channel of result.channels.filter(isRightChannel)) matches.push({orgId:org.id,channel});
  }
  if (matches.length !== 1) throw new Error("Expect exactly one connected and usable X channel @"+HANDLE+"; got "+matches.length);
  const {orgId,channel} = matches[0];
  logger("Confirmed target: @"+HANDLE);
  let after = null, pages = 0;
  do {
    const data = await gql("query { posts(first: 50"+(after ? ", after: "+esc(after) : "")+", input: { organizationId: "+esc(orgId)+", filter: { channelIds: ["+esc(channel.id)+"], startDate: "+esc(new Date(Date.now()-35*86400000).toISOString())+" } }) { edges { node { id text status createdAt sentAt dueAt } } pageInfo { hasNextPage endCursor } } }");
    for (const edge of data.posts.edges) if (isDuplicate(edge.node,card,today)) {
      logger("SKIP: existing daily/article post found ("+edge.node.status+")");
      return {status:"duplicate"};
    }
    after = data.posts.pageInfo.hasNextPage ? data.posts.pageInfo.endCursor : null;
    if (++pages > 10) throw new Error("History too large to verify safely");
  } while (after);
  if (dryRun) {logger("DRY RUN: validated channel and duplicate check; nothing published.");return {status:"preview"};}
  const result = await gql("mutation { createPost(input: { text: "+esc(title)+", channelId: "+esc(channel.id)+", schedulingType: automatic, mode: shareNow, aiAssisted: true }) { ... on PostActionSuccess { post { id status externalLink } } ... on MutationError { message } } }");
  const post = result.createPost?.post;
  if (!post?.id) throw new Error("Buffer did not accept post: "+(result.createPost?.message || "unknown result"));
  logger("Buffer accepted post "+post.id+"; status "+post.status+".");
  if (post.status !== "sent") {
    for(let i=0;i<6;i++) {
      await new Promise(r=>setTimeout(r,5000));
      const check = (await gql("query { post(input: { id: "+esc(post.id)+" }) { id status externalLink } }")).post;
      if (check.status === "sent") {logger("Published: "+(check.externalLink||"@"+HANDLE)); return {status:"sent",id:check.id};}
      if (check.status === "error") throw new Error("Buffer reports publishing error; inspect Buffer; do not retry blindly");
    }
    logger("Accepted but not yet confirmed sent. Review Buffer, do not retry automatically.");
    return {status:"accepted",id:post.id};
  }
  logger("Published: "+(post.externalLink||"@"+HANDLE));
  return {status:"sent",id:post.id};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main({dryRun:process.argv.includes("--dry-run")}).catch(e=>{console.error("X publishing: "+e.message);process.exitCode=1;});
}
