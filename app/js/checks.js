/* Cohort Lens — inspection evidence (Ofsted achievement and inclusion), entries and data checks, and what-if scenarios. */

/* ---------- inspection evidence ---------- */
// Ofsted's 2025 framework: inspectors first compare disadvantaged pupils' attainment with national figures for all disadvantaged pupils,
// then with non-disadvantaged pupils nationally, and use national averages cautiously where cohorts are small.
const ci95=v=>v.length>1?1.96*sdev(v)/Math.sqrt(v.length):null;
function vsNat(list,d,k,nat){const c=list.map(s=>s.calc[d]).filter(Boolean),n=c.length;if(!n||nat==null)return{n};
  if(k==='a8'){const v=c.map(x=>x.a8),m=avg(v),ci=ci95(v);return{n,v:m,nat,diff:m-nat,ci,sig:ci!=null&&Math.abs(m-nat)>ci}}
  const p=c.filter(x=>x.em5).length/n,ci=1.96*Math.sqrt(Math.max(p*(1-p),.0001)/n)*100,v=p*100;return{n,v,nat,diff:v-nat,ci,sig:Math.abs(v-nat)>ci}}
function verdict(r,unit){if(r.n==null||r.v==null)return'–';if(r.n<MIN_N)return'<span class="muted note">suppressed</span>';
  const t=r.sig?(r.diff>0?'Above':'Below'):'In line';return`<span class="${r.sig?cls(r.diff):''}">${t}</span>${r.n<CAUTION_N?' <span class="tag">small group</span>':''}`}
function inspectRows(L,d){const dis=L.filter(s=>s.dis),oth=L.filter(s=>!s.dis);
  return[['All pupils','Attainment 8',vsNat(L,d,'a8',NB().a8),'all pupils'],['All pupils','Grade 5+ English & maths',vsNat(L,d,'em5',NB().em5),'all pupils'],
    ['Disadvantaged','Attainment 8',vsNat(dis,d,'a8',NB().dis.a8),'disadvantaged pupils'],['Disadvantaged','Attainment 8',vsNat(dis,d,'a8',NB().oth.a8),'non-disadvantaged pupils'],
    ['Disadvantaged','Grade 5+ English & maths',vsNat(dis,d,'em5',NB().dis.em5),'disadvantaged pupils'],['Disadvantaged','Grade 5+ English & maths',vsNat(dis,d,'em5',NB().oth.em5),'non-disadvantaged pupils'],
    ['Not disadvantaged','Attainment 8',vsNat(oth,d,'a8',NB().oth.a8),'non-disadvantaged pupils'],['Not disadvantaged','Grade 5+ English & maths',vsNat(oth,d,'em5',NB().oth.em5),'non-disadvantaged pupils']]}
function inspectTable(L,d){return`<table><thead><tr><th>Pupils</th><th>Measure</th><th class="n">Pupils</th><th class="n">School</th><th>Compared with nationally</th><th class="n">National</th><th class="n">Difference</th><th class="n">± 95%</th><th>Reading</th></tr></thead><tbody>${inspectRows(L,d).map(([g,m,r,vs])=>{const pc=m!=='Attainment 8',f=v=>v==null?'–':pc?Math.round(v)+'%':v.toFixed(1),df=v=>v==null?'–':s1(v)+(pc?' pts':'');
  if(r.n!=null&&r.n<MIN_N)return`<tr><td>${g}</td><td>${m}</td><td class="n">${r.n}</td><td colspan="6" class="muted note">Fewer than ${MIN_N} pupils: not shown</td></tr>`;
  return`<tr><td>${g}</td><td>${m}</td><td class="n">${r.n??0}</td><td class="n">${f(r.v)}</td><td>${vs}</td><td class="n">${f(r.nat)}</td><td class="n ${cls(r.diff)}">${df(r.diff)}</td><td class="n">${r.ci==null?'–':r.ci.toFixed(1)}</td><td>${verdict(r)}</td></tr>`}).join('')}</tbody></table>`}
function gapRows(L,d){const a=f=>{const v=L.filter(f).map(s=>s.calc[d]?.a8).filter(x=>x!=null);return{n:v.length,m:avg(v)}};
  const G=[['Non-disadvantaged minus disadvantaged',s=>!s.dis,s=>s.dis,NB().oth.a8-NB().dis.a8],['Girls minus boys',s=>s.gender==='F',s=>s.gender==='M',NB().genderA8],['EAL minus not EAL',s=>s.eal,s=>!s.eal,NB().ealA8],['SEN support minus EHCP',s=>s.send==='K',s=>s.send==='E',NB().ehcpA8]];
  return G.map(([name,f1_,f2,nat])=>{const x=a(f1_),y=a(f2);return{name,nx:x.n,ny:y.n,gap:x.n>=MIN_N&&y.n>=MIN_N?x.m-y.m:null,nat,small:Math.min(x.n,y.n)<CAUTION_N}})}
