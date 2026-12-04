/* Cohort Lens — optional local AI, with no cloud services.
   The app works fully without any AI: summaries are written by built-in rules (narrative()).
   If a school runs a local model (Ollama, LM Studio, llama.cpp server, Jan), Cohort Lens can ask it to rewrite those
   summaries or suggest import column roles. Safeguards:
   1. Off by default. Settings are kept in this browser only.
   2. Endpoint must be this computer (localhost / 127.0.0.1 / ::1). An on-site server on a private network address
      (10.x, 172.16–31.x, 192.168.x) needs an explicit tick. Public internet addresses are always refused.
   3. Only aggregate figures and column headings are ever sent. Every prompt is scanned for any loaded student name or ID
      and is blocked if one is found.
   4. The exact text is shown to the user before it is sent; nothing is sent automatically.
   5. The offline build adds a Content-Security-Policy that lets the page connect only to this computer. */

const AI={mode:'off',url:'http://localhost:11434',model:'',allowLan:false,models:[],dismissed:false,found:null};
try{Object.assign(AI,JSON.parse(localStorage.getItem('cl-ai')||'{}'))}catch(e){}
const saveAI=()=>{try{localStorage.setItem('cl-ai',JSON.stringify({mode:AI.mode,url:AI.url,model:AI.model,allowLan:AI.allowLan,dismissed:AI.dismissed}))}catch(e){}};
const aiOn=()=>AI.mode!=='off'&&!!AI.model;

function endpointCheck(u){let x;try{x=new URL(u)}catch(e){return'That is not a valid address.'}
  if(!/^https?:$/.test(x.protocol))return'Use an http:// or https:// address.';
  const h=x.hostname.replace(/^\[|\]$/g,'');
  if(['localhost','127.0.0.1','::1'].includes(h)||/^127\./.test(h))return null;
  const priv=/^10\./.test(h)||/^192\.168\./.test(h)||/^172\.(1[6-9]|2\d|3[01])\./.test(h);
  if(priv)return AI.allowLan?null:'This is an on-site network address. Tick "Allow an on-site server" if your trust runs the model on its own network.';
  return'Only a model on this computer or your own school network is allowed. Internet addresses are blocked to protect pupil data.'}

/* refuse to send anything that contains a loaded student's name or ID */
function piiCheck(text){const t=text.toLowerCase();
  for(const s of D.students){if(s.id&&s.id.length>=3&&t.includes(String(s.id).toLowerCase()))return`it contains a student ID (${s.id})`;
    const n=(s.name||'').toLowerCase().trim();if(n.length>=5&&n.includes(' ')&&t.includes(n))return'it contains a student name'}
  return null}

const RECOMMENDED=[['llama3.2:3b','Llama 3.2, 3B','about 2 GB · runs on most school laptops (8 GB RAM)'],['llama3.1:8b','Llama 3.1, 8B','about 5 GB · better writing · needs 16 GB RAM'],['qwen2.5:7b','Qwen 2.5, 7B','about 5 GB · good with numbers and tables · 16 GB RAM']];
const base=()=>AI.url.replace(/\/+$/,'');
async function aiModels(){const e=endpointCheck(AI.url);if(e)throw new Error(e);
  const r=await fetch(base()+(AI.mode==='openai'?'/v1/models':'/api/tags'));if(!r.ok)throw new Error('The model server answered '+r.status+'.');
  const j=await r.json();return AI.mode==='openai'?(j.data||[]).map(m=>m.id):(j.models||[]).map(m=>m.name)}

