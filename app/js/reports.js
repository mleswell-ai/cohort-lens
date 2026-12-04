/* Cohort Lens — automated reports, designed as A4 publications.
   Each generator returns HTML inside <div class="rp">, styled by REPORT_CSS (scoped to .rp so the on-screen preview,
   the Word download and the printed PDF all look the same). Layout uses tables, not flex/grid, so Word renders it.
   Reports that name students carry a confidentiality marking; the governors' summary never names anyone.
   Summaries are written by built-in rules; a local model can optionally rewrite the governors' summary. */

const RP={type:'slt',school:null,ai:'',aiFor:''};
const BRAND={org:'',logo:'',colour:'#0b1f4b'};
try{Object.assign(BRAND,JSON.parse(localStorage.getItem('cl-brand')||'{}'))}catch(e){}
const saveBrand=()=>{try{localStorage.setItem('cl-brand',JSON.stringify(BRAND))}catch(e){}};
const REPORTS=[['slt','Data drop report','Senior leaders'],['subject','Subject leader packs','Heads of department'],['pp','Disadvantaged pupils report','Pupil premium lead'],['gov',"Governors' summary",'Governors and trustees (no names)'],['impact','Intervention impact','Leaders and intervention leads'],['inspect','Achievement and inclusion evidence','Leaders, governors, inspection preparation (no names)'],['pack','Full report pack','Everything, for every school']];

const REPORT_CSS=c=>`.rp{--rc:${c};font:10.5pt/1.5 "Segoe UI",Calibri,Arial,sans-serif;color:#1a2233;background:#fff;padding:22mm 18mm 16mm;font-variant-numeric:tabular-nums}
.rp h1{font:600 24pt/1.15 "Segoe UI Semibold","Segoe UI",Calibri,Arial,sans-serif;color:var(--rc);margin:0 0 2pt;letter-spacing:-.01em}
.rp h2{font:600 13.5pt/1.3 "Segoe UI Semibold","Segoe UI",Calibri,Arial,sans-serif;color:var(--rc);margin:22pt 0 6pt;padding-bottom:4pt;border-bottom:1.5pt solid var(--rc);break-after:avoid}
.rp h2 .no{display:inline-block;min-width:20pt;color:#6b7280;font-weight:400}
.rp h3{font:600 11pt "Segoe UI Semibold","Segoe UI",Calibri,Arial,sans-serif;margin:14pt 0 4pt;color:#1a2233;break-after:avoid}
.rp p{margin:0 0 7pt}.rp ul{margin:0 0 8pt;padding-left:16pt}.rp li{margin:0 0 4pt}
.rp table{border-collapse:collapse;width:100%;margin:4pt 0 4pt;font-size:9.5pt;break-inside:auto}
.rp th,.rp td{padding:4pt 6pt;border-bottom:.5pt solid #d5d9e0;text-align:left;vertical-align:top}
.rp thead th{background:#eef1f6;color:#344054;font-weight:600;border-bottom:1pt solid #9aa3b2;font-size:8.5pt}
.rp tr{break-inside:avoid}.rp td.n,.rp th.n{text-align:right;white-space:nowrap}
.rp tbody tr:nth-child(even) td{background:#f8f9fb}
.rp tr.tot td{font-weight:600;background:#eef1f6;border-top:1pt solid #9aa3b2}
.rp .cap{font-size:8.5pt;color:#555e6e;margin:2pt 0 10pt}.rp .cap b{color:#1a2233}
.rp .up{color:#1f5fd6}.rp .down{color:#c40f53}.rp .muted{color:#6b7280}
.rp .tag{font-size:8pt;padding:0 4pt;border-radius:3pt;background:#eef1f6;color:#344054;white-space:nowrap;border:.5pt solid #d5d9e0}
.rp .band-a,.rp .band-wa{color:#1f5fd6;background:#e7eefc;border-color:#b8cbf3}.rp .band-b,.rp .band-wb{color:#c40f53;background:#fce8ef;border-color:#f2b9cd}
.rp .cover{border-bottom:2.5pt solid var(--rc);padding-bottom:12pt;margin-bottom:14pt}
.rp .top td{border:0;padding:0;background:none!important;vertical-align:middle}
.rp .org{font:600 10.5pt "Segoe UI Semibold","Segoe UI",Calibri,Arial,sans-serif;color:var(--rc)}.rp .org img{max-height:34pt;max-width:150pt;vertical-align:middle;margin-right:8pt}
.rp .mark{font-size:8pt;font-weight:700;padding:3pt 7pt;border:1pt solid;border-radius:3pt;white-space:nowrap}
.rp .mark.conf{color:#9a0c41;border-color:#9a0c41;background:#fff3f7}.rp .mark.open{color:#155e3a;border-color:#155e3a;background:#f1fbf5}
.rp .kind{font-size:10pt;color:#555e6e;margin:16pt 0 2pt}.rp .sub{font-size:12pt;color:#344054;margin:0 0 10pt}
.rp .meta td{border:0;padding:1.5pt 12pt 1.5pt 0;font-size:9pt;background:none!important}.rp .meta td:first-child{color:#6b7280;width:90pt}
.rp .summary{border-left:3pt solid var(--rc);background:#f5f7fa;padding:9pt 12pt;margin:0 0 12pt;white-space:pre-wrap}
.rp .kpi{border-collapse:separate;border-spacing:6pt 0;margin:0 -6pt 6pt;width:calc(100% + 12pt)}
.rp .kpi td{border:.75pt solid #d5d9e0;border-top:2.5pt solid var(--rc);background:#fff!important;padding:7pt 9pt;width:25%;vertical-align:top}
.rp .kpi .l{font-size:8.5pt;color:#555e6e}.rp .kpi .v{font:600 19pt/1.2 "Segoe UI Semibold","Segoe UI",Calibri,Arial,sans-serif;color:#1a2233}.rp .kpi .d{font-size:8.5pt}
.rp .bar{display:inline-block;height:7pt;background:var(--rc);vertical-align:middle}.rp .bar.neg{background:#c40f53}.rp .bar.pos{background:#1f5fd6}
.rp .bc{width:46%;padding-top:2pt;padding-bottom:2pt}.rp .bt{width:100%;margin:0;border-collapse:collapse}.rp .bt td{border:0!important;padding:0!important;background:none!important;width:50%;vertical-align:middle;line-height:0}.rp .bt td.l{text-align:right;border-right:.75pt solid #9aa3b2!important}.rp .bar{line-height:0}
.rp .toc td{border:0;padding:2pt 0;background:none!important}.rp .toc td.n{color:#6b7280}
.rp .pii{border:1pt solid #e6a9c0;background:#fff3f7;color:#7a0a33;padding:6pt 9pt;font-size:9pt;margin:8pt 0}
.rp .notes{font-size:9pt;color:#344054}.rp .notes li{margin-bottom:3pt}
.rp .foot{margin-top:18pt;padding-top:6pt;border-top:.5pt solid #d5d9e0;font-size:8pt;color:#6b7280}
.rp .brk{break-before:page;page-break-before:always;margin-top:0}
@media print{.rp{padding:0 17mm}.rp .cover{margin-top:0}}`;

