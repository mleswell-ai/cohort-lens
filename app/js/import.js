/* Cohort Lens — flexible importer and the "Your data" view.
   Accepts CSV, TSV, semicolon files and Excel workbooks; one row per student (wide: a column per subject) or one row per
   student-subject (long). Columns are recognised from common MIS export headings; the user can correct any column before import.
   Nothing leaves the browser. The optional local-model helper sends only headings and masked example values, never names or IDs. */

const IMP={tables:[],mode:'replace',msg:'',unk:{},autoPack:false};
const ROLES=[['ignore','Ignore'],['id','Student ID / UPN'],['name','Full name'],['forename','First name'],['surname','Surname'],['school','School'],['year','Leaving year (cohort)'],['form','Form / tutor group'],['gender','Gender'],['dis','Disadvantaged / PP / FSM6'],['send','SEND status'],['eal','EAL / first language'],['ks2','KS2 average scaled score'],['ks2r','KS2 reading'],['ks2m','KS2 maths'],['catm','CAT4 mean'],['catv','CAT4 verbal'],['catq','CAT4 quantitative'],['catn','CAT4 non-verbal'],['cats','CAT4 spatial'],['att','Attendance %'],['intv','Intervention(s)'],['drop','Data drop'],['subject','Subject (one row per subject)'],['grade','Grade (one row per subject)'],['target','Target (one row per subject)'],['class','Class (one row per subject)'],['sgrade','Grade column for a subject'],['starget','Target column for a subject']];
const RX=[['id',/^(upn|adno|adm no|admission no|admission number|student id|pupil id|id|candidate no|candidate number|uln|student number|pupil number|mis id|student code|unique pupil number)$/],
 ['name',/^(name|student name|pupil name|full name|student|pupil|legal name|display name|chosen name)$/],['forename',/(forename|first name|given name|preferred name)/],['surname',/(surname|last name|family name)/],
 ['school',/^(school|academy|school name|establishment|establishment name|site|campus)$/],['year',/^(leaving year|year of leaving|leavers? year|cohort|cohort year|exam year|exam series|year of exam|ks4 year|gcse year|academic year|year left|year leaving)$/],['form',/^(form|form group|reg|reg group|registration group|tutor group|tutor|year form)$/],['gender',/^(gender|sex)$/],
 ['dis',/(disadvantaged|pupil premium|^pp\b|fsm ?6|ever ?6|^fsm$|free school meals|^dis$)/],['send',/(^sen\b|^send\b|^sen status|special educational)/],['eal',/(^eal\b|first language|english as an additional)/],
 ['ks2r',/(ks2|key stage 2).*(read)/],['ks2m',/(ks2|key stage 2).*(math|mat\b)/],['ks2',/(ks2|key stage 2|prior attainment)/],
 ['catn',/cat.*non ?verbal/],['catv',/cat.*verbal/],['catq',/cat.*quant/],['cats',/cat.*spatial/],['catm',/(cat.*(mean|overall|average|sas))|^cat ?4?$/],
 ['att',/(attendance|attend|% present|^att\b)/],['intv',/(intervention|tutoring|^ntp|catch ?up|support programme)/],
 ['drop',/^(drop|data drop|data collection|collection|assessment point|assessment|point|term|period|dc|reporting period|cycle)$/],
 ['subject',/^(subject|course|qualification|subject name|course name|qualification title)$/],
 ['grade',/^(grade|result|results|current grade|working at|working at grade|wag|cwag|predicted|predicted grade|prediction|assessment grade|teacher assessment|ta)$/],
 ['target',/^(target|target grade|tgt|fft target|fft20|fft 20|aspirational target|minimum target grade|mtg)$/],['class',/^(class|class code|teaching group|set|group|class group)$/]];