/* messages: a prompt string or [{role,content}] */
async function aiChat(messages,onText,signal){const e=endpointCheck(AI.url);if(e)throw new Error(e);
  if(typeof messages==='string')messages=[{role:'user',content:messages}];
  const p=piiCheck(messages.map(m=>m.content).join('\n'));if(p)throw new Error('Blocked: '+p+'.');
  const ol=AI.mode!=='openai';
  const r=await fetch(base()+(ol?'/api/chat':'/v1/chat/completions'),{method:'POST',signal,headers:{'Content-Type':'application/json'},
    body:JSON.stringify({model:AI.model,stream:true,messages,...(ol?{options:{temperature:.2}}:{temperature:.2})})});
  if(!r.ok||!r.body)throw new Error('The model server answered '+r.status+'.');
  const rd=r.body.getReader(),dec=new TextDecoder();let buf='',out='';
  for(;;){const{done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});const lines=buf.split('\n');buf=lines.pop();
    for(let l of lines){l=l.trim();if(!l)continue;if(!ol){if(!l.startsWith('data:'))continue;l=l.slice(5).trim();if(l==='[DONE]')continue}
      try{const j=JSON.parse(l);const d=ol?j.message?.content:j.choices?.[0]?.delta?.content;if(d){out+=d;onText?.(out)}}catch(e){}}}
  return out}

/* Download a model into Ollama from inside the app (only to this computer's Ollama) */
async function aiPull(name,onProgress,signal){const e=endpointCheck(AI.url);if(e)throw new Error(e);
  const r=await fetch(base()+'/api/pull',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({model:name,stream:true})});
  if(!r.ok||!r.body)throw new Error('Ollama answered '+r.status+'.');const rd=r.body.getReader(),dec=new TextDecoder();let buf='';
  for(;;){const{done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});const lines=buf.split('\n');buf=lines.pop();
    for(const l of lines){if(!l.trim())continue;try{const j=JSON.parse(l);if(j.error)throw new Error(j.error);onProgress(j)}catch(err){if(err.message&&!/JSON/.test(err.message))throw err}}}}

/* Quietly look for Ollama on this computer at start-up. If the page was opened by the Cohort Lens launcher, connect
   automatically (the user chose local AI by running it); otherwise offer it with one click. Only localhost is contacted. */
const LAUNCHED=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&location.port==='8765';
async function aiDetect(){if(aiOn()&&AI.mode!=='off')return;try{const c=new AbortController();setTimeout(()=>c.abort(),1500);
    const r=await fetch('http://localhost:11434/api/tags',{signal:c.signal});if(!r.ok)return;const j=await r.json();const ms=(j.models||[]).map(m=>m.name);
    AI.found={models:ms};if(LAUNCHED&&ms.length&&AI.mode==='off'){AI.mode='ollama';AI.url='http://localhost:11434';AI.model=ms.find(m=>m.startsWith('llama3.2'))||ms[0];saveAI()}
    renderStatus();if(['headlines','privacy','ask'].includes(location.hash.slice(1)||'headlines'))render()}catch(e){}}
function aiBanner(){if(aiOn()||AI.dismissed||!AI.found)return'';const m=AI.found.models;
  return`<div class="banner noprint"><span><b>Local AI found on this computer.</b> ${m.length?`Model ready: ${esc(m[0])}. Turn it on to rewrite summaries and ask questions about your data; nothing leaves this computer.`:'No model is installed yet. Choose one in Privacy & local AI.'}</span>
   <span class="toolbar" style="margin:0">${m.length?'<button class="primary" id="aiUse">Turn on</button>':'<a href="#privacy">Set up</a>'}<button id="aiNo">Not now</button></span></div>`}
function wireBanner(){if($('#aiUse'))$('#aiUse').onclick=()=>{AI.mode='ollama';AI.url='http://localhost:11434';AI.model=AI.found.models[0];saveAI();renderStatus();render()};
  if($('#aiNo'))$('#aiNo').onclick=()=>{AI.dismissed=true;saveAI();render()}}