/* ---------- building blocks ---------- */
const rScope=sc=>sc==='all'?(D.schools.length>1?(BRAND.org||'All schools (trust)'):D.schools[0]):sc;
const rList=sc=>D.students.filter(s=>(sc==='all'||s.school===sc)&&s.year===st.year);
const rListAll=sc=>D.students.filter(s=>sc==='all'||s.school===sc);
const prevOf=d=>{const L=dropsOf(D.dropYear[d]),i=L.indexOf(d);return i>0?L[i-1]:null};
const today=()=>new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
let SEC=0,TAB=0;const sec=t=>`<h2><span class="no">${++SEC}</span>${t}</h2>`,cap=t=>`<p class="cap"><b>Table ${SEC}.${++TAB}</b> ${t}</p>`;
const resetNum=()=>{SEC=0;TAB=0};const h2=t=>{TAB=0;return sec(t)};
function cover(kind,sc,d,pii,audience){const pd=prevOf(d);
  return`<div class="cover"><table class="top"><tr><td class="org">${BRAND.logo?`<img src="${BRAND.logo}" alt="">`:''}${esc(BRAND.org||'')}</td><td style="text-align:right"><span class="mark ${pii?'conf':'open'}">${pii?'OFFICIAL-SENSITIVE · contains pupil personal data':'No pupil-level data'}</span></td></tr></table>
  <p class="kind">${esc(kind)}</p><h1>${esc(rScope(sc))}</h1><p class="sub">${esc(d)}${pd?` · compared with ${esc(pd)}`:''}</p>
  <table class="meta"><tr><td>Prepared for</td><td>${esc(audience)}</td></tr><tr><td>Generated</td><td>${today()}</td></tr><tr><td>Data</td><td>${D.source==='demo'?'Sample data (fictional schools and students)':'Teacher-assessed grades from the school MIS'}${D.students.length?` · ${rList(sc).length} students`:''}</td></tr><tr><td>Benchmarks</td><td>DfE revised 2024 Attainment 8 estimates; national KS4 results for each cohort's year (latest ${NAT_LATEST}); DfE KS2–KS4 subject transition matrices ${NATTM_YEAR}</td></tr></table></div>`}
function kpis(cells){return`<table class="kpi"><tr>${cells.map(([l,v,dl])=>`<td><div class="l">${l}</div><div class="v">${v}</div><div class="d">${dl||'&nbsp;'}</div></td>`).join('')}</tr></table>`}
const dlt=(v,p,f,u='')=>v==null||p==null?'<span class="muted">no earlier drop</span>':`<span class="${cls(v-p)}">${v-p>0?'▲':v-p<0?'▼':'■'} ${f(v-p)}${u}</span> <span class="muted">vs previous</span>`;
function headKpis(L,d){const A=agg(L,d),P=prevOf(d)?agg(L,prevOf(d)):{},LK=likely(L,d),b=band(A.p8,A.p8CI);
  return kpis([['Attainment 8',f1(A.a8),dlt(A.a8,P.a8,s1)],['Progress 8',f2s(A.p8),b?bandTag(b):'<span class="muted">no KS2 baseline</span>'],['Grade 5+ English &amp; maths',f0p(A.em5),LK?`<span class="muted">likely final</span> ${Math.round(LK.em5[0])}–${Math.round(LK.em5[1])}%`:''],['Grades on or above target',f0p(A.on),dlt(A.on,P.on,s1,' pts')]])}