const NOISE=/\b(grade|grades|current|predicted|prediction|pred|wag|cwag|working at|wa|gcse|9 1|level 2|l2|result|results|teacher assessment|ta|target|tgt|fft|fft20|fft50|aspirational|aspiration|minimum|expected|mtg|estimate)\b/g;
const TIMEISH=/(y\d{1,2}|year \d|autumn|spring|summer|mock|term|dc\d|drop|nov|dec|jan|feb|mar|apr|may|jun|jul|sep|oct|result|final|pred|ppe|exam|\b20\d\d)/;
const hn=h=>String(h??'').toLowerCase().replace(/[^a-z0-9%&*]+/g,' ').trim();
const cleanName=h=>String(h).replace(/\(.*?\)|\[.*?\]/g,' ').replace(new RegExp(NOISE.source,'gi'),' ').replace(/[^A-Za-z0-9&]+$/,'').replace(/\s+/g,' ').trim()||String(h).trim();
/* chronological order for drop names like 'Y10 Summer', 'Y11 Nov mock', 'Results'; unknown names keep their order */
function dropKey(d){const t=d.toLowerCase(),y=t.match(/y(?:ear)?\s?(\d{1,2})/);if(!y)return null;const term=/result|actual|final|outcome/.test(t)?4:/summer|may|jun|jul/.test(t)?3:/spring|jan|feb|mar|apr/.test(t)?2:/autumn|sep|oct|nov|dec/.test(t)?1:/mock|ppe/.test(t)?1.5:2.5;return+y[1]*10+term}
function sortDrops(a){return a.map((d,i)=>({d,i,k:dropKey(d)})).sort((x,y)=>x.k!=null&&y.k!=null?x.k-y.k:x.i-y.i).map(x=>x.d)}
const titled=s=>s.replace(/\b\w/g,c=>c.toUpperCase()).replace(/\bY(\d+)/gi,'Y$1');

/* ---------- reading files ---------- */
let XLSX_P=null;
function loadXLSX(){if(window.XLSX)return Promise.resolve(window.XLSX);return XLSX_P??=new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='vendor/xlsx.full.min.js';sc.onload=()=>ok(window.XLSX);sc.onerror=()=>{XLSX_P=null;no(new Error('Could not load the Excel reader. Save the sheet as CSV and try again.'))};document.head.appendChild(sc)})}
function parseDelimited(t){t=t.replace(/^﻿/,'');const first=t.split(/\r?\n/).slice(0,5).join('\n');
  const dl=[',',';','\t','|'].map(d=>[d,(first.match(new RegExp(d==='|'?'\\|':d,'g'))||[]).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const rows=[];let r=[],f='',q=false;for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;else if(c===dl){r.push(f);f=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;r.push(f);rows.push(r);r=[];f=''}else f+=c}
  if(f||r.length){r.push(f);rows.push(r)}return rows.filter(r=>r.some(x=>String(x).trim()))}
async function readAny(file){const ext=file.name.split('.').pop().toLowerCase(),base=file.name.replace(/\.[^.]+$/,'');
  if(['xlsx','xlsm','xls','ods'].includes(ext)){const X=await loadXLSX();const wb=X.read(await file.arrayBuffer(),{type:'array'});
    return wb.SheetNames.map(n=>({name:wb.SheetNames.length>1?base+' · '+n:base,rows:X.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:false,defval:''}).filter(r=>r.some(x=>String(x).trim()))})).filter(t=>t.rows.length>1)}
  let text=await file.text();if(text.includes('�')){try{text=new TextDecoder('windows-1252').decode(await file.arrayBuffer())}catch(e){}}
  return[{name:base,rows:parseDelimited(text)}]}

/* ---------- recognising columns ---------- */
function headerRow(rows){for(let i=0;i<Math.min(10,rows.length);i++){const r=rows[i].map(x=>String(x).trim());const filled=r.filter(Boolean);
  if(filled.length>=2&&filled.filter(x=>isNaN(+x)).length>=filled.length*.6)return i}return 0}
function guessRoles(headers,body){return headers.map((h0,i)=>{const h=hn(h0),vals=body.slice(0,80).map(r=>String(r[i]??'').trim()).filter(Boolean);
  for(const[role,re]of RX)if(re.test(h))return{h:h0,role};
  if(/^(year|yr)$/.test(h)&&vals.length&&vals.every(v=>yearFrom(v)))return{h:h0,role:'year'};
  const subj=matchSubject(h.replace(NOISE,' ')),isT=/\b(target|tgt|fft|aspiration|aspirational|mtg|minimum expected)\b/.test(h);
  const gv=vals.map(gradeVal),gShare=vals.length?gv.filter(v=>v!==undefined&&v!=null).length/vals.length:0,big=vals.some(v=>+v>9&&!isNaN(+v));
  if((subj&&(gShare>=.4||!vals.length))||(!subj&&gShare>=.7&&!big&&vals.length>=3)){
    let rest=h.replace(NOISE,' ');if(subj)for(const a of SUBJ_ALIAS[subj].slice().sort((a,b)=>b.length-a.length))rest=(' '+rest+' ').replace(' '+a+' ',' ');
    rest=rest.replace(/\s+/g,' ').trim();const drop=TIMEISH.test(rest)?titled(rest):'';
    return{h:h0,role:isT?'starget':'sgrade',subj:subj||'new:'+cleanName(h0),drop}}
  return{h:h0,role:'ignore'}})}
