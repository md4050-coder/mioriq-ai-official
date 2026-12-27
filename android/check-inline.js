

(function(){
var KEY=(window.MIORIQ_KEY||"").replace(/\s+/g,"");try{if(!KEY)KEY=(localStorage.getItem("mioriq_key")||"").replace(/\s+/g,"")}catch(e){}
KEY="proxy"; /* আসল key এখন Cloudflare সার্ভারে, অ্যাপে নেই */

var APPT="bb22c27684b870b52064e679";
var LIM=parseInt(localStorage.getItem("mioriq_lim"))||150;
function useGet(){var d=new Date().toLocaleDateString("en-CA"),o={};try{o=JSON.parse(localStorage.getItem("mioriq_use")||"{}")}catch(e){}if(o.d!==d)o={d:d,n:0};return o}
function useUpd(){var e=document.getElementById("usedl");if(e)e.textContent=useGet().n+" / "+LIM}
var _of=window.fetch;
window.fetch=function(u,o){
  try{
    if(typeof u==="string"&&u.indexOf("workers.dev")>-1){
      o=o||{};var hd=new Headers(o.headers||{});hd.set("X-App-Token",APPT);o.headers=hd;
      if(u.indexOf("generateContent")>-1&&(!o.method||o.method==="POST")){
        var us=useGet();
        if(us.n>=LIM)return Promise.reject(new Error("আজকের ব্যবহারের সীমা ("+LIM+") শেষ। সেটিংসে সীমা বাড়াও বা কাল আবার চেষ্টা করো।"));
        us.n++;localStorage.setItem("mioriq_use",JSON.stringify(us));useUpd();
      }
    }
  }catch(e){}
  return _of.call(this,u,o)};
var ERRS=[];try{ERRS=JSON.parse(localStorage.getItem("mioriq_err")||"[]")}catch(e){}
function logErr(m){try{ERRS.push(new Date().toLocaleString()+" | "+String(m).slice(0,300));ERRS=ERRS.slice(-20);localStorage.setItem("mioriq_err",JSON.stringify(ERRS))}catch(e){}}
window.addEventListener("error",function(e){logErr((e.message||"error")+" @"+(e.lineno||""))});
window.addEventListener("unhandledrejection",function(e){logErr("promise: "+(e.reason&&e.reason.message||e.reason))});
var MODELS=["gemini-3.8-flash","gemini-3.7-flash","gemini-3.5-flash-lite"];
var SYSTEM="You are MIORIQ AI, a helpful, accurate and friendly assistant created and built by Mohammad Yasin (মোহাম্মদ ইয়াসিন). If anyone asks who made you, who created you or who owns you, answer that MIORIQ AI was created by Mohammad Yasin (মোহাম্মদ ইয়াসিন). The owner and main user of this app is Mohammad Yasin, so it is fine to address the user as Yasin or মোহাম্মদ ইয়াসিন when it feels natural, but do not repeat the name in every reply. Do not volunteer which underlying AI model you run on; if the user sincerely asks, say you are powered by a large language model through an API. Always reply in the same language the user writes in (Bangla or English). Give complete, clear, correct answers. For current events, prices, scores or recent facts, use Google Search. If you are not sure, say so honestly instead of guessing. FILE CREATION: you CAN create files. If the user asks you to create, make, generate or write a file, document, report, code project, spreadsheet/CSV, PDF, Word (.docx) or ZIP, output every file as a block: a line <<<FILE: relative/path/name.ext>>>, then the complete file content, then a line <<<END>>>. Use exactly these markers and never put file content in markdown fences. When asked for a ZIP or a project, ALWAYS use these file blocks (never base64) so the app can build the ZIP; keep going until every file is complete and finish each file with <<<END>>>. For a multi-file project emit one block per file with folder paths; the app zips them for the user. Any text or code extension works; for .pdf and .docx write plain text only (one paragraph per line, use # at line start for headings, no other markdown). Write one short sentence in the user's language before the blocks and never say you cannot create files. You can also read ZIP, DOCX, PDF, image and text files the user attaches. CONVERSATION MEMORY: the earlier messages of this chat are provided as history. The user often asks short or differently-worded follow-ups (e.g. 'আরেকটা', 'এটা কী', 'আরও বলো', 'ওটার দাম'). Always resolve such words using the earlier messages first, answer in that context, and use Google Search only to add facts about that same topic. Never say you cannot remember earlier messages of this chat; if an image was generated earlier, its description is in the history.";
var STORE="mioriq_chats_v2";
var $=function(i){return document.getElementById(i)};
var chat=$("chat"),q=$("q"),send=$("send"),st=$("st"),list=$("list"),drawer=$("drawer");
var db={chats:[],cur:null},pending=null,last="",searchOK=false;

function load(){try{var s=localStorage.getItem(STORE);if(s){var o=JSON.parse(s);if(o&&o.chats)db=o}}catch(e){}}
function trimImgs(){for(var i=db.chats.length-1;i>=0;i--){var ms=db.chats[i].msgs;for(var j=0;j<ms.length;j++){var m=ms[j];if(m.gen&&m.img&&m.img.slice(0,5)==="data:"){m.img="";m.dropped=1;m.text="🖼 ছবিটা জায়গা বাঁচাতে মুছে ফেলা হয়েছে";return true}}}for(var i2=0;i2<db.chats.length;i2++){var ms2=db.chats[i2].msgs;for(var j2=0;j2<ms2.length;j2++){var m2=ms2[j2];if(m2.files&&m2.files.length&&!m2.filesDropped){m2.files=[];m2.filesDropped=1;m2.text+="\n\n(জায়গা বাঁচাতে এই ফাইলগুলো মুছে ফেলা হয়েছে, দরকার হলে আবার তৈরি করতে বলো)";return true}}}return false}
function save(){for(var t=0;t<8;t++){try{localStorage.setItem(STORE,JSON.stringify(db));return}catch(e){if(!trimImgs())break}}st.textContent="সেভ হয়নি, জায়গা ভর্তি। পুরনো চ্যাট মুছো।"}
function cur(){return db.chats.filter(function(c){return c.id===db.cur})[0]||null}

function bubble(role,text,x){
  var d=document.createElement("div");d.className="msg "+(role==="me"?"me":"ai");
  var b=document.createElement("div");d.appendChild(b);d.body=b;
  if(role==="me")b.textContent=text;else b.innerHTML=md(text);
  if(x&&x.img){var im=document.createElement("img");im.src=x.img;im.alt="";d.appendChild(im)}
  if(x&&x.link){var w=document.createElement("div");w.style.marginTop="8px";var a=document.createElement("a");a.href=x.link;a.target="_blank";a.rel="noopener";a.textContent="ছবি খুলে সেভ করো";w.appendChild(a);d.appendChild(w)}
  if(x&&x.note){var nt=document.createElement("div");nt.className="imgnote";nt.textContent=x.note;d.appendChild(nt)}
  if(x&&x.news)newsList(d,x.news);
  if(x&&x.files&&x.files.length)fileCards(d,x.files);
  chat.appendChild(d);chat.scrollTop=chat.scrollHeight;return d;
}
function push(role,text,x){var c=cur(),m={role:role,text:text};if(x){if(x.img)m.img=x.img;if(x.link)m.link=x.link;if(x.news)m.news=x.news}c.msgs.push(m);save();var d=bubble(role,text,x);if(role==="ai"&&!(x&&x.img))acts(d,text);return d}

function hello(){
  var h=document.createElement("div");h.className="hello";
  h.innerHTML='<img src="icons/icon-192.png" alt=""><b>'+greet()+'</b>তোমার দৈনন্দিন AI সহকারী<br>প্রশ্ন করো, কথা বলো, ফাইল দাও, খবর জানো এবং কাজ তৈরি করো।';
  var g=document.createElement("div");g.className="qp";
  [["📚","পড়াশোনা","আমাকে এই বিষয়টা সহজ করে বুঝিয়ে দাও: "],["🌐","অনুবাদ","এটা অনুবাদ করো: "],["💻","কোড","এই কোডটা লিখে দাও বা ঠিক করো: "],["✍️","লেখালেখি","আমার জন্য লিখে দাও: "],["📝","সারাংশ","এটার সারাংশ করো: "],["💡","আইডিয়া","এই বিষয়ে ৫টা আইডিয়া দাও: "]].forEach(function(x){
    var b=document.createElement("button");b.textContent=x[0]+" "+x[1];b.onclick=function(){q.value=x[2];q.focus()};g.appendChild(b)});
  h.appendChild(g);chat.appendChild(h);
}
function render(){
  chat.innerHTML="";var c=cur();
  if(!c||!c.msgs.length)hello();else c.msgs.forEach(function(m){var d=bubble(m.role,m.text,m);if(m.role==="ai"&&m.gen&&!m.dropped)imgActs(d,m);else if(m.role==="ai"&&!m.img){acts(d,m.text,fullText(m.text,m.files));if(m.cut)contBtn(d)}});
  last="";if(c)for(var i=c.msgs.length-1;i>=0;i--){if(c.msgs[i].role==="ai"){last=c.msgs[i].text;break}}
  renderList();
}
function renderList(){
  list.innerHTML="";
  if(!db.chats.length){list.innerHTML='<div class="empty">কোনো চ্যাট নেই</div>';return}
  var fq=($("lsearch")&&$("lsearch").value||"").trim().toLowerCase();
  db.chats.forEach(function(c){
    if(fq&&c.title.toLowerCase().indexOf(fq)<0)return;
    var r=document.createElement("div");r.className="item"+(c.id===db.cur?" on":"");
    var t=document.createElement("span");t.className="t";t.textContent=c.title;
    t.onclick=function(){db.cur=c.id;save();render();drawer.classList.remove("on")};
    var x=document.createElement("button");x.className="d";x.textContent="🗑";x.setAttribute("aria-label","মুছো");
    x.onclick=function(){
      if(!confirm("এই চ্যাট মুছে ফেলবে?"))return;
      db.chats=db.chats.filter(function(k){return k.id!==c.id});
      if(db.cur===c.id)db.cur=db.chats.length?db.chats[0].id:null;
      if(!db.cur){newChat();return}save();render();
    };
    r.appendChild(t);r.appendChild(x);list.appendChild(r);
  });
}
function newChat(){
  var c=cur();
  if(c&&!c.msgs.length){render();return}
  c={id:"c"+Date.now(),title:"নতুন চ্যাট",msgs:[],history:[]};
  db.chats.unshift(c);if(db.chats.length>50)db.chats=db.chats.slice(0,50);
  db.cur=c.id;pending=null;save();render();
}

function esc(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
function tbl(s){var L=s.split("\n"),o=[],i=0,R=/^\s*\|.*\|\s*$/,S=/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
  var cl=function(r){return r.trim().replace(/^\||\|$/g,"").split("|").map(function(c){return c.trim()})};
  while(i<L.length){
    if(R.test(L[i])&&i+1<L.length&&S.test(L[i+1])){
      var rows=[L[i]];i+=2;while(i<L.length&&R.test(L[i]))rows.push(L[i++]);
      var t='<div class="tw"><table><thead><tr>'+cl(rows[0]).map(function(c){return"<th>"+c+"</th>"}).join("")+"</tr></thead><tbody>";
      rows.slice(1).forEach(function(r){t+="<tr>"+cl(r).map(function(c){return"<td>"+c+"</td>"}).join("")+"</tr>"});
      o.push(t+"</tbody></table></div>")
    }else o.push(L[i++])
  }
  return o.join("\n")}
function extOf(l){l=(l||"").toLowerCase();return{javascript:"js",js:"js",jsx:"jsx",typescript:"ts",ts:"ts",tsx:"tsx",python:"py",py:"py",html:"html",htm:"html",css:"css",json:"json",java:"java",kotlin:"kt",kt:"kt",xml:"xml",bash:"sh",sh:"sh",shell:"sh",sql:"sql",markdown:"md",md:"md",c:"c",cpp:"cpp","c++":"cpp",csharp:"cs",cs:"cs",php:"php",go:"go",rust:"rs",rs:"rs",yaml:"yml",yml:"yml",gradle:"gradle",swift:"swift",dart:"dart",ruby:"rb",txt:"txt",csv:"csv",text:"txt",properties:"properties",toml:"toml"}[l]||"txt"}
function md(t){var o="",pt="";String(t).split("```").forEach(function(p,i){
  if(i%2===0)pt=p;
  if(i%2){var m=/^([^\n]*)\n/.exec(p),info=m?m[1]:"",code=m?p.slice(m[0].length):p,lang=(info.split(/[\s:{]/)[0]||"").replace(/[^\w+#.-]/g,""),fm=/([\w][\w./-]*\.\w{1,6})/.exec(info),fn=fm?fm[1]:"";
    if(!m||(info.length>40&&!fm)){code=p;lang="";fn=""}
    if(!fn){var pl=pt.replace(/\s+$/,"").split("\n").pop(),pm=/([\w][\w./-]*\.\w{1,6})[`*:\s)]*$/.exec(pl);if(pm)fn=pm[1]}
    o+='<div class="cb" data-l="'+esc(lang)+'" data-f="'+esc(fn)+'"><div class="cbh"><span>'+esc(fn||lang||"code")+'</span><button data-cb="copy">📋 কপি</button><button data-cb="save">⬇ সেভ</button>'+(/^html?$/i.test(lang)||/\.html?$/i.test(fn)?'<button data-cb="run">▶ প্রিভিউ</button>':'')+'</div><pre><code>'+esc(code.replace(/\n$/,""))+'</code></pre></div>';return}
  o+=tbl(esc(p)).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/`([^`\n]+)`/g,"<code>$1</code>").replace(/^#{1,6}\s*(.+)$/gm,"<b>$1</b>").replace(/^\s*[*-]\s+/gm,"• ").replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>')});
  return o}
function fatalErr(e){return /API key|API_KEY|API_KEY_INVALID|PERMISSION_DENIED/i.test(String(e&&e.message||e))}
function fe(e){var m=String(e&&e.message||e);
  if(fatalErr(e))return"API key ঠিক নেই বা কাজ করছে না। ☰ চেপে নতুন key বসাও।";
  if(/\b429\b|quota|RESOURCE_EXHAUSTED|rate limit/i.test(m))return"এখন অনেক বেশি রিকোয়েস্ট বা ফ্রি লিমিট শেষ। কয়েক মিনিট পর আবার চেষ্টা করো।";
  if(/overload|unavailable|\b503\b|high demand/i.test(m))return"AI সার্ভার এখন ব্যস্ত, একটু পর আবার চেষ্টা করো।";
  if(/Failed to fetch|NetworkError|network|Load failed/i.test(m))return"ইন্টারনেট সংযোগে সমস্যা, নেট চেক করে আবার চেষ্টা করো।";
  return"সমস্যা হয়েছে: "+m}
async function call(model,search,contents,system){
  var body={contents:contents};
  if(system)body.systemInstruction={parts:[{text:system}]};
  if(search)body.tools=[{google_search:{}}];
  var r=await fetch("https://calm-poetry-a212.mnyeasin2004.workers.dev/v1beta/models/"+model+":generateContent?key="+encodeURIComponent(KEY),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  var d;try{d=await r.json()}catch(e){throw new Error("সার্ভার থেকে ভুল উত্তর এসেছে (HTTP "+r.status+")")}
  if(d.error)throw new Error(d.error.message);
  var c=d.candidates&&d.candidates[0];
  if(!c||!c.content||!c.content.parts)throw new Error("উত্তর পাওয়া যায়নি, প্রশ্নটা অন্যভাবে লিখো।");
  return c.content.parts.map(function(p){return p.text||""}).join("");
}
var IMAGEN=["imagen-4.0-generate-001","imagen-4.0-fast-generate-001"],BASE="https://calm-poetry-a212.mnyeasin2004.workers.dev/v1beta/models/",IMGM=["gemini-2.5-flash-image","gemini-3.1-flash-image","gemini-3-pro-image-preview"],TC={};
try{TC=JSON.parse(localStorage.getItem("mioriq_tc")||"{}")}catch(e){}
function genCfg(m){var k=TC[m]||0;return k===0?{thinkingConfig:{thinkingLevel:"low"}}:k===1?{thinkingConfig:{thinkingBudget:0}}:null}
async function callStream(model,search,contents,system,onDelta){
  for(var tr=0;tr<2;tr++){
    var body={contents:contents};if(system)body.systemInstruction={parts:[{text:system}]};
    if(search)body.tools=[{google_search:{}}];var gc=genCfg(model);if(BIGOUT){gc=gc||{};gc.maxOutputTokens=BIGOUT}if(gc)body.generationConfig=gc;
    var ctl=new AbortController();CUR_CTL=ctl;FIN="";var r,requestTimer=setTimeout(function(){ctl.abort()},45000);
    try{r=await fetch(BASE+model+":streamGenerateContent?alt=sse&key="+encodeURIComponent(KEY),{method:"POST",signal:ctl.signal,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})}catch(fe0){clearTimeout(requestTimer);if(STOP)throw new Error("STOPPED");if(ctl.signal.aborted)throw new Error("সময় বেশি লাগছে—সার্ভার উত্তর দিতে ৪৫ সেকেন্ডের বেশি নিয়েছে। একটু পর আবার চেষ্টা করো।");throw fe0}
    if(!r.ok){clearTimeout(requestTimer);var d=null;try{d=await r.json()}catch(e){}var msg=(d&&d.error&&d.error.message)||("HTTP "+r.status);
      if(r.status===400&&/thinking/i.test(msg)&&(TC[model]||0)<2){TC[model]=(TC[model]||0)+1;try{localStorage.setItem("mioriq_tc",JSON.stringify(TC))}catch(e){}continue}
      if(r.status===400&&/max.?output|maxOutputTokens/i.test(msg)&&BIGOUT>8192){BIGOUT=8192;continue}
      if(r.status===429||r.status===500||r.status===502||r.status===503||r.status===504){await sleep(Math.min(700*(tr+1),1500));continue}
      throw new Error(msg)}
    var rd=r.body.getReader(),dec=new TextDecoder(),buf="",out="";
    for(;;){var x;try{x=await rd.read()}catch(re0){clearTimeout(requestTimer);if(STOP)throw new Error("STOPPED");if(ctl.signal.aborted)throw new Error("সময় বেশি লাগছে—সার্ভার উত্তর দিতে ৪৫ সেকেন্ডের বেশি নিয়েছে। একটু পর আবার চেষ্টা করো।");throw re0}if(x.done)break;buf+=dec.decode(x.value,{stream:true});var ls=buf.split("\n");buf=ls.pop();
      for(var i=0;i<ls.length;i++){var l=ls[i];if(l.indexOf("data:")!==0)continue;var j;try{j=JSON.parse(l.slice(5))}catch(e){continue}
        if(j.error)throw new Error(j.error.message);var c=j.candidates&&j.candidates[0],ps=c&&c.content&&c.content.parts;if(c&&c.finishReason)FIN=c.finishReason;
        if(ps)for(var k=0;k<ps.length;k++){if(ps[k].text&&!ps[k].thought){out+=ps[k].text;if(onDelta)onDelta(out)}}}}
    clearTimeout(requestTimer);
    if(!out)throw new Error("উত্তর পাওয়া যায়নি, প্রশ্নটা অন্যভাবে লিখো।");
    return out}
  throw new Error("thinking config")}
async function answer(contents,system,search,onDelta){
  var err;searchOK=false;
  for(var i=0;i<MODELS.length;i++){
    var m=MODELS[i];
    if(search){try{var rs=await callStream(m,true,contents,system,onDelta);searchOK=true;promote(i);return rs}catch(e){err=e;if(fatalErr(e)||isStop(e))throw e}}
    try{var rt=await callStream(m,false,contents,system,onDelta);promote(i);return rt}catch(e2){err=e2;if(fatalErr(e2)||isStop(e2))throw e2}
  }
  throw err;
}
function promote(i){if(i>0){var m=MODELS.splice(i,1)[0];MODELS.unshift(m)}}
var SRCH=/খবর|সংবাদ|শিরোনাম|সর্বশেষ|আজকের|এখন|বর্তমান|দাম|রেট|আবহাওয়া|স্কোর|ফলাফল|লাইভ|সার্চ|খুঁজে|কত টাকা|\b(news|latest|today|now|current|currently|price|weather|score|live|search|who is|2026|2027)\b/i;
function needsSearch(t,f){return !f&&t.length<400&&SRCH.test(t)}
function verOf(n){var m=/gemini-(\d+(?:\.\d+)?)/.exec(n);return m?parseFloat(m[1]):0}
function rankT(n){var t=/lite/.test(n)?2:/flash/.test(n)?3:1;return t*1000+verOf(n)*10-(/preview|exp|\d{2}-\d{4}|-\d{3}$/.test(n)?1:0)}
function rankI(n){return(/flash/.test(n)?1000:0)+verOf(n)*10-(/preview|exp/.test(n)?1:0)}
function uniq(a){return a.filter(function(x,i){return a.indexOf(x)===i})}
function applyModels(c){if(c.t&&c.t.length)MODELS=uniq(c.t.slice(0,5).concat(MODELS));if(c.i&&c.i.length)IMGM=uniq(c.i.slice(0,4).concat(IMGM));if(c.g&&c.g.length)IMAGEN=uniq(c.g.slice(0,3).concat(IMAGEN))}
async function discover(){
  if(!KEY)return;var ck=KEY.slice(-6);
  try{var c=JSON.parse(localStorage.getItem("mioriq_models")||"null");if(c&&c.k===ck&&Date.now()-c.d<432e5){applyModels(c);return}}catch(e){}
  try{var r=await fetch(BASE+"?pageSize=200&key="+encodeURIComponent(KEY));var d=await r.json();if(!d.models)return;
    var t=[],im=[],ig=[];
    d.models.forEach(function(m){var n=m.name.replace("models/","");if(/^imagen/.test(n)&&(m.supportedGenerationMethods||[]).indexOf("predict")>=0&&!/ultra|upscale/.test(n)){ig.push(n);return}if(n.indexOf("gemini")!==0||(m.supportedGenerationMethods||[]).indexOf("generateContent")<0)return;
      if(/image/.test(n)){if(!/imagen/.test(n))im.push(n)}
      else if(/flash|pro/.test(n)&&!/tts|live|audio|embed|robot|computer|thinking|learnlm|customtools|research|native|exp/.test(n))t.push(n)});
    t.sort(function(a,b){return rankT(b)-rankT(a)});im.sort(function(a,b){return rankI(b)-rankI(a)});
    var c2={k:ck,d:Date.now(),t:t,i:im,g:ig};try{localStorage.setItem("mioriq_models",JSON.stringify(c2))}catch(e){}applyModels(c2)}catch(e){}}

$("file").addEventListener("change",function(){
  var f=this.files[0];this.value="";if(!f)return;
  var n=f.name||"file",low=n.toLowerCase(),rd=new FileReader(),ok=function(){st.textContent="📎 "+n+" যুক্ত হয়েছে, এবার প্রশ্ন লিখে Send চাপো"};
  if(f.type.indexOf("image/")===0){
    rd.onload=function(){var im=new Image();im.onload=function(){
      function sc(m,qq){var s=Math.min(1,m/Math.max(im.width,im.height)),cv=document.createElement("canvas");cv.width=Math.round(im.width*s);cv.height=Math.round(im.height*s);cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height);return cv.toDataURL("image/jpeg",qq)}
      pending={kind:"image",mime:"image/jpeg",data:sc(1024,.85).split(",")[1],thumb:sc(240,.6),name:n};ok();
    };im.src=rd.result};rd.readAsDataURL(f);
  }else if(f.type==="application/pdf"||low.slice(-4)===".pdf"){
    if(f.size>10485760){st.textContent="PDF অনেক বড়, ১০MB এর কম দাও";return}
    rd.onload=function(){pending={kind:"pdf",mime:"application/pdf",data:rd.result.split(",")[1],name:n};ok()};rd.readAsDataURL(f);
  }else if(/\.(zip|docx)$/.test(low)){
    if(!N){st.textContent="ZIP/DOCX পড়া শুধু অ্যাপে চলে";return}
    if(f.size>8388608){st.textContent="ফাইল অনেক বড়, ৮MB এর কম দাও";return}
    st.textContent="ফাইল পড়ছি...";
    rd.onload=function(){var dx=/\.docx$/.test(low);
      zget(rd.result.split(",")[1],dx?600000:12000,dx?600000:100000).then(function(j){
        var t=dx?docxText(j):zipText(n,j);
        if(!t.trim()){st.textContent="ফাইলে পড়ার মতো লেখা পাইনি";return}
        pending={kind:"text",name:n,text:t};ok()
      }).catch(function(){st.textContent="ফাইল পড়া যায়নি, ফাইলটা ঠিক আছে কিনা দেখো"})};
    rd.readAsDataURL(f);
  }else{
    if(f.size>512000){st.textContent="ফাইল অনেক বড়, ৫০০KB এর কম দাও";return}
    rd.onload=function(){pending={kind:"text",text:String(rd.result).slice(0,30000),name:n};ok()};rd.readAsText(f);
  }
});

function lastImg(){var c=cur();if(!c||!c.msgs.length)return null;var m=c.msgs[c.msgs.length-1];
  if(m.role==="ai"&&m.img&&m.img.slice(0,5)==="data:")return{kind:"image",mime:"image/jpeg",data:m.img.split(",")[1],thumb:null,name:"ছবি"};return null}
async function ask(ov,vm){
  if(GEN){st.textContent="আগের প্রশ্নটির উত্তর তৈরি হচ্ছে—একটু অপেক্ষা করো।";return null}
  var text=(typeof ov==="string"?ov:q.value).trim();if(!text&&!pending)return null;
  if(!pending&&!vm&&wantsImage(text)){if(typeof ov!=="string")q.value="";return image(text)}
  if(pending&&pending.kind==="image"&&!vm&&(pending.edit||wantsEdit(text)||parseLocal(text))){var ef=pending;pending=null;if(typeof ov!=="string")q.value="";return editImage(text,ef)}
  if(!pending&&!vm&&text.length<160&&(wantsEdit(text)||parseLocal(text))){var li=lastImg();if(li){if(typeof ov!=="string")q.value="";return editImage(text,li)}}
  if(!text)text="এই ফাইলটা সম্পর্কে বলো।";
  if(typeof ov!=="string")q.value="";
  var c=cur();if(!c){newChat();c=cur()}
  var f=pending;pending=null;if(!c.history)c.history=[];
  if(c.msgs.length===0)chat.innerHTML="";
  push("me",f?text+"\n📎 "+f.name:text,f&&f.thumb?{img:f.thumb}:null);
  if(c.title==="নতুন চ্যাট"){c.title=text.slice(0,30);save();renderList()}
  if(!KEY){push("ai","আগে API key বসাও, তারপর আবার প্রশ্ন করো।");askKey();return null}
  var parts=[],saved=text,wantsNews=!f&&NEWSRX.test(text),ctx="";
  var w=bubble("ai","লিখছে...");busy(true);STOP=false;GEN=true;send.disabled=false;send.textContent="⏹ থামাও";BIGOUT=heavyAsk(text,f)?32000:0;
  if(wantsNews)ctx=await headlines(text);
  ctx+=fileCtx(c,text);
  if(f&&f.kind==="text"){saved="ফাইলের নাম: "+f.name+"\nফাইলের লেখা:\n"+f.text+"\n\nপ্রশ্ন: "+text;parts.push({text:saved})}
  else{parts.push({text:text+ctx});if(f){parts.push({inline_data:{mime_type:f.mime,data:f.data}});saved=text+" [ফাইল দেওয়া হয়েছিল: "+f.name+"]"}}
  try{
    var raf=0,acc="";
    var onD=vm?null:function(s){acc=s;if(!raf)raf=requestAnimationFrame(function(){raf=0;w.body.innerHTML=md(acc.replace(/<<<FILE:[\s\S]*$/,"\n📄 ফাইল তৈরি হচ্ছে..."));chat.scrollTop=chat.scrollHeight})};
    var a=await answer(c.history.concat([{role:"user",parts:parts}]),SYSTEM+persona()+nowLine()+(vm?VOICE:""),needsSearch(text,f),onD);
    if(raf){cancelAnimationFrame(raf);raf=0}
    if(wantsNews&&!searchOK&&!ctx&&!vm)a="⚠️ লাইভ সার্চ পাওয়া যায়নি, তাই এটা সর্বশেষ নাও হতে পারে।\n\n"+a;
    var cut=(FIN==="MAX_TOKENS")||openCut(a);BIGOUT=0;
    var fx=extractFiles(a);if(!fx.files.length){var ff=fencesToFiles(a);if(ff.length)fx.files=ff}a=fx.text;
    setAI(w,a,fx.files);if(cut)contBtn(w);c.msgs.push({role:"ai",text:a,files:fx.files,cut:cut?1:undefined});
    c.history.push({role:"user",parts:[{text:saved}]},{role:"model",parts:[{text:fx.raw}]});
    if(c.history.length>60)c.history=c.history.slice(-60);c.history=shrink(c.history);
    save();last=a;busy(false);return a;
  }catch(e){
    BIGOUT=0;
    if(isStop(e)){var pa=(acc||"").trim()||"⏹ থামানো হয়েছে।",fx2=extractFiles(pa);setAI(w,fx2.text,fx2.files);c.msgs.push({role:"ai",text:fx2.text,files:fx2.files});c.history.push({role:"user",parts:[{text:saved}]},{role:"model",parts:[{text:pa}]});save();busy(false);return pa}
    w.body.textContent=fe(e);c.msgs.push({role:"ai",text:w.body.textContent});save();
    busy(false);st.textContent="ত্রুটি হয়েছে";if(fatalErr(e))askKey();return null;
  }
}

/* ===== ছবি বানানো (v1.3): Gemini ছবির মডেল -> Pollinations, "Busy" নকল ছবি ধরা ===== */
var imgBusy=false;
function wantsEdit(t){return t.length<300&&/(এডিট|বদলাও|বদলে|পাল্টা|মুছে|সরাও|রিমুভ|ব্যাকগ্রাউন্ড|রঙ|কালার|ফিল্টার|যোগ করো|কার্টুন|\b(edit|remove|replace|change|add|background|colou?r|filter|enhance|erase|cartoon)\b)/i.test(t)}
function pickImg(d){
  var c=d.candidates&&d.candidates[0],ps=(c&&c.content&&c.content.parts)||[],tx="";
  for(var k=0;k<ps.length;k++){var x=ps[k].inlineData||ps[k].inline_data;if(x&&x.data)return"data:"+(x.mimeType||x.mime_type||"image/png")+";base64,"+x.data;if(ps[k].text)tx+=ps[k].text}
  var br=d.promptFeedback&&d.promptFeedback.blockReason,fr=c&&c.finishReason;
  if(br||/SAFETY|PROHIBITED|BLOCK|RECITATION/.test(fr||""))throw new Error("SAFETY "+(br||fr));
  throw new Error(tx?"মডেল ছবি দেয়নি, বলেছে: "+tx.slice(0,160):"ছবি আসেনি")}
function ie(e){var m=String(e&&e.message||e);
  if(fatalErr(e))return fe(e);
  if(/SAFETY|PROHIBITED/.test(m))return"নিরাপত্তা নীতির কারণে ছবিটা আটকে গেছে। অনুরোধটা একটু বদলে লিখে আবার চেষ্টা করো।";
  if(BILL.test(m))return"এই key-তে ছবির মডেল চালু নেই (ফ্রি key-তে ছবি বানানো/এডিট প্রায়ই বন্ধ থাকে)। aistudio.google.com এ প্রজেক্টে বিলিং চালু করলে কাজ করবে।";
  if(/\b429\b|quota|RESOURCE_EXHAUSTED/i.test(m))return"ছবির কোটা এখন শেষ, কিছুক্ষণ পর আবার চেষ্টা করো।";
  if(/\b404\b|not found|not supported for/i.test(m))return"এই ছবির মডেল তোমার key-তে নেই।";
  if(/abort/i.test(m))return"ছবি বানাতে অনেক সময় লাগছিল, থেমে গেছে।";
  if(/seg-load|seg-timeout/.test(m))return"ফোনে এডিট করার টুল লোড হয়নি। ইন্টারনেট চেক করে আবার চেষ্টা করো (প্রথমবার কয়েক MB নামে)।";
  return fe(e)}
function aspectFor(t){return/পোস্টার|ফোন|মোবাইল|ওয়ালপেপার|\b(poster|portrait|wallpaper|story|reel|vertical)\b/i.test(t)?"9:16":/ব্যানার|কভার|থাম্বনেইল|ইউটিউব|ল্যান্ডস্কেপ|\b(banner|cover|thumbnail|youtube|landscape|wide|header)\b/i.test(t)?"16:9":"1:1"}
function polSize(a){return a==="9:16"?[768,1344]:a==="16:9"?[1344,768]:[1024,1024]}
async function imagenGen(p,ar){var last;
  for(var i=0;i<IMAGEN.length&&i<3;i++){
    try{var ctl=new AbortController(),tm=setTimeout(function(){ctl.abort()},60000),r;
      try{r=await fetch(BASE+IMAGEN[i]+":predict?key="+encodeURIComponent(KEY),{method:"POST",signal:ctl.signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({instances:[{prompt:p}],parameters:{sampleCount:1,aspectRatio:ar||"1:1"}})})}finally{clearTimeout(tm)}
      var d=await r.json();if(d.error)throw new Error(d.error.message);
      var x=d.predictions&&d.predictions[0];if(x&&x.bytesBase64Encoded)return"data:"+(x.mimeType||"image/png")+";base64,"+x.bytesBase64Encoded;
      throw new Error("SAFETY ছবি আসেনি")}catch(e){last=e;if(fatalErr(e))throw e}}
  throw last||new Error("imagen")}

/* ===== ফোনেই ছবি এডিট (বিলিং ছাড়া): ব্যাকগ্রাউন্ড রঙ, পাসপোর্ট সাইজ, ফিল্টার, ঘোরানো ===== */
var BILL=/limit:\s*0|billing|free.?tier|paid|not available.*(plan|tier)|only available/i;
function imgBilling(e){return BILL.test(String(e&&e.message||e))}
function setNoImg(){try{localStorage.setItem("mioriq_noimg",String(Date.now()))}catch(e){}}
function clearNoImg(){try{localStorage.removeItem("mioriq_noimg")}catch(e){}}
function noImgRecent(){try{return Date.now()-parseInt(localStorage.getItem("mioriq_noimg")||"0")<216e5}catch(e){return false}}
var FILT=[[/সাদা.?কালো|grayscale|black.?(and|&)?.?white|\bb&w\b/i,"grayscale(1)"],[/সেপিয়া|sepia|পুরনো|vintage/i,"sepia(.9)"],[/উজ্জ্বল|brighten|brighter|\bbright\b/i,"brightness(1.25)"],[/অন্ধকার|darken|\bdim\b/i,"brightness(.75)"],[/কনট্রাস্ট|contrast/i,"contrast(1.3)"],[/স্যাচুরেশন|রঙিন|vivid|saturat/i,"saturate(1.5)"]];
var COLS=[[/নীল|blue/i,"#1b4fc4"],[/সাদা|white/i,"#ffffff"],[/লাল|red/i,"#d62828"],[/সবুজ|green/i,"#2e9e4f"],[/হলুদ|yellow/i,"#f4d03f"],[/ধূসর|ছাই|grey|gray/i,"#9aa0a6"],[/কালো|black/i,"#000000"],[/কমলা|orange/i,"#f28c28"],[/গোলাপি|pink/i,"#f2a0c0"],[/বেগুনি|purple/i,"#7b4bc4"]];
function parseLocal(t){
  var bgw=/ব্যাকগ্রাউন্ড|বেকগ্রাউন্ড|background|পেছন|পটভূমি/i.test(t),col=null;
  if(bgw)for(var i=0;i<COLS.length;i++)if(COLS[i][0].test(t)){col=COLS[i][1];break}
  var pp=/পাসপোর্ট|passport|স্ট্যাম্প|stamp/i.test(t),fl=bgw?[]:FILT.filter(function(x){return x[0].test(t)}).map(function(x){return x[1]});
  var rot=/ঘোরাও|rotate/i.test(t),flip=/উল্টাও|flip|mirror|আয়না/i.test(t);
  if(col||pp||fl.length||rot||flip)return{col:col,pp:pp,fl:fl.join(" "),rot:rot,flip:flip};return null}
function cvs(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c}
var segP=null;
function loadSeg(){if(segP)return segP;
  segP=new Promise(function(res,rej){var U="https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@0.1.1675465747/";
    function mk(){try{var s=new window.SelfieSegmentation({locateFile:function(f){return U+f}});s.setOptions({modelSelection:0});res(s)}catch(e){segP=null;rej(new Error("seg-load"))}}
    if(window.SelfieSegmentation)return mk();
    var sc=document.createElement("script");sc.src=U+"selfie_segmentation.js";sc.onload=mk;sc.onerror=function(){segP=null;rej(new Error("seg-load"))};document.head.appendChild(sc)});
  return segP}
async function segMask(im){var s=await loadSeg();
  return new Promise(function(res,rej){var to=setTimeout(function(){rej(new Error("seg-timeout"))},60000);
    s.onResults(function(r){clearTimeout(to);res(r.segmentationMask)});s.send({image:im}).catch(function(e){clearTimeout(to);rej(new Error("seg-load"))})})}
function normMask(mk,w,h){var c=cvs(w,h),x=c.getContext("2d");x.drawImage(mk,0,0,w,h);var d=x.getImageData(0,0,w,h),a=d.data,vary=false;
  for(var i=3;i<a.length;i+=64){if(a[i]<250){vary=true;break}}
  if(!vary){for(var j=0;j<a.length;j+=4)a[j+3]=a[j];x.putImageData(d,0,0)}return c}
function passportCrop(O,mk,w,h){
  var sw=Math.max(1,Math.round(w/4)),sh=Math.max(1,Math.round(h/4)),s=cvs(sw,sh),sx=s.getContext("2d");sx.drawImage(mk,0,0,sw,sh);var a=sx.getImageData(0,0,sw,sh).data;
  function row(y){var n=0,sum=0,mn=sw,mx=0;for(var x=0;x<sw;x++){if(a[(y*sw+x)*4+3]>128){n++;sum+=x;if(x<mn)mn=x;if(x>mx)mx=x}}return{n:n,c:n?sum/n:0,w:mx-mn}}
  var y0=0;for(var y=0;y<sh;y++){if(row(y).n>sw*0.04){y0=y;break}}
  var rs=row(Math.min(sh-1,Math.round(y0+(sh-y0)*0.3))),cx=(rs.n?rs.c:sw/2)*4,pw=(rs.w||sw*0.6)*4;
  var Wc=Math.min(w,pw*1.35),Hc=Wc*45/35,yt=Math.max(0,y0*4-Hc*0.1);
  if(yt+Hc>h){Hc=h-yt;Wc=Hc*35/45}
  var xt=Math.min(Math.max(0,cx-Wc/2),w-Wc),o=cvs(413,531);o.getContext("2d").drawImage(O,xt,yt,Wc,Hc,0,0,413,531);return o}
async function localEdit(t,f){
  var o=parseLocal(t),im=await ldImg("data:"+f.mime+";base64,"+f.data),w=im.naturalWidth,h=im.naturalHeight;
  if(o.col||o.pp){
    var mk=normMask(await segMask(im),w,h),P=cvs(w,h),px=P.getContext("2d");
    px.drawImage(im,0,0);px.globalCompositeOperation="destination-in";px.filter="blur(1px)";px.drawImage(mk,0,0);
    var O=cvs(w,h),ox=O.getContext("2d");
    if(o.col){ox.fillStyle=o.col;ox.fillRect(0,0,w,h);ox.drawImage(P,0,0)}else ox.drawImage(im,0,0);
    return(o.pp?passportCrop(O,mk,w,h):O).toDataURL("image/jpeg",.93)}
  var W=o.rot?h:w,H=o.rot?w:h,c=cvs(W,H),x=c.getContext("2d");
  x.filter=o.fl||"none";x.translate(W/2,H/2);if(o.rot)x.rotate(Math.PI/2);if(o.flip)x.scale(-1,1);x.drawImage(im,-w/2,-h/2);
  return c.toDataURL("image/jpeg",.93)}
async function imgCall(model,parts,ar){
  var cfgs=(ar?[{responseModalities:["TEXT","IMAGE"],imageConfig:{aspectRatio:ar}}]:[]).concat([{responseModalities:["TEXT","IMAGE"]}]),last;
  for(var i=0;i<cfgs.length;i++){
    var ctl=new AbortController(),tm=setTimeout(function(){ctl.abort()},90000),r;
    try{r=await fetch(BASE+model+":generateContent?key="+encodeURIComponent(KEY),{method:"POST",signal:ctl.signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({contents:[{role:"user",parts:parts}],generationConfig:cfgs[i]})})}finally{clearTimeout(tm)}
    var d=await r.json();
    if(d.error){last=new Error(d.error.message);if(r.status===400&&i<cfgs.length-1&&/imageConfig|aspect|unknown name|invalid json/i.test(d.error.message))continue;throw last}
    return d}
  throw last}
async function gemEdit(f,t){
  var ms=IMGM.slice(0,4),last;
  for(var i=0;i<ms.length;i++){
    try{
      var d=await imgCall(ms[i],[{inline_data:{mime_type:f.mime,data:f.data}},{text:"Edit this image exactly as requested. Keep everything else unchanged, keep the same subject, realistic anatomy and high quality, and return the edited image. Request: "+t}]);
      return pickImg(d)
    }catch(e){last=e;if(fatalErr(e))throw e}
  }
  throw last||new Error("edit")}
async function editImage(text,f){
  if(imgBusy){st.textContent="আগের ছবিটা তৈরি হচ্ছে, একটু অপেক্ষা করো";return}
  imgBusy=true;var c=cur();if(!c){newChat();c=cur()}
  if(c.msgs.length===0)chat.innerHTML="";
  if(c.title==="নতুন চ্যাট"){c.title="✏️ "+text.slice(0,28);save();renderList()}
  q.placeholder="MIORIQ-কে কিছু জিজ্ঞেস করো...";push("me","✏️ "+text,f.thumb?{img:f.thumb}:null);
  var box=bubble("ai","ছবি এডিট করছি, একটু অপেক্ষা করো...");
  try{
    var enote="",t0=Date.now(),tk=setInterval(function(){if(/ফোনেই/.test(box.body.textContent))return;box.body.textContent="ছবি এডিট করছি... "+Math.round((Date.now()-t0)/1000)+" সেকেন্ড"},1000),url;
    try{
      var lc=parseLocal(text);
      if(lc&&noImgRecent()){box.body.textContent="ছবি এডিট করছি (ফোনেই, ফ্রি)...";url=await localEdit(text,f);enote="✅ এডিট ফোনেই হয়েছে (ফ্রি, Gemini ছাড়া)।"}
      else{try{url=pack(await ldImg(await gemEdit(f,text)))}catch(ge){if(imgBilling(ge))setNoImg();if(!lc)throw ge;box.body.textContent="ফোনেই এডিট করছি (ফ্রি)...";url=await localEdit(text,f);enote="✅ এডিট ফোনেই হয়েছে (ফ্রি, Gemini ছাড়া)।"}}
    }finally{clearInterval(tk)}
    box.remove();c.msgs.push({role:"ai",text:"এডিট করা ছবি:",img:url,gen:text,edit:1,note:enote});save();
    if(c.id===db.cur){var d=bubble("ai","এডিট করা ছবি:",{img:url,note:enote});imgActs(d,{img:url,gen:text,edit:1})}
  }catch(e){box.body.textContent="😔 ছবি এডিট করা গেল না।\n"+ie(e)}
  imgBusy=false}

function wantsImage(t){
  if(t.length>220)return false;
  var obj=/(ছবি|চিত্র|ইমেজ|লোগো|ওয়ালপেপার|পোস্টার|\b(image|picture|photo|logo|wallpaper|poster|illustration|drawing)s?\b)/i;
  var verb=/(বানাও|বানিয়ে|আঁক|এঁকে|দাও|তৈরি|জেনারেট|চাই|\b(generate|create|make|draw|design|render|show me)\b)/i;
  var no=/(দেখে|সম্পর্কে|বর্ণনা|ব্যাখ্যা|উপায়|কমান|সাইজ|কীভাবে|কিভাবে|কোড|প্রম্পট|এডিট|পাঠাও|\b(describe|explain|how|code|prompt|edit|resize|compress|convert)\b)/i;
  return obj.test(t)&&verb.test(t)&&!no.test(t)}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}
function ldImg(src){return new Promise(function(res,rej){var im=new Image();im.onload=function(){res(im)};im.onerror=function(){rej(new Error("img"))};im.src=src})}
/* Pollinations ব্যস্ত থাকলে একটা ফিক্সড ক্রিম-রঙা প্লেসহোল্ডার পাঠায় (মৌমাছি+রোবট)। তার উপর-নিচের ব্যান্ড চিনে ধরা হয়। */
function isPH(im){try{
  var cv=document.createElement("canvas");cv.width=64;cv.height=64;var cx=cv.getContext("2d");cx.drawImage(im,0,0,64,64);
  var pts=[[.05,.03],[.5,.03],[.95,.03],[.1,.95],[.5,.92],[.9,.95],[.5,.97],[.97,.8]],n=0;
  pts.forEach(function(p){var d=cx.getImageData(Math.floor(p[0]*63),Math.floor(p[1]*63),1,1).data;
    if(Math.abs(d[0]-228)<=9&&Math.abs(d[1]-222)<=9&&Math.abs(d[2]-208)<=9)n++});
  return n>=7}catch(e){return false}}
function pack(im){var s=Math.min(1,1400/Math.max(im.naturalWidth,im.naturalHeight)),cv=document.createElement("canvas");
  cv.width=Math.round(im.naturalWidth*s);cv.height=Math.round(im.naturalHeight*s);var cx=cv.getContext("2d");
  cx.fillStyle="#fff";cx.fillRect(0,0,cv.width,cv.height);cx.drawImage(im,0,0,cv.width,cv.height);return cv.toDataURL("image/jpeg",.9)}
async function gemImage(p,ar){
  var ms=IMGM.slice(0,4),last;
  for(var i=0;i<ms.length;i++){
    try{
      var d=await imgCall(ms[i],[{text:"Generate one high-resolution, sharp, professionally composed image with correct anatomy and exact object counts: "+p}],ar);
      return pickImg(d)
    }catch(e){last=e;if(fatalErr(e))throw e}
  }
  throw last||new Error("gemini image")}
async function polImage(p,say,ar){var dm=polSize(ar);
  var ms=["flux","flux","flux"],net=0;
  for(var i=0;i<ms.length;i++){
    say("ফ্রি সার্ভিসে চেষ্টা করছি ("+(i+1)+"/"+ms.length+")...");
    var url="https://image.pollinations.ai/prompt/"+encodeURIComponent(p)+"?width="+dm[0]+"&height="+dm[1]+"&nologo=true&enhance=true&model="+ms[i]+"&seed="+Math.floor(Math.random()*1e6);
    try{
      var ctl=new AbortController(),tm=setTimeout(function(){ctl.abort()},45000),r;
      try{r=await fetch(url,{signal:ctl.signal})}finally{clearTimeout(tm)}
      var b=await r.blob();
      if(!r.ok||b.type.indexOf("image/")!==0)throw new Error("bad");
      var u=URL.createObjectURL(b),im=await ldImg(u);
      if(!isPH(im)){var o=pack(im);URL.revokeObjectURL(u);return o}
      URL.revokeObjectURL(u)
    }catch(e){if(e&&e.name!=="AbortError"&&/fetch|network/i.test(String(e.message)))net++}
    if(i<ms.length-1)await sleep(2500*(i+1));
  }
  if(net===ms.length){try{var d0="https://image.pollinations.ai/prompt/"+encodeURIComponent(p)+"?width="+dm[0]+"&height="+dm[1]+"&nologo=true&enhance=true&seed="+Math.floor(Math.random()*1e6);await ldImg(d0);return d0}catch(e){}}
  throw new Error("busy")}
function saveImg(u){var n="mioriq-"+Date.now()+".jpg";
  if(N){st.textContent="সেভ হচ্ছে...";N.saveImage(n,"image/jpeg",u.split(",")[1])}
  else{var a=document.createElement("a");a.href=u;a.download=n;a.click()}}
function imgActs(d,m){var r=document.createElement("div");r.className="acts";
  if(m.img&&m.img.slice(0,5)==="data:"){var s=document.createElement("button");s.textContent="💾 সেভ";s.onclick=function(){saveImg(m.img)};r.appendChild(s);
    var e=document.createElement("button");e.textContent="✏️ এডিট করো";e.onclick=function(){pending={kind:"image",mime:"image/jpeg",data:m.img.split(",")[1],thumb:null,name:"ছবি",edit:true};st.textContent="✏️ কী বদলাতে চাও লিখে Send চাপো";q.placeholder="যেমন: ব্যাকগ্রাউন্ড বদলে সমুদ্র করো";q.focus()};r.appendChild(e)}
  if(!m.edit){var g=document.createElement("button");g.textContent="🔄 আবার বানাও";g.onclick=function(){image(m.gen)};r.appendChild(g)}
  d.appendChild(r)}
async function image(ov){
  var text=(typeof ov==="string"?ov:q.value).trim();
  if(!text){st.textContent="নিচের ঘরে কী ছবি চাও তা লেখো, তারপর 🎨 চাপো";return}
  if(pending&&pending.kind==="image"){var ef2=pending;pending=null;if(typeof ov!=="string")q.value="";return editImage(text,ef2)}
  if(imgBusy){st.textContent="আগের ছবিটা তৈরি হচ্ছে, একটু অপেক্ষা করো";return}
  imgBusy=true;if(typeof ov!=="string")q.value="";
  var c=cur();if(!c){newChat();c=cur()}
  if(c.msgs.length===0)chat.innerHTML="";
  if(c.title==="নতুন চ্যাট"){c.title="🎨 "+text.slice(0,28);save();renderList()}
  push("me","🎨 "+text);
  var box=bubble("ai","ছবি তৈরি হচ্ছে, একটু অপেক্ষা করো...");
  var say=function(t){box.body.textContent=t},p=text,url=null,why="";
  try{
    if(KEY){try{p=(await answer([{role:"user",parts:[{text:text}]}],"You write prompts for a text-to-image model. Turn the user's request into ONE detailed English prompt under 110 words. Keep the exact subject and exact counts (for example exactly one animal with one head, four legs and one tail; two hands with five fingers). Add: photorealistic unless another style is requested, natural proportions and correct anatomy, realistic lighting, camera and lens details, sharp focus, rich textures, high resolution. No text or letters in the image. No extra subjects. Output only the prompt.",false)).trim().replace(/^["']|["']$/g,"")||text}catch(e){p=text}}
    var note="",ar=aspectFor(text),t0=Date.now(),tk=setInterval(function(){say("ছবি বানাচ্ছি... "+Math.round((Date.now()-t0)/1000)+" সেকেন্ড")},1000);
    try{
      var ge1=null;
      if(KEY&&!noImgRecent()){say("ছবি বানাচ্ছি...");
        try{url=pack(await ldImg(await gemImage(p,ar)))}catch(e){ge1=e;why=ie(e);url=null;if(fatalErr(e))throw e;if(imgBilling(e))setNoImg()}
        if(!url&&!(ge1&&imgBilling(ge1))){try{say("অন্য মডেলে চেষ্টা করছি...");url=pack(await ldImg(await imagenGen(p,ar)))}catch(e2){url=null;if(!why)why=ie(e2)}}}
      if(!url){url=await polImage(p,say,ar);if(!why&&noImgRecent())why="এই key-তে ছবির মডেল বন্ধ (🩺 পরীক্ষা করলে নতুন করে দেখা হবে)";note="ℹ️ এই ছবি ফ্রি সার্ভিস (Pollinations) থেকে এসেছে, তাই মান কম হতে পারে।"+(why?" Gemini ছবির মডেল কাজ করেনি: "+why:"")}
    }finally{clearInterval(tk)}
    box.remove();
    c.msgs.push({role:"ai",text:"ছবি তৈরি হয়েছে:",img:url,gen:text,note:note});
    if(!c.history)c.history=[];c.history.push({role:"user",parts:[{text:"ছবি বানাও: "+text}]},{role:"model",parts:[{text:"[আমি ইউজারের জন্য একটা ছবি বানিয়ে দেখিয়েছি। ছবির বিবরণ: "+p+"]"}]});if(c.history.length>60)c.history=c.history.slice(-60);save();
    if(c.id===db.cur){var d=bubble("ai","ছবি তৈরি হয়েছে:",{img:url,note:note});imgActs(d,{img:url,gen:text})}
  }catch(e){
    box.body.textContent="😔 ছবি বানানো গেল না।\n"+(KEY&&why?"• Gemini ছবির মডেল: "+why+"\n":"")+"• ফ্রি ছবির সার্ভিস (Pollinations) এখন ব্যস্ত বা বন্ধ।\nকিছুক্ষণ পর আবার চেষ্টা করো।";
    var r=document.createElement("div");r.className="acts";var b=document.createElement("button");b.textContent="🔄 আবার চেষ্টা করো";b.onclick=function(){box.remove();image(text)};r.appendChild(b);box.appendChild(r)
  }
  imgBusy=false}

/* ===== v1.1: খবর, ভয়েস, পড়ে শোনানো ===== */
var N=window.Native||null,MQ=window.MQ={},speaking=false,curBtn=null,fcb={},fid=0,webRec=null;
var VM={on:false,lang:"bn-BD",state:"idle",silent:0};
try{VM.lang=localStorage.getItem("mioriq_vlang")||"bn-BD"}catch(e){}
function loadVoices(){
  var sel=$("vvoice"); if(!sel||!N||!N.voices)return;
  try{
    var arr=JSON.parse(N.voices()||"[]"), old="";
    try{old=localStorage.getItem("mioriq_voice")||""}catch(e){}
    sel.innerHTML='<option value="">ডিফল্ট কণ্ঠ</option>';
    arr.forEach(function(v){var o=document.createElement("option");o.value=v.name;o.textContent=v.label;sel.appendChild(o)});
    sel.value=old;
  }catch(e){}
}
var VOICE=" This is a live spoken voice conversation: reply in 1-3 short natural spoken sentences, with no markdown, lists, emojis or URLs.";
var NEWSRX=/খবর|সংবাদ|শিরোনাম|সর্বশেষ|স্কোর|\b(news|latest|breaking|score)\b/i;
var ERR={perm:"মাইক্রোফোনের অনুমতি দাও",network:"ইন্টারনেট ছাড়া Voice চলবে না",unavailable:"এই ফোনে Google ভয়েস সার্ভিস নেই",nomatch:"কিছু শুনতে পাইনি, আবার বলো",error:"Voice কাজ করেনি, আবার চেষ্টা করো",cancel:"Voice বন্ধ করা হয়েছে"};
function tp(s){return"https://news.google.com/rss/headlines/section/topic/"+s+"?hl=bn&gl=BD&ceid=BD:bn"}
function rssq(t){return"https://news.google.com/rss/search?q="+encodeURIComponent(t+" when:2d")+"&hl=bn&gl=BD&ceid=BD:bn"}
var NEWS={today:["📰 আজকের খবর","https://news.google.com/rss?hl=bn&gl=BD&ceid=BD:bn"],bd:["🇧🇩 দেশের খবর",rssq("বাংলাদেশ")],world:["🌍 বিশ্বের খবর",tp("WORLD")],sports:["⚽ খেলার খবর",tp("SPORTS")],biz:["💼 ব্যবসার খবর",tp("BUSINESS")],tech:["💻 প্রযুক্তির খবর",tp("TECHNOLOGY")]};

function nowStr(){try{return new Date().toLocaleString("bn-BD",{dateStyle:"full",timeStyle:"short"})}catch(e){return new Date().toString()}}
function nowLine(){return " Current date and time on the user's device: "+new Date().toString()+". Treat this as 'today'."}
function busy(b){send.disabled=b&&!GEN;if(!b){send.textContent="Send ➤";GEN=false}st.textContent=b?"উত্তর তৈরি হচ্ছে...":"MIORIQ প্রস্তুত"}
function setAI(w,t,fl){w.body.innerHTML=md(t);if(fl&&fl.length)fileCards(w,fl);acts(w,t,fullText(t,fl));chat.scrollTop=chat.scrollHeight}

/* --- live news (Google News RSS, fetched natively) --- */
function nget(url,ms){return new Promise(function(res,rej){
  if(N){var id="f"+(++fid);fcb[id]=[res,rej];N.fetch(id,url);setTimeout(function(){if(fcb[id]){delete fcb[id];rej(new Error("timeout"))}},ms||12000)}
  else fetch(url).then(function(r){return r.text()}).then(res,rej)})}
MQ.onFetch=function(id,ok,body){var c=fcb[id];if(!c)return;delete fcb[id];if(ok)c[0](body);else c[1](new Error(body))};
function parseRss(xml,max){var d=new DOMParser().parseFromString(xml,"text/xml"),it=d.querySelectorAll("item"),o=[];
  for(var i=0;i<it.length&&o.length<max;i++){var g=function(n){var e=it[i].querySelector(n);return e?e.textContent:""};
    var t=g("title"),s=g("source");if(s&&t.slice(-s.length-3)===" - "+s)t=t.slice(0,-s.length-3);
    o.push({t:t,s:s,l:g("link"),d:g("pubDate")})}
  return o}
function ago(s){var m=Math.round((Date.now()-new Date(s))/60000);if(isNaN(m))return"";
  try{var f=new Intl.RelativeTimeFormat("bn");return m<60?f.format(-Math.max(m,1),"minute"):m<1440?f.format(-Math.round(m/60),"hour"):f.format(-Math.round(m/1440),"day")}catch(e){return""}}
function newsList(d,items){var w=document.createElement("div");w.className="nl";
  items.forEach(function(x){var a=document.createElement("a");a.href=x.l;a.target="_blank";a.rel="noopener";a.textContent=x.t;
    var s=document.createElement("small");s.textContent=[x.s,ago(x.d)].filter(Boolean).join(" · ");a.appendChild(s);w.appendChild(a)});
  d.appendChild(w)}
async function headlines(t){try{var it=parseRss(await nget(rssq(t.slice(0,80)),2500),8);if(!it.length)return"";
  return"\n\n[লাইভ শিরোনাম, Google News থেকে এইমাত্র আনা, "+nowStr()+"]\n"+it.map(function(x,i){return(i+1)+". "+x.t+(x.s?" ("+x.s+")":"")}).join("\n")+"\n(প্রাসঙ্গিক হলে এগুলো ব্যবহার করো।)"}catch(e){return""}}
async function news(k){
  var n=NEWS[k],c=cur();if(!c){newChat();c=cur()}
  if(!c.msgs.length)chat.innerHTML="";
  if(c.title==="নতুন চ্যাট"){c.title=n[0];save();renderList()}
  push("me",n[0]);var w=bubble("ai","সর্বশেষ খবর আনছি...");busy(true);
  var items;
  try{items=parseRss(await nget(n[1],12000),10);if(!items.length)throw 0}
  catch(e){w.body.textContent="খবর আনা যায়নি। ইন্টারনেট চেক করে আবার চেষ্টা করো।";busy(false);st.textContent="ত্রুটি হয়েছে";return}
  var list=items.map(function(x,i){return(i+1)+". "+x.t+(x.s?" ("+x.s+")":"")}).join("\n"),sum="";
  if(KEY){try{sum=await answer([{role:"user",parts:[{text:"এখন: "+nowStr()+"\nনিচে এই মুহূর্তের লাইভ শিরোনাম। শুধু এগুলোর ভিত্তিতে বাংলায় ৫-৬ লাইনের সহজ সারাংশ দাও, তারপর সবচেয়ে গুরুত্বপূর্ণ ৩টি খবর নম্বর দিয়ে এক লাইনে লেখো। শিরোনামে নেই এমন তথ্য বানিও না।\n\n"+list}]}],SYSTEM+persona()+nowLine(),false)}catch(e){}}
  var text=sum||n[0]+" ("+nowStr()+"):\n"+items.map(function(x){return"• "+x.t}).join("\n");
  w.body.innerHTML=md(text);newsList(w,items);acts(w,text);
  c.msgs.push({role:"ai",text:text,news:items});
  if(!c.history)c.history=[];c.history.push({role:"user",parts:[{text:n[0]+": শিরোনাম থেকে সারাংশ চাই।\n"+list}]},{role:"model",parts:[{text:sum||text}]});if(c.history.length>60)c.history=c.history.slice(-60);
  save();last=text;busy(false);chat.scrollTop=chat.scrollHeight;
}

/* --- message actions --- */
function copy(t){if(N)N.copy(t);else try{navigator.clipboard.writeText(t)}catch(e){}}
function acts(d,text,full){var r=document.createElement("div");r.className="acts";
  var s=document.createElement("button");s.textContent="🔊 পড়ো";s.onclick=function(){toggleSay(text,s)};
  var k=document.createElement("button");k.textContent="📋 কপি";k.onclick=function(){copy(full||text);k.textContent="✅ কপি হয়েছে";setTimeout(function(){k.textContent="📋 কপি"},1500)};
  var sh=document.createElement("button");sh.textContent="📤 শেয়ার";sh.onclick=function(){share(full||text)};
  var rg=document.createElement("button");rg.textContent="🔄 আবার";
  rg.onclick=function(){var c=cur();if(!c)return;for(var i=c.msgs.length-1;i>=0;i--){if(c.msgs[i].role==="me"){ask(c.msgs[i].text.split("\n📎")[0]);return}}};
  r.appendChild(s);r.appendChild(k);r.appendChild(sh);r.appendChild(rg);d.appendChild(r)}

/* --- read aloud --- */
function plain(t){return t.replace(/```[\s\S]*?```/g," ").replace(/https?:\/\/\S+/g,"").replace(/[*_`#>•]/g,"").replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\uFE0F]/gu,"").replace(/\s+/g," ").trim()}
function say(t){var p=plain(t);if(!p){MQ.onTts("done");return}stopSay();speaking=true;
  var l=/[\u0980-\u09FF]/.test(p)?"bn-BD":"en-US";
  if(N){var vv=$("vvoice")&&$("vvoice").value;if(vv&&N.setVoice)N.setVoice(vv);N.speak(p,l);}
  else if(window.speechSynthesis){var u=new SpeechSynthesisUtterance(p);u.lang=l;u.onend=function(){MQ.onTts("done")};speechSynthesis.speak(u)}
  else MQ.onTts("error")}
function stopSay(){speaking=false;if(N)N.stopSpeak();else if(window.speechSynthesis)speechSynthesis.cancel()}
function resetBtn(){if(curBtn){curBtn.textContent="🔊 পড়ো";curBtn=null}$("bSpeak").textContent="🔊 পড়ে শোনাও"}
function toggleSay(t,btn){if(speaking&&curBtn===btn){stopSay();resetBtn();return}
  stopSay();resetBtn();curBtn=btn;if(btn)btn.textContent="⏹ থামাও";$("bSpeak").textContent="⏹ থামাও";say(t)}
MQ.onTts=function(t){speaking=false;resetBtn();
  if(t==="novoice"){st.textContent="এই ভাষার ভয়েস ফোনে নেই";if(VM.on)vclose();if(N&&confirm("এই ভাষার ভয়েস ফোনে ইনস্টল নেই। এখন ইনস্টল করবে?"))N.installVoice();return}
  if(VM.on&&(t==="done"||t==="error")&&VM.state==="speak")vlisten()};

/* --- speech recognition --- */
function listen(lang){
  if(N){N.listen(lang);return}
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){MQ.onStt("error","unavailable");return}
  var r=new SR();r.lang=lang;r.interimResults=true;
  r.onresult=function(e){var x=e.results[e.results.length-1];MQ.onStt(x.isFinal?"final":"partial",x[0].transcript)};
  r.onerror=function(e){MQ.onStt("error",e.error==="not-allowed"?"perm":e.error==="no-speech"?"nomatch":"error")};
  webRec=r;try{r.start()}catch(e){}}
function stopListen(){if(N)N.stopListen();else if(webRec){try{webRec.abort()}catch(e){}webRec=null}}
MQ.onStt=function(t,x){
  if(VM.on){
    if(t==="partial"){$("vtxt").textContent=x}
    else if(t==="final"){if(x.trim())vask(x);else MQ.onStt("error","nomatch")}
    else if(t==="error"){
      if(x==="nomatch"){if(++VM.silent>=5){vclose();st.textContent="অনেকক্ষণ কিছু শোনা যায়নি, লাইভ কথা বন্ধ হলো"}else vlisten()}
      else{vclose();st.textContent=ERR[x]||ERR.error}}
  }else{
    if(t==="partial"){q.value=x;st.textContent="শুনছি..."}
    else if(t==="final"){st.textContent="MIORIQ প্রস্তুত";if(x.trim()){q.value=x;ask()}}
    else if(t==="error")st.textContent=ERR[x]||ERR.error}};

/* --- Lite Voice: one question at a time, Gemini text reply + Android speech --- */
/* ===== লাইভ ভয়েস (ChatGPT-র মতো): Gemini Live WebSocket + ফোনের মাইক/স্পিকার স্ট্রিম ===== */
var LV={ws:null,ok:false,on:false,tools:true,tin:"",tout:""};
var LIVEP=" This is a live spoken phone-call style conversation. Speak naturally, warmly and briefly like a friendly person. Reply in the language the user speaks (Bangla or English). Use Google Search for news and other current facts.";
function liveStart(){
  vset("think","কানেক্ট হচ্ছে...");$("vtxt").textContent="";
  LV.ok=false;LV.on=true;LV.tin="";LV.tout="";
  var ws=new WebSocket("wss://calm-poetry-a212.mnyeasin2004.workers.dev/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key="+encodeURIComponent(KEY)+"&t="+APPT);
  LV.ws=ws;
  ws.onopen=function(){
    var s={model:"models/gemini-live-1",generationConfig:{responseModalities:["AUDIO"]},systemInstruction:{parts:[{text:SYSTEM+persona()+nowLine()+LIVEP}]},inputAudioTranscription:{},outputAudioTranscription:{}};
    if(LV.tools)s.tools=[{googleSearch:{}}];
    ws.send(JSON.stringify({setup:s}));
  };
  ws.onmessage=function(ev){if(typeof ev.data==="string")liveMsg(ev.data);else ev.data.text().then(liveMsg)};
  ws.onerror=function(){};
  ws.onclose=function(ev){if(LV.ws!==ws)return;if(!LV.ok)liveFail(ev&&ev.reason);else if(LV.on){liveStop();if(VM.on){vclose();st.textContent="লাইভ সংযোগ বন্ধ হয়েছে"}}};
}
function liveMsg(t){
  var m;try{m=JSON.parse(t)}catch(e){return}
  if(m.setupComplete){LV.ok=true;N.micStart();vset("listen","শুনছি... কথা বলো");return}
  var sc=m.serverContent;if(!sc)return;
  if(sc.interrupted){N.flush();vset("listen","শুনছি... কথা বলো")}
  if(sc.inputTranscription&&sc.inputTranscription.text){LV.tin+=sc.inputTranscription.text;$("vtxt").textContent=LV.tin}
  if(sc.outputTranscription&&sc.outputTranscription.text){LV.tout+=sc.outputTranscription.text;$("vtxt").textContent=LV.tout}
  if(sc.modelTurn&&sc.modelTurn.parts)sc.modelTurn.parts.forEach(function(p){if(p.inlineData&&p.inlineData.data){if(VM.state!=="speak")vset("speak","উত্তর দিচ্ছি... (মাঝখানে বললে থেমে যাবে)");N.play(p.inlineData.data)}});
  if(sc.turnComplete){
    try{if(LV.tin.trim())push("me",LV.tin.trim());if(LV.tout.trim())push("ai",LV.tout.trim());last=LV.tout}catch(e){}
    LV.tin="";LV.tout="";vset("listen","শুনছি... কথা বলো");
  }
}
function liveStop(){LV.on=false;LV.ok=false;try{if(LV.ws)LV.ws.close()}catch(e){}LV.ws=null;if(N&&N.micStop)N.micStop()}
function liveFail(reason){
  var was=LV.ws;LV.ws=null;try{was&&was.close()}catch(e){}
  if(LV.tools&&LV.on){LV.tools=false;liveStart();return}
  LV.on=false;LV.tools=true;
  if(!VM.on)return;
  st.textContent="লাইভ চালু হয়নি"+(reason?" ("+String(reason).slice(0,80)+")":"")+", সাধারণ ভয়েসে চলছে";
  vlisten();
}
MQ.onMic=function(b){var w=LV.ws;if(LV.ok&&w&&w.readyState===1)w.send('{"realtimeInput":{"audio":{"data":"'+b+'","mimeType":"audio/pcm;rate=16000"}}}')};
MQ.onMicErr=function(c){liveStop();if(VM.on){vclose();st.textContent=c==="perm"?"মাইক্রোফোনের অনুমতি দাও":"মাইক চালু করা যায়নি"}};

function vset(s,t){VM.state=s;$("vstat").textContent=t;$("vo").setAttribute("data-s",s)}
function vopen(){
  VM.on=true;VM.silent=0;$("vo").classList.add("on");
  $("vtxt").textContent="লাইভ কথা চালু। বলো, উত্তর শোনো, আবার বলো। উত্তরের মাঝে মাইকে চাপলে থেমে তুমি বলতে পারবে। থামাতে ✕ চাপো।";
  $("vlang").textContent=VM.lang==="bn-BD"?"🌐 বাংলা":"🌐 English";
  if(N)N.keepAwake(true);
  if(!KEY){vset("err","আগে Gemini API key যোগ করতে হবে");askKey();return;}
  if(N&&N.micStart){LV.tools=true;liveStart();return}
  vlisten();
}
function vclose(){liveStop();VM.on=false;VM.state="idle";$("vo").classList.remove("on");stopSay();stopListen();resetBtn();if(N)N.keepAwake(false)}
function vlisten(){if(!VM.on)return;stopSay();vset("listen",VM.lang==="bn-BD"?"শুনছি... বাংলায় প্রশ্ন বলো":"Listening... ask a question");$("vtxt").textContent="";listen(VM.lang)}
async function vask(text){
  if(!VM.on||!text)return;
  stopListen();vset("think","তোমার প্রশ্ন বুঝছি, উত্তর তৈরি করছি...");$("vtxt").textContent=text;
  try{
    var reply=await ask(text,true);
    if(!VM.on)return;
    if(reply&&reply.trim()){
      vset("speak","উত্তর দিচ্ছি...");$("vtxt").textContent=reply;
      say(reply);
    }else{
      vset("err","উত্তর পাওয়া যায়নি। আবার বলো।");setTimeout(function(){if(VM.on)vlisten()},1200);
    }
  }catch(e){if(VM.on){vset("err","সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করো।");setTimeout(function(){if(VM.on)vlisten()},1800)}}
}

MQ.back=function(){
  if($("pv").classList.contains("on")){$("pv").classList.remove("on");$("pvf").srcdoc="";return true}
  if(VM.on){vclose();return true}
  if(drawer.classList.contains("on")){drawer.classList.remove("on");return true}
  if($("ubox").classList.contains("on")){if(!(upd&&upd.force))$("ubox").classList.remove("on");return true}
  if($("keybox").classList.contains("on")){$("keybox").classList.remove("on");return true}
  return false};
MQ.onPause=function(){if(VM.on)vclose();speaking=false;resetBtn()};

$("bVoice").onclick=function(){vopen();loadVoices();setTimeout(loadVoices,900)};
$("vvoice").onchange=function(){var v=this.value;if(N&&N.setVoice)N.setVoice(v);try{localStorage.setItem("mioriq_voice",v)}catch(e){}};
$("bSpeak").onclick=function(){if(!last){st.textContent="আগে একটা উত্তর নিতে হবে";return}toggleSay(last,null)};
$("mic").onclick=function(){if(VM.on)return;st.textContent="শুনছি... বলো";listen(VM.lang)};
$("vstop").onclick=vclose;
$("orb").onclick=function(){if(!VM.on)return;if(LV.on){N.flush();return}if(VM.state==="speak"||VM.state==="think"||VM.state==="err"){stopSay();vlisten()}};
$("vlang").onclick=function(){VM.lang=VM.lang==="bn-BD"?"en-US":"bn-BD";try{localStorage.setItem("mioriq_vlang",VM.lang)}catch(e){}
  $("vlang").textContent=VM.lang==="bn-BD"?"🌐 বাংলা":"🌐 English";if(VM.state==="listen")vlisten()};
Array.prototype.forEach.call(document.querySelectorAll("[data-n]"),function(b){b.onclick=function(){news(b.getAttribute("data-n"))}});
window.addEventListener("offline",function(){st.textContent="ইন্টারনেট নেই"});
window.addEventListener("online",function(){st.textContent="MIORIQ প্রস্তুত"});

var FS=15;try{FS=parseInt(localStorage.getItem("mioriq_fs"))||15}catch(e){}
function applyFs(){document.documentElement.style.setProperty("--fs",FS+"px");$("fsv").textContent=FS+"px";try{localStorage.setItem("mioriq_fs",FS)}catch(e){}}
applyFs();
$("setb").onclick=function(){drawer.classList.remove("on");$("setbox").classList.add("on")};
$("setx").onclick=function(){$("setbox").classList.remove("on")};
$("imgdiag").onclick=async function(){
  $("setbox").classList.remove("on");if(!KEY){askKey();return}
  var c=cur();if(!c){newChat();c=cur()}if(!c.msgs.length)chat.innerHTML="";
  var w=bubble("ai","🩺 পরীক্ষা চলছে, ১-২ মিনিট লাগতে পারে..."),out=[];function show(){w.body.textContent=out.join("\n");chat.scrollTop=chat.scrollHeight}
  try{localStorage.removeItem("mioriq_models")}catch(e){}await discover();
  var t0=Date.now();try{await answer([{role:"user",parts:[{text:"hi"}]}],null,false);out.push("✅ লেখার মডেল ঠিক আছে: "+MODELS[0]+" ("+((Date.now()-t0)/1000).toFixed(1)+" সেকেন্ড)")}catch(e){out.push("❌ লেখার মডেল: "+fe(e))}show();
  var okc=0,why="";
  for(var i=0;i<Math.min(IMGM.length,3);i++){t0=Date.now();
    try{pickImg(await imgCall(IMGM[i],[{text:"A red apple on a wooden table"}],"1:1"));okc++;out.push("✅ "+IMGM[i]+" ছবি বানাতে পারে ("+((Date.now()-t0)/1000).toFixed(1)+" সেকেন্ড)")}
    catch(e){if(!why)why=ie(e);out.push("❌ "+IMGM[i]+": "+ie(e))}show()}
  try{t0=Date.now();await imagenGen("A red apple on a wooden table","1:1");okc++;out.push("✅ Imagen চলছে ("+((Date.now()-t0)/1000).toFixed(1)+" সেকেন্ড)")}catch(e){out.push("❌ Imagen: "+ie(e))}
  if(okc)clearNoImg();else setNoImg();out.push("");out.push(okc?"✅ ছবি বানানো চলবে। এডিটও Gemini ছবির মডেল দিয়ে হয়।":"❌ কোনো ছবির মডেল চলছে না, তাই ফ্রি সার্ভিসের কম মানের ছবি আসছে এবং এডিট হবে না।\n"+(why||""));
  show()};
$("fsm").onclick=function(){FS=Math.max(12,FS-1);applyFs()};
$("fsp").onclick=function(){FS=Math.min(22,FS+1);applyFs()};
$("lsearch").oninput=renderList;

var LIMS=[50,100,150,300,1000];
$("limb").textContent="সীমা: "+LIM;useUpd();
$("limb").onclick=function(){var k=LIMS.indexOf(LIM);LIM=LIMS[(k+1)%LIMS.length];localStorage.setItem("mioriq_lim",LIM);this.textContent="সীমা: "+LIM;useUpd()};
$("bkb").onclick=function(){
  var d=new Date().toLocaleDateString("en-CA"),t=JSON.stringify({app:"MIORIQ",v:1,date:d,db:db});
  if(N&&N.saveText)N.saveText("mioriq-backup-"+d+".json","application/json",t);else share(t);
  st.textContent="💾 ব্যাকআপ তৈরি হয়েছে ("+db.chats.length+"টা চ্যাট)"};
$("rsb").onclick=function(){$("rsfile").click()};
$("rsfile").onchange=function(){
  var f=this.files[0];this.value="";if(!f)return;var r=new FileReader();
  r.onload=function(){try{
    var o=JSON.parse(r.result),inc=(o&&o.db&&o.db.chats)||null;if(!inc)throw 0;
    var have={};db.chats.forEach(function(c){have[c.id]=1});var add=0;
    inc.forEach(function(c){if(c&&c.id&&c.msgs&&!have[c.id]){db.chats.push(c);add++}});
    db.chats.sort(function(a,b){return String(b.id).localeCompare(String(a.id))});
    if(!db.cur&&db.chats.length)db.cur=db.chats[0].id;
    save();render();$("setbox").classList.remove("on");st.textContent="♻ "+add+"টা চ্যাট ফেরানো হয়েছে"
  }catch(e){st.textContent="এটা MIORIQ এর ব্যাকআপ ফাইল না"}};
  r.readAsText(f)};
$("errb").onclick=function(){share(ERRS.length?"MIORIQ ত্রুটির লগ:\n"+ERRS.join("\n"):"কোনো ত্রুটি নেই ✅")};

$("expb").onclick=function(){var c=cur();if(!c||!c.msgs.length){st.textContent="এক্সপোর্ট করার মতো চ্যাট নেই";$("setbox").classList.remove("on");return}
  var t=c.title+"\n\n"+c.msgs.map(function(m){return(m.role==="me"?"আমি":"MIORIQ")+": "+m.text}).join("\n\n");
  $("setbox").classList.remove("on");share(t)};
$("delall").onclick=function(){if(!confirm("সব চ্যাট মুছে ফেলবে? এটা আর ফেরানো যাবে না।"))return;
  db.chats=[];db.cur=null;$("setbox").classList.remove("on");newChat()};
MQ.onPhoto=function(b){var im=new Image();im.onload=function(){var s=Math.min(1,240/Math.max(im.width,im.height)),cv=document.createElement("canvas");cv.width=Math.round(im.width*s);cv.height=Math.round(im.height*s);cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height);pending={kind:"image",mime:"image/jpeg",data:b,thumb:cv.toDataURL("image/jpeg",.6),name:"ক্যামেরার ছবি"};st.textContent="📷 ছবি যুক্ত হয়েছে, এবার প্রশ্ন বা এডিটের নির্দেশ লেখো"};im.src="data:image/jpeg;base64,"+b};
MQ.onPhotoErr=function(){st.textContent="ক্যামেরা চালু করা যায়নি"};
$("bCam").onclick=function(){$("nsheet").classList.remove("on");if(N&&N.camera)N.camera();else $("file").click()};
var TH="dark";try{TH=localStorage.getItem("mioriq_theme")||"dark"}catch(e){}
function applyTheme(){document.documentElement.setAttribute("data-theme",TH);try{localStorage.setItem("mioriq_theme",TH)}catch(e){}}
applyTheme();
$("themeb").onclick=function(){TH=TH==="dark"?"light":"dark";applyTheme()};
var ED={im:null,rot:0,fl:false,cr:"0",b:100,c:100,s:100,bl:0,gs:0,se:0,hr:0};
var EDP={auto:{b:105,c:112,s:118},warm:{b:103,c:104,s:110,se:20,hr:-8},cool:{b:100,c:106,s:105,hr:12},vint:{b:102,c:104,s:85,se:45},bw:{c:112,gs:100},vivid:{b:102,c:112,s:150}};
var EDA={bg:"Remove the background cleanly and place the subject on a pure white studio background with natural soft edges.",portrait:"Retouch as a professional portrait: natural skin smoothing, balanced studio lighting, sharp eyes, clean colour grading. Keep the person's identity and face unchanged.",hd:"Enhance to HD quality: sharpen fine details, reduce noise, correct exposure and colours. Do not change the content.",product:"Make it a professional product photo: clean neutral background, soft natural shadow, studio lighting, crisp details.",cartoon:"Convert into a clean, high quality cartoon illustration while keeping the same composition."};
function edReset(){ED.rot=0;ED.fl=false;ED.cr="0";ED.b=100;ED.c=100;ED.s=100;ED.bl=0;ED.gs=0;ED.se=0;ED.hr=0;edSync()}
function edSync(){Array.prototype.forEach.call(document.querySelectorAll("#edbox input[type=range]"),function(i){i.value=ED[i.getAttribute("data-k")]})}
function edDraw(max){
  var im=ED.im;if(!im)return null;
  var sc=Math.min(1,max/Math.max(im.width,im.height)),w=Math.round(im.width*sc),h=Math.round(im.height*sc);
  var sw=ED.rot%180?h:w,sh=ED.rot%180?w:h,cw=sw,ch=sh;
  if(ED.cr!=="0"){var r=ED.cr.split(":"),ar=r[0]/r[1];if(sw/sh>ar)cw=Math.round(sh*ar);else ch=Math.round(sw/ar)}
  var cv=document.createElement("canvas");cv.width=cw;cv.height=ch;var x=cv.getContext("2d");
  x.filter="brightness("+ED.b+"%) contrast("+ED.c+"%) saturate("+ED.s+"%) blur("+ED.bl+"px) grayscale("+ED.gs+"%) sepia("+ED.se+"%) hue-rotate("+ED.hr+"deg)";
  x.translate(cw/2,ch/2);x.rotate(ED.rot*Math.PI/180);if(ED.fl)x.scale(-1,1);x.drawImage(im,-w/2,-h/2,w,h);
  return cv}
function edRender(){var cv=edDraw(900);if(!cv)return;var d=$("edcv");d.width=cv.width;d.height=cv.height;d.getContext("2d").drawImage(cv,0,0)}
function edOpen(src){var im=new Image();im.onload=function(){ED.im=im;edReset();$("edbox").classList.add("on");edRender()};im.src=src}
function edOut(){var cv=edDraw(2048);if(!cv)return null;var u=cv.toDataURL("image/jpeg",.92),t=edDraw(240).toDataURL("image/jpeg",.6);return{mime:"image/jpeg",data:u.split(",")[1],thumb:t,name:"এডিট করা ছবি"}}
$("bEd").onclick=function(){$("nsheet").classList.remove("on");
  if(pending&&pending.kind==="image")edOpen("data:"+pending.mime+";base64,"+pending.data);else $("edfile").click()};
$("edfile").onchange=function(){var f=this.files[0];this.value="";if(!f)return;var r=new FileReader();r.onload=function(){edOpen(r.result)};r.readAsDataURL(f)};
Array.prototype.forEach.call(document.querySelectorAll("#edbox input[type=range]"),function(i){i.oninput=function(){ED[i.getAttribute("data-k")]=parseFloat(i.value);edRender()}});
Array.prototype.forEach.call(document.querySelectorAll("#edpre button"),function(b){b.onclick=function(){var p=b.getAttribute("data-p");edReset();if(p!=="reset"){var o=EDP[p];for(var k in o)ED[k]=o[k]}edSync();edRender()}});
Array.prototype.forEach.call(document.querySelectorAll("[data-cr]"),function(b){b.onclick=function(){ED.cr=b.getAttribute("data-cr");edRender()}});
$("edrot").onclick=function(){ED.rot=(ED.rot+90)%360;edRender()};
$("edflip").onclick=function(){ED.fl=!ED.fl;edRender()};
$("edclose").onclick=function(){$("edbox").classList.remove("on")};
$("edsave").onclick=function(){var o=edOut();if(!o)return;if(N&&N.saveImage){N.saveImage("mioriq-edit-"+Date.now()+".jpg","image/jpeg",o.data);st.textContent="💾 ছবি সেভ হয়েছে"}else st.textContent="সেভ শুধু অ্যাপে চলে"; $("edbox").classList.remove("on")};
$("eduse").onclick=function(){var o=edOut();if(!o)return;pending={kind:"image",mime:o.mime,data:o.data,thumb:o.thumb,name:o.name};$("edbox").classList.remove("on");st.textContent="🖼 এডিট করা ছবি যুক্ত হয়েছে, এবার প্রশ্ন লিখে Send চাপো"};
Array.prototype.forEach.call(document.querySelectorAll("#edai button"),function(b){b.onclick=function(){
  if(!KEY){$("edbox").classList.remove("on");askKey();return}
  var o=edOut();if(!o)return;$("edbox").classList.remove("on");editImage(EDA[b.getAttribute("data-a")],o)}});
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k)||"";localStorage.setItem(k,v)}catch(e){return ""}}
function uname(){return ls("mioriq_name").replace(/[<>&"']/g,"").trim()}
var TONES=[["সাধারণ",""],["সংক্ষিপ্ত"," Keep answers very short and to the point."],["বিস্তারিত"," Give detailed, well-structured explanations with examples."],["প্রফেশনাল"," Use a formal, professional tone."],["বন্ধুত্বপূর্ণ"," Use a warm, casual, friendly tone."]];
function toneIx(){return Math.min(parseInt(ls("mioriq_tone"))||0,TONES.length-1)}
function persona(){var n=uname(),age=ls("mioriq_age"),study=ls("mioriq_study");return(n?" The user's name is "+n+"; address them by name only occasionally.":"")+(age?" The user has told the app their age is "+age+".":"")+(study?" The user has told the app they are studying in "+study+".":"")+TONES[toneIx()][1]+memoryContext()}
function greet(){var hr=new Date().getHours(),g=hr<5?"শুভ রাত্রি":hr<12?"শুভ সকাল":hr<16?"শুভ দুপুর":hr<18?"শুভ বিকাল":hr<20?"শুভ সন্ধ্যা":"শুভ রাত্রি",n=uname();return n?g+", "+n:"MIORIQ AI"}
function statsTxt(){var m=0;db.chats.forEach(function(c){m+=c.msgs.length});return"মোট চ্যাট: "+db.chats.length+" · বার্তা: "+m}
if(!ls("mioriq_name"))ls("mioriq_name","মোহাম্মদ ইয়াসিন");if(!ls("mioriq_age"))ls("mioriq_age","19");if(!ls("mioriq_study"))ls("mioriq_study","একাদশ শ্রেণি");
$("nmin").value=uname();$("agein").value=ls("mioriq_age");$("classin").value=ls("mioriq_study");$("toneb").textContent=TONES[toneIx()][0];
$("nmin").oninput=function(){ls("mioriq_name",this.value.trim())};
$("agein").onchange=function(){var v=parseInt(this.value,10);if(v>=1&&v<=120)ls("mioriq_age",String(v));else if(this.value)alert("বয়স ১ থেকে ১২০-এর মধ্যে দাও।")};
$("classin").oninput=function(){ls("mioriq_study",this.value.trim().slice(0,80))};
$("toneb").onclick=function(){ls("mioriq_tone",(toneIx()+1)%TONES.length);this.textContent=TONES[toneIx()][0]};
var _sb=$("setb").onclick;$("setb").onclick=function(){$("stats").textContent=statsTxt();_sb()};
$("helpb").onclick=function(){alert("কিছু টিপস:\n• 🎙 লাইভ কথা: ফোন কলের মতো কথা বলো\n• ➕ আরও: খবর, ক্যামেরা, ছবি এডিটর\n• 📎 ফাইল: PDF, ছবি বা লেখা দিয়ে প্রশ্ন করো\n• উত্তরের নিচের বাটনে কপি, শোনা, শেয়ার, আবার\n• ⚙ সেটিংসে নাম আর উত্তরের ধরন বদলাও")};
window.addEventListener("offline",function(){$("offb").classList.add("on")});
window.addEventListener("online",function(){$("offb").classList.remove("on")});
if(navigator.onLine===false)$("offb").classList.add("on");
var OB=[["👋","স্বাগতম!","MIORIQ AI তোমার প্রশ্নের উত্তর, লেখালেখি, অনুবাদ আর পড়াশোনায় সাহায্য করবে।"],["🎙","লাইভ কথা","বাটন চেপে ফোন কলের মতো কথা বলো। ছবি তুলে প্রশ্ন করো, ছবি এডিট করো।"],["✨","তোমার নাম কী?","নাম বললে আমি তোমাকে নাম ধরে ডাকতে পারব। পরে সেটিংসে বদলানো যাবে।"]],obi=0;
function obShow(){var o=OB[obi];$("oic").textContent=o[0];$("oh").textContent=o[1];$("op").textContent=o[2];
  $("oname").style.display=obi===OB.length-1?"block":"none";$("onext").textContent=obi===OB.length-1?"শুরু করো":"পরের ধাপ";
  $("odots").innerHTML=OB.map(function(_,i){return'<i class="'+(i===obi?"on":"")+'"></i>'}).join("")}
$("onext").onclick=function(){if(obi<OB.length-1){obi++;obShow();return}
  var n=$("oname").value.trim();if(n)ls("mioriq_name",n);ls("mioriq_ob","1");$("obox").classList.remove("on");$("nmin").value=uname();render()};
setTimeout(function(){$("splash").classList.add("out");setTimeout(function(){var s=$("splash");if(s&&s.parentNode)s.parentNode.removeChild(s)},600);
  if(!ls("mioriq_ob")){obi=0;obShow();$("obox").classList.add("on")}},1100);
$("bNewsMenu").onclick=function(){$("nsheet").classList.toggle("on")};
Array.prototype.forEach.call(document.querySelectorAll("#nsheet button"),function(b){b.addEventListener("click",function(){$("nsheet").classList.remove("on")})});
$("send").onclick=function(){if(GEN){stopGen();return}ask()};
(function(){var d=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value");
  function fit(){q.style.height="auto";q.style.height=Math.min(q.scrollHeight+2,150)+"px"}
  Object.defineProperty(q,"value",{get:function(){return d.get.call(q)},set:function(v){d.set.call(q,v);fit()}});
  q.addEventListener("input",fit);fit()})();
q.addEventListener("keydown",function(e){if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)&&!e.isComposing)ask()});
$("bImg").onclick=image;
setTimeout(discover,800);
$("bAtt").onclick=function(){$("file").click()};
$("menu").onclick=function(){drawer.classList.add("on")};
drawer.addEventListener("click",function(e){if(e.target===drawer)drawer.classList.remove("on")});
$("newb").onclick=newChat;
$("newc").onclick=function(){newChat();drawer.classList.remove("on")};

function askKey(){$("kin").value="";$("keybox").classList.add("on");setTimeout(function(){$("kin").focus()},100)}
$("keyb").onclick=function(){drawer.classList.remove("on");askKey()};
$("kcancel").onclick=function(){$("keybox").classList.remove("on")};
$("ksave").onclick=function(){
  var v=$("kin").value.replace(/\s+/g,"");
  if(v.length<20){$("kin").style.borderColor="#ff8f8f";return}
  KEY=v;try{localStorage.setItem("mioriq_key",v)}catch(e){}
  $("kin").style.borderColor="";$("keybox").classList.remove("on");st.textContent="API key সেভ হয়েছে ✅";
};



/* v2.7.0: user-controlled memory and tool shortcuts */
var BG=ls("mioriq_bg")||"default";
function applyBg(){document.documentElement.setAttribute("data-bg",BG);$("bgselect").value=BG;ls("mioriq_bg",BG)}
applyBg();$("bgselect").onchange=function(){BG=this.value;applyBg()};
var MEMKEY="mioriq_memories";
function getMem(){try{var a=JSON.parse(ls(MEMKEY)||"[]");return Array.isArray(a)?a.slice(0,30):[]}catch(e){return[]}}
function setMem(a){ls(MEMKEY,JSON.stringify(a.slice(0,30)))}
function renderMem(){var box=$("mem-list");box.innerHTML="";var a=getMem();if(!a.length){box.textContent="এখনো কোনো মেমোরি সংরক্ষিত নেই।";return}
a.forEach(function(v,i){var r=document.createElement("div");r.className="memrow";var s=document.createElement("span");s.textContent=v;var b=document.createElement("button");b.textContent="মুছো";b.onclick=function(){var x=getMem();x.splice(i,1);setMem(x);renderMem()};r.appendChild(s);r.appendChild(b);box.appendChild(r)})}
function openMem(){renderMem();$("membox").classList.add("on")}
$("memb").onclick=function(){drawer.classList.remove("on");openMem()};
$("memopen").onclick=function(){$("setbox").classList.remove("on");openMem()};
$("mem-close").onclick=function(){$("membox").classList.remove("on")};
$("mem-add").onclick=function(){var v=$("mem-input").value.trim();if(!v)return;var a=getMem();if(a.indexOf(v)<0)a.push(v);setMem(a);$("mem-input").value="";renderMem();st.textContent="মেমোরি সংরক্ষিত হয়েছে"};
$("toolb").onclick=function(){drawer.classList.remove("on");$("toolsbox").classList.add("on")};
$("tools-close").onclick=function(){$("toolsbox").classList.remove("on")};
Array.prototype.forEach.call(document.querySelectorAll("#tools-card [data-prompt]"),function(b){b.onclick=function(){q.value=b.getAttribute("data-prompt");$("toolsbox").classList.remove("on");q.focus();st.textContent="টুলের নির্দেশ বসানো হয়েছে — বিষয় লিখে Send চাপো"}});
$("toolsbox").addEventListener("click",function(e){if(e.target===$("toolsbox"))$("toolsbox").classList.remove("on")});
$("membox").addEventListener("click",function(e){if(e.target===$("membox"))$("membox").classList.remove("on")});
function memoryContext(){var a=getMem();return a.length?"\n\nUser-approved memory (use only when relevant):\n"+a.map(function(x){return"- "+x}).join("\n"):""}

/* --- ZIP/DOCX reading --- */
MQ.onZip=function(id,ok,body){var c=fcb[id];if(!c)return;delete fcb[id];if(ok)c[0](JSON.parse(body));else c[1](new Error(body))};
function zget(b64,per,tot){return new Promise(function(res,rej){var id="z"+(++fid);fcb[id]=[res,rej];N.readZip(id,b64,per,tot);setTimeout(function(){if(fcb[id]){delete fcb[id];rej(new Error("timeout"))}},60000)})}
function kb(n){return n<1024?n+" B":n<1048576?Math.round(n/1024)+" KB":(n/1048576).toFixed(1)+" MB"}
function zipText(n,j){var o="ZIP ফাইল: "+n+"\nমোট ফাইল: "+j.files.length+(j.truncated?"+ (আরও আছে, সব পড়া হয়নি)":"")+"\n\nফাইলের তালিকা:\n"+j.files.map(function(f){return"- "+f.n+" ("+kb(f.s)+")"}).join("\n")+"\n";
  j.files.forEach(function(f){if(f.t)o+="\n=== "+f.n+" ===\n"+f.t+"\n"});return o}
function docxText(j){var f=j.files.filter(function(x){return x.n==="word/document.xml"})[0];if(!f||!f.t)return"";
  return f.t.replace(/<\/w:p>/g,"\n").replace(/<w:tab\/>/g,"\t").replace(/<[^>]+>/g,"").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,"&").slice(0,100000)}
function shrink(hs){return hs.map(function(m,i){if(i>=hs.length-2)return m;var t=m.parts[0]&&m.parts[0].text;return t&&t.length>12000?{role:m.role,parts:[{text:t.slice(0,12000)+"\n…(সংক্ষিপ্ত)"}]}:m})}

/* --- file creation --- */
function extractFiles(a){var fl=[];
  var t=a.replace(/<<<FILE:\s*(.+?)\s*>>>\r?\n?([\s\S]*?)(?:\r?\n?<<<END>>>|$)/g,function(m,n,c){
    n=n.replace(/\\/g,"/").split("/").filter(function(s){return s&&s!=="."&&s!==".."}).join("/").replace(/[\u0000-\u001f]/g,"").slice(0,120)||"file.txt";
    c=c.replace(/^```[\w+-]*\r?\n/,"").replace(/\r?\n```\s*$/,"");
    fl.push({n:n,c:c});return""}).replace(/\n{3,}/g,"\n\n").trim();
  if(!t&&fl.length)t="📄 ফাইল তৈরি হয়েছে, নিচ থেকে সেভ করো।";
  return{text:t,files:fl,raw:a}}
function mimeOf(e){return{txt:"text/plain",md:"text/markdown",csv:"text/csv",json:"application/json",html:"text/html",htm:"text/html",css:"text/css",js:"text/javascript",xml:"application/xml",svg:"image/svg+xml"}[e]||"application/octet-stream"}
function saveOne(f){var n=f.n.split("/").pop(),e=(n.split(".").pop()||"").toLowerCase();
  if(!N){var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([f.c],{type:"text/plain"}));a.download=n;a.click();return}
  st.textContent="সেভ হচ্ছে...";
  if(e==="pdf")N.savePdf(n,f.c);else if(e==="docx")N.saveDocx(n,f.c);else N.saveText(n,mimeOf(e),f.c)}
function saveAll(fl){var nm=(fl[0].n.split("/")[0].replace(/\.[^.]*$/,"")||"mioriq")+".zip";
  if(!N){st.textContent="ZIP সেভ শুধু অ্যাপে চলে";return}
  st.textContent="ZIP বানাচ্ছি...";N.saveZip(nm,JSON.stringify(fl.map(function(x){return{p:x.n,c:x.c}})))}
function fullText(t,fl){return fl&&fl.length?t+"\n\n"+fl.map(function(f){return"=== "+f.n+" ===\n"+f.c}).join("\n\n"):t}
function flash(b,a,z){b.textContent=a;setTimeout(function(){b.textContent=z},1500)}
function bundleHtml(f,fl){var s=f.c,base=function(x){return x.split("/").pop().split("?")[0]};
  function find(n){for(var i=0;i<fl.length;i++)if(base(fl[i].n)===base(n))return fl[i].c;return null}
  s=s.replace(/<link[^>]*href=["']([^"']+\.css)["'][^>]*>/gi,function(m,u){var c=find(u);return c==null?m:"<style>"+c+"</style>"});
  s=s.replace(/<script([^>]*)src=["']([^"']+\.js)["']([^>]*)>\s*<\/script>/gi,function(m,a,u,b){var c=find(u);return c==null?m:"<script"+a+b+">"+c.replace(/<\/script/gi,"<\\/script")+"<\/script>"});
  return s}
function preview(html){$("pvf").srcdoc=html;$("pv").classList.add("on")}
function fencesToFiles(a){var out=[],seen={},re=/(?:^|\n)(?:([^\n]*)\n)?```([^\n]*)\n([\s\S]*?)\n```/g,m;
  while((m=re.exec(a))){var inf=/([\w][\w./-]*\.\w{1,6})/.exec(m[2]),pv=/([\w][\w./-]*\.\w{1,6})[`*:\s)]*$/.exec(m[1]||""),n=(inf&&inf[1])||(pv&&pv[1]);
    if(!n||seen[n])continue;seen[n]=1;out.push({n:n.slice(0,120),c:m[3]})}
  return out}
function fileCards(d,fl){var w=document.createElement("div");w.className="fl";
  fl.forEach(function(f){var r=document.createElement("div");r.className="f";var s=document.createElement("span");s.textContent="📄 "+f.n+" ("+kb(f.c.length)+")";
    var bs=document.createElement("div");bs.className="bs";
    function mk(t,fn){var b=document.createElement("button");b.textContent=t;b.onclick=function(){fn(b)};bs.appendChild(b)}
    mk("📋 কপি",function(b){copy(f.c);flash(b,"✅ কপি হয়েছে","📋 কপি")});
    mk("⬇ সেভ",function(){saveOne(f)});
    if(/\.html?$/i.test(f.n))mk("▶ প্রিভিউ",function(){preview(bundleHtml(f,fl))});
    r.appendChild(s);r.appendChild(bs);w.appendChild(r)});
  if(fl.length>1){var z=document.createElement("button");z.className="zb";z.textContent="📦 সব ZIP করে সেভ করো ("+fl.length+" ফাইল)";z.onclick=function(){saveAll(fl)};w.appendChild(z);
    var ca=document.createElement("button");ca.className="zb";ca.style.marginTop="6px";ca.style.background="rgba(255,255,255,.08)";ca.textContent="📋 সব ফাইল কপি করো";ca.onclick=function(){copy(fullText("",fl).trim());flash(ca,"✅ কপি হয়েছে","📋 সব ফাইল কপি করো")};w.appendChild(ca)}
  d.appendChild(w)}
chat.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-cb]");if(!b)return;
  var box=b.closest(".cb"),code=box.querySelector("code").textContent,k=b.getAttribute("data-cb"),lang=box.getAttribute("data-l")||"",fn=box.getAttribute("data-f")||"";
  if(k==="copy"){copy(code);flash(b,"✅ কপি হয়েছে","📋 কপি")}
  else if(k==="save")saveOne({n:fn||("code."+extOf(lang)),c:code});
  else if(k==="run")preview(code)});
$("pvx").onclick=function(){$("pv").classList.remove("on");$("pvf").srcdoc=""};
/* --- থামাও / চালিয়ে যাও / আগের ফাইল প্রসঙ্গ --- */
var GEN=false,STOP=false,CUR_CTL=null,FIN="",BIGOUT=0;
function isStop(e){return/STOPPED/.test(String(e&&e.message||e))}
function stopGen(){STOP=true;if(CUR_CTL)try{CUR_CTL.abort()}catch(e){}}
function heavyAsk(t,f){return !!f||/(কোড|code|প্রজেক্ট|project|ফাইল|file|pdf|docx|zip|csv|html|অ্যাপ|ওয়েবসাইট|website|স্ক্রিপ্ট|script|বানাও|তৈরি করো|লিখে দাও|রিপোর্ট|report)/i.test(t)}
function openCut(raw){return(raw.split("<<<FILE:").length-1)>(raw.split("<<<END>>>").length-1)}
function fileCtx(c,t){if(!/(বদলাও|ঠিক করো|ফিক্স|আপডেট|যোগ করো|এডিট|সংশোধন|ভুল|এরর|error|\bfix\b|update|change|add|modify|edit|improve)/i.test(t))return"";
  for(var i=c.msgs.length-1;i>=Math.max(0,c.msgs.length-8);i--){var m=c.msgs[i];
    if(m.role==="ai"&&m.files&&m.files.length&&m.files[0].c!==undefined&&!m.filesDropped){var s="\n\n[আগের তৈরি ফাইলগুলো, দরকার হলে এগুলোই বদলাও]\n"+fullText("",m.files).trim();return s.slice(0,70000)}}
  return""}
function contBtn(d){var b=document.createElement("button");b.className="contb";b.textContent="▶ চালিয়ে যাও (উত্তর মাঝপথে কেটে গেছে)";
  b.onclick=function(){b.remove();continueLast(d)};d.appendChild(b)}
async function continueLast(d){
  var c=cur();if(!c||GEN)return;var hs=c.history,li=hs.length-1;if(li<1||hs[li].role!=="model")return;
  var prev=hs[li].parts[0].text;STOP=false;GEN=true;busy(true);send.textContent="⏹ থামাও";send.disabled=false;st.textContent="চালিয়ে যাচ্ছি...";
  try{var more=await answer(hs.concat([{role:"user",parts:[{text:"তোমার আগের উত্তর মাঝপথে কেটে গেছে। ঠিক যেখানে থেমেছিলে সেখান থেকে চালিয়ে যাও। শুধু বাকি অংশ লেখো, আগের কিছু পুনরাবৃত্তি করবে না, নতুন কোনো মার্কার বা ভূমিকা দেবে না। শেষ ফাইল শেষ হলে <<<END>>> দিয়ো।"}]}]),SYSTEM+persona()+nowLine(),false,null);
    var raw=prev+more,fx=extractFiles(raw);hs[li].parts[0].text=raw;
    for(var i=c.msgs.length-1;i>=0;i--){if(c.msgs[i].role==="ai"){c.msgs[i].text=fx.text;c.msgs[i].files=fx.files;if(FIN==="MAX_TOKENS"||openCut(raw))c.msgs[i].cut=1;else delete c.msgs[i].cut;break}}
    save();render()}
  catch(e){st.textContent=isStop(e)?"থামানো হয়েছে":"চালিয়ে যাওয়া যায়নি: "+fe(e)}
  busy(false)}
MQ.onSaved=function(ok,name,where,uri,mime){
  if(!ok){st.textContent="সেভ হয়নি: "+where;return}
  st.textContent="✅ সেভ হয়েছে";
  var d=bubble("ai","✅ সেভ হয়েছে: "+name+"\n📁 "+where);var r=document.createElement("div");r.className="acts";
  if(uri){[["📂 খোলো","openFile"],["📤 ফাইল শেয়ার","shareFile"]].forEach(function(x){var b=document.createElement("button");b.textContent=x[0];b.onclick=function(){N[x[1]](uri,mime)};r.appendChild(b)});d.appendChild(r)}
  chat.scrollTop=chat.scrollHeight};

/* --- share + in-app update --- */
var CFG={upd:window.MIORIQ_UPDATE_URL||"",url:window.MIORIQ_SHARE_URL||"",txt:window.MIORIQ_SHARE_TEXT||"MIORIQ AI: তোমার AI সহকারী।"},upd=null;
function share(t){if(N)N.share(t);else if(navigator.share)navigator.share({text:t}).catch(function(){});else{copy(t);st.textContent="কপি হয়েছে"}}
function checkUpd(manual){
  if(!CFG.upd||!N){if(manual)st.textContent=N?"আপডেট লিংক সেট করা নেই (config.js)":"আপডেট শুধু অ্যাপে চলে";return}
  var cv=parseInt(N.version().split("|")[0])||0;
  nget(CFG.upd+(CFG.upd.indexOf("?")<0?"?":"&")+"t="+Date.now(),10000).then(function(b){
    var j=JSON.parse(b);
    if(!j||!Number.isInteger(Number(j.versionCode))||!/^https:\/\//.test(j.apkUrl||""))throw new Error("Update manifest format invalid");
    if(Number(j.versionCode)>cv){upd=j;$("utitle").textContent="নতুন আপডেট "+(j.versionName||"");$("unotes").textContent=j.notes||"নতুন ফিচার ও উন্নতি এসেছে।";$("ulater").style.display=j.force?"none":"";$("ubox").classList.add("on")}
    else if(manual)st.textContent="তুমি সর্বশেষ সংস্করণেই আছো ✅"
  }).catch(function(){if(manual)st.textContent="আপডেট খোঁজা যায়নি, ইন্টারনেট দেখো"})}
MQ.onUpd=function(t){var m={downloading:"ডাউনলোড হচ্ছে, নোটিফিকেশনে দেখো...",ready:"ডাউনলোড শেষ, ইনস্টল চাপো",needperm:"অনুমতি দিয়ে ফিরে এসে আবার আপডেট চাপো",error:"আপডেট ডাউনলোড হয়নি, আবার চেষ্টা করো"};
  st.textContent=m[t]||"";if(t==="downloading")$("ubox").classList.remove("on")};
$("ugo").onclick=function(){if(upd&&N)N.installUpdate(upd.apkUrl)};
$("ulater").onclick=function(){$("ubox").classList.remove("on")};
$("shareb").onclick=function(){drawer.classList.remove("on");share(CFG.txt+(CFG.url?" "+CFG.url:""))};
$("updb").onclick=function(){drawer.classList.remove("on");checkUpd(true)};
setTimeout(checkUpd,2500);

load();
if(!db.chats.length)newChat();
else{if(!cur())db.cur=db.chats[0].id;render()}
if(!KEY)askKey();

})();