function rHeadline(L,d){const A=agg(L,d),pd=prevOf(d),P=pd?agg(L,pd):{},LK=likely(L,d),ch=(v,p,f)=>v==null||p==null?'–':`<span class="${cls(v-p)}">${f(v-p)}</span>`;
  const rows=[['Attainment 8',f1(A.a8),ch(A.a8,P.a8,s1),`National ${NB().a8}${LK?`; likely final ${LK.a8[0].toFixed(1)}–${LK.a8[1].toFixed(1)}`:''}`],
    ['Progress 8',f2s(A.p8),ch(A.p8,P.p8,f2s),A.p8==null?'':`95% CI ${f2s(A.p8-A.p8CI)} to ${f2s(A.p8+A.p8CI)} ${bandTag(band(A.p8,A.p8CI))}`],
    ['CAT8 (CAT4 baseline)',f2s(A.cat8),ch(A.cat8,P.cat8,f2s),A.cat8==null?'':`95% CI ${f2s(A.cat8-A.cat8CI)} to ${f2s(A.cat8+A.cat8CI)}`],
    ['Contextual value added',f2s(A.cva),ch(A.cva,P.cva,f2s),'Benchmarked within the loaded data'],
    ['Grade 4+ English &amp; maths',f0p(A.em4),ch(A.em4,P.em4,v=>s1(v)+' pts'),LK?`Likely final ${Math.round(LK.em4[0])}–${Math.round(LK.em4[1])}%`:''],
    ['Grade 5+ English &amp; maths',f0p(A.em5),ch(A.em5,P.em5,v=>s1(v)+' pts'),`National ${NB().em5}%${LK?`; likely final ${Math.round(LK.em5[0])}–${Math.round(LK.em5[1])}%`:''}`],
    ['Grades on or above target',f0p(A.on),ch(A.on,P.on,v=>s1(v)+' pts'),'']];
  return`<table><thead><tr><th>Measure</th><th class="n">${esc(d)}</th><th class="n">Change</th><th>Context</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r[0]}</td><td class="n"><b>${r[1]}</b></td><td class="n">${r[2]}</td><td>${r[3]}</td></tr>`).join('')}</tbody></table>`+cap(`Headline measures for ${A.n} students. Change is against ${pd?esc(pd):'the previous drop'}.`)}
function rFindings(L,d){const A=agg(L,d),pd=prevOf(d),P=pd?agg(L,pd):{},dis=agg(L.filter(s=>s.dis),d),nd=agg(L.filter(s=>!s.dis),d),sub=subjRanked(L,d,pd).rows,f=[];
  const b=band(A.p8,A.p8CI);if(b)f.push(`Progress 8 is ${f2s(A.p8)}: ${b[0].toLowerCase()} once the margin of error is allowed for.`);
  if(pd&&P.a8!=null)f.push(`Attainment 8 ${A.a8>=P.a8?'rose':'fell'} by ${Math.abs(A.a8-P.a8).toFixed(1)} points since ${esc(pd)}.`);
  if(dis.n>=MIN_N&&nd.n>=MIN_N)f.push(`Disadvantaged students average ${f1(dis.a8)} Attainment 8, against ${f1(nd.a8)} for others here and ${NB().oth.a8} for non-disadvantaged students nationally.`);
  if(sub.length>1)f.push(`${esc(sub[0].name)} is furthest above expectation (${s1(sub[0].res)} grades); ${esc(sub[sub.length-1].name)} is furthest below (${s1(sub[sub.length-1].res)}).`);
  const sw=L.filter(s=>{const p=chanceEM(s.calc[d],4);return p!=null&&p>=.25&&p<=.75}).length;f.push(`${sw} students have a 25–75% chance of grade 4+ in English and maths.`);
  const pa=L.filter(s=>s.att!=null&&s.att<90);if(pa.length)f.push(`${pa.length} students (${f0p(pct(pa.length,L.length))}) are persistently absent (attendance under 90%).`);
  return`<ul>${f.map(x=>`<li>${x}</li>`).join('')}</ul>`}
function rResidualChart(L,d){const sub=subjRanked(L,d,null).rows;if(!sub.length)return'';const mx=Math.max(.5,...sub.map(x=>Math.abs(x.res)));
  return`<table><thead><tr><th>Subject</th><th class="n">Entries</th><th class="bc" style="text-align:center">Below expectation · above</th><th class="n">Residual</th></tr></thead><tbody>${sub.map(x=>{const w=Math.round(Math.abs(x.res)/mx*96);
    return`<tr><td>${esc(x.name)}</td><td class="n">${x.n}</td><td class="bc"><table class="bt"><tr><td class="l">${x.res<0?`<span class="bar neg" style="width:${w}%"></span>`:''}</td><td>${x.res>=0?`<span class="bar pos" style="width:${w}%"></span>`:''}</td></tr></table></td><td class="n ${cls(x.res)}">${s1(x.res)}</td></tr>`}).join('')}</tbody></table>`+cap('Average grade above or below what students\' starting points predict (KS2, or CAT4 where KS2 is missing). Subjects with fewer than 8 entries are not shown.')}
function rSubjects(L,d){const pd=prevOf(d),rows=subjectStats(L,d,pd).sort((a,b)=>(b.res??-9)-(a.res??-9));
  return`<table><thead><tr><th>Subject</th><th class="n">Entries</th><th class="n">Average</th><th class="n">9–4</th><th class="n">9–5</th><th class="n">9–7</th><th class="n">Vs target</th><th class="n">Residual</th><th class="n">Change</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.name)}</td><td class="n">${r.n}</td><td class="n">${r.avg.toFixed(2)}</td><td class="n">${f0p(r.p4)}</td><td class="n">${f0p(r.p5)}</td><td class="n">${f0p(r.p7)}</td><td class="n ${cls(r.vt)}">${s1(r.vt)}</td><td class="n ${cls(r.res)}">${s1(r.res)}</td><td class="n">${s1(r.chg)}</td></tr>`).join('')}</tbody></table>`+cap(`Subject outcomes, ordered by residual. Change is the average grade change since ${pd?esc(pd):'the previous drop'}.`)}