function makeTable(name,rows){const hi=headerRow(rows),headers=rows[hi].map(x=>String(x).trim()),body=rows.slice(hi+1);
  const cols=guessRoles(headers,body);const has=r=>cols.some(c=>c.role===r);
  return{name,headers,body,cols,drop:has('drop')?'':(TIMEISH.test(hn(name))?titled(name):''),school:has('school')?'':'',year:has('year')?'':String(yearFrom(name)||''),layout:has('subject')&&has('grade')?'long':'wide'}}

/* ---------- building students ---------- */
const yesish=v=>/^(y|yes|true|1|pp|fsm|fsm6|disadvantaged|ever ?6|e6|x|✓)$/i.test(String(v).trim());
function parseSend(v){v=String(v).trim();if(!v)return null;if(/ehc|^e$|statement/i.test(v))return'E';if(/^(n|no|none|not sen|-)$/i.test(v))return'N';return'K'}
function parseGender(v){v=String(v).trim();return/^(f|girl|female|w)/i.test(v)?'F':/^(m|boy|male)/i.test(v)?'M':null}
const numv=v=>{const n=parseFloat(String(v).replace('%',''));return isNaN(n)?null:n};
function buildTables(tables,base){const by=new Map(),drops=[...(base?.drops||[])],schools=[...(base?.schools||[])],unk={};let rowsUsed=0,skipped=0;
  if(base)base.students.forEach(s=>by.set(s.id,s));
  const addDrop=d=>{if(d&&!drops.includes(d))drops.push(d)};
  for(const t of tables){const ix={};t.cols.forEach((c,i)=>{if(!['sgrade','starget','ignore'].includes(c.role)&&ix[c.role]==null)ix[c.role]=i});
    const get=(row,r)=>ix[r]==null?'':String(row[ix[r]]??'').trim();const long=ix.subject!=null&&ix.grade!=null;
    const subjOf=c=>c.subj?.startsWith('new:')?addSubject(c.subj.slice(4)||cleanName(c.h)):SUB[c.subj]||addSubject(cleanName(c.h));
    for(const row of t.body){let id=get(row,'id'),name=get(row,'name')||[get(row,'forename'),get(row,'surname')].filter(Boolean).join(' ');
      const school=get(row,'school')||t.school||'My School';if(!id&&!name){skipped++;continue}
      if(!id)id='N-'+(school+'|'+name).toLowerCase();rowsUsed++;
      let s=by.get(id);if(!s){s={id,name:name||id,school,form:'',gender:'U',dis:false,send:'N',eal:false,ks2:null,cat:null,att:null,intv:[],targets:{},grades:{},cls:{}};by.set(id,s)}
      const yr=yearFrom(get(row,'year'))||yearFrom(t.year)||yearFrom(get(row,'drop')||t.drop)||null;if(yr)s.year=yr;else if(!s.year)s.year=curLeavers();
      if(!schools.includes(s.school))schools.push(s.school);
      if(name)s.name=name;const fm=get(row,'form');if(fm)s.form=fm;const g=parseGender(get(row,'gender'));if(g)s.gender=g;
      if(ix.dis!=null)s.dis=yesish(get(row,'dis'));const sd=parseSend(get(row,'send'));if(sd)s.send=sd;
      if(ix.eal!=null){const v=get(row,'eal');s.eal=/first language/.test(hn(t.headers[ix.eal]))?!!v&&!/^english/i.test(v)&&!/^(eng|en)$/i.test(v):yesish(v)}
      const k=numv(get(row,'ks2')),kr=numv(get(row,'ks2r')),km=numv(get(row,'ks2m'));if(k!=null&&k>=70)s.ks2=k;else if(kr!=null&&km!=null)s.ks2=(kr+km)/2;
      const cb={v:numv(get(row,'catv')),q:numv(get(row,'catq')),n:numv(get(row,'catn')),s:numv(get(row,'cats'))};let cm=numv(get(row,'catm'));const cv=Object.values(cb).filter(x=>x!=null);
      if(cm==null&&cv.length===4)cm=Math.round(avg(cv));if(cm!=null&&cm>=50)s.cat={...cb,mean:cm};
      let at=numv(get(row,'att'));if(at!=null){if(at<=1)at*=100;s.att=clamp(at,0,100)}
      get(row,'intv').split(/[;,|]/).map(x=>x.trim()).filter(x=>x&&!/^(n|no|none|-)$/i.test(x)).forEach(x=>{if(!s.intv.includes(x))s.intv.push(x)});
      const put=(sub,drop,raw,kind)=>{const v=gradeVal(raw);if(v===undefined){const key=String(raw).trim();unk[key]=(unk[key]||0)+1;return}if(v==null)return;
        if(kind==='t'){s.targets[sub.code]=v;return}if(!drop)drop='Imported';if(s.year!==curLeavers()&&!yearFrom(drop))drop=drop+' '+s.year;addDrop(drop);(s.grades[drop]??={})[sub.code]=v};
      if(long){const sj=get(row,'subject');if(sj){const sub=subjFor(sj),dr=get(row,'drop')||t.drop;put(sub,dr,get(row,'grade'),'g');if(ix.target!=null)put(sub,dr,get(row,'target'),'t');const cl=get(row,'class');if(cl)s.cls[sub.code]=cl}}
      t.cols.forEach((c,i)=>{if(c.role!=='sgrade'&&c.role!=='starget')return;const raw=row[i];if(raw==null||String(raw).trim()==='')return;put(subjOf(c),c.drop||t.drop,raw,c.role==='starget'?'t':'g')})}}
  return{students:[...by.values()],drops:sortDrops(drops),schools,unk,rowsUsed,skipped}}