function gapTable(L,d){return`<table><thead><tr><th>Attainment 8 gap</th><th class="n">Pupils</th><th class="n">School gap</th><th class="n">National gap</th><th class="n">Difference</th></tr></thead><tbody>${gapRows(L,d).map(r=>`<tr><td>${r.name}${r.small&&r.gap!=null?' <span class="tag">small group</span>':''}</td><td class="n">${r.nx} / ${r.ny}</td><td class="n">${r.gap==null?'<span class="muted">too few</span>':s1(r.gap)}</td><td class="n">${s1(r.nat)}</td><td class="n">${r.gap==null?'–':s1(r.gap-r.nat)}</td></tr>`).join('')}</tbody></table>`}
function inclusionTable(L,d){const G=[['All pupils',()=>true],['Disadvantaged',s=>s.dis],['Not disadvantaged',s=>!s.dis],['SEN support',s=>s.send==='K'],['EHCP',s=>s.send==='E'],['No SEND',s=>s.send==='N'],['EAL',s=>s.eal],['Girls',s=>s.gender==='F'],['Boys',s=>s.gender==='M']];
  return`<table><thead><tr><th>Group</th><th class="n">Pupils</th><th class="n">Attainment 8</th><th class="n">Progress 8</th><th class="n">CAT8</th><th class="n">4+ En &amp; Ma</th><th class="n">5+ En &amp; Ma</th><th class="n">Attendance</th><th class="n">Persistent absence</th></tr></thead><tbody>${G.map(([n,f],i)=>{const g=L.filter(f),a=agg(g,d);if(!a.n)return'';
    if(a.n<MIN_N)return`<tr><td>${n}</td><td class="n">${a.n}</td><td colspan="7" class="muted note">Fewer than ${MIN_N} pupils: not shown</td></tr>`;
    const at=g.map(s=>s.att).filter(x=>x!=null);return`<tr class="${i?'':'tot'}"><td>${n}${a.n<CAUTION_N?' <span class="tag">small group</span>':''}</td><td class="n">${a.n}</td><td class="n">${f1(a.a8)}</td><td class="n ${cls(a.p8)}">${f2s(a.p8)}</td><td class="n ${cls(a.cat8)}">${f2s(a.cat8)}</td><td class="n">${f0p(a.em4)}</td><td class="n">${f0p(a.em5)}</td><td class="n">${at.length?avg(at).toFixed(1)+'%':'–'}</td><td class="n">${at.length?f0p(pct(at.filter(x=>x<90).length,at.length)):'–'}</td></tr>`}).join('')}</tbody></table>`}
function inspectPoints(L,d){const R=inspectRows(L,d),S=[],A=[],who={'All pupils':'Pupils','Disadvantaged':'Disadvantaged pupils','Not disadvantaged':'Non-disadvantaged pupils'};
  for(const[g,m,r,vs]of R){if(r.n==null||r.n<MIN_N||r.v==null||!r.sig)continue;if(g==='Disadvantaged'&&vs!=='disadvantaged pupils')continue; // the gap to national others is covered by the gap table
    const pc=m!=='Attainment 8',t=`${who[g]}' ${pc?'grade 5+ in English and maths':'Attainment 8'} (${pc?Math.round(r.v)+'%':r.v.toFixed(1)}) is ${r.diff>0?'above':'below'} the national figure for ${vs} by ${pc?Math.abs(Math.round(r.diff))+' percentage points':Math.abs(r.diff).toFixed(1)+' points'}.`;(r.diff>0?S:A).push(t)}
  const dis=agg(L.filter(s=>s.dis),d);
  for(const r of gapRows(L,d)){if(r.gap==null||r.small)continue;const dd=r.gap-r.nat,[hi,lo]=r.name.split(' minus ');
    if(r.nat>0&&r.gap<=-2)A.push(`${hi} attain less than ${lo.replace(/^not /,'pupils not ')} here (${s1(r.gap)} points), the reverse of the national pattern (${s1(r.nat)}).`);
    else if(dd>=2)A.push(`The gap between ${hi.toLowerCase().replace('sen','SEN').replace('eal','EAL')} and ${lo.replace('EHCP','pupils with EHCPs')} is ${r.gap.toFixed(1)} points, wider than the ${r.nat.toFixed(1)} nationally.`);
    else if(dd<=-2&&/disadvantaged/.test(r.name)&&dis.a8!=null&&dis.a8>=NB().dis.a8)S.push(`The disadvantage gap is ${r.gap.toFixed(1)} points against ${r.nat.toFixed(1)} nationally, and disadvantaged pupils' Attainment 8 is at or above the national figure for disadvantaged pupils.`)}
  const at=L.filter(s=>s.att!=null),pd=L.filter(s=>s.dis&&s.att!=null),po=L.filter(s=>!s.dis&&s.att!=null);
  if(pd.length>=MIN_N&&po.length>=MIN_N){const a=pct(pd.filter(s=>s.att<90).length,pd.length),b=pct(po.filter(s=>s.att<90).length,po.length);if(a-b>=5)A.push(`Persistent absence among disadvantaged pupils is ${Math.round(a)}%, against ${Math.round(b)}% for their peers.`)}
  return{S,A,att:at.length}}