function rGroups(L,d){const G=[['All students',()=>true],['Disadvantaged',s=>s.dis],['Not disadvantaged',s=>!s.dis],['Girls',s=>s.gender==='F'],['Boys',s=>s.gender==='M'],['SEN support',s=>s.send==='K'],['EHCP',s=>s.send==='E'],['EAL',s=>s.eal],['Persistent absence',s=>s.att!=null&&s.att<90]];
  return`<table><thead><tr><th>Group</th><th class="n">Students</th><th class="n">Attainment 8</th><th class="n">Progress 8</th><th class="n">CAT8</th><th class="n">4+ En &amp; Ma</th><th class="n">5+ En &amp; Ma</th></tr></thead><tbody>${G.map(([n,f],i)=>{const a=agg(L.filter(f),d);if(!a.n)return'';if(a.n<MIN_N)return`<tr><td>${n}</td><td class="n">${a.n}</td><td colspan="5" class="muted">Fewer than ${MIN_N} students: not shown</td></tr>`;
    return`<tr class="${i?'':'tot'}"><td>${n}${a.n<CAUTION_N?' <span class="tag">small group</span>':''}</td><td class="n">${a.n}</td><td class="n">${f1(a.a8)}</td><td class="n ${cls(a.p8)}">${f2s(a.p8)}</td><td class="n ${cls(a.cat8)}">${f2s(a.cat8)}</td><td class="n">${f0p(a.em4)}</td><td class="n">${f0p(a.em5)}</td></tr>`}).join('')}</tbody></table>`+cap(`Outcomes by pupil group. Groups under ${MIN_N} students are suppressed; under ${CAUTION_N} are flagged.`)}
function rTrend(L,f){return`<table><thead><tr><th>Data drop</th><th class="n">Attainment 8</th><th class="n">Progress 8</th><th class="n">4+ En &amp; Ma</th><th class="n">5+ En &amp; Ma</th>${f?'<th class="n">Disadv. A8</th><th class="n">Others A8</th><th class="n">Gap</th>':''}</tr></thead><tbody>${drops().map(d=>{const a=agg(L,d);if(!a.n)return'';const x=agg(L.filter(s=>s.dis),d),y=agg(L.filter(s=>!s.dis),d);
  return`<tr><td>${esc(d)}</td><td class="n">${f1(a.a8)}</td><td class="n">${f2s(a.p8)}</td><td class="n">${f0p(a.em4)}</td><td class="n">${f0p(a.em5)}</td>${f?`<td class="n">${f1(x.a8)}</td><td class="n">${f1(y.a8)}</td><td class="n">${x.n&&y.n?f1(y.a8-x.a8):'–'}</td>`:''}</tr>`}).join('')}</tbody></table>`+cap('The same students followed across each data drop.')}
function rNames(all,d,cols,max=40){if(!all.length)return'<p class="muted">None.</p>';const list=all.slice(0,max),more=all.length-list.length;
  return`<table><thead><tr><th>Student</th><th>School</th><th>Form</th>${cols.map(c=>`<th class="n">${c[0]}</th>`).join('')}</tr></thead><tbody>${list.map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(s.school)}</td><td>${esc(s.form)}</td>${cols.map(c=>`<td class="n">${c[1](s,s.calc[d])}</td>`).join('')}</tr>`).join('')}</tbody></table>`+(more?`<p class="cap">${all.length} students in total; the ${max} highest priority are listed. The full list can be exported from the Students page.</p>`:'')}
const pc=p=>p==null?'–':Math.round(p*100)+'%';
function notes(extra=[]){return`<h2>Notes and definitions</h2><ul class="notes">
 <li><b>Attainment 8</b>: English (double-weighted when language and literature are both taken), maths (double-weighted), the best three EBacc subjects and the best three others.</li>
 <li><b>Progress 8</b>: Attainment 8 compared with the DfE's 2024 national average for students with the same KS2 score, divided by 10. Bands use 95% confidence intervals: a score whose interval includes zero is not reliably different from average.</li>
 <li><b>CAT8</b> uses CAT4 scores as the starting point, following FFT Education Datalab. <b>CVA</b> also adjusts for disadvantage, SEND, EAL and gender, benchmarked within the loaded data.</li>
 <li><b>Likely final ranges</b> show where 80% of plausible exam outcomes fall, because only about half of teacher predictions match the final grade exactly.</li>
 <li><b>Subjects against national</b>: each grade compared with the national average grade in that subject for students with the same KS2 score (DfE transition matrices), so subjects are judged against what their own intake achieves nationally.</li>
 <li>Figures for cohorts still in school are teacher assessments at a data drop, not examination results. National comparisons use the DfE results for the year each cohort left, or the latest year (${NAT_LATEST}) for cohorts still in school.</li>${extra.map(x=>`<li>${x}</li>`).join('')}</ul>`}
const foot=(t,sc)=>`<div class="foot">${esc(t)} · ${esc(rScope(sc))} · ${esc(BRAND.org||'Cohort Lens')} · generated ${today()} with Cohort Lens</div>`;

/* ---------- report generators ---------- */
function repSLT(sc,d){resetNum();const L=rList(sc);return cover('Data drop report',sc,d,true,'Senior leadership team')+
  `<h2>Summary</h2><div class="summary">${esc(narrative(L,d,rScope(sc)).split('\n\nQuestions')[0])}</div>`+headKpis(L,d)+
  h2('Headline measures')+rHeadline(L,d)+h2('What stands out')+rFindings(L,d)+h2('Subjects against expectation')+rResidualChart(L,d)+rSubjects(L,d)+
  h2('Subjects against national, allowing for intake')+rSubjNat(L,d)+
  h2('Pupil groups')+rGroups(L,d)+h2('This cohort across data drops')+rTrend(L,true)+h2('Long-term trends')+rYears(rListAll(sc))+
  `<div class="brk"></div>`+h2('Students to discuss')+`<p class="pii">This section names students. Keep it within the school's secure systems.</p><h3>A 25–75% chance of grade 4+ in English and maths</h3>`+rNames(L.filter(s=>{const p=chanceEM(s.calc[d],4);return p!=null&&p>=.25&&p<=.75}).sort((a,b)=>chanceEM(a.calc[d],4)-chanceEM(b.calc[d],4)),d,[['English',(s,c)=>gradeTxt(c.en)],['Maths',(s,c)=>gradeTxt(c.ma)],['Chance 4+',(s,c)=>pc(chanceEM(c,4))],['Attendance',s=>s.att==null?'–':s.att.toFixed(0)+'%']])+
  '<h3>Below target in four or more subjects</h3>'+rNames(L.filter(s=>s.calc[d]?.below>=4).sort((a,b)=>b.calc[d].below-a.calc[d].below),d,[['Below target',(s,c)=>c.below],['Attainment 8',(s,c)=>Math.round(c.a8)],['Progress 8',(s,c)=>f2s(c.p8)]])+
  notes()+foot('Data drop report',sc)}