function applyImport(){const r=buildTables(IMP.tables,IMP.mode==='add'?D:null);
  if(!r.students.length||!r.drops.length)throw new Error('No grades were found. Check that at least one column is marked as a grade and has a data drop.');
  D={students:r.students,drops:r.drops,schools:r.schools,source:'upload',catTable:D.catTable,ctx:{},results:IMP.mode==='add'?D.results:null,marked:IMP.mode==='add'?D.marked:{},years:[],dropYear:{}};compute();IMP.unk=r.unk;
  IMP.msg=`Imported ${r.students.length} students, ${r.drops.length} data drop${r.drops.length===1?'':'s'} (${r.drops.join(', ')}) and ${r.schools.length} school${r.schools.length===1?'':'s'}.${r.skipped?` ${r.skipped} rows had no name or ID and were skipped.`:''}`;
  IMP.tables=[];return r}

/* ---------- optional: ask the local model to suggest a mapping (headings + masked examples only) ---------- */
const PII_HEAD=/(name|upn|\bid\b|adno|admission|dob|birth|address|post ?code|email|phone|uln|candidate)/i;
function mapPrompt(t){const cols=t.headers.map((h,i)=>({i,heading:h,examples:PII_HEAD.test(h)?['(withheld)']:[...new Set(t.body.slice(0,40).map(r=>String(r[i]??'').trim()).filter(Boolean))].slice(0,4).map(v=>v.length>24?v.slice(0,24):v)}));
  return`You map columns from an English secondary school's assessment export to roles for an analytics tool. Reply with ONLY a JSON array, one object per column: {"i":index,"role":role,"subject":code_or_null,"drop":string_or_null}.
Roles: ${ROLES.map(r=>r[0]).join(', ')}. Use sgrade/starget for a column holding grades/targets for one subject (wide layout) and give "subject" as one of these codes when it fits: ${SUBJ.map(s=>s.code+'='+s.name).join('; ')}; otherwise "new:Subject Name". Give "drop" only if the heading names an assessment point (e.g. "Y11 Mock"). Use ignore for anything else.
Columns: ${JSON.stringify(cols)}`}
function applyMap(t,text,msg){const m=text.match(/\[[\s\S]*\]/);if(!m){msg.textContent='The model did not return a usable answer.';return}let arr;try{arr=JSON.parse(m[0])}catch(e){msg.textContent='The model did not return a usable answer.';return}let n=0;
  for(const x of arr){const c=t.cols[x.i];if(!c||!ROLES.some(r=>r[0]===x.role))continue;c.role=x.role;if(x.subject)c.subj=x.subject;if(x.drop)c.drop=String(x.drop);n++}
  IMP.msg=`Your local model suggested roles for ${n} columns. Check them below, then import.`;render()}

