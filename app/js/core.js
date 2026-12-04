/* Cohort Lens — core engine
   Helpers, subject rules, DfE estimates, Attainment 8 / Progress 8, CAT8, CVA, grade chances.
   All globals are deliberately simple (classic scripts share one global scope). Load order: core → demo → import → views → reports → main. */

/* ---------- helpers ---------- */
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const sdev=a=>{if(a.length<2)return null;const m=avg(a);return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-1))};
const pct=(a,b)=>b?100*a/b:null;
const f1=v=>v==null?'–':v.toFixed(1), f0p=v=>v==null?'–':Math.round(v)+'%';
const f2s=v=>v==null?'–':Math.abs(v)<.005?'0.00':(v>0?'+':'−')+Math.abs(v).toFixed(2);
const s1=v=>v==null?'–':Math.abs(v)<.05?'0.0':(v>0?'+':'−')+Math.abs(v).toFixed(1);
const gradeTxt=g=>g==null?'–':g===0?'U':(Number.isInteger(g)?String(g):g.toFixed(1));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const cls=v=>v==null||Math.abs(v)<.005?'':v<0?'down':'up';
const Phi=x=>{const t=1/(1+.2316419*Math.abs(x)),d=.3989423*Math.exp(-x*x/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return x>0?1-p:p};
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function gauss(r){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
const pearson=(a,b)=>{const n=a.length;if(n<3)return null;const ma=avg(a),mb=avg(b);let s=0,x=0,y=0;for(let i=0;i<n;i++){s+=(a[i]-ma)*(b[i]-mb);x+=(a[i]-ma)**2;y+=(b[i]-mb)**2}return s/Math.sqrt(x*y)};
const VERSION='6.0';
const MIN_N=5, CAUTION_N=10; // suppress groups under 5, flag under 10

/* ---------- subjects & rules ---------- */
const SUBJ=[['ENL','English Language','EN'],['ENT','English Literature','EN'],['MA','Maths','MA'],['CS','Combined Science','EB','sci',1],['BI','Biology','EB','sci'],['CH','Chemistry','EB','sci'],['PH','Physics','EB','sci'],['CO','Computer Science','EB','sci'],['HI','History','EB','hum'],['GE','Geography','EB','hum'],['FR','French','EB','lang'],['SP','Spanish','EB','lang'],['DE','German','EB','lang'],['RE','Religious Studies','OP'],['ART','Art & Design','OP'],['MU','Music','OP'],['DT','Design & Technology','OP'],['PE','PE','OP'],['DR','Drama','OP'],['BS','Business','OP'],['FN','Food & Nutrition','OP'],['ST','Statistics','OP'],['MED','Media Studies','OP'],['DA','Dance','OP'],['LA','Latin','EB','lang'],['EC','Economics','OP'],['CC','Classical Civilisation','OP'],['SOC','Sociology / Psychology','OP'],['FS','Film Studies','OP'],['AH','Ancient History','EB','hum'],['ENG','Engineering','OP']]
 .map(([code,name,slot,eb,dbl])=>({code,name,slot,eb:eb||null,dbl:!!dbl}));
const SUB=Object.fromEntries(SUBJ.map(s=>[s.code,s]));
/* aliases used by the flexible importer (lower case, whole words) */
const SUBJ_ALIAS={ENL:['english language','eng language','eng lang','english lang','en lang','englang','english'],ENT:['english literature','eng literature','eng lit','english lit','englit','literature'],MA:['mathematics','maths','math','ma'],
 CS:['combined science','science combined','comb sci','combined sci','double science','science double','trilogy','science trilogy','science'],BI:['biology','bio'],CH:['chemistry','chem'],PH:['physics','phys'],CO:['computer science','computing','comp sci','compsci','ict'],
 HI:['history','hist'],GE:['geography','geog'],FR:['french','fre'],SP:['spanish','spa'],DE:['german','ger'],RE:['religious studies','religious education','rs','re','rpe','philosophy and ethics'],ART:['art and design','art & design','fine art','art'],MU:['music'],DT:['design and technology','design & technology','design technology','d&t','dt'],PE:['physical education','gcse pe','pe'],DR:['drama'],BS:['business studies','business'],FN:['food preparation and nutrition','food and nutrition','food & nutrition','food tech','food'],ST:['statistics','stats'],MED:['media studies','media'],DA:['dance'],LA:['latin'],EC:['economics','econ'],CC:['classical civilisation','classical civilization','classics'],SOC:['sociology','psychology','social studies'],FS:['film studies','film'],AH:['ancient history'],ENG:['engineering']};
function addSubject(name){const code=(name.toUpperCase().replace(/[^A-Z0-9]+/g,'').slice(0,8))||'X';if(SUB[code])return SUB[code];const s={code,name:name.trim(),slot:'OP',eb:null,dbl:false};SUBJ.push(s);SUB[code]=s;return s}
function subjFor(x){const k=String(x).trim().toLowerCase();const s=SUBJ.find(s=>s.code.toLowerCase()===k||s.name.toLowerCase()===k);if(s)return s;
  const m=matchSubject(k);return m?SUB[m]:addSubject(String(x))}
function matchSubject(text){const t=' '+text.toLowerCase().replace(/[^a-z0-9&]+/g,' ').trim()+' ';let best=null,len=0;
  for(const[c,al]of Object.entries(SUBJ_ALIAS))for(const a of al){if(t.includes(' '+a+' ')&&a.length>len){best=c;len=a.length}}return best}

/* DfE revised 2024 Attainment 8 averages by KS2 prior attainment group (Secondary accountability measures, Annex J, table 40).
   [upper bound of KS2 average scaled score, A8, English, maths, EBacc, open] */
const PAG=[[82,15.96,3.86,2.39,4.37,5.35],[86,16.64,4.18,2.5,4.37,5.59],[87.5,19.02,4.76,3.07,5,6.19],[89,20.79,5.15,3.45,5.49,6.71],[90.5,22.01,5.37,3.75,5.86,7.03],[92,23.71,5.74,4.16,6.34,7.48],[93,25.02,6.02,4.48,6.67,7.84],[94,26.43,6.34,4.82,7.06,8.22],[95,27.65,6.55,5.13,7.44,8.53],[96,29.13,6.82,5.51,7.92,8.89],[97,30.24,7.03,5.78,8.2,9.23],[98,32.3,7.46,6.24,8.82,9.78],[99,33.78,7.73,6.56,9.29,10.19],[100,35.47,8.06,6.95,9.81,10.65],[101,37.27,8.39,7.32,10.39,11.18],[102,38.94,8.72,7.68,10.9,11.65],[103,41.03,9.1,8.13,11.59,12.2],[104,42.98,9.47,8.52,12.23,12.75],[105,45.13,9.85,8.98,12.95,13.35],[106,47.46,10.28,9.45,13.74,13.99],[107,49.77,10.7,9.93,14.51,14.63],[108,52.57,11.17,10.53,15.48,15.39],[109,55.3,11.66,11.09,16.38,16.18],[110,57.61,12.06,11.57,17.16,16.82],[111,60.22,12.5,12.12,18.06,17.54],[112,62.87,12.99,12.63,18.92,18.33],[113,65.48,13.39,13.2,19.81,19.07],[114,68.16,13.82,13.77,20.73,19.84],[115,70.61,14.23,14.29,21.53,20.56],[116,73.17,14.6,14.91,22.36,21.31],[117,75.47,14.95,15.42,23.1,21.99],[118,77.28,15.27,15.77,23.69,22.55],[119,79.75,15.7,16.26,24.42,23.37],[120,82.03,16.15,16.71,25.02,24.15]];
const SD={p8:1.415869,pen:1.613526,pma:1.4865,peb:1.636842,pop:1.616183}; // DfE revised 2024 national SDs (table 32)
const NAT={label:'England 2025/26 (provisional)',a8:46.2,em5:46.3,em4:64.8,dis:{a8:35.6,em5:27.5},oth:{a8:50.7,em5:54.3},genderA8:3.9,ealA8:3.1,ehcpA8:19.6};
/* Benchmarks can be updated by the school when DfE publishes new figures (Your data > Benchmarks); kept on this device. */
const BUILTIN={nat:JSON.parse(JSON.stringify(NAT)),pag:PAG.map(r=>r.slice())};
try{const b=JSON.parse(localStorage.getItem('cl-bench')||'null');if(b?.nat)Object.assign(NAT,b.nat);if(Array.isArray(b?.pag)&&b.pag.length>=10)PAG.splice(0,PAG.length,...b.pag)}catch(e){}
const saveBench=()=>{try{localStorage.setItem('cl-bench',JSON.stringify({nat:NAT,pag:PAG}))}catch(e){}};
/* National comparator for a cohort: the DfE figures for the summer it left; for cohorts still in school, the latest published year
   (NAT, which the school can edit). natFor(y).y says which year was used. */
const NAT_LATEST=Math.max(...Object.keys(NATY).map(Number));
const NATC={};
function natFor(y){if(!y||y>=NAT_LATEST||!NATY[y])return Object.assign(NAT,{y:NAT_LATEST,est:!y||y>NAT_LATEST});
  if(NATC[y])return NATC[y];const r=NATY[y],g=k=>r[k]||{};
  return NATC[y]={y,est:false,label:`England ${y-1}/${String(y).slice(2)} (${r.v.toLowerCase()})${y<=2022&&y>=2020?', pandemic grading':''}`,a8:g('all').a8,em5:g('all').em5,em4:g('all').em4,dis:{a8:g('dis').a8,em5:g('dis').em5},oth:{a8:g('oth').a8,em5:g('oth').em5},genderA8:+(g('f').a8-g('m').a8).toFixed(1),ealA8:+(g('eal').a8-g('eng').a8).toFixed(1),ehcpA8:NAT.ehcpA8}}
const NB=()=>natFor(typeof st!=='undefined'?st.year:null);
function pagOf(k){if(k==null)return null;const r=Math.round(k*2)/2;let i=PAG.findIndex(p=>r<=p[0]);if(i<0)i=33;const p=PAG[i];return{pag:i+1,a8:p[1],en:p[2],ma:p[3],eb:p[4],op:p[5]}}
function band(v,ci){if(v==null||ci==null)return null;if(v-ci>0)return v>=.5?['Well above average','wa']:['Above average','a'];if(v+ci<0)return v<=-.5?['Well below average','wb']:['Below average','b'];return['Average','av']}
const bandTag=b=>b?`<span class="tag band-${b[1]}">${b[0]}</span>`:'';

/* ---------- grades: accept almost anything a school system exports ---------- */
const LEGACY={'A*':8.5,'A':7,'B':5.5,'C':4,'D':3,'E':2,'F':1.5,'G':1}; // DfE legacy GCSE point equivalents
const VOC={'DISTINCTION*':8.5,'DISTINCTIONSTAR':8.5,'L2D*':8.5,'D*':8.5,'DISTINCTION':7,'L2D':7,'DIST':7,'MERIT':5.5,'L2M':5.5,'PASS':4,'L2P':4}; // Level 2 technical awards
const NOGRADE=new Set(['','X','ABS','ABSENT','N/A','NA','NE','Q','-','—','?','TBC','NOTENTERED','NOT ENTERED','WITHDRAWN','W','NULL']);
function gradeVal(v){if(v==null)return null;let s=String(v).trim().toUpperCase();if(NOGRADE.has(s))return null;
  s=s.replace(/^GRADE\s*/,'').replace(/\s+/g,'');if(NOGRADE.has(s))return null;
  if(s==='U'||s==='0')return 0;
  if(VOC[s]!=null)return VOC[s];if(LEGACY[s]!=null)return LEGACY[s];
  let m=s.match(/^([1-9])[-\/]([1-9])$/);if(m)return(+m[1]+ +m[2])/2;          // 5-4 double award, 5/6 borderline
  m=s.match(/^([1-9])(?:[+\-=]|\.?[abc])?$/i);if(m)return+m[1];                   // 5+, 5-, 5=, 5a
  m=s.match(/^([1-9])\.\d+$/);if(m)return clamp(+s,0,9);                          // 4.5
  return undefined} // undefined = unrecognised (counted as a warning)

/* ---------- Attainment 8 ---------- */
function attain8(res){ // res: [{s,g}] -> element points (DfE buckets)
  const used=new Set();let en=0,ma=0,eb=0,op=0;
  const E=res.filter(r=>r.s.slot==='EN');
  if(E.length){const b=E.reduce((a,c)=>c.g>a.g?c:a);en=b.g*(E.some(r=>r.s.code==='ENL')&&E.some(r=>r.s.code==='ENT')?2:1);used.add(b)}
  const M=res.find(r=>r.s.slot==='MA');if(M){ma=M.g*2;used.add(M)}
  const pool=[];res.forEach(r=>{if(r.s.eb){pool.push(r.g);if(r.s.dbl)pool.push(r.g)}});
  pool.sort((a,b)=>b-a);pool.slice(0,3).forEach(g=>eb+=g);
  const open=pool.slice(3);res.forEach(r=>{if(!used.has(r)&&!r.s.eb&&r.s.slot!=='MA')open.push(r.g)});
  open.sort((a,b)=>b-a);open.slice(0,3).forEach(g=>op+=g);
  return{a8:en+ma+eb+op,en,ma,eb,op,ebN:Math.min(3,pool.length),opN:Math.min(3,open.length),enN:E.length?(E.some(r=>r.s.code==='ENL')&&E.some(r=>r.s.code==='ENT')?2:1):0,maN:M?2:0}}
function ebaccEntered(codes){const h=c=>codes.has(c);
  const sci=h('CS')||['BI','CH','PH','CO'].filter(h).length>=2;
  return h('ENL')&&h('ENT')&&h('MA')&&sci&&(h('HI')||h('GE'))&&SUBJ.some(s=>s.eb==='lang'&&h(s.code))}
function catProfile(c){if(!c||c.v==null||c.s==null)return null;const d=c.v-c.s;return d>=10?'Verbal':d<=-10?'Spatial':'Even'}

/* least squares via normal equations */
function ols(X,y){const k=X[0].length,A=Array.from({length:k},()=>Array(k+1).fill(0));
  X.forEach((r,i)=>{for(let a=0;a<k;a++){for(let b=0;b<k;b++)A[a][b]+=r[a]*r[b];A[a][k]+=r[a]*y[i]}});
  for(let a=0;a<k;a++)A[a][a]+=1e-6;
  for(let c=0;c<k;c++){let p=c;for(let r=c+1;r<k;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];
    for(let r=0;r<k;r++)if(r!==c){const f=A[r][c]/A[c][c];for(let j=c;j<=k;j++)A[r][j]-=f*A[c][j]}}
  return A.map((r,i)=>r[k]/r[i])}

/* ---------- data store & engine ---------- */
/* Student: {id,name,school,year (summer they sit GCSEs),form,gender:'F'|'M'|'U',dis,send:'N'|'K'|'E',eal,ks2,cat:{v,q,n,s,mean}|null,att:%|null,intv:[names],targets:{code:g},grades:{drop:{code:g}},cls:{code:class}}
   Several cohorts can be loaded at once (e.g. last three years' results plus the current Year 11). Each data drop belongs to one cohort (D.dropYear). */
let D={students:[],drops:[],schools:[],source:'demo',catTable:null,ctx:{},results:null,years:[],dropYear:{}};
/* the summer the current Year 11 sit their GCSEs (academic year runs September to August) */
const curLeavers=()=>{const n=new Date();return n.getMonth()>=8?n.getFullYear()+1:n.getFullYear()};
const yearFrom=v=>{const s=String(v??'');let m=s.match(/\b(20\d\d)\s*[\/\-–]\s*(\d{2,4})\b/);if(m){const b=+m[2];return b<100?2000+b:b}m=s.match(/\b(20\d\d)\b/);return m?+m[1]:null};
const yLabel=y=>{const c=curLeavers();return y===c?`Leavers ${y} (Year 11 now)`:y===c+1?`Leavers ${y} (Year 10 now)`:y>c+1?`Leavers ${y}`:`Left in ${y}`};
/* KS2 band (DfE transition-matrix groups) from KS2, or from CAT4 mean placed at the same national percentile when KS2 is missing */
function bandOf(s){if(s.ks2!=null){const k=Math.round(s.ks2*2)/2;const i=KS2_BANDS.findIndex(u=>k<=u);return{b:i<0?KS2_BANDS.length-1:i,src:'ks2'}}
  if(s.cat?.mean!=null){const p=Phi((s.cat.mean-100)/15);const i=KS2_CUM.findIndex(c=>p<=c);return{b:i<0?KS2_CUM.length-1:i,src:'cat'}}return null}
const FEAT=[['Intercept'],['Expected A8 from starting point'],['Disadvantaged',s=>s.dis],['SEN support',s=>s.send==='K'],['EHCP',s=>s.send==='E'],['EAL',s=>s.eal],['Girl',s=>s.gender==='F']];
function compute(){
  const cl=curLeavers();for(const s of D.students){if(!s.year)s.year=cl}
  const cnt={};for(const s of D.students)for(const d of Object.keys(s.grades))(cnt[d]??={})[s.year]=((cnt[d]??={})[s.year]||0)+1;
  D.dropYear={};for(const d of D.drops){const c=cnt[d]||{};D.dropYear[d]=+(Object.entries(c).sort((a,b)=>b[1]-a[1])[0]?.[0]||cl)}
  D.drops=D.drops.map((d,i)=>({d,i})).sort((a,b)=>D.dropYear[a.d]-D.dropYear[b.d]||a.i-b.i).map(x=>x.d);
  D.years=[...new Set(D.students.map(s=>s.year))].sort((a,b)=>a-b);
  for(const s of D.students){s.pg=pagOf(s.ks2);s.band=bandOf(s);if(s.cat)s.cat.prof=catProfile(s.cat);s.calc={};
    for(const d of D.drops){const g=s.grades[d];if(!g||!Object.keys(g).length)continue;
      const e=attain8(Object.entries(g).map(([c,v])=>({s:SUB[c]||addSubject(c),g:v})));const en=Math.max(g.ENL??-1,g.ENT??-1),ma=g.MA??-1;
      let below=0,on=0,above=0;for(const[c,v]of Object.entries(g)){const t=s.targets[c];if(t==null)continue;if(v<t)below++;else if(v>t)above++;else on++}
      const c={a8:e.a8,el:e,p8:null,pen:null,pma:null,peb:null,pop:null,en:en<0?null:en,ma:ma<0?null:ma,em4:en>=4&&ma>=4,em5:en>=5&&ma>=5,eb:ebaccEntered(new Set(Object.keys(g))),below,on,above,cat8:null,catEst:null,cva:null,cvaExp:null};
      if(s.pg){c.p8=(e.a8-s.pg.a8)/10;c.pen=(e.en-s.pg.en)/2;c.pma=(e.ma-s.pg.ma)/2;c.peb=(e.eb-s.pg.eb)/3;c.pop=(e.op-s.pg.op)/3}
      s.calc[d]=c}}
  D.ctx={};for(const d of D.drops){D.ctx[d]={};catPass(d);cvaPass(d)}
  if(!D.drops.includes(D.results))D.results=D.drops.slice().reverse().find(d=>D.dropYear[d]===Math.max(...D.years)&&isResultName(d))||null}
/* mark (or unmark with '') the drop that holds a cohort's actual exam results */
function markResults(y,d){(D.marked??={})[y]=d||'';if(d)D.results=d;else if(D.dropYear[D.results]===y)D.results=null}
const isResultName=d=>/result|actual|final|outcome|summer exam/i.test(d);
/* drops for one cohort, in order; the cohort's final results drop (marked, or named like results, or the last drop of a cohort that has left) */
const dropsOf=y=>D.drops.filter(d=>D.dropYear[d]===y);
function finalDrop(y){const L=dropsOf(y);if(!L.length)return null;const mk=D.marked?.[y];if(mk!==undefined)return L.includes(mk)?mk:null;if(D.results&&D.dropYear[D.results]===y)return D.results;const r=L.slice().reverse().find(isResultName);if(r)return r;return y<curLeavers()?L[L.length-1]:null}
function interp(t,x){if(x<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++)if(x<=t[i][0]){const[a,p]=t[i-1],[b,q]=t[i];return p+(q-p)*(x-a)/(b-a)}return t[t.length-1][1]}
function catPass(d){ // CAT8: FFT Education Datalab-style CAT4 proxy for Progress 8. O(n log n): sorted means + prefix sums.
  const L=D.students.filter(s=>s.cat?.mean!=null&&s.calc[d]).map(s=>({c:s.calc[d],m:s.cat.mean})).sort((a,b)=>a.m-b.m);
  const M=L.map(x=>x.m),P=[0];L.forEach((x,i)=>P.push(P[i]+x.c.a8));
  const lb=v=>{let lo=0,hi=M.length;while(lo<hi){const k=lo+hi>>1;M[k]<v?lo=k+1:hi=k}return lo},ub=v=>{let lo=0,hi=M.length;while(lo<hi){const k=lo+hi>>1;M[k]<=v?lo=k+1:hi=k}return lo};
  for(const x of L){let est=null;
    if(D.catTable)est=interp(D.catTable,x.m);
    else for(const w of[2,4,7,12]){const i=lb(x.m-w),j=ub(x.m+w),n=j-i-1;if(n>=15){est=(P[j]-P[i]-x.c.a8)/n;break}}
    x.c.catEst=est;x.c.cat8=est==null?null:(x.c.a8-est)/10}
  const v=L.map(x=>x.c.cat8).filter(v=>v!=null);D.ctx[d].catSD=sdev(v);D.ctx[d].catN=v.length}
function cvaPass(d){ // contextual value added: regression across the loaded dataset
  const rows=[];for(const s of D.students){const c=s.calc[d];if(!c)continue;const base=s.pg?s.pg.a8:c.catEst;if(base==null)continue;
    rows.push({c,x:FEAT.map((f,j)=>j===0?1:j===1?base:f[1](s)?1:0),y:c.a8})}
  const keep=FEAT.map((f,j)=>j).filter(j=>j<2||(rows.some(r=>r.x[j])&&rows.some(r=>!r.x[j])&&rows.filter(r=>r.x[j]).length>=5));
  if(rows.length<keep.length+20)return;
  const b=ols(rows.map(r=>keep.map(j=>r.x[j])),rows.map(r=>r.y));const ym=avg(rows.map(r=>r.y));let ss=0,st2=0;
  for(const r of rows){const e=keep.reduce((t,j,i)=>t+b[i]*r.x[j],0);r.c.cvaExp=e;r.c.cva=(r.y-e)/10;ss+=(r.y-e)**2;st2+=(r.y-ym)**2}
  D.ctx[d].model={terms:keep.map((j,i)=>({name:FEAT[j][0],b:b[i]})),n:rows.length,r2:1-ss/st2};D.ctx[d].cvaSD=sdev(rows.map(r=>r.c.cva))}
function agg(list,d){const c=list.map(s=>s.calc[d]).filter(Boolean);const n=c.length;if(!n)return{n:0};
  const m=k=>{const v=c.map(x=>x[k]).filter(v=>v!=null);return v.length?avg(v):null},cnt=k=>c.filter(x=>x[k]!=null).length;
  const tt=c.reduce((a,x)=>a+x.below+x.on+x.above,0),o={n,a8:m('a8'),em4:pct(c.filter(x=>x.em4).length,n),em5:pct(c.filter(x=>x.em5).length,n),eb:pct(c.filter(x=>x.eb).length,n),on:tt?pct(c.reduce((a,x)=>a+x.on+x.above,0),tt):null,exp:m('cvaExp'),expA8:avg(c.filter(x=>x.cvaExp!=null).map(x=>x.a8))};
  for(const k of['p8','pen','pma','peb','pop']){o[k]=m(k);o[k+'N']=cnt(k);o[k+'CI']=o[k+'N']?1.96*SD[k]/Math.sqrt(o[k+'N']):null}
  for(const[k,sk]of[['cat8','catSD'],['cva','cvaSD']]){o[k]=m(k);o[k+'N']=cnt(k);const s=D.ctx[d]?.[sk];o[k+'CI']=o[k+'N']&&s?1.96*s/Math.sqrt(o[k+'N']):null}
  return o}

/* ---------- grade chances (instead of flight paths) ----------
   Final grade = teacher-assessed grade − bias + error, error ~ Normal(0, σ). σ is set so that the share of exactly-right
   predictions matches the evidence (Cambridge Assessment: ~44% of GCSE forecast grades exactly right; FFT Datalab 2025:
   predictions usually slightly higher than results). Schools can recalibrate from their own results (Accuracy view). */
const CH={exact:.45,bias:.1,shared:.15,src:'Published research: about 45% of final GCSE predictions are exactly right, with slight over-prediction'};
function sigmaFor(exact){let lo=.05,hi=5;for(let i=0;i<50;i++){const m=(lo+hi)/2;(2*Phi(.5/m)-1>exact)?lo=m:hi=m}return(lo+hi)/2}
CH.sigma=sigmaFor(CH.exact);
function setChances(exact,bias,src){CH.exact=clamp(exact,.15,.9);CH.bias=clamp(bias,-1,1);CH.sigma=sigmaFor(CH.exact);CH.src=src;CH.cache={}}
const pGE=(g,t)=>g==null?null:1-Phi((t-.5-(g-CH.bias))/CH.sigma);
function chanceEM(c,t){if(!c||c.en==null||c.ma==null)return null;return pGE(c.en,t)*pGE(c.ma,t)}
/* Likely final range for a cohort: Monte Carlo with a shared (school-wide) bias term plus independent pupil errors */
function likely(list,d){const key=list.length+'|'+d+'|'+CH.exact+'|'+CH.bias+'|'+list.slice(0,3).map(s=>s.id).join();CH.cache??={};if(CH.cache[key])return CH.cache[key];
  const c=list.map(s=>s.calc[d]).filter(x=>x&&x.en!=null&&x.ma!=null);if(c.length<MIN_N)return null;
  const r=rng(7),S=c.length>4000?150:c.length>1500?300:600,em4=[],em5=[];
  for(let k=0;k<S;k++){const sh=gauss(r)*CH.shared;let a=0,b=0;
    for(const x of c){const en=x.en-CH.bias+sh+gauss(r)*CH.sigma,ma=x.ma-CH.bias+sh+gauss(r)*CH.sigma;if(en>=3.5&&ma>=3.5)a++;if(en>=4.5&&ma>=4.5)b++}
    em4.push(100*a/c.length);em5.push(100*b/c.length)}
  const q=(a,p)=>{a.sort((x,y)=>x-y);return a[Math.floor(p*(a.length-1))]};
  const all=list.map(s=>s.calc[d]).filter(Boolean),n=all.length,a8=avg(all.map(x=>x.a8));
  const se=Math.sqrt(14*CH.sigma**2/n+(10*CH.shared)**2),mid=a8-10*CH.bias;
  return CH.cache[key]={em4:[q(em4,.1),q(em4,.9)],em5:[q(em5,.1),q(em5,.9)],a8:[mid-1.2816*se,mid+1.2816*se]}}

/* ---------- prediction accuracy between two drops ---------- */
function accuracy(list,pd,rd){const pairs=[];
  for(const s of list){const a=s.grades[pd],b=s.grades[rd];if(!a||!b)continue;for(const[c,g]of Object.entries(a)){const r=b[c];if(r==null||g==null)continue;pairs.push({s,c,p:g,r,d:g-r})}}
  if(!pairs.length)return null;const sum=P=>({n:P.length,exact:pct(P.filter(x=>Math.round(x.p)===Math.round(x.r)).length,P.length),within1:pct(P.filter(x=>Math.abs(x.d)<=1).length,P.length),bias:avg(P.map(x=>x.d)),over:pct(P.filter(x=>x.d>=.5).length,P.length),under:pct(P.filter(x=>x.d<=-.5).length,P.length)});
  return{pairs,all:sum(pairs),sum}}

/* ---------- intervention impact: matched comparison (EEF-style) ---------- */
function impact(list,name,before,after,subj){const key=c=>c;const out=[],T=[],C={};
  const val=(s,d)=>subj==='A8'?(s.calc[d]?s.calc[d].a8/10:null):(s.grades[d]?.[subj]??null);
  for(const s of list){const b=val(s,before),a=val(s,after);if(b==null||a==null)continue;const row={s,b,a,ch:a-b,k:Math.round(b*2)/2+'|'+(s.dis?1:0)};
    if(s.intv?.includes(name))T.push(row);else(C[row.k]??=[]).push(row)}
  if(T.length<MIN_N)return{n:T.length};
  const diffs=[],cch=[];let matched=0;
  for(const t of T){let pool=C[t.k];if(!pool||pool.length<3){const k2=Math.round(t.b*2)/2;pool=Object.entries(C).filter(([k])=>k.startsWith(k2+'|')).flatMap(([,v])=>v)}
    if(!pool||!pool.length)continue;matched++;const m=avg(pool.map(x=>x.ch));diffs.push(t.ch-m);pool.forEach(x=>cch.push(x.ch))}
  if(diffs.length<MIN_N)return{n:T.length,matched};
  const d=avg(diffs),se=sdev(diffs)/Math.sqrt(diffs.length),sdc=sdev(cch);
  return{n:T.length,matched,tChange:avg(T.map(x=>x.ch)),cChange:avg(cch),diff:d,ci:1.96*se,es:sdc?d/sdc:null,rows:T}}

/* view registry: each report view registers V.name = () => html, optional V.name.after = () => wiring */
const V={};