function rTransition(L,d,code){const base=L.some(s=>s.ks2!=null)?'ks2':L.some(s=>s.cat?.mean!=null)?'cat':null;if(!base)return'';const T=transition(L,d,code,base);if(T.rows.every(r=>r.n<MIN_N))return'';
  return`<h3>Grades by starting point (${base==='ks2'?'KS2 scaled score':'CAT4 mean'})</h3><table><thead><tr><th>Band</th><th class="n">Students</th>${['U',1,2,3,4,5,6,7,8,9].map(g=>`<th class="n">${g}</th>`).join('')}<th class="n">Average</th><th class="n">4+</th></tr></thead><tbody>${T.rows.map(r=>r.n<MIN_N?`<tr><td>${r.name}</td><td class="n">${r.n}</td><td colspan="12" class="muted">Fewer than ${MIN_N} students</td></tr>`:`<tr><td>${r.name}</td><td class="n">${r.n}</td>${r.cells.map(v=>`<td class="n">${v||''}</td>`).join('')}<td class="n">${r.avg.toFixed(1)}</td><td class="n">${f0p(r.p4)}</td></tr>`).join('')}</tbody></table>`+cap('Number of students at each grade, by starting point.')}
function repSubjects(sc,d){resetNum();const L=rList(sc),pd=prevOf(d),subs=subjectStats(L,d,pd).sort((a,b)=>a.name.localeCompare(b.name));
  return cover('Subject leader packs',sc,d,true,'Heads of department')+`<h2>Contents</h2><table class="toc">${subs.map((r,i)=>`<tr><td>${i+1}. ${esc(r.name)}</td><td class="n">${r.n} entries · residual <span class="${cls(r.res)}">${s1(r.res)}</span></td></tr>`).join('')}</table>`+
  subs.map(r=>{const code=r.code,stud=L.filter(s=>s.grades[d]?.[code]!=null);
    const below=stud.filter(s=>s.targets[code]!=null&&s.grades[d][code]<s.targets[code]).sort((a,b)=>(a.grades[d][code]-a.targets[code])-(b.grades[d][code]-b.targets[code]));
    const dis=stud.filter(s=>s.dis),nd=stud.filter(s=>!s.dis),ga=avg(dis.map(s=>s.grades[d][code])),gb=avg(nd.map(s=>s.grades[d][code]));
    return`<div class="brk"></div>`+h2(esc(r.name))+kpis([['Entries',r.n,''],['Average grade',r.avg.toFixed(2),r.chg!=null?dlt(r.avg,r.avg-r.chg,s1):''],['Grade 4 or above',f0p(r.p4),`9–5 ${f0p(r.p5)} · 9–7 ${f0p(r.p7)}`],['Against expectation',r.res==null?'–':`<span class="${cls(r.res)}">${s1(r.res)}</span>`,`vs own average <span class="${cls(r.rel)}">${s1(r.rel)}</span> · vs target <span class="${cls(r.vt)}">${s1(r.vt)}</span>`]])+
    (dis.length>=MIN_N&&nd.length>=MIN_N?`<p>Disadvantaged students average <b>${ga.toFixed(2)}</b> in ${esc(r.name)}, against <b>${gb.toFixed(2)}</b> for others (gap <span class="${cls(ga-gb)}">${s1(ga-gb)}</span>).</p>`:'')+
    (()=>{const o=subjNat(L,d,code,st.year);return o?`<p>Against national: <b>${o.sva==null?'no baseline':f2s(o.sva)+' grades'}</b> compared with students nationally with the same starting points${o.sva!=null?` (95% margin ±${o.ci.toFixed(2)}; ${Math.abs(o.sva)>o.ci?(o.sva>0?'above':'below')+' national expectation':'in line'})`:''}. Grade 4+: ${f0p(o.p4)} here, ${o.e4==null?'':f0p(o.e4)+' expected for this intake, '}${o.nat?f0p(o.nat.all[1])+' of all entries nationally in '+o.nat.y:''}.</p>`:''})()+rSubjYears(rListAll(sc),code)+
    `<h3>Classes</h3><table><thead><tr><th>Class</th><th class="n">Students</th><th class="n">Average grade</th><th class="n">Vs target</th><th class="n">Vs starting point</th><th class="n">Vs own average</th></tr></thead><tbody>${r.cls.map(c=>`<tr><td>${esc(c.name)}</td><td class="n">${c.n}</td><td class="n">${c.avg.toFixed(2)}</td><td class="n ${cls(c.vt)}">${s1(c.vt)}</td><td class="n ${cls(c.res)}">${s1(c.res)}</td><td class="n ${cls(c.rel)}">${s1(c.rel)}</td></tr>`).join('')}</tbody></table>`+rTransition(L,d,code)+cap('Class differences can reflect setting and group size as much as teaching. Small classes swing on a few students.')+
    `<h3>Below target (${below.length})</h3>`+rNames(below,d,[['Grade',s=>gradeTxt(s.grades[d][code])],['Target',s=>gradeTxt(s.targets[code])],['Chance of target',s=>pc(pGE(s.grades[d][code],Math.round(s.targets[code])))],['Class',s=>esc(s.cls[code]||'')]],30)}).join('')+
  notes(['Residual for a class uses each student\'s own starting point, so it is fairer than comparing raw averages between sets.'])+foot('Subject leader packs',sc)}