/* A panel that shows exactly what would be sent, and sends only on click. */
function aiPanel(id,label){
  if(!aiOn())return`<p class="note noprint">Want this rewritten in your own words? Turn on local AI in <a href="#privacy">Privacy &amp; local AI</a>. It runs on this computer; nothing is sent anywhere.</p>`;
  return`<details class="aisend" id="${id}"><summary>${esc(label)} with ${esc(AI.model)} on this computer</summary>
   <p class="note">This exact text will be sent to your local model. It holds aggregate figures only and is checked for student names and IDs first.</p>
   <textarea readonly id="${id}-p"></textarea><div class="toolbar"><button class="primary" id="${id}-go">Send to local model</button><button id="${id}-stop" hidden>Stop</button><span class="note" id="${id}-m"></span></div></details>`}
function aiWire(id,getPrompt,onDone){const box=$('#'+id);if(!box)return;let ctl=null;
  box.addEventListener('toggle',()=>{if(box.open)$('#'+id+'-p').value=getPrompt()});
  $('#'+id+'-go').onclick=async()=>{const m=$('#'+id+'-m'),go=$('#'+id+'-go'),stop=$('#'+id+'-stop');ctl=new AbortController();go.disabled=true;stop.hidden=false;stop.onclick=()=>ctl.abort();m.textContent='Working…';
    try{const t=await aiChat($('#'+id+'-p').value,x=>{m.textContent=x.length+' characters written…'},ctl.signal);m.textContent='Done.';onDone(t)}
    catch(e){m.textContent=e.name==='AbortError'?'Stopped.':e.message.startsWith('Blocked')?e.message:(e.message+' Check that Ollama is running (see Privacy & local AI).')}
    finally{go.disabled=false;stop.hidden=true}}}

/* ---------- built-in summary, no AI needed ---------- */
function narrative(L,d,label){label=String(label).replace(/^(All schools \(trust\)|Trust)/,'the trust');const A=agg(L,d),pd=prevOf(d),P=pd?agg(L,pd):null,dis=agg(L.filter(s=>s.dis),d),oth=agg(L.filter(s=>!s.dis),d),LK=likely(L,d),b=band(A.p8,A.p8CI);
  if(!A.n)return'';const sub=subjectStats(L,d,null).filter(x=>x.n>=8&&x.res!=null).sort((a,b)=>b.res-a.res),p=[];
  let s=`At ${d}, ${label} has ${A.n} students with an average Attainment 8 of ${f1(A.a8)}`;
  if(P?.a8!=null)s+=`, ${A.a8>=P.a8?'up':'down'} ${Math.abs(A.a8-P.a8).toFixed(1)} since ${pd}`;
  s+=`. The national average was ${NB().a8} (${NB().label}). `;
  if(b)s+=`Progress 8 is ${f2s(A.p8)}, which is ${b[0].toLowerCase()} once the margin of error is allowed for. `;
  s+=`${f0p(A.em5)} are working at grade 5 or above in both English and maths`+(LK?`; allowing for how often teacher predictions shift, the final figure is likely to land between ${Math.round(LK.em5[0])}% and ${Math.round(LK.em5[1])}%.`:'.');p.push(s);
  if(dis.n>=MIN_N&&oth.n>=MIN_N)p.push(`Disadvantaged students (${dis.n}) average ${f1(dis.a8)}, against ${f1(oth.a8)} for their classmates and ${NB().oth.a8} for non-disadvantaged students nationally, a gap of ${f1(NB().oth.a8-dis.a8)} points on the measure Ofsted uses.`+(dis.p8!=null?` Their Progress 8 is ${f2s(dis.p8)}.`:''));
  const yr=typeof yearRows==='function'?trendSentences(yearRows(D.students.filter(s=>L.some(x=>x.school===s.school)))):[];if(yr.length)p.push(yr.slice(0,2).join(' ').replace(/<[^>]+>/g,''));
  if(sub.length>2)p.push(`${sub[0].name} and ${sub[1].name} are furthest above what students' starting points would predict; ${sub[sub.length-1].name} and ${sub[sub.length-2].name} are furthest below.`);
  const q=['Which actions since the last data drop explain the change, and how will we know they are working?'];
  if(dis.n>=MIN_N)q.push('What is the plan for disadvantaged students who are close to grade 4 in English and maths?');
  if(sub.length>2)q.push(`What support does ${sub[sub.length-1].name} have, and is the gap about teaching, staffing or entry decisions?`);
  return p.join('\n\n')+'\n\nQuestions governors could ask:\n'+q.map(x=>'• '+x).join('\n')}