/* ---------- data health (Making Data Work principles + completeness) ---------- */
function health(){const out=[],n=D.students.length;if(!n)return out;
  const last=D.drops[D.drops.length-1],yr={};D.drops.filter(d=>!isResultName(d)).forEach(d=>{const m=d.match(/y(?:ear)?\s?(\d{1,2})/i);const k=D.dropYear[d]+'|'+(m?'Y'+m[1]:'all');yr[k]=(yr[k]||0)+1});
  for(const[k,v]of Object.entries(yr)){const[y,g]=k.split('|');if(v>3)out.push(['warn',`${v} data drops for the ${y} leavers${g==='all'?'':' in '+g}. The DfE's Making Data Work report, accepted by DfE and Ofsted, advises no more than two or three attainment data collections a year.`])}
  if(D.years.length>1)out.push(['ok',`${D.years.length} cohorts loaded (${D.years.join(', ')}): long-term trends are available.`]);else out.push(['warn','Only one cohort is loaded. Add previous years\' results (with a leaving year) to see long-term trends.']);
  const pc=f=>Math.round(100*D.students.filter(f).length/n);
  const k2=pc(s=>s.ks2==null),ct=pc(s=>!s.cat),tg=pc(s=>!Object.keys(s.targets).length),few=pc(s=>s.grades[last]&&Object.keys(s.grades[last]).length<8);
  out.push([k2>20?'warn':'ok',`${100-k2}% of students have a KS2 score${k2?`; ${k2}% will have no Progress 8${ct<k2?', but CAT8 covers many of them':''}.`:'.'}`]);
  out.push([ct>50?'warn':'ok',`${100-ct}% have CAT4 scores.`]);
  if(tg)out.push(['warn',`${tg}% of students have no targets, so "vs target" figures leave them out.`]);
  if(few)out.push(['warn',`${few}% of students have fewer than 8 grades at ${esc(last)}, so some Attainment 8 slots are empty.`]);
  const extra=SUBJ.filter(s=>s.slot==='OP'&&!SUBJ_ALIAS[s.code]&&D.students.some(st=>Object.values(st.grades).some(g=>g[s.code]!=null)));
  if(extra.length)out.push(['warn',`Treated as open-bucket subjects (not EBacc): ${extra.map(s=>esc(s.name)).join(', ')}.`]);
  const u=Object.entries(IMP.unk);if(u.length)out.push(['warn',`Unrecognised grade values were skipped: ${u.slice(0,8).map(([k,v])=>`"${esc(k)}" ×${v}`).join(', ')}.`]);
  if(D.students.some(s=>s.att!=null))out.push(['ok',`Attendance loaded for ${100-pc(s=>s.att==null)}% of students.`]);
  return out}