function repPP(sc,d){resetNum();const L=rList(sc),dis=L.filter(s=>s.dis),nd=L.filter(s=>!s.dis),A=agg(dis,d),B=agg(nd,d),pd=prevOf(d),PA=pd?agg(dis,pd):{};
  const sub=subjectStats(dis,d,null).map(x=>{const o=subjectStats(nd,d,null).find(y=>y.code===x.code);return{...x,gap:o?x.avg-o.avg:null,on:o?.n||0}}).filter(x=>x.n>=MIN_N&&x.on>=MIN_N&&x.gap!=null).sort((a,b)=>a.gap-b.gap);
  const risk=dis.filter(s=>{const c=s.calc[d];if(!c)return false;const p=chanceEM(c,4);return(p!=null&&p>=.25&&p<=.75)||c.below>=3||(s.att!=null&&s.att<90)});
  const at=v=>v==null?'–':v.toFixed(1)+'%',aD=avg(dis.filter(s=>s.att!=null).map(s=>s.att)),aN=avg(nd.filter(s=>s.att!=null).map(s=>s.att));
  const sum=A.n?`${A.n} disadvantaged students average ${f1(A.a8)} Attainment 8 at ${d}${PA.a8!=null?` (${A.a8>=PA.a8?'up':'down'} ${Math.abs(A.a8-PA.a8).toFixed(1)} since ${pd})`:''}, against ${f1(B.a8)} for their classmates and ${NB().oth.a8} for non-disadvantaged students nationally. ${f0p(A.em5)} are working at grade 5+ in English and maths, compared with ${NB().oth.em5}% of non-disadvantaged students nationally.${A.p8!=null?` Their Progress 8 is ${f2s(A.p8)} (${band(A.p8,A.p8CI)[0].toLowerCase()}).`:''}${sub.length?` The widest subject gap is in ${sub[0].name} (${s1(sub[0].gap)} grades).`:''} ${risk.length} students are flagged for priority support.`:'No disadvantaged students in this scope.';
  return cover('Disadvantaged pupils report',sc,d,true,'Pupil premium lead and senior leaders')+`<h2>Summary</h2><div class="summary">${esc(sum)}</div>`+
  kpis([['Disadvantaged Attainment 8',f1(A.a8),`<span class="${cls(A.a8-NB().oth.a8)}">${s1(A.a8-NB().oth.a8)}</span> <span class="muted">vs national others</span>`],['5+ English &amp; maths',f0p(A.em5),`<span class="muted">national others</span> ${NB().oth.em5}%`],['Progress 8',f2s(A.p8),bandTag(band(A.p8,A.p8CI))],['Attendance',at(aD),`<span class="muted">others</span> ${at(aN)}`]])+
  h2('Position against national')+`<table><thead><tr><th>Measure</th><th class="n">Disadvantaged</th><th class="n">Others here</th><th class="n">Others nationally</th><th class="n">Gap to national others</th></tr></thead><tbody>
  <tr><td>Students</td><td class="n">${A.n||0}</td><td class="n">${B.n||0}</td><td></td><td></td></tr>
  <tr><td>Attainment 8</td><td class="n">${f1(A.a8)}</td><td class="n">${f1(B.a8)}</td><td class="n">${NB().oth.a8}</td><td class="n ${cls(A.a8==null?null:A.a8-NB().oth.a8)}">${A.a8==null?'–':s1(A.a8-NB().oth.a8)}</td></tr>
  <tr><td>Grade 5+ English &amp; maths</td><td class="n">${f0p(A.em5)}</td><td class="n">${f0p(B.em5)}</td><td class="n">${NB().oth.em5}%</td><td class="n ${cls(A.em5==null?null:A.em5-NB().oth.em5)}">${A.em5==null?'–':s1(A.em5-NB().oth.em5)+' pts'}</td></tr>
  <tr><td>Progress 8</td><td class="n">${f2s(A.p8)}</td><td class="n">${f2s(B.p8)}</td><td class="n">0.00</td><td></td></tr>
  <tr><td>CAT8</td><td class="n">${f2s(A.cat8)}</td><td class="n">${f2s(B.cat8)}</td><td></td><td></td></tr></tbody></table>`+cap('Ofsted\'s toolkit asks whether disadvantaged pupils\' progress is in line with non-disadvantaged pupils nationally, so the comparison is with other pupils, not all pupils.')+
  h2('The gap across data drops')+rTrend(L,true)+h2('The gap across cohorts')+rYears(rListAll(sc))+
  h2('Subjects with the largest gaps')+`<table><thead><tr><th>Subject</th><th class="n">Disadvantaged entries</th><th class="n">Average grade</th><th class="n">Gap to others</th></tr></thead><tbody>${sub.slice(0,8).map(x=>`<tr><td>${esc(x.name)}</td><td class="n">${x.n}</td><td class="n">${x.avg.toFixed(2)}</td><td class="n ${cls(x.gap)}">${s1(x.gap)}</td></tr>`).join('')}</tbody></table>`+cap('Average grade difference between disadvantaged students and others taking the same subject.')+
  h2('Planning with evidence')+`<p>The EEF's Guide to the Pupil Premium recommends a tiered approach: high-quality teaching first, then targeted academic support such as small-group tuition, then wider strategies such as attendance and behaviour. Use the gaps above to diagnose needs before choosing approaches, and the intervention impact report to check whether chosen approaches are working.</p>`+
  `<div class="brk"></div>`+h2(`Students to prioritise (${risk.length})`)+`<p class="pii">This section names students. Keep it within the school's secure systems.</p><p>Disadvantaged students with a 25–75% chance of grade 4+ in English and maths, below target in three or more subjects, or persistently absent.</p>`+
  rNames(risk.sort((a,b)=>(a.att??100)-(b.att??100)),d,[['English',(s,c)=>gradeTxt(c.en)],['Maths',(s,c)=>gradeTxt(c.ma)],['Chance 4+',(s,c)=>pc(chanceEM(c,4))],['Below target',(s,c)=>c.below],['Attendance',s=>s.att==null?'–':s.att.toFixed(0)+'%'],['Interventions',s=>esc((s.intv||[]).join(', '))]],60)+
  notes(['Disadvantaged: eligible for free school meals in the last six years, looked after or previously looked after, as recorded in the import.'])+foot('Disadvantaged pupils report',sc)}