function summaryPrompt(text){return`Rewrite the following school data summary for governors in clear, plain UK English. Keep every number exactly as given and do not add any figures, names or claims that are not in the text. Keep it under 230 words. If the text ends with a list of questions, keep them.\n\n${text}`}

/* ---------- Ask your data: aggregate facts only ---------- */
function factSheet(){const d=st.drop,pd=prevDrop(),L=cur(),r=o=>{const x={};for(const k of['n','a8','p8','p8CI','cat8','cva','em4','em5','eb','on'])if(o[k]!=null)x[k]=typeof o[k]==='number'?+o[k].toFixed(2):o[k];return x};
  const G={};for(const[k,n,f]of GROUPS){if(k==='all')continue;const a=agg(inSchool().filter(f),d);if(a.n>=MIN_N)G[n]=r(a)}
  const tr={};drops().forEach(x=>{const a=agg(L,x);if(a.n)tr[x]=r(a)});
  const sch={};if(D.schools.length>1)D.schools.forEach(sc=>{const a=agg(D.students.filter(s=>s.school===sc),d);if(a.n>=MIN_N)sch[sc]=r(a)});
  const subj=subjectStats(L,d,pd).filter(x=>x.n>=MIN_N).map(x=>({subject:x.name,entries:x.n,avg:+x.avg.toFixed(2),pct4:Math.round(x.p4),pct5:Math.round(x.p5),residual:x.res==null?null:+x.res.toFixed(2),vsTarget:x.vt==null?null:+x.vt.toFixed(2),change:x.chg==null?null:+x.chg.toFixed(2)}));
  const iv=[...new Set(L.flatMap(s=>s.intv||[]))].map(n=>{const R=pd?impact(L,n,pd,d,matchSubject(n.toLowerCase())||'A8'):null;return R?.diff!=null?{intervention:n,students:R.matched,difference:+R.diff.toFixed(2),ci95:+R.ci.toFixed(2)}:null}).filter(Boolean);
  const LK=likely(L,d);
  const cohorts=yearRows(inSchoolAll()).map(x=>({leavingYear:x.y,basis:x.actual?'exam results':'prediction at '+x.d,students:x.A.n,a8:+x.A.a8.toFixed(1),nationalA8:x.N.a8,em5:x.A.em5==null?null:Math.round(x.A.em5),nationalEm5:x.N.em5,disadvantagedGap:x.gap==null?null:+x.gap.toFixed(1),nationalGap:+x.natGap.toFixed(1)}));
  const vsNational=subjNatAll(L,d,st.year).map(o=>({subject:o.name,entries:o.n,gradesVsNationalForIntake:o.sva==null?null:+o.sva.toFixed(2),margin95:o.ci==null?null:+o.ci.toFixed(2),pct4:Math.round(o.p4),nationalPct4:o.nat?o.nat.all[1]:null,expectedPct4ForIntake:o.e4==null?null:Math.round(o.e4)}));
  return{scope:scopeName(),cohort:st.year,cohorts,subjectsVsNational:vsNational,dataDrop:d,previousDrop:pd,headline:r(agg(L,d)),likelyFinal:LK&&{em4:LK.em4.map(Math.round),em5:LK.em5.map(Math.round),a8:LK.a8.map(v=>+v.toFixed(1))},groups:G,schools:sch,overTime:tr,subjects:subj,interventions:iv,national2025_26:NAT,
    glossary:'a8=Attainment 8; p8=Progress 8 vs DfE 2024 estimates (p8CI = 95% confidence interval half-width); cat8=CAT4-baseline progress; cva=contextual value added (trust-relative); em4/em5=% grade 4+/5+ in English and maths; on=% of grades on or above target; residual=grades above/below expectation from starting point; gradesVsNationalForIntake=average grade minus the national average for students with the same KS2 starting point in that subject (DfE transition matrices); cohorts=each year group at its results (or latest prediction) against national results for that year. Figures for the current cohort are teacher-assessed predictions, not results.'}}