/* ---------- the view ---------- */
V.data=()=>{const H=health();return`<h1>Your data and the methods</h1>
  <p class="lede">Add whatever your MIS exports: CSV or Excel, one row per student or one row per subject, columns in any order. Cohort Lens works out what each column holds and shows you before importing. Files stay in this browser and are cleared when you reload.</p>
  <div class="grid2"><div>
  <section class="panel"><h2>1. Add files</h2>
   <div class="drop" id="dz"><b>Drop files here</b> or choose them. You can add several at once, for example one file per data drop.<input type="file" id="file" multiple accept=".csv,.tsv,.txt,.xlsx,.xls,.xlsm,.ods" aria-label="Choose data files"></div>
   <div class="inline"><label>When importing<select id="mode"><option value="replace" ${IMP.mode==='replace'?'selected':''}>Replace the current data</option><option value="add" ${IMP.mode==='add'?'selected':''}>Add to the current data (new drop, school or year)</option></select></label>
   <label style="display:flex;align-items:center;gap:8px;font-size:15px"><input type="checkbox" id="autopack" ${IMP.autoPack?'checked':''} style="width:20px;height:20px"> Build the full report pack after import</label></div>
   <p id="msg" role="status">${esc(IMP.msg)}</p></section>
  ${IMP.tables.map((t,ti)=>`<section class="panel"><h2>2. Check the columns: ${esc(t.name)}</h2>
   <p class="note">${t.body.length} rows · looks like ${t.layout==='long'?'one row per student and subject':'one row per student with a column per subject'}.</p>
   <div class="inline">${!t.cols.some(c=>c.role==='drop')?`<label>Data drop name (used where a column doesn't name one)<input type="text" data-t="${ti}" data-f="drop" value="${esc(t.drop)}" placeholder="e.g. Y11 Nov mock"></label>`:''}
   ${!t.cols.some(c=>c.role==='year')?`<label>Leaving year (the summer these students sit GCSEs)<input type="text" inputmode="numeric" data-t="${ti}" data-f="year" value="${esc(t.year)}" placeholder="${curLeavers()} if blank" style="width:150px"></label>`:''}
   ${!t.cols.some(c=>c.role==='school')?`<label>School name<input type="text" data-t="${ti}" data-f="school" value="${esc(t.school)}" placeholder="e.g. Fictional School A"></label>`:''}
</div>${aiOn()?aiPanel('map'+ti,'Ask your local model to suggest roles'):''}
   <div class="scroll"><table class="map"><thead><tr><th>Column</th><th>Examples</th><th>Role</th><th>Subject</th><th>Drop</th></tr></thead><tbody>
   ${t.cols.map((c,ci)=>{const ex=[...new Set(t.body.slice(0,30).map(r=>String(r[ci]??'').trim()).filter(Boolean))].slice(0,3).join(' · ');const sg=c.role==='sgrade'||c.role==='starget';
     return`<tr><td>${esc(c.h)}</td><td class="ex" title="${esc(ex)}">${esc(ex)}</td><td><select data-t="${ti}" data-c="${ci}" data-f="role" aria-label="Role for ${esc(c.h)}">${ROLES.map(r=>`<option value="${r[0]}" ${r[0]===c.role?'selected':''}>${r[1]}</option>`).join('')}</select></td>
     <td>${sg?`<select data-t="${ti}" data-c="${ci}" data-f="subj" aria-label="Subject for ${esc(c.h)}">${SUBJ.map(s=>`<option value="${s.code}" ${s.code===c.subj?'selected':''}>${esc(s.name)}</option>`).join('')}<option value="new:${esc(cleanName(c.h))}" ${c.subj?.startsWith('new:')?'selected':''}>New subject: ${esc(cleanName(c.h))}</option></select>`:''}</td>
     <td>${c.role==='sgrade'?`<input type="text" data-t="${ti}" data-c="${ci}" data-f="cdrop" value="${esc(c.drop||'')}" placeholder="default" style="min-height:38px;width:130px;border:1px solid var(--line);border-radius:6px;background:var(--panel);color:var(--ink);padding:0 8px">`:''}</td></tr>`}).join('')}
   </tbody></table></div>
   <div class="toolbar" style="margin-top:12px"><button class="primary" data-go="1">Import ${IMP.tables.length>1?'all files':'this file'}</button><button data-rm="${ti}">Remove this file</button></div></section>`).join('')}
  ${vaultPanel()}
  <section class="panel"><h2>Data health</h2>${H.map(([k,m])=>`<div class="${k}">${m}</div>`).join('')||'<p>No data loaded.</p>'}
   <p class="note">Currently loaded: ${D.source==='demo'?'sample data':'your files'} · ${D.students.length} students · ${D.years.length} cohort${D.years.length===1?'':'s'} · ${D.drops.length} data drops · ${D.schools.length} school${D.schools.length===1?'':'s'}.</p>
   <div class="toolbar"><button id="tpl">Get a blank template</button><button id="reset">Restore sample data</button><span class="note" id="tplMsg"></span></div></section>
  <section class="panel"><h2>Benchmarks</h2><p class="note">Update these when the DfE publishes new figures. Saved on this device.</p>
   <div class="inline">${[['a8','National Attainment 8',NAT.a8],['em5','National 5+ English & maths %',NAT.em5],['disa8','Disadvantaged A8',NAT.dis.a8],['disem5','Disadvantaged 5+ E&M %',NAT.dis.em5],['otha8','Non-disadvantaged A8',NAT.oth.a8],['othem5','Non-disadvantaged 5+ E&M %',NAT.oth.em5]].map(([k,l,v])=>`<label>${l}<input type="text" inputmode="decimal" data-nat="${k}" value="${v}" style="width:120px"></label>`).join('')}</div>
   <div class="inline"><label>Label<input type="text" id="natLabel" value="${esc(NAT.label)}" style="width:260px"></label></div>
   <p>Progress 8 estimates: <b>${PAG===null?'':PAG.length} prior attainment groups</b> ${JSON.stringify(PAG)===JSON.stringify(BUILTIN.pag)?'(DfE revised 2024, built in)':'(your uploaded table)'}. To update, load a CSV with columns <code>ks2_upper, a8, english, maths, ebacc, open</code>, one row per group.</p>
   <div class="toolbar"><input type="file" id="pagFile" accept=".csv,text/csv" aria-label="Choose a DfE estimates CSV"><button id="benchReset">Restore built-in benchmarks</button><span class="note" id="benchMsg"></span></div></section>
  <section class="panel"><h3>Optional: national CAT4 estimates</h3>
   <p>CAT8 is benchmarked within your loaded data by default. If you have a national table of expected Attainment 8 by mean CAT4 score (for example from FFT or GL Assessment), load it with columns <code>cat_mean, a8_estimate</code>.</p>
   <p><input type="file" id="catfile" accept=".csv,text/csv" aria-label="Choose a CAT4 estimates CSV"></p><p id="catmsg" role="status">${D.catTable?`Using your CAT4 table (${D.catTable.length} rows). <button id="catclear">Go back to in-data benchmarking</button>`:''}</p></section>
  </div>
  <section class="panel"><h2>How the figures are calculated, and why</h2><ul class="find">
   <li><b>Attainment 8</b>: English double-weighted when both language and literature are taken; maths double-weighted; best three EBacc subjects (combined science fills two); best three remaining.</li>
   <li><b>Progress 8</b>: (Attainment 8 − DfE estimate for the KS2 prior attainment group) ÷ 10, using the revised 2024 estimates. Elements: English and maths ÷ 2, EBacc and open ÷ 3. Extreme negative scores are not capped.</li>
   <li><b>Confidence intervals and bands</b>: 1.96 × national standard deviation ÷ √students. Groups under ${MIN_N} students are suppressed and under ${CAUTION_N} flagged, because small groups swing on one or two students.</li>
   <li><b>CAT8</b>: following FFT Education Datalab, Attainment 8 compared with students who had a similar mean CAT4 score.</li>
   <li><b>CVA</b>: a linear model adjusting for starting point, disadvantage, SEND, EAL and gender, fitted across everything loaded.</li>
   <li><b>Grade chances, not flight paths</b>: research shows few pupils progress in a straight line, and that only around half of teacher predictions match the final grade exactly, though most are within one grade. So Cohort Lens shows the chance of each outcome and a likely range for headline figures. The default uncertainty comes from published research and can be recalibrated from your own results in the Accuracy view.</li>
   <li><b>Attendance</b>: shown alongside outcomes because national analyses find a consistent negative link between absence and attainment, which is an association, not proof of cause.</li>
   <li><b>Intervention impact</b>: each student's change is compared with students who started at the same grade with the same disadvantage status, as EEF evaluations use comparison groups. It is not a randomised trial, so treat results as indicative.</li>
   <li><b>National figures</b>: DfE KS4 performance 2025/26, provisional.</li></ul>
   <p class="note">Sources are listed in the project's methods file. Ofsted doesn't use schools' internal progress data, so this is for leaders' own decisions, not for showing inspectors.</p></section></div>`};
