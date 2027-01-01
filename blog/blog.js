/* Draws the blog: the list of articles, one article, and the Rule Finder inside it. Articles: blog/news.js */
(function(){
const V=document.getElementById("blview"),esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmt=d=>{if(!d||!/^\d{4}-\d\d-\d\d$/.test(d))return esc(d||"");const x=new Date(d+"T12:00:00");return x.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})};
const OWN=!!window.GF_BLOG_PAGE,ROOT=OWN?"../":""; // OWN: blog/index.html, the page of the blog app
const GI=OWN?"":'<a class="gi" href="blog/?install=1" target="_blank" rel="noopener">Install as app</a>';
// a link to another part of the website has to leave the blog app's page
const go=u=>!OWN||/^(https?:|#(blog$|post-|rule))/.test(u)?u:ROOT+(u[0]==="#"?"index.html":"")+u;
let cat="All",q="",shown=false;
// the category and the search text are kept in the address (?cat=…&q=…), so a reload or a shared link shows the same list
function has(c){const B=data();return !!B&&B.POSTS.some(p=>p.category===c)}
function read(){const s=new URLSearchParams(location.search),c=(s.get("cat")||"").toLowerCase(),B=data();cat=(B&&B.CATEGORIES.find(x=>x.toLowerCase()===c&&has(x)))||"All";q=(s.get("q")||"").slice(0,80)}
function write(c,t){const s=new URLSearchParams(location.search);c==="All"?s.delete("cat"):s.set("cat",c);t.trim()?s.set("q",t.trim()):s.delete("q");const u=s.toString();try{history.replaceState(history.state,"",location.pathname+(u?"?"+u:"")+location.hash)}catch(_){}}
function leave(){if(shown){shown=false;write("All","")}} // the rest of the website does not need them
function data(){return window.GF_BLOG||null}
function docOf(id){const B=data();return B&&B.DOCS.find(d=>d.id===id)}
function meta(p){return '<div class="bmeta">'+(p.label?'<span class="blab">'+esc(p.label)+'</span>':'')+'<span>'+esc(p.category)+'</span>'+(p.manualVersion?'<span>Manual '+esc(p.manualVersion)+'</span>':'')+'<time datetime="'+esc(p.published)+'">'+fmt(p.published)+(p.modified?' · updated '+fmt(p.modified):'')+'</time></div>'}
function card(p){return '<a class="bcard st" href="#post-'+esc(p.slug)+'">'+meta(p)+'<h3>'+esc(p.title)+'</h3><p>'+esc(p.summary)+'</p><span class="go">Read the article →</span></a>'}
function list(noAnim){const B=data(),k=q.trim().toLowerCase();if(!B){V.innerHTML='<div class="bempty"><b>Updates could not load.</b> The file blog/news.js is missing.</div>';return}
 const P=B.POSTS.slice().sort((a,b)=>b.published.localeCompare(a.published)),cnt=c=>P.filter(p=>p.category===c).length;shown=true;
 const match=p=>(cat==="All"||p.category===cat)&&(!k||((p.label||"")+" "+p.title+" "+p.summary+" "+p.tags.join(" ")+" "+p.category+" "+(p.manualVersion||"")).toLowerCase().includes(k));
 const F=P.filter(match),feat=cat==="All"&&!k?P.find(p=>p.featured):null,rest=F.filter(p=>p!==feat);
 let h='<h2 class="d">FTC <em>news</em> &amp; updates</h2><p class="note">FTC and FIRST news, rule changes, manual versions and G-Force news, explained. Tracking since '+fmt(B.trackingStart)+'. Posts marked “Official source” use only pages from FIRST and its partners, told in our own words. Official text is marked in lime; everything else is our own analysis.</p>'+GI;
 h+='<a class="rfind" href="#rules"><div><b>Rules</b><br><span>All '+(window.GF_RULES_N||171)+' BIOBUZZ rules in plain words. Type what happened, like “pollen out, what now?”, and see what to do.</span></div><i>Open the rules →</i></a>';
 h+='<div class="btools"><input id="bq" type="search" placeholder="Search updates, rules, tags…" aria-label="Search updates" value="'+esc(q)+'"></div>';
 h+='<div class="bcats" role="group" aria-label="Filter by category"><button type="button" data-c="All" aria-pressed="'+(cat==="All")+'">All<i>'+P.length+'</i></button>'+B.CATEGORIES.filter(cnt).map(c=>'<button type="button" data-c="'+esc(c)+'" aria-pressed="'+(cat===c)+'">'+esc(c)+'<i>'+cnt(c)+'</i></button>').join("")+'</div>';
 if(feat)h+='<a class="bfeat" href="#post-'+esc(feat.slug)+'"><div class="bfl">'+meta(feat)+'<h3>'+esc(feat.title)+'</h3><p>'+esc(feat.summary)+'</p></div><div class="bfr"><small style="text-transform:uppercase;letter-spacing:.1em;font-weight:700;font-size:11px;color:#9a9a92">Featured · latest manual</small><b>'+esc(feat.manualVersion||"")+'</b><span class="go" style="color:#d4ff1a;font-weight:700;text-transform:uppercase;font-size:13px">Read the full breakdown →</span></div></a>';
 h+='<div class="bh"><h3>'+(cat==="All"&&!k?"Latest updates":"Results")+'</h3><small>'+F.length+' article'+(F.length===1?"":"s")+'</small></div>';
 h+=rest.length?'<div class="bgrid">'+rest.map(card).join("")+'</div>':(feat?'':'<div class="bempty">No articles match. Try another search or category.</div>');
 h+='<div class="bh"><h3>Manual version history</h3><small>Newest first · manual versions and Team Updates kept separate</small></div><div class="vwrap"><table class="vtab"><thead><tr><th>Document</th><th>Manual version</th><th>Team Update</th><th>Date</th><th>Status</th><th>Compared</th><th>Articles</th></tr></thead><tbody>'+
  B.DOCS.slice().reverse().map(d=>{const rel=P.filter(p=>p.sourceDoc===d.id||p.compareWith===d.id||(p.docs||[]).includes(d.id));return '<tr><td>'+esc(d.name)+'<br><small style="color:#9a9a92">'+esc(d.type)+'</small></td><td><b>'+esc(d.version)+'</b></td><td>'+esc(d.teamUpdate)+'</td><td>'+(/^\d{4}-/.test(d.published)?fmt(d.published)+'<br><small style="color:#9a9a92">Printed on it</small>':fmt(d.fileDate)+'<br><small style="color:#9a9a92">PDF metadata</small>')+'</td><td><span class="'+(d.status==="Latest"?"st-latest":"st-prev")+'">'+esc(d.status)+'</span></td><td>'+esc(d.comparison)+'</td><td>'+(rel.length?rel.map(p=>'<a href="#post-'+esc(p.slug)+'">'+esc(p.title)+'</a>').join("<br>"):'—')+'</td></tr>'}).join("")+'</tbody></table></div>';
 h+='<p class="note" style="font-size:13px;margin-top:12px">Team Updates have their date printed on them. The manuals do not, so the file date from each PDF is shown instead. The official, latest manual is always on the <a href="https://ftc-resources.firstinspires.org/ftc/game/manual" target="_blank" rel="noopener" style="color:#d4ff1a">Game and Season Materials page</a>.</p>';
 V.innerHTML=h;document.title="FTC News & Updates · G-FORCE #19013";
 const inp=document.getElementById("bq");inp.addEventListener("input",()=>{q=inp.value;write(cat,q);const pos=inp.selectionStart;list(true);const n=document.getElementById("bq");n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}});
 V.querySelectorAll(".bcats button").forEach(b=>b.onclick=()=>{cat=b.dataset.c;write(cat,q);list()});
 if(!noAnim)V.querySelectorAll(".st").forEach((c,i)=>{c.style.setProperty("--i",Math.min(i,8));c.style.animation="stin .55s var(--ez) both";c.style.animationDelay=(Math.min(i,8)*60)+"ms"})}