const ASK={hist:[],busy:false};
const ASK_SYS=`You are a careful data analyst for an English secondary school or academy trust. Answer the user's question using ONLY the JSON facts provided. Quote the exact figures you rely on. If the facts cannot answer the question, say so and suggest which Cohort Lens page would help. Treat differences as significant only when a confidence interval excludes zero. Never invent students, names or numbers. Plain UK English, short paragraphs or a short list, under 200 words.`;
V.ask=()=>{const sug=['Which subjects should we prioritise and why?','How big is the disadvantage gap and is it closing?','Which school is furthest above or below its intake?','Is maths tutoring working?','What should I tell governors about this data drop?'];
  if(!aiOn())return`<h1>Ask your data</h1><p class="lede">Ask questions in plain English and get answers drawn from the figures on screen, written by an AI model that runs on this computer.</p>${aiBanner()}
   <section class="panel"><h2>Turn on local AI first</h2><ol class="steps"><li>Run the Cohort Lens kit's <b>Start Cohort Lens</b> file once. It installs the free Ollama app and a model, then opens Cohort Lens with AI ready.</li><li>Or, if Ollama is already installed, choose a model in <a href="#privacy">Privacy &amp; local AI</a>.</li></ol><p class="note">Only summary figures are shared with the model, never names or student records.</p></section>`;
  return`<h1>Ask your data</h1><p class="lede">Answers come from ${esc(AI.model)} on this computer, using only the summary figures for <b>${esc(scopeName())}</b> at ${esc(st.drop)}. Change the scope bar to ask about a different school, group or drop.</p>
  <section class="panel"><div class="toolbar">${sug.map(q=>`<button data-sug="${esc(q)}">${esc(q)}</button>`).join('')}</div>
   <div id="askLog">${ASK.hist.map(m=>`<div class="${m.role==='user'?'':'ai'}" style="margin:10px 0">${m.role==='user'?'<b>'+esc(m.q)+'</b>':esc(m.content)}</div>`).join('')}</div>
   <form id="askF" class="inline" style="margin-top:12px"><label style="flex:1">Your question<input type="text" id="askQ" placeholder="e.g. Where is the gap between boys and girls widest?" style="width:100%"></label><button class="primary" id="askGo">Ask</button><button type="button" id="askClear">Clear</button></form>
   <details class="aisend"><summary>What the model sees</summary><p class="note">Summary figures only. Groups under ${MIN_N} students are left out.</p><textarea readonly style="min-height:200px">${esc(JSON.stringify(factSheet(),null,1))}</textarea></details>
   <p class="note" id="askMsg"></p></section>`};
V.ask.after=()=>{wireBanner();if(!$('#askF'))return;const go=async q=>{if(!q||ASK.busy)return;ASK.busy=true;const msg=$('#askMsg'),log=$('#askLog');
    const facts=JSON.stringify(factSheet());const msgs=[{role:'system',content:ASK_SYS+'\n\nFACTS (JSON):\n'+facts},...ASK.hist.filter(m=>m.role==='assistant'||m.role==='user').slice(-6).map(m=>({role:m.role,content:m.role==='user'?m.q:m.content})),{role:'user',content:q}];
    ASK.hist.push({role:'user',q});const out=document.createElement('div');out.className='ai';out.style.margin='10px 0';log.insertAdjacentHTML('beforeend',`<div style="margin:10px 0"><b>${esc(q)}</b></div>`);log.appendChild(out);out.textContent='Thinking…';
    try{const t=await aiChat(msgs,x=>{out.textContent=x});ASK.hist.push({role:'assistant',content:t});msg.textContent=''}catch(e){out.textContent='';ASK.hist.pop();msg.textContent=e.message}finally{ASK.busy=false}};
  $('#askF').onsubmit=e=>{e.preventDefault();const q=$('#askQ').value.trim();$('#askQ').value='';go(q)};
  $$('[data-sug]').forEach(b=>b.onclick=()=>go(b.dataset.sug));$('#askClear').onclick=()=>{ASK.hist=[];render()}};