V.inspect=()=>{const L=cur(),d=st.drop,P=inspectPoints(L,d),act=d===finalDrop(st.year);
  if(!L.length)return`<h1>No students match these filters</h1>`;
  return noKs2Note(L)+`<h1>${esc(scopeName())}: achievement and inclusion evidence</h1>
  <p class="lede">Set out the way inspectors read the Inspection Data Summary Report: attainment against national averages, starting with disadvantaged pupils compared with all disadvantaged pupils nationally, then gaps for SEND, EAL and gender, and attendance. ${act?'These are examination results.':`These are teacher-assessed grades at ${esc(d)}, not results: use them to prepare, and replace them with results when they arrive.`} A difference is marked above or below only when it is bigger than the 95% margin for a group of that size.</p>
  <div class="grid2"><section class="panel"><h2>Strengths the data supports</h2>${P.S.length?`<ul class="find">${P.S.map(x=>`<li>${x}</li>`).join('')}</ul>`:'<p class="note">No differences from national are larger than chance for this group and drop.</p>'}</section>
  <section class="panel"><h2>Be ready to explain</h2>${P.A.length?`<ul class="find">${P.A.map(x=>`<li>${x}</li>`).join('')}</ul>`:'<p class="note">Nothing falls clearly below national figures.</p>'}</section></div>
  <section class="panel"><h2>Attainment against national averages</h2><div class="scroll">${inspectTable(L,d)}</div><p class="note">National: ${esc(NB().label)}. Inspectors use national averages cautiously for small cohorts; groups under ${MIN_N} pupils are hidden and under ${CAUTION_N} flagged.</p></section>
  <section class="panel"><h2>Gaps compared with national gaps</h2><div class="scroll">${gapTable(L,d)}</div><p class="note">A narrower gap than nationally is a strength only if the lower group's attainment is also secure; check the table above.</p></section>
  <section class="panel"><h2>Inclusion: outcomes and attendance by group</h2><div class="scroll">${inclusionTable(L,d)}</div>${P.att?'':'<p class="note">No attendance data loaded. Add an attendance column to your import to see it here.</p>'}</section>
  <section class="panel"><h2>Disadvantaged pupils over time</h2><div class="scroll"><table><thead><tr><th>Data drop</th><th class="n">Disadvantaged A8</th><th class="n">National disadvantaged</th><th class="n">Others here</th><th class="n">National others</th></tr></thead><tbody>${drops().map(x=>{const a=agg(L.filter(s=>s.dis),x),b=agg(L.filter(s=>!s.dis),x);return a.n||b.n?`<tr><td>${esc(x)}</td><td class="n">${a.n>=MIN_N?f1(a.a8):'–'}</td><td class="n">${NB().dis.a8}</td><td class="n">${b.n>=MIN_N?f1(b.a8):'–'}</td><td class="n">${NB().oth.a8}</td></tr>`:''}).join('')}</tbody></table></div></section>
  ${yearRows(inSchoolAll()).length>1?`<section class="panel"><h2>Results over three years</h2><p class="note">The inspection data summary shows three years, so inspectors will see whether results are improving, declining or stable. Each cohort is compared with national results for the year it left.</p>${yearsTable(yearRows(inSchoolAll()).filter(r=>r.actual).slice(-3).concat(yearRows(inSchoolAll()).filter(r=>!r.actual&&r.y===st.year)))}</section>`:''}
  <section class="panel"><h2>Subjects against national, allowing for intake</h2>${natCtxSwitch()}${subjNatTable(subjNatAll(L,d,st.year),st.year)}</section>
  <p class="note"><a href="#reports" id="toInspectRep">Make this into an A4 report</a> for governors or the inspection team (no pupil names).</p>`};
V.inspect.after=()=>{natCtxWire();if($('#toInspectRep'))$('#toInspectRep').onclick=()=>{RP.type='inspect';RP.school=st.school}};
function repInspect(sc,d){resetNum();const L=rList(sc),P=inspectPoints(L,d);
  return cover('Achievement and inclusion evidence',sc,d,false,'Senior leaders, governors and inspection preparation')+
  `<h2>Summary</h2><div class="summary">${esc([...(P.S.length?['Strengths: '+P.S.join(' ')]:[]),...(P.A.length?['To explain: '+P.A.join(' ')]:[])].join('\n\n')||'No differences from national figures are larger than chance at this data drop.')}</div>`+
  h2('Attainment against national averages')+inspectTable(L,d)+cap(`Compared with ${NB().label}. "Above" or "below" only where the difference exceeds the 95% margin for the group size.`)+
  h2('Gaps compared with national gaps')+gapTable(L,d)+cap('Attainment 8 gaps between groups here and nationally.')+
  h2('Outcomes and attendance by group')+inclusionTable(L,d)+cap(`Groups under ${MIN_N} pupils are suppressed; under ${CAUTION_N} are flagged.`)+
  h2('Results over time')+rYears(rListAll(sc))+h2('Subjects against national')+rSubjNat(L,d)+
  notes(['Ofsted inspectors start with how disadvantaged pupils\' attainment compares with national figures for all disadvantaged pupils, then with non-disadvantaged pupils nationally, and use national averages cautiously where cohorts are small.',d===finalDrop(st.year)?'Figures are examination results.':'Figures are teacher assessments, not examination results.'])+foot('Achievement and inclusion evidence',sc)}