function repGov(sc,d){resetNum();const L=rList(sc),sub=subjRanked(L,d,prevOf(d)).rows,own=RP.ai&&RP.aiFor===sc+'|'+d;
  const nar=narrative(L,d,rScope(sc)),[body,qs]=nar.split('\n\nQuestions governors could ask:\n');
  return cover("Governors' summary",sc,d,false,'Governors and trustees')+`<h2>Summary</h2><div class="summary">${esc(own?RP.ai:body)}</div>${own?'<p class="cap">Rewritten by a local AI model from the figures in this report. Checked by: ____________________</p>':''}`+headKpis(L,d)+
  h2('Headline measures')+rHeadline(L,d)+h2('Results over the years')+rYears(rListAll(sc))+h2('This cohort across data drops')+rTrend(L,true)+h2('Pupil groups')+rGroups(L,d)+
  h2('Subjects furthest from expectation')+`<table><thead><tr><th>Subject</th><th class="n">Entries</th><th class="n">Residual (grades)</th></tr></thead><tbody>${[...sub.slice(0,3),...sub.slice(-3)].filter((x,i,a)=>a.indexOf(x)===i).map(x=>`<tr><td>${esc(x.name)}</td><td class="n">${x.n}</td><td class="n ${cls(x.res)}">${s1(x.res)}</td></tr>`).join('')}</tbody></table>`+cap('The three subjects furthest above and below what students\' starting points predict.')+
  (own?'':h2('Questions governors could ask')+`<ul>${(qs||'').split('\n').filter(Boolean).map(q=>`<li>${esc(q.replace(/^•\s*/,''))}</li>`).join('')}</ul>`)+
  notes([`Groups under ${MIN_N} students are suppressed to protect privacy and avoid over-reading small numbers.`])+foot("Governors' summary",sc)}
function repImpact(sc,d){resetNum();const L=rList(sc),names=[...new Set(L.flatMap(s=>s.intv||[]))].sort(),bf=prevOf(d);
  const rows=names.map(n=>{const subj=matchSubject(n.toLowerCase())||(/literacy|reading|writing|oracy/i.test(n)?'ENL':/numeracy/i.test(n)?'MA':'A8'),R=bf?impact(L,n,bf,d,subj):null;return{n,subj,R}});
  return cover('Intervention impact',sc,d,false,'Leaders and intervention leads')+(names.length?`<h2>Summary</h2><div class="summary">${esc(rows.map(({n,R})=>!R||R.diff==null?`${n}: not enough matched students to judge.`:`${n}: ${R.matched} students changed by ${s1(R.diff)} grades more than similar students (95% CI ${f2s(R.diff-R.ci)} to ${f2s(R.diff+R.ci)}), so ${R.diff-R.ci>0?'it probably helped':R.diff+R.ci<0?'they did worse than similar peers':'there is no clear difference yet'}.`).join('\n'))}</div>`+
  h2('Results')+`<table><thead><tr><th>Intervention</th><th>Outcome measured</th><th class="n">Students</th><th class="n">Their change</th><th class="n">Similar students</th><th class="n">Difference</th><th class="n">95% CI</th><th class="n">Effect size</th></tr></thead><tbody>${rows.map(({n,subj,R})=>{const o=subj==='A8'?'Attainment 8 ÷ 10':esc(SUB[subj]?.name);
    if(!R||R.diff==null)return`<tr><td>${esc(n)}</td><td>${o}</td><td class="n">${R?.n||0}</td><td colspan="5" class="muted">Not enough matched students</td></tr>`;
    return`<tr><td>${esc(n)}</td><td>${o}</td><td class="n">${R.matched}</td><td class="n">${s1(R.tChange)}</td><td class="n">${s1(R.cChange)}</td><td class="n ${cls(R.diff)}"><b>${f2s(R.diff)}</b></td><td class="n">${f2s(R.diff-R.ci)} to ${f2s(R.diff+R.ci)}</td><td class="n">${R.es==null?'–':R.es.toFixed(2)}</td></tr>`}).join('')}</tbody></table>`+cap(`Change from ${esc(bf||'the first drop')} to ${esc(d)}, in grades.`)+
  h2('Method')+`<p>Each student in an intervention is compared with students who did not take part but had the same starting grade and the same disadvantage status, as EEF evaluations use comparison groups to estimate what would have happened anyway. Matching on the starting grade guards against regression to the mean.</p><p>This is not a randomised trial: students chosen for support may differ in ways the data does not show, so treat results as indicative and recheck them against exam results.</p>`:'<p>No interventions are recorded in this data.</p>')+notes()+foot('Intervention impact',sc)}