/* ---------- the Privacy & local AI view ---------- */
V.privacy=()=>{const st8=aiOn()?`<span class="pill on"><i></i>On: ${esc(AI.model)}</span>`:AI.found?'<span class="pill"><i></i>Ollama found, not in use</span>':'<span class="pill"><i></i>Off</span>';
  return`<h1>Privacy and local AI</h1>
  <p class="lede">Cohort Lens runs entirely in this browser. Files you load stay on this device and are cleared when you close or reload the page. The page makes no requests to other websites: its fonts and Excel reader are built in.</p>
  <div class="grid2"><div>
  <section class="panel"><h2>Local AI ${st8}</h2>
   <p>You don't need AI to use Cohort Lens; summaries are written by built-in rules. Local AI adds plain-English rewrites, column-matching help on import, and <a href="#ask">Ask your data</a>. It runs on this computer through the free Ollama app.</p>
   <h3 style="margin-top:14px">One-click set-up</h3>
   <ol class="steps"><li>Unzip the <b>Cohort Lens kit</b> anywhere, for example your Documents folder.</li>
    <li>Double-click <b>Start Cohort Lens (Windows)</b> or <b>Start Cohort Lens (Mac)</b>. The first time, it asks before installing Ollama (about 1.5 GB) and a model (about 2 GB). After that it starts in seconds.</li>
    <li>Cohort Lens opens in your browser with local AI already switched on. Keep the small window open while you work.</li></ol>
   <p class="note">Windows may show "Windows protected your PC" for a downloaded script: choose More info, then Run anyway. On a Mac, right-click the file and choose Open the first time. Your IT team may prefer to install Ollama for you.</p>
   ${AI.found||aiOn()?`<h3 style="margin-top:16px">Models</h3><p class="note">Download a model straight into Ollama on this computer. Larger models write better but need more memory.</p>
   <table><tbody>${RECOMMENDED.map(([id,n,d])=>{const have=(AI.found?.models||AI.models||[]).includes(id);return`<tr><td><b>${n}</b><br><span class="note">${d}</span></td><td class="n">${have?(AI.model===id&&aiOn()?'<span class="tag band-a">In use</span>':`<button data-use="${id}">Use</button>`):`<button data-pull="${id}">Download</button>`}</td></tr>`}).join('')}</tbody></table>
   <p id="pullMsg" class="note" role="status"></p>`:''}
   <details style="margin-top:14px"><summary><b>Advanced: another model server</b></summary>
   <div class="inline"><label>Server<select id="aiMode"><option value="off" ${AI.mode==='off'?'selected':''}>Off</option><option value="ollama" ${AI.mode==='ollama'?'selected':''}>Ollama</option><option value="openai" ${AI.mode==='openai'?'selected':''}>LM Studio, llama.cpp, Jan (OpenAI-compatible)</option></select></label>
   <label>Address<input type="text" id="aiUrl" value="${esc(AI.url)}" style="width:240px"></label><button id="aiTest">Connect</button>
   <label>Model<select id="aiModel">${(AI.models.length?AI.models:[AI.model].filter(Boolean)).map(m=>`<option ${m===AI.model?'selected':''}>${esc(m)}</option>`).join('')||'<option value="">Connect first</option>'}</select></label></div>
   <label style="display:flex;gap:8px;align-items:center;font-size:14px"><input type="checkbox" id="aiLan" ${AI.allowLan?'checked':''} style="width:18px;height:18px"> Allow an on-site server on the school network (10.x, 172.16–31.x or 192.168.x)</label>
   <p class="note">The offline file only lets the page connect to this computer. For an on-site server, IT adds its address to the security policy in tools/build_single.py.</p></details>
   <p id="aiMsg" role="status" class="note"></p>
  </section></div>
  <section class="panel"><h2>How pupil data is protected</h2><ul class="find">
   <li>No uploads: files are read by your browser and never sent to a server.</li>
   <li>No tracking, cookies or outside requests. Only your filter choices, report branding and AI settings are remembered, on this device.</li>
   <li>Local AI can only reach a model on this computer or, if you allow it, your school's own network. Internet addresses are refused in code, and the offline file's security policy blocks them in the browser too.</li>
   <li>Only summary figures and column headings go to the model. Rewrites show you the exact text first; every message is blocked if it contains a loaded student's name or ID.</li>
   <li>Groups smaller than ${MIN_N} students are hidden. Reports that name students carry a confidentiality marking; the governors' summary never names anyone.</li></ul>
   <p class="note">Before using real pupil data, complete a data protection impact assessment with your DPO and record the local model in it.</p>
   <div class="toolbar"><button id="wipe">Clear all loaded data now</button><span class="note" id="wipeMsg"></span></div></section></div>`};