/* ---------- entries and data checks ---------- */
const slotsOf=c=>{const e=c.el;return{eb:e.ebN??3,op:e.opN??3,en:e.enN??2,ma:e.maN??2}};
function emptySlots(c){const x=slotsOf(c);return(3-x.eb)+(3-x.op)+(x.en?0:2)+(x.ma?0:2)}
function checksData(L,d){const pd=prevDrop(),rows=[],slot=[],miss=[],noT={};
  for(const s of L){const c=s.calc[d];if(!c)continue;const e=emptySlots(c),g=Object.values(s.grades[d]),own=g.length?avg(g):0,x=slotsOf(c);
    if(e>0||x.en===1)slot.push({s,c,e,single:x.en===1,lost:e*own+(x.en===1?Math.max(s.grades[d].ENL??0,s.grades[d].ENT??0):0)});
    if(pd&&s.grades[pd])for(const[code,v]of Object.entries(s.grades[pd]))if(s.grades[d]?.[code]==null)miss.push({s,code,last:v,cls:s.cls[code]||''});
    for(const code of Object.keys(s.grades[d]))if(s.targets[code]==null)noT[code]=(noT[code]||0)+1}
  const byCls={};for(const m of miss){const k=(SUB[m.code]?.name||m.code)+'|'+(m.cls||'Unassigned');byCls[k]=(byCls[k]||0)+1}
  return{pd,slot:slot.sort((a,b)=>b.lost-a.lost),miss,byCls:Object.entries(byCls).map(([k,n])=>{const[sub,c]=k.split('|');return{sub,c,n}}).sort((a,b)=>b.n-a.n),noT:Object.entries(noT).map(([c,n])=>({name:SUB[c]?.name||c,n})).sort((a,b)=>b.n-a.n),
    noKs2:L.filter(s=>s.ks2==null).length,noCat:L.filter(s=>!s.cat).length,noAtt:L.filter(s=>s.att==null).length,n:L.filter(s=>s.calc[d]).length}}
V.checks=()=>{const L=cur(),d=st.drop,C=checksData(L,d);if(!C.n)return`<h1>No students match these filters</h1>`;
  const lostAll=C.slot.reduce((t,x)=>t+x.lost,0)/C.n,eb=C.slot.filter(x=>slotsOf(x.c).eb<3).length,op=C.slot.filter(x=>slotsOf(x.c).op<3).length,sg=C.slot.filter(x=>x.single).length;
  return`<h1>${esc(scopeName())}: entries and data checks at ${esc(d)}</h1>
  <p class="lede">Two things that quietly lower headline figures: students without enough qualifications to fill all ten Attainment 8 slots, and grades that went missing between data drops. Fix these before reading anything else.</p>
  <div class="kpis"><div class="kpi"><span>Students with empty slots</span><b>${C.slot.filter(x=>x.e>0).length}</b><span class="chg note">of ${C.n} students</span></div>
   <div class="kpi"><span>Attainment 8 lost per student</span><b>${lostAll.toFixed(1)}</b><span class="chg note">if empty slots were filled at each student's own average</span></div>
   <div class="kpi"><span>English single-weighted</span><b>${sg}</b><span class="chg note">only one of language and literature</span></div>
   <div class="kpi"><span>Grades missing since ${C.pd?esc(C.pd):'last drop'}</span><b>${C.pd?C.miss.length:'–'}</b><span class="chg note">${C.pd?'a grade last time, none now':'no earlier drop'}</span></div></div>
  <div class="grid2"><section class="panel"><h2>Empty Attainment 8 slots</h2><p class="note">${eb} students have fewer than three EBacc subjects and ${op} fewer than three open subjects. Each empty slot scores zero. The list is in order of Attainment 8 lost.</p>
   <div class="scroll"><table><thead><tr><th>Student</th><th>Form</th><th class="n">EBacc</th><th class="n">Open</th><th>English</th><th class="n">A8 now</th><th class="n">Lost</th></tr></thead><tbody>${C.slot.slice(0,60).map(x=>{const k=slotsOf(x.c);return`<tr><td>${esc(x.s.name)}</td><td>${esc(x.s.form)}</td><td class="n ${k.eb<3?'down':''}">${k.eb}/3</td><td class="n ${k.op<3?'down':''}">${k.op}/3</td><td>${k.en===2?'Both':k.en===1?'<span class="down">One only</span>':'<span class="down">None</span>'}</td><td class="n">${Math.round(x.c.a8)}</td><td class="n">${x.lost.toFixed(1)}</td></tr>`}).join('')}</tbody></table></div>${C.slot.length>60?`<p class="note">${C.slot.length} students in total; the export includes everyone.</p>`:''}${C.slot.length?'':'<p>Every student fills all ten slots.</p>'}</section>
  <section class="panel"><h2>Grades missing since ${C.pd?esc(C.pd):'the last drop'}</h2><p class="note">Students who had a grade in a subject last time and have none now: usually a late entry or a change of course. By class, so each teacher gets one short list.</p>
   ${C.pd&&C.byCls.length?`<div class="scroll"><table><thead><tr><th>Subject</th><th>Class</th><th class="n">Missing</th></tr></thead><tbody>${C.byCls.slice(0,40).map(r=>`<tr><td>${esc(r.sub)}</td><td>${esc(r.c)}</td><td class="n">${r.n}</td></tr>`).join('')}</tbody></table></div>`:C.pd?'<p>No grades went missing.</p>':'<p class="note">Load a second data drop to compare.</p>'}
   <h2 style="margin-top:18px">Other gaps in the data</h2><table><tbody><tr><td>No KS2 result</td><td class="n">${C.noKs2}</td></tr><tr><td>No CAT4 score</td><td class="n">${C.noCat}</td></tr><tr><td>No attendance figure</td><td class="n">${C.noAtt}</td></tr>${C.noT.slice(0,6).map(r=>`<tr><td>No target: ${esc(r.name)}</td><td class="n">${r.n}</td></tr>`).join('')}</tbody></table></section></div>
  <div class="toolbar"><button class="primary" id="ckExp">Export the chase list (CSV)</button><span class="note" id="ckMsg"></span></div>`};