V.data.after=()=>{vaultWire();const dz=$('#dz'),inp=$('#file');
  const take=async files=>{const m=$('#msg');m.textContent='Reading…';try{for(const f of files){const ts=await readAny(f);ts.forEach(t=>IMP.tables.push(makeTable(t.name,t.rows)))}IMP.msg=`Read ${files.length} file${files.length>1?'s':''}. Check the columns below, then import.`}catch(e){IMP.msg='Could not read that file: '+e.message}render()};
  inp.onchange=e=>take([...e.target.files]);
  dz.ondragover=e=>{e.preventDefault();dz.classList.add('over')};dz.ondragleave=()=>dz.classList.remove('over');dz.ondrop=e=>{e.preventDefault();dz.classList.remove('over');take([...e.dataTransfer.files])};
  $('#mode').onchange=e=>IMP.mode=e.target.value;$('#autopack').onchange=e=>IMP.autoPack=e.target.checked;
  $$('[data-t]').forEach(el=>{el.onchange=()=>{const t=IMP.tables[el.dataset.t],c=t.cols[el.dataset.c],f=el.dataset.f;
    if(f==='drop')t.drop=el.value.trim();else if(f==='school')t.school=el.value.trim();else if(f==='year')t.year=el.value.trim();else if(f==='role'){c.role=el.value;if((c.role==='sgrade'||c.role==='starget')&&!c.subj)c.subj=matchSubject(hn(c.h))||'new:'+cleanName(c.h);render()}else if(f==='subj')c.subj=el.value;else if(f==='cdrop')c.drop=el.value.trim()}});
  IMP.tables.forEach((t,ti)=>aiWire('map'+ti,()=>mapPrompt(t),x=>applyMap(t,x,$('#map'+ti+'-m'))));
  $$('[data-rm]').forEach(b=>b.onclick=()=>{IMP.tables.splice(+b.dataset.rm,1);render()});
  $$('[data-go]').forEach(b=>b.onclick=()=>{try{applyImport();fillFilters();if(IMP.autoPack){RP.type='pack';location.hash='reports'}else render()}catch(e){IMP.msg=e.message;render()}});
  $('#catfile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const rows=parseDelimited(await f.text());const h=rows[0].map(hn),a=h.indexOf('cat mean'),b=h.indexOf('a8 estimate');if(a<0||b<0)throw new Error('needs columns cat_mean and a8_estimate');
    D.catTable=rows.slice(1).map(r=>[numv(r[a]),numv(r[b])]).filter(r=>r[0]!=null&&r[1]!=null).sort((x,y)=>x[0]-y[0]);compute();render()}catch(err){$('#catmsg').textContent='Could not read that file: '+err.message}};
  if($('#catclear'))$('#catclear').onclick=()=>{D.catTable=null;compute();render()};
  $('#tpl').onclick=()=>offer('cohort-lens-template.csv',TEMPLATE,$('#tplMsg'));
  $$('[data-nat]').forEach(el=>el.onchange=()=>{const v=parseFloat(el.value);if(isNaN(v)){$('#benchMsg').textContent='Please enter a number.';return}const k=el.dataset.nat;
    if(k==='a8')NAT.a8=v;else if(k==='em5')NAT.em5=v;else if(k==='disa8')NAT.dis.a8=v;else if(k==='disem5')NAT.dis.em5=v;else if(k==='otha8')NAT.oth.a8=v;else if(k==='othem5')NAT.oth.em5=v;saveBench();$('#benchMsg').textContent='Saved.'});
  $('#natLabel').onchange=e=>{NAT.label=e.target.value.trim()||NAT.label;saveBench()};
  $('#pagFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const rows=parseDelimited(await f.text()),h=rows[0].map(hn),ix=k=>h.findIndex(x=>x.replace(/\s/g,'_')===k||x===k);
    const cols=['ks2_upper','a8','english','maths','ebacc','open'].map(ix);if(cols.some(i=>i<0))throw new Error('needs columns ks2_upper, a8, english, maths, ebacc, open');
    const t=rows.slice(1).map(r=>cols.map(i=>numv(r[i]))).filter(r=>r.every(v=>v!=null)).sort((a,b)=>a[0]-b[0]);if(t.length<10)throw new Error('expected at least 10 rows');
    PAG.splice(0,PAG.length,...t);saveBench();compute();render()}catch(err){$('#benchMsg').textContent='Could not use that file: '+err.message}};
  $('#benchReset').onclick=()=>{Object.assign(NAT,JSON.parse(JSON.stringify(BUILTIN.nat)));PAG.splice(0,PAG.length,...BUILTIN.pag.map(r=>r.slice()));try{localStorage.removeItem('cl-bench')}catch(e){}compute();render()};
  $('#reset').onclick=()=>{IMP.unk={};IMP.msg='Sample data restored.';demo();fillFilters();render()}};
const TEMPLATE='UPN,Forename,Surname,School,Leaving Year,Form,Gender,Pupil Premium,SEN,EAL,KS2 Reading,KS2 Maths,CAT4 Verbal,CAT4 Quantitative,CAT4 Non-verbal,CAT4 Spatial,Attendance %,Intervention,English Language,English Literature,Maths,Combined Science,History,French,Art,Maths Target\nA123456789012,Sample,Student,My School,'+curLeavers()+',11A,F,Y,N,N,104,105,98,104,107,111,94.5,Maths tutoring,5,6,4,5-4,6,3,7,6\n';