V.privacy.after=()=>{const msg=$('#aiMsg');
  $('#aiMode').onchange=e=>{AI.mode=e.target.value;if(AI.mode==='openai'&&/11434/.test(AI.url))AI.url='http://localhost:1234';if(AI.mode==='ollama'&&/1234/.test(AI.url))AI.url='http://localhost:11434';AI.models=[];saveAI();renderStatus();render()};
  $('#aiUrl').onchange=e=>{AI.url=e.target.value.trim();saveAI()};$('#aiLan').onchange=e=>{AI.allowLan=e.target.checked;saveAI()};
  $('#aiModel').onchange=e=>{AI.model=e.target.value;saveAI();renderStatus()};
  $('#aiTest').onclick=async()=>{if(AI.mode==='off')AI.mode='ollama';msg.textContent='Connecting…';try{AI.models=await aiModels();if(!AI.models.includes(AI.model))AI.model=AI.models[0]||'';saveAI();renderStatus();render();$('#aiMsg').textContent=AI.models.length?`Connected. ${AI.models.length} model${AI.models.length>1?'s':''} found.`:'Connected, but no models are installed. Download one above.'}
    catch(e){msg.textContent=(e.message||'Could not connect.')+(e instanceof TypeError?' The server may be off, or it may not accept requests from this page.':'')}};
  $$('[data-use]').forEach(b=>b.onclick=()=>{AI.mode='ollama';AI.url='http://localhost:11434';AI.model=b.dataset.use;saveAI();renderStatus();render()});
  $$('[data-pull]').forEach(b=>b.onclick=async()=>{const m=$('#pullMsg'),id=b.dataset.pull;$$('[data-pull]').forEach(x=>x.disabled=true);if(AI.mode==='off'){AI.mode='ollama';AI.url='http://localhost:11434'}
    try{await aiPull(id,j=>{m.textContent=j.total?`${j.status}: ${Math.round(100*(j.completed||0)/j.total)}% of ${(j.total/1e9).toFixed(1)} GB`:j.status});AI.found={models:await aiModels()};AI.model=id;saveAI();renderStatus();render();$('#pullMsg').textContent=id+' is ready.'}
    catch(e){m.textContent='Download stopped: '+e.message;$$('[data-pull]').forEach(x=>x.disabled=false)}});
  $('#wipe').onclick=()=>{D={students:[],drops:[],schools:[],source:'empty',catTable:null,ctx:{},results:null};IMP.tables=[];renderStatus();$('#wipeMsg').textContent='Cleared. Load files in Your data, or reload the page to bring back the sample data.'}};