V.checks.after=()=>{$('#ckExp').onclick=()=>{const d=st.drop,C=checksData(cur(),d),cell=v=>{v=String(v??'');return/[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const out=['UPN,Name,School,Form,Issue,Subject,Class,Detail'];
  for(const x of C.slot){const k=slotsOf(x.c);out.push([x.s.id,x.s.name,x.s.school,x.s.form,'Empty Attainment 8 slots','','',`EBacc ${k.eb}/3; open ${k.op}/3; English ${k.en===2?'both':k.en===1?'one only':'none'}; about ${x.lost.toFixed(1)} A8 points lost`].map(cell).join(','))}
  for(const m of C.miss)out.push([m.s.id,m.s.name,m.s.school,m.s.form,'Grade missing since '+C.pd,SUB[m.code]?.name||m.code,m.cls,'Last grade '+gradeTxt(m.last)].map(cell).join(','));
  offer('data-checks-'+d.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.csv',out.join('\n'),$('#ckMsg'))}};

/* ---------- what-if scenarios ---------- */
const WI={list:[],subj:'MA',from:3,to:4,max:''};
function applyScenarios(g,s){const o={...g};for(const w of WI.list){if(w.ids&&!w.ids.has(s.id))continue;const codes=w.subj==='EN'?['ENL','ENT']:[w.subj];for(const c of codes)if(o[c]!=null&&Math.floor(o[c])===w.from)o[c]=w.to}return o}
function scenarioIds(L,d,w){if(!w.max)return null;const codes=w.subj==='EN'?['ENL','ENT']:[w.subj];
  const c=L.filter(s=>codes.some(k=>s.grades[d]?.[k]!=null&&Math.floor(s.grades[d][k])===w.from)).map(s=>({id:s.id,own:avg(Object.values(s.grades[d]))})).sort((a,b)=>b.own-a.own);return new Set(c.slice(0,+w.max).map(x=>x.id))}
function measures(L,d,mod){let n=0,a8=0,p8=0,pn=0,e4=0,e5=0,moved=0;
  for(const s of L){const g0=s.grades[d];if(!g0||!Object.keys(g0).length)continue;const g=mod?applyScenarios(g0,s):g0;if(mod&&Object.keys(g).some(k=>g[k]!==g0[k]))moved++;
    const e=attain8(Object.entries(g).map(([c,v])=>({s:SUB[c]||addSubject(c),g:v}))),en=Math.max(g.ENL??-1,g.ENT??-1),ma=g.MA??-1;
    n++;a8+=e.a8;if(s.pg){p8+=(e.a8-s.pg.a8)/10;pn++}if(en>=4&&ma>=4)e4++;if(en>=5&&ma>=5)e5++}
  return{n,a8:n?a8/n:null,p8:pn?p8/pn:null,em4:pct(e4,n),em5:pct(e5,n),moved}}
V.whatif=()=>{const L=cur(),d=st.drop,B=measures(L,d,false),W=measures(L,d,true);
  const subs=[['EN','English (language and literature)'],...[...new Set(L.flatMap(s=>Object.keys(s.grades[d]||{})))].filter(c=>c!=='ENL'&&c!=='ENT').map(c=>[c,SUB[c]?.name||c]).sort((a,b)=>a[1].localeCompare(b[1]))];
  const row=(l,k,f,u='')=>`<tr><td>${l}</td><td class="n">${f(B[k])}</td><td class="n"><b>${f(W[k])}</b></td><td class="n ${cls(W[k]-B[k])}">${B[k]==null?'–':(k==='p8'?f2s(W[k]-B[k]):s1(W[k]-B[k])+u)}</td></tr>`;
  return`<h1>${esc(scopeName())}: what if?</h1>
  <p class="lede">Model the effect of moving students up a grade: for example, the Year 11 maths 3s who are closest to a 4. Scenarios stack, so you can add one per subject. Nothing changes in your data.</p>
  <section class="panel"><h2>Add a scenario</h2><div class="inline"><label>Subject<select id="wiSubj">${subs.map(([c,n])=>`<option value="${esc(c)}" ${c===WI.subj?'selected':''}>${esc(n)}</option>`).join('')}</select></label>
   <label>Students now at grade<select id="wiFrom">${[0,1,2,3,4,5,6,7,8].map(g=>`<option ${g===WI.from?'selected':''}>${g}</option>`).join('')}</select></label>
   <label>Move to grade<select id="wiTo">${[1,2,3,4,5,6,7,8,9].map(g=>`<option ${g===WI.to?'selected':''}>${g}</option>`).join('')}</select></label>
   <label>How many (blank = all)<input type="number" id="wiMax" min="1" value="${esc(WI.max)}" style="width:110px"></label><button class="primary" id="wiAdd">Add</button></div>
   <p class="note">When you limit the number, Cohort Lens picks the students with the highest average grade across their other subjects: usually the most likely to move.</p>
   ${WI.list.length?`<table><thead><tr><th>Scenario</th><th class="n">Students</th><th></th></tr></thead><tbody>${WI.list.map((w,i)=>`<tr><td>${esc(w.label)}</td><td class="n">${w.ids?w.ids.size:'all'}</td><td><button data-wdel="${i}">Remove</button></td></tr>`).join('')}</tbody></table><div class="toolbar" style="margin-top:10px"><button id="wiClear">Clear all</button></div>`:''}</section>
  <section class="panel"><h2>Effect on headline measures</h2><div class="scroll"><table><thead><tr><th>Measure</th><th class="n">Now</th><th class="n">With scenarios</th><th class="n">Change</th></tr></thead><tbody>
   ${row('Attainment 8','a8',f1)}${row('Progress 8','p8',f2s)}${row('Grade 4+ English & maths','em4',f0p,' pts')}${row('Grade 5+ English & maths','em5',f0p,' pts')}</tbody></table></div>
   <p class="note">${W.moved} of ${W.n} students change. Moving one grade in one subject adds at most 0.1 to a student's Progress 8 (0.2 in English or maths, which are double-weighted), and nothing if the subject is not in their best eight.</p></section>`};
V.whatif.after=()=>{const L=cur(),d=st.drop;$('#wiSubj').onchange=e=>WI.subj=e.target.value;$('#wiFrom').onchange=e=>{WI.from=+e.target.value;if(WI.to<=WI.from){WI.to=WI.from+1;render()}};$('#wiTo').onchange=e=>WI.to=+e.target.value;$('#wiMax').oninput=e=>WI.max=e.target.value.replace(/\D/g,'');
  $('#wiAdd').onclick=()=>{const w={subj:WI.subj,from:WI.from,to:WI.to,max:WI.max};w.ids=scenarioIds(L,d,w);const nm=w.subj==='EN'?'English':SUB[w.subj]?.name||w.subj;w.label=`${nm}: ${w.max?w.max+' students':'all students'} at grade ${w.from} move to ${w.to}`;WI.list.push(w);render()};
  $$('[data-wdel]').forEach(b=>b.onclick=()=>{WI.list.splice(+b.dataset.wdel,1);render()});if($('#wiClear'))$('#wiClear').onclick=()=>{WI.list=[];render()}};

/* ---------- transition grids: grade spread by starting point ---------- */
const TB={ks2:[['Below 95',-1,95],['95–99.5',95,100],['100–104.5',100,105],['105–109.5',105,110],['110 and above',110,999]],cat:[['Below 85',-1,85],['85–94',85,95],['95–104',95,105],['105–114',105,115],['115 and above',115,999]]};
st.tm=st.tm||{sub:null,base:'ks2'};
function transition(L,d,code,base){const B=TB[base],val=s=>base==='ks2'?s.ks2:s.cat?.mean;
  const rows=B.map(([name,lo,hi])=>{const g=L.filter(s=>{const v=val(s);return v!=null&&v>=lo&&v<hi}).map(s=>s.grades[d]?.[code]).filter(x=>x!=null);
    return{name,n:g.length,cells:[0,1,2,3,4,5,6,7,8,9].map(k=>g.filter(x=>Math.floor(x)===k).length),avg:avg(g),p4:pct(g.filter(x=>x>=4).length,g.length),p5:pct(g.filter(x=>x>=5).length,g.length)}});
  return{rows,missing:L.filter(s=>val(s)==null&&s.grades[d]?.[code]!=null).length}}
function transitionPanel(L,d,codes){if(!codes.length)return'';const T=st.tm;if(!codes.includes(T.sub))T.sub=codes.includes('MA')?'MA':codes[0];
  const hasK=L.some(s=>s.ks2!=null),hasC=L.some(s=>s.cat?.mean!=null);if(!hasK&&!hasC)return'';if(T.base==='ks2'&&!hasK)T.base='cat';if(T.base==='cat'&&!hasC)T.base='ks2';
  const R=transition(L,d,T.sub,T.base);
  return`<section class="panel"><h2>Grades by starting point</h2><p class="note">How grades in one subject spread across students with different starting points. Read across a row: if most of a band sits lower than in other subjects, that subject is not yet getting the same results from similar students.</p>
  <div class="inline"><label>Subject<select id="tmSub">${codes.map(c=>`<option value="${esc(c)}" ${c===T.sub?'selected':''}>${esc(SUB[c]?.name||c)}</option>`).join('')}</select></label>
  <div class="chips" role="group" aria-label="Starting point" style="margin:0">${hasK?`<button data-tmb="ks2" aria-pressed="${T.base==='ks2'}">KS2 scaled score</button>`:''}${hasC?`<button data-tmb="cat" aria-pressed="${T.base==='cat'}">CAT4 mean</button>`:''}</div></div>
  <div class="scroll"><table class="heat"><thead><tr><th style="text-align:left">${T.base==='ks2'?'KS2':'CAT4'} band</th><th>Students</th>${['U',1,2,3,4,5,6,7,8,9].map(g=>`<th>${g}</th>`).join('')}<th>Average</th><th>4+</th><th>5+</th></tr></thead><tbody>
  ${R.rows.map(r=>`<tr><td style="text-align:left;white-space:nowrap">${r.name}</td><td>${r.n}</td>${r.cells.map(v=>{const p=r.n?v/r.n*100:0,mx=Math.min(55,p*1.6);return`<td style="background:color-mix(in srgb,var(--pos) ${mx}%,transparent);${mx>=40?'font-weight:600':''}">${v||''}</td>`}).join('')}<td>${r.n?r.avg.toFixed(1):'–'}</td><td>${f0p(r.p4)}</td><td>${f0p(r.p5)}</td></tr>`).join('')}</tbody></table></div>
  <p class="note">Cells count students. ${R.missing?R.missing+' students with a grade but no '+(T.base==='ks2'?'KS2 result':'CAT4 score')+' are not shown.':''}</p></section>`}
function wireTransition(){if(!$('#tmSub'))return;$('#tmSub').onchange=e=>{st.tm.sub=e.target.value;render()};$$('[data-tmb]').forEach(b=>b.onclick=()=>{st.tm.base=b.dataset.tmb;render()})}

/* ---------- results day: final results against the last mock ---------- */
st.rd=st.rd||{r:null,m:null};
function rdDrops(){const L=drops(),r=L.includes(st.rd.r)?st.rd.r:(finalDrop(st.year)||L[L.length-1]),i=L.indexOf(r);const m=L.includes(st.rd.m)&&st.rd.m!==r?st.rd.m:(L[i-1]||L[0]);return[m,r]}
V.results=()=>{const[m,r]=rdDrops(),isR=r===finalDrop(st.year),L=cur().filter(s=>s.calc[m]&&s.calc[r]);
  const sel=(id,v)=>`<select id="${id}">${drops().map(d=>`<option ${d===v?'selected':''}>${esc(d)}</option>`).join('')}</select>`;
  const head=`<div class="inline"><label>Results${sel('rdR',r)}</label><label>Compared with${sel('rdM',m)}</label>${isR?'<span class="pill on"><i></i>Marked as exam results</span>':`<button id="rdMark">Mark "${esc(r)}" as exam results</button>`}</div>`;
  if(m===r||L.length<MIN_N)return`<h1>Results day</h1><p class="lede">Choose a results drop and an earlier drop (usually the last mock) that share at least ${MIN_N} students.</p>${head}`;
  const A=agg(L,m),B=agg(L,r),LK=likely(L,m),inR=(v,rg)=>rg?(v>=rg[0]&&v<=rg[1]?'<span>Inside</span>':`<span class="${v>rg[1]?'up':'down'}">${v>rg[1]?'Above':'Below'}</span>`):'–';
  const rows=[['Attainment 8',A.a8,B.a8,LK?.a8,f1,s1],['Grade 4+ English & maths',A.em4,B.em4,LK?.em4,f0p,v=>s1(v)+' pts'],['Grade 5+ English & maths',A.em5,B.em5,LK?.em5,f0p,v=>s1(v)+' pts'],['Progress 8',A.p8,B.p8,null,f2s,f2s]];
  const SS=subjectStats(L,r,m).filter(x=>x.n>=MIN_N),SM=Object.fromEntries(subjectStats(L,m,null).map(x=>[x.code,x]));
  const sub=SS.map(x=>({...x,mk:SM[x.code]})).filter(x=>x.mk).map(x=>({name:x.name,n:x.n,ma:x.mk.avg,ra:x.avg,d:x.avg-x.mk.avg,m4:x.mk.p4,r4:x.p4,m5:x.mk.p5,r5:x.p5})).sort((a,b)=>a.d-b.d);
  const sw=L.map(s=>({s,d:s.calc[r].a8-s.calc[m].a8})).sort((a,b)=>a.d-b.d),dn=sw.filter(x=>x.d<=-10).length,up=sw.filter(x=>x.d>=10).length;
  const nat=[['Attainment 8',B.a8,NB().a8,f1,s1],['Grade 5+ English & maths',B.em5,NB().em5,f0p,v=>s1(v)+' pts']];
  return`<h1>${esc(scopeName())}: results day</h1>
  <p class="lede">${esc(r)} against ${esc(m)} for the ${L.length} students in both. ${isR?'':'This drop is not marked as exam results, so treat the page as a rehearsal. '}The likely ranges were worked out from the ${esc(m)} grades, so this also checks how well those ranges held.</p>${head}
  <section class="panel"><h2>Headlines</h2><div class="scroll"><table><thead><tr><th>Measure</th><th class="n">${esc(m)}</th><th class="n">Likely range from ${esc(m)}</th><th class="n">${esc(r)}</th><th class="n">Change</th><th>Result against range</th></tr></thead><tbody>
   ${rows.map(([n,a,b,rg,f,df])=>`<tr><td>${n}</td><td class="n">${f(a)}</td><td class="n">${rg?(n==='Attainment 8'?rg[0].toFixed(1)+'–'+rg[1].toFixed(1):Math.round(rg[0])+'–'+Math.round(rg[1])+'%'):'–'}</td><td class="n"><b>${f(b)}</b></td><td class="n ${cls(b-a)}">${a==null||b==null?'–':df(b-a)}</td><td>${rg&&b!=null?inR(b,rg):'–'}</td></tr>`).join('')}
   ${nat.map(([n,b,nv,f,df])=>`<tr><td class="note">${n}: national ${esc(NB().label)}</td><td></td><td></td><td class="n note">${f(nv)}</td><td class="n ${cls(b-nv)}">${df(b-nv)}</td><td class="note">against national</td></tr>`).join('')}</tbody></table></div>
   <p class="note">Likely ranges hold 80% of plausible outcomes, so about one result in five should fall outside. If results keep landing outside, calibrate the chances on the Prediction accuracy page.</p></section>
  <section class="panel"><h2>Subjects: ${esc(m)} to ${esc(r)}</h2><div class="scroll"><table><thead><tr><th>Subject</th><th class="n">Entries</th><th class="n">Average, ${esc(m)}</th><th class="n">Average, ${esc(r)}</th><th class="n">Change</th><th class="n">4+ then → now</th><th class="n">5+ then → now</th></tr></thead><tbody>
   ${sub.map(x=>`<tr><td>${esc(x.name)}</td><td class="n">${x.n}</td><td class="n">${x.ma.toFixed(2)}</td><td class="n">${x.ra.toFixed(2)}</td><td class="n ${cls(x.d)}"><b>${s1(x.d)}</b></td><td class="n">${f0p(x.m4)} → ${f0p(x.r4)}</td><td class="n">${f0p(x.m5)} → ${f0p(x.r5)}</td></tr>`).join('')}</tbody></table></div>
   <p class="note">Largest falls first. A subject whose results fell well below its mock grades is the first place to look at how mocks are set and marked.</p></section>
  <section class="panel"><h2>Students whose Attainment 8 moved most</h2><p class="note">${dn} students fell by 10 or more points (a grade per subject on average) and ${up} rose by 10 or more.</p><div class="grid2 eq">
   ${[['Fell most',sw.slice(0,10)],['Rose most',sw.slice(-10).reverse()]].map(([t,list])=>`<div><h3>${t}</h3><div class="scroll"><table><thead><tr><th>Student</th><th>Form</th><th class="n">${esc(m)}</th><th class="n">${esc(r)}</th><th class="n">Change</th></tr></thead><tbody>${list.map(x=>`<tr><td>${esc(x.s.name)}</td><td>${esc(x.s.form)}</td><td class="n">${Math.round(x.s.calc[m].a8)}</td><td class="n">${Math.round(x.s.calc[r].a8)}</td><td class="n ${cls(x.d)}">${s1(x.d)}</td></tr>`).join('')}</tbody></table></div></div>`).join('')}</div></section>
  <p class="note">For grade-by-grade accuracy by subject and group, see <a href="#accuracy">Prediction accuracy</a>.</p>`};
V.results.after=()=>{$('#rdR').onchange=e=>{st.rd.r=e.target.value;render()};$('#rdM').onchange=e=>{st.rd.m=e.target.value;render()};
  if($('#rdMark'))$('#rdMark').onclick=()=>{markResults(st.year,rdDrops()[1]);render()}};