let PV="Previous version",LV="Latest version";function block(b){const t=b[0],v=b[1];
 if(t==="h")return '<h2>'+esc(v)+'</h2>';if(t==="p")return '<p>'+esc(v)+'</p>';if(t==="ul")return '<ul>'+v.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>';
 if(t==="note")return '<div class="bnote"><b>G-Force analysis / note</b>'+esc(v)+'</div>';if(t==="official")return '<div class="boff"><b>Official · from FIRST</b>'+esc(v)+'</div>';
 if(t==="link")return '<a class="blink" href="'+esc(go(v[1]))+'">'+esc(v[0])+' →</a>';
 if(t==="changes")return v.map(c=>'<div class="bch"><h4>'+esc(c.rule)+'</h4><div class="bcmp"><div class="o"><small>'+esc(PV)+'</small>'+esc(c.prev)+'</div><div class="n"><small>'+esc(LV)+'</small>'+esc(c.latest)+'</div></div><div class="bchx"><div><small>What changed</small>'+esc(c.what)+'</div><div><small>Impact</small>'+esc(c.impact)+'</div><div><small>Action</small>'+esc(c.action)+'</div></div></div>').join("");
 return ""}
const vn=d=>d.version==="—"?"TU"+d.teamUpdate:"Manual "+d.version.split(" (")[0];
function article(slug){const B=data();const p=B&&B.POSTS.find(x=>x.slug===slug);
 if(!p){V.innerHTML='<div class="bart"><a class="bback" href="#blog">← All updates</a><div class="bempty">That article was not found.</div></div>';return}
 const d=docOf(p.sourceDoc),c=docOf(p.compareWith);
 let h='<article class="bart"><a class="bback" href="#blog">← All updates</a>'+GI+meta(p)+'<h1>'+esc(p.title)+'</h1>';
 h+='<div class="binfo"><div><small>Published</small><b>'+fmt(p.published)+'</b></div><div><small>Last updated</small><b>'+(p.modified?fmt(p.modified):"Not updated")+'</b></div><div><small>Category</small><b>'+esc(p.category)+'</b></div>'+
  (d?'<div><small>Source document</small><b>'+esc(d.name)+'</b></div>':'')+(p.sourceDate?'<div><small>Source dated</small><b>'+esc(p.sourceDate)+'</b></div><div><small>We read it on</small><b>'+fmt(p.checked)+'</b></div>':'<div><small>Manual version</small><b>'+esc(p.manualVersion||"Version not identified")+'</b></div><div><small>Team Update</small><b>'+esc(p.teamUpdate||"None")+'</b></div>')+(c?'<div><small>Compared with</small><b>'+esc(vn(c))+'</b></div>':'')+'</div>';
 PV=c?'Previous · '+vn(c):'Previous';LV='Latest · Manual '+(p.manualVersion||'');h+='<div class="bbody">'+p.body.map(block).join("")+'</div>';
 h+='<div class="btags">'+p.tags.map(t=>'<span>#'+esc(t)+'</span>').join("")+'</div>';
 h+='<div class="bsrc"><h2 style="font:400 26px Anton,Impact,sans-serif;text-transform:uppercase;margin:0 0 8px">Official sources</h2><ul>'+p.sources.map(s=>'<li><a href="'+esc(s[1])+'" target="_blank" rel="noopener">'+esc(s[0])+' ↗</a></li>').join("")+'</ul></div>';
 const rel=(p.related||[]).map(id=>B.POSTS.find(x=>x.id===id)).filter(Boolean);
 if(rel.length)h+='<div class="bh"><h3>Related articles</h3></div><div class="bgrid">'+rel.map(card).join("")+'</div>';
 h+='</article>';V.innerHTML=h;document.title=p.title+" · G-FORCE #19013";
 V.querySelectorAll(".st").forEach((c,i)=>{c.style.animation="stin .55s var(--ez) both";c.style.animationDelay=(i*60)+"ms"})}