function buildReport(type,sc,d){if(type==='pack'){const scopes=D.schools.length>1?['all',...D.schools]:[D.schools[0]];const parts=[];
    for(const x of scopes)for(const[f,t]of[[repSLT,'Data drop report'],[repPP,'Disadvantaged pupils report'],[repGov,"Governors' summary"],[repInspect,'Achievement and inclusion evidence'],[repSubjects,'Subject leader packs']])parts.push([t,x,f(x,d)]);
    parts.push(['Intervention impact','all',repImpact('all',d)]);
    return`<div class="rp">${cover('Full report pack','all',d,true,'Senior leaders and trust central team')}<h2>Contents</h2><table class="toc">${parts.map(([t,x],i)=>`<tr><td>${i+1}. ${esc(t)}</td><td class="n">${esc(rScope(x))}</td></tr>`).join('')}</table></div>`+parts.map(p=>`<div class="rp brk">${p[2]}</div>`).join('')}
  return`<div class="rp">${{slt:repSLT,subject:repSubjects,pp:repPP,gov:repGov,impact:repImpact,inspect:repInspect}[type](sc,d)}</div>`}
function reportDoc(body,title){return`<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
@page{size:A4;margin:15mm 0 16mm;@bottom-right{content:"Page " counter(page) " of " counter(pages);font:8pt Arial;color:#6b7280;margin-right:17mm}}
body{margin:0;background:#fff}.rp{max-width:210mm;margin:0 auto}${REPORT_CSS(BRAND.colour)}</style></head><body>${body}</body></html>`}

/* ---------- the view ---------- */
V.reports=()=>{if(!RP.school||(RP.school!=='all'&&!D.schools.includes(RP.school)))RP.school=st.school;const d=st.drop,R=REPORTS.find(r=>r[0]===RP.type);
  let body;try{body=buildReport(RP.type,RP.school,d)}catch(e){body='<div class="rp"><p>Could not build this report: '+esc(e.message)+'</p></div>'}
  return`<div class="noprint"><h1>Reports</h1><p class="lede">A4 reports for each audience, built from ${esc(d)}. Download for Word to edit, or print to PDF to share. Tick "Build the full report pack after import" in Your data to produce everything each time a new drop is loaded.</p></div>
  <div class="grid2 wide noprint"><section class="panel"><div class="inline" style="margin-top:0"><label>Report<select id="rType">${REPORTS.map(r=>`<option value="${r[0]}" ${r[0]===RP.type?'selected':''}>${r[1]} · ${r[2]}</option>`).join('')}</select></label>
   ${RP.type==='pack'?'':`<label>For<select id="rSchool"><option value="all" ${RP.school==='all'?'selected':''}>${D.schools.length>1?'All schools (trust)':esc(D.schools[0]||'')}</option>${D.schools.length>1?D.schools.map(s=>`<option ${s===RP.school?'selected':''}>${esc(s)}</option>`).join(''):''}</select></label>`}</div>
   <div class="toolbar" style="margin:0"><button class="primary" id="rDoc">Download for Word</button><button id="rPdf">Print or save as PDF</button><button id="rHtml">Download web page</button><span class="note" id="rMsg"></span></div>
   ${RP.type==='gov'?aiPanel('govAI','Rewrite the summary'):''}</section>
  <section class="panel"><h2>Branding</h2><p class="note">Shown on every report. Kept on this device only.</p><div class="inline" style="margin:6px 0 0"><label>Organisation name<input type="text" id="bOrg" value="${esc(BRAND.org)}" placeholder="e.g. Saltmarsh Academy Trust"></label><label>Colour<input type="color" id="bCol" value="${esc(BRAND.colour)}" style="width:52px;height:38px;padding:2px;border:1px solid var(--line2);border-radius:6px;background:var(--surface)"></label></div>
   <div class="inline"><label>Logo (PNG, JPG or SVG, under 300 KB)<input type="file" id="bLogo" accept="image/png,image/jpeg,image/svg+xml"></label>${BRAND.logo?'<button id="bNoLogo">Remove logo</button>':''}</div></section></div>
  <style>${REPORT_CSS(BRAND.colour)}@media print{@page{size:A4;margin:15mm 0 16mm;@bottom-right{content:"Page " counter(page) " of " counter(pages);font:8pt Arial;color:#6b7280;margin-right:17mm}}}</style><div class="reportframe"><div class="report" id="rBody">${body}</div></div>`};
V.reports.after=()=>{const d=st.drop,title=REPORTS.find(r=>r[0]===RP.type)[1]+' – '+rScope(RP.type==='pack'?'all':RP.school)+' – '+d,slug=title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  $('#rType').onchange=e=>{RP.type=e.target.value;render()};if($('#rSchool'))$('#rSchool').onchange=e=>{RP.school=e.target.value;render()};
  $('#rDoc').onclick=()=>offer(slug+'.doc',reportDoc($('#rBody').innerHTML,title),$('#rMsg'));
  $('#rHtml').onclick=()=>offer(slug+'.html',reportDoc($('#rBody').innerHTML,title),$('#rMsg'));
  $('#rPdf').onclick=()=>{try{window.print()}catch(e){}setTimeout(()=>{$('#rMsg').textContent='If no print window appeared, download the web page and print it from your browser.'},800)};
  $('#bOrg').onchange=e=>{BRAND.org=e.target.value.trim();saveBrand();render()};$('#bCol').onchange=e=>{BRAND.colour=e.target.value;saveBrand();render()};
  $('#bLogo').onchange=e=>{const f=e.target.files[0];if(!f)return;if(f.size>300e3){$('#rMsg').textContent='That logo is over 300 KB. Please use a smaller image.';return}const r=new FileReader();r.onload=()=>{BRAND.logo=r.result;saveBrand();render()};r.readAsDataURL(f)};
  if($('#bNoLogo'))$('#bNoLogo').onclick=()=>{BRAND.logo='';saveBrand();render()};
  if(RP.type==='gov')aiWire('govAI',()=>summaryPrompt(narrative(rList(RP.school),d,rScope(RP.school)).split('\n\nQuestions')[0]),t=>{RP.ai=t.trim();RP.aiFor=RP.school+'|'+d;render()})};