let FL=0;function finder(hash){if(window.GF_FINDER&&window.GF_RULES&&window.GF_FACTS){window.GF_FINDER(V,hash);return}V.innerHTML='<p class="note">Loading the rules…</p>';if(FL)return;FL=1;let n=0;const done=()=>{if(++n===6&&/^#rule/.test(location.hash))window.GF_FINDER(V,location.hash)};["rules/rules.js","rules/easy.js","rules/fouls.js","rules/search.js","rules/whatnow.js","rules/finder.js"].forEach(f=>{const s=document.createElement("script");s.async=false;s.src=ROOT+f;s.onload=done;s.onerror=()=>{FL=0;V.innerHTML='<div class="bempty"><b>The rule finder could not load.</b> Check your connection and reload.</div>'};document.body.appendChild(s)})}
window.renderBlog=function(hash){if(hash.startsWith("#rules")||hash.startsWith("#rule-")){leave();finder(hash)}else if(hash.startsWith("#post-")){shown=true;article(decodeURIComponent(hash.slice(6)))}else{read();list()}};
let at=location.hash;addEventListener("hashchange",()=>{at=location.hash;if(!OWN&&!/^#(blog$|post-|rule)/.test(at))leave()});
// Back and Forward: when the part after "?" is different too, Chrome sends no hashchange, so the page would not be drawn again
addEventListener("popstate",()=>setTimeout(()=>{if(location.hash!==at)dispatchEvent(new HashChangeEvent("hashchange"))},30));
if(location.hash==="#blog"||location.hash.startsWith("#post-")||location.hash.startsWith("#rule"))renderBlog(location.hash);
})();
