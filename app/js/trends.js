/* Cohort Lens — long-term analysis and subjects against national data.
   Long-term: each cohort is summarised at its final results (or, for cohorts still in school, the selected or latest drop) and set
   beside the DfE national figures for the same summer. Subjects against national: raw comparisons with national entries in the same
   subject and year, and an intake-adjusted comparison that gives every student the national average grade for students with the same
   KS2 band in that subject (DfE KS2-to-KS4 transition matrices, 2023/24), optionally within the same disadvantage group. */

/* ---------- which drop summarises a cohort ---------- */
function basisDrop(y){const f=finalDrop(y);if(f)return f;if(y===st.year&&st.drop)return st.drop;const L=dropsOf(y);return L[L.length-1]||null}
const isActual=y=>!!finalDrop(y);
const yShort=y=>String(y);
/* one row per cohort for a set of students (all cohorts) */
function yearRows(all){return D.years.map(y=>{const L=all.filter(s=>s.year===y),d=basisDrop(y);if(!d||!L.length)return null;
  const A=agg(L,d),dis=agg(L.filter(s=>s.dis),d),oth=agg(L.filter(s=>!s.dis),d),N=natFor(y),fem=agg(L.filter(s=>s.gender==='F'),d),mal=agg(L.filter(s=>s.gender==='M'),d);
  return{y,d,actual:isActual(y),L,A,dis,oth,N,gap:dis.n>=MIN_N&&oth.n>=MIN_N?oth.a8-dis.a8:null,natGap:N.oth.a8-N.dis.a8,gGap:fem.n>=MIN_N&&mal.n>=MIN_N?fem.a8-mal.a8:null}}).filter(Boolean)}
/* plain-English direction over the cohorts that have results */
function direction(vals,unit,good=1){const v=vals.filter(x=>x!=null);if(v.length<2)return null;const d=v[v.length-1]-v[0],run=v.slice(1).every((x,i)=>good*(x-v[i])>0)?'every year':v.slice(1).every((x,i)=>good*(x-v[i])<0)?'every year':'';
  return{d,txt:`${good*d>0?'improved':good*d<0?'fallen back':'held steady'} by ${Math.abs(d).toFixed(1)}${unit} over ${v.length} years${run&&Math.abs(d)>.05?' (moving the same way '+run+')':''}`}}

/* ---------- national subject benchmarks ---------- */
function natSubFor(code,y){const ys=Object.keys(NATSUB).map(Number).sort((a,b)=>a-b);let u=ys.filter(x=>x<=y&&NATSUB[x][code]).pop();if(u==null)u=ys.filter(x=>NATSUB[x][code]).pop();return u==null?null:{y:u,...NATSUB[u][code]}}
/* expected grade for one student in one subject: national transition matrix for their KS2 band (and disadvantage group, if asked) */
function natExp(s,code,ctx){const T=NATTM[code];if(!T||!s.band)return null;const k=ctx==='ks2dis'?(s.dis?'dis':'oth'):'all';const r=T[k]?.[s.band.b]||T.all?.[s.band.b];return r?{n:r[0],m:r[1],sd:r[2],p4:r[3]/100,p5:r[4]/100,p7:r[5]/100}:null}
st.nctx=st.nctx||'ks2';
/* subject against national for a list of students at one drop */
function subjNat(list,d,code,y,ctx=st.nctx){const g=[],res=[],v=[],e4=[],e5=[],e7=[];let cat=0;
  for(const s of list){const x=s.grades[d]?.[code];if(x==null)continue;g.push(x);const e=natExp(s,code,ctx);if(!e)continue;res.push(x-e.m);v.push(e.sd**2);e4.push(e.p4);e5.push(e.p5);e7.push(e.p7);if(s.band.src==='cat')cat++}
  if(!g.length)return null;const n=g.length,p=t=>100*g.filter(x=>x>=t).length/n,nb=res.length,N=natSubFor(code,y);
  const o={code,name:SUB[code]?.name||code,n,avg:avg(g),p4:p(4),p5:p(5),p7:p(7),nat:N,nb,cover:nb/n,catShare:nb?cat/nb:0};
  if(nb>=MIN_N){o.sva=avg(res);o.ci=1.96*Math.sqrt(avg(v))/Math.sqrt(nb);o.e4=100*avg(e4);o.e5=100*avg(e5);o.e7=100*avg(e7)}
  const m=(q,n2)=>1.96*Math.sqrt(q*(1-q)/n2)*100;o.m4=m(o.p4/100,n);o.m7=m(o.p7/100,n);return o}
function subjNatAll(list,d,y,ctx){const codes=[...new Set(list.flatMap(s=>Object.keys(s.grades[d]||{})))];
  return codes.map(c=>subjNat(list,d,c,y,ctx)).filter(x=>x&&x.n>=MIN_N).sort((a,b)=>(b.sva??-9)-(a.sva??-9))}
const verdictSVA=o=>o.sva==null?'<span class="note">no baseline</span>':Math.abs(o.sva)<=o.ci?'<span class="tag band-av">In line</span>':o.sva>0?`<span class="tag band-${o.sva>=.5?'wa':'a'}">Above</span>`:`<span class="tag band-${o.sva<=-.5?'wb':'b'}">Below</span>`;
const vsNatCell=(v,nat,margin)=>{if(v==null||nat==null)return'–';const d=v-nat,sig=Math.abs(d)>margin;return`<span class="${sig?cls(d):''}">${s1(d)}</span>${sig?'':' <span class="note">≈</span>'}`};

/* tiny inline trend line for tables */
function spark(vals,fmt=s1){const v=vals.map(x=>x==null?null:+x),ok=v.filter(x=>x!=null);if(ok.length<2)return'<span class="note">–</span>';
  const lo=Math.min(...ok,0),hi=Math.max(...ok,0),W=74,H=22,x=i=>4+i*(W-8)/(v.length-1),yv=a=>H-3-(a-lo)/((hi-lo)||1)*(H-6);
  const pts=v.map((a,i)=>a==null?null:[x(i),yv(a)]).filter(Boolean),last=ok[ok.length-1];
  return`<svg class="spark" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Trend: ${v.map(a=>a==null?'none':fmt(a)).join(', ')}"><line x1="2" x2="${W-2}" y1="${yv(0)}" y2="${yv(0)}" stroke="var(--line)"/><polyline fill="none" stroke="var(--ink)" stroke-width="1.6" points="${pts.map(p=>p.join(',')).join(' ')}"/><circle cx="${pts[pts.length-1][0]}" cy="${pts[pts.length-1][1]}" r="2.6" fill="var(${last>=0?'--pos':'--neg'})"/></svg>`}

/* ---------- subject trends across cohorts ---------- */
function subjTrends(all,ctx){const Y=D.years.filter(y=>basisDrop(y)),by={};
  for(const y of Y){const L=all.filter(s=>s.year===y),d=basisDrop(y);for(const o of subjNatAll(L,d,y,ctx))(by[o.code]??={code:o.code,name:o.name,y:{}}).y[y]=o}
  return{Y,rows:Object.values(by).map(r=>{const res=Y.filter(y=>isActual(y)).map(y=>r.y[y]?.sva).filter(v=>v!=null);
    const last3=Y.filter(y=>isActual(y)).slice(-3).map(y=>r.y[y]);const below3=last3.length===3&&last3.every(o=>o&&o.sva!=null&&o.sva+o.ci<0),above3=last3.length===3&&last3.every(o=>o&&o.sva!=null&&o.sva-o.ci>0);
    return{...r,mean:res.length?avg(res):null,below3,above3}}).sort((a,b)=>(a.mean??0)-(b.mean??0))}}

/* ---------- reusable panels ---------- */
const MEASY=[['a8','Attainment 8',f1,v=>v.A.a8,v=>v.N.a8],['em5','5+ English & maths',f0p,v=>v.A.em5,v=>v.N.em5],['em4','4+ English & maths',f0p,v=>v.A.em4,v=>v.N.em4],['gap','Disadvantaged gap (A8)',f1,v=>v.gap,v=>v.natGap],['dis','Disadvantaged A8',f1,v=>v.dis.a8,v=>v.N.dis.a8],['p8','Value added (P8 or CAT8)',f2s,v=>v.A.p8??v.A.cat8,()=>0]];
function yearsTable(R,opts={}){return`<div class="scroll"><table class="stack"><thead><tr><th>Cohort</th><th>Basis</th><th class="n">Students</th><th class="n">Attainment 8</th><th class="n">vs national</th><th class="n">5+ En &amp; Ma</th><th class="n">vs national</th><th class="n">4+ En &amp; Ma</th><th class="n">Value added</th><th class="n">Disadv. gap</th><th class="n">National gap</th></tr></thead><tbody>
  ${R.map(r=>{const va=r.A.p8!=null?f2s(r.A.p8)+' <span class="note">P8</span>':r.A.cat8!=null?f2s(r.A.cat8)+' <span class="note">CAT8</span>':'–';
    return`<tr class="${r.y===st.year?'hl':''}"><td>${esc(yLabel(r.y))}</td><td>${r.actual?'Results':'<span class="note">Prediction, '+esc(r.d)+'</span>'}</td><td class="n">${r.A.n}</td><td class="n">${f1(r.A.a8)}</td><td class="n ${cls(r.A.a8-r.N.a8)}">${s1(r.A.a8-r.N.a8)}</td><td class="n">${f0p(r.A.em5)}</td><td class="n ${cls(r.A.em5-r.N.em5)}">${s1(r.A.em5-r.N.em5)}</td><td class="n">${f0p(r.A.em4)}</td><td class="n ${cls(r.A.p8??r.A.cat8)}">${va}</td><td class="n">${f1(r.gap)}</td><td class="n note">${f1(r.natGap)}</td></tr>`}).join('')}
  </tbody></table></div><p class="note">National: DfE KS4 performance for the summer each cohort left (state-funded schools); cohorts still in school are compared with the latest year (${NAT_LATEST}). Value added is Progress 8 where KS2 exists, otherwise CAT8. No Progress 8 exists nationally for 2025 and 2026 leavers. ${opts.note||''}</p>`}
function trendSentences(R){const act=R.filter(r=>r.actual),out=[];if(act.length<2)return out;
  const a=direction(act.map(r=>r.A.a8-r.N.a8),' points');if(a)out.push(`Attainment 8 relative to national has ${a.txt}: from ${s1(act[0].A.a8-act[0].N.a8)} in ${act[0].y} to ${s1(act[act.length-1].A.a8-act[act.length-1].N.a8)} in ${act[act.length-1].y}.`);
  const e=direction(act.map(r=>r.A.em5-r.N.em5),' percentage points');if(e)out.push(`Grade 5+ in English and maths relative to national has ${e.txt}.`);
  const g=act.filter(r=>r.gap!=null);if(g.length>=2){const f=g[0],l=g[g.length-1],a0=f.gap-f.natGap,a1=l.gap-l.natGap,ch=a1-a0;
    out.push(`The disadvantaged gap was ${f1(l.gap)} points in ${l.y}, ${Math.abs(a1).toFixed(1)} points ${a1<0?'narrower':'wider'} than nationally (${f1(l.natGap)}). Relative to the national gap it has ${Math.abs(ch)<.3?'stayed about the same':ch<0?'narrowed by '+Math.abs(ch).toFixed(1)+' points':'widened by '+ch.toFixed(1)+' points'} since ${f.y}.`)}
  const cur=R.find(r=>!r.actual&&r.y===st.year),last=act[act.length-1];
  if(cur&&last)out.push(`The current cohort (${cur.y}) is working at ${f1(cur.A.a8)} Attainment 8 at ${esc(cur.d)}, ${s1(cur.A.a8-cur.N.a8)} against the latest national figure, compared with ${s1(last.A.a8-last.N.a8)} for the ${last.y} results. Predictions usually run slightly above results, so read this as an upper estimate.`);
  return out}

/* Headlines: the last three results years and the current cohort */
function headlineYears(all){const R=yearRows(all).filter(r=>r.actual||r.y===st.year);if(R.length<2)return'';const show=R.slice(-4),S=trendSentences(R);
  return`<section class="panel"><h2>The longer view: results over the last ${show.filter(r=>r.actual).length} years</h2>
   <div class="grid2"><div class="fig" style="min-height:220px"><svg id="hlYears" role="img" aria-label="Attainment 8 by cohort against national"></svg></div>
   <div>${S.length?`<ul class="find">${S.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}<p><a href="#trends">See every measure, subject and group over time</a></p></div></div>
   ${yearsTable(show)}</section>`}
function headlineYearsWire(all){const el=$('#hlYears');if(!el)return;const R=yearRows(all).filter(r=>r.actual||r.y===st.year).slice(-4);
  lineChart(el,R.map(r=>String(r.y)+(r.actual?'':' (pred.)')),[{name:scopeName().split(' · ')[0],c:C.all,vals:R.map(r=>r.A.a8)},{name:'National',c:'var(--muted)',dash:1,vals:R.map(r=>r.N.a8)}],f1)}

/* Groups: gaps over the years */
function gapYearsPanel(all){const R=yearRows(all);if(R.length<2)return'';
  return`<section class="panel"><h2>Gaps across cohorts</h2><p class="note">Each cohort at its results (or, for cohorts still in school, the latest drop), beside the national gap for the same year. A school gap smaller than the national one is the aim.</p>
  <div class="grid2"><div class="fig"><svg id="gapYears" role="img" aria-label="Disadvantaged gap by cohort against national"></svg></div>
  <div class="scroll"><table class="stack"><thead><tr><th>Cohort</th><th class="n">Disadv. gap here</th><th class="n">National</th><th class="n">Girls minus boys here</th><th class="n">National</th></tr></thead><tbody>
  ${R.map(r=>`<tr class="${r.y===st.year?'hl':''}"><td>${r.y}${r.actual?'':' <span class="note">(prediction)</span>'}</td><td class="n ${r.gap==null?'':cls(r.natGap-r.gap)}">${f1(r.gap)}</td><td class="n note">${f1(r.natGap)}</td><td class="n">${f1(r.gGap)}</td><td class="n note">${f1(r.N.genderA8)}</td></tr>`).join('')}</tbody></table></div></div>
  ${legend([{name:'Gap here',c:C.dis},{name:'National gap',c:'var(--muted)'}])}</section>`}
function trendWire(){const el=$('#gapYears');if(!el)return;const R=yearRows(inSchoolAll());lineChart(el,R.map(r=>String(r.y)),[{name:'Gap here',c:C.dis,vals:R.map(r=>r.gap)},{name:'National',c:'var(--muted)',dash:1,vals:R.map(r=>r.natGap)}],f1)}

/* Trust: each school by cohort */
function schoolYearsPanel(g){if(D.years.length<2||D.schools.length<2)return'';const Y=D.years.filter(y=>basisDrop(y));
  const cell=(L,y)=>{const a=agg(L.filter(s=>s.year===y),basisDrop(y));if(!a.n)return'<td class="n">–</td>';const nv=natFor(y).a8;return`<td class="n">${f1(a.a8)} <span class="${cls(a.a8-nv)}" style="font-size:12px">${s1(a.a8-nv)}</span></td>`};
  return`<section class="panel"><h2>Attainment 8 by cohort, against national</h2><div class="scroll"><table class="stack"><thead><tr><th>School</th>${Y.map(y=>`<th class="n">${y}${isActual(y)?'':' (pred.)'}</th>`).join('')}<th class="n">Trend vs national</th></tr></thead><tbody>
  ${[...D.schools,'Trust'].map(sc=>{const L=D.students.filter(s=>(sc==='Trust'||s.school===sc)&&g(s));const v=Y.filter(isActual).map(y=>{const a=agg(L.filter(s=>s.year===y),basisDrop(y));return a.n?a.a8-natFor(y).a8:null});
    return`<tr class="${sc==='Trust'?'gap':''}"><td>${esc(sc)}</td>${Y.map(y=>cell(L,y)).join('')}<td class="n">${spark(v)}</td></tr>`}).join('')}</tbody></table></div>
  <p class="note">Small figure: difference from the national average for that year. The trend line uses results years only. The student group filter applies.</p></section>`}

/* Accuracy: how well did the last drop before results predict them, year by year */
function accuracyYears(L){const R=D.years.map(y=>{const f=finalDrop(y);if(!f)return null;const ds=dropsOf(y),i=ds.indexOf(f);if(i<1)return null;const p=ds[i-1],A=accuracy(L.filter(s=>s.year===y),p,f);return A?{y,p,f,...A.all,pairs:A.pairs}:null}).filter(Boolean);
  if(!R.length)return'';const all=R.flatMap(r=>r.pairs);
  const ex=pct(all.filter(x=>Math.round(x.p)===Math.round(x.r)).length,all.length),bi=avg(all.map(x=>x.d));
  return`<section class="panel"><h2>Accuracy in past years</h2><p class="note">For each cohort with results: the last drop before results against the results themselves. Several years give a steadier calibration than one.</p>
  <div class="scroll"><table><thead><tr><th>Cohort</th><th>Predicted at</th><th class="n">Grade pairs</th><th class="n">Exact</th><th class="n">Within one</th><th class="n">Average difference</th></tr></thead><tbody>
  ${R.map(r=>`<tr><td>${r.y}</td><td>${esc(r.p)}</td><td class="n">${r.n}</td><td class="n">${f0p(r.exact)}</td><td class="n">${f0p(r.within1)}</td><td class="n ${cls(r.bias)}">${s1(r.bias)}</td></tr>`).join('')}
  <tr class="gap"><td>All years</td><td></td><td class="n">${all.length}</td><td class="n">${f0p(ex)}</td><td class="n">${f0p(pct(all.filter(x=>Math.abs(x.d)<=1).length,all.length))}</td><td class="n ${cls(bi)}">${s1(bi)}</td></tr></tbody></table></div>
  <div class="toolbar"><button class="primary" id="calibYears">Use all past years for grade chances (${Math.round(ex)}% exact, bias ${s1(bi)})</button></div></section>`}
function accuracyYearsWire(L){const b=$('#calibYears');if(!b)return;b.onclick=()=>{const all=D.years.flatMap(y=>{const f=finalDrop(y),ds=dropsOf(y),i=ds.indexOf(f);if(!f||i<1)return[];return accuracy(L.filter(s=>s.year===y),ds[i-1],f)?.pairs||[]});
  if(!all.length)return;setChances(all.filter(x=>Math.round(x.p)===Math.round(x.r)).length/all.length,avg(all.map(x=>x.d)),`your own results over ${new Set(all.map(x=>x.s.year)).size} years`);render()}}

/* ---------- subjects against national (panel used on Subjects & classes and its own page) ---------- */
function subjNatTable(rows,y){const ny=rows.find(r=>r.nat)?.nat?.y;
  return`<div class="scroll"><table class="stack" id="natT"><thead><tr><th>Subject</th><th class="n">Entries</th><th class="n">Avg grade</th><th class="n">Expected for this intake</th><th class="n">Vs national, intake-adjusted</th><th class="n">95% margin</th><th>Verdict</th><th class="n">4+ here</th><th class="n">4+ national</th><th class="n">4+ expected</th><th class="n">7+ here</th><th class="n">7+ national</th><th class="n">7+ expected</th></tr></thead><tbody>
  ${rows.map(o=>`<tr><td>${esc(o.name)}${o.n<CAUTION_N?' <span class="tag">small</span>':''}${o.cover<.8&&o.sva!=null?` <span class="tag" title="Share of entries with a KS2 or CAT4 baseline">${Math.round(o.cover*100)}% baseline</span>`:''}</td><td class="n">${o.n}</td><td class="n">${o.avg.toFixed(2)}</td><td class="n">${o.sva==null?'–':(o.avg-o.sva).toFixed(2)}</td><td class="n ${o.sva!=null&&Math.abs(o.sva)>o.ci?cls(o.sva):''}"><b>${o.sva==null?'–':f2s(o.sva)}</b></td><td class="n note">${o.ci==null?'–':'±'+o.ci.toFixed(2)}</td><td>${verdictSVA(o)}</td>
   <td class="n">${f0p(o.p4)}</td><td class="n note">${o.nat?f0p(o.nat.all[1]):'–'}</td><td class="n">${o.e4==null?'–':f0p(o.e4)}</td><td class="n">${f0p(o.p7)}</td><td class="n note">${o.nat?f0p(o.nat.all[3]):'–'}</td><td class="n">${o.e7==null?'–':f0p(o.e7)}</td></tr>`).join('')}
  </tbody></table></div><p class="note"><b>Expected for this intake</b>: each student is given the national average grade in that subject for students with the same KS2 score${st.nctx==='ks2dis'?' and the same disadvantage status':''} (DfE transition matrices, ${NATTM_YEAR-1}/${String(NATTM_YEAR).slice(2)}, state-funded schools). Students without KS2 are placed at the same national percentile using their CAT4 score. <b>National</b> columns are all entries nationally in ${ny||'the latest year'}${ny&&ny<y?' (the latest published, as this cohort has not yet sat its exams)':''}, which ignores intake; the expected columns allow for it. A difference is only called above or below when it is bigger than the 95% margin.</p>`}
function natCtxSwitch(){return`<div class="chips" role="group" aria-label="Intake adjustment"><button data-nctx="ks2" aria-pressed="${st.nctx==='ks2'}">Adjust for KS2 starting points</button><button data-nctx="ks2dis" aria-pressed="${st.nctx==='ks2dis'}">KS2 and disadvantage</button></div>`}
function natCtxWire(){$$('[data-nctx]').forEach(b=>b.onclick=()=>{st.nctx=b.dataset.nctx;render()})}
function subjNatPanel(L,d){const rows=subjNatAll(L,d,st.year);if(!rows.length)return'';const cat=avg(rows.filter(r=>r.nb).map(r=>r.catShare))||0;
  return`<section class="panel"><h2>Subjects against national, allowing for intake</h2>${natCtxSwitch()}
  <p class="note">${cat>.3?`<b>${Math.round(cat*100)}% of the baselines here come from CAT4</b> because KS2 is missing, so treat intake-adjusted figures as approximate. `:''}${isActual(st.year)&&d===finalDrop(st.year)?'These are exam results.':'These are teacher-assessed grades at '+esc(d)+', compared with national results, so expect them to run slightly high.'}</p>
  ${subjNatTable(rows,st.year)}</section>`}

/* ---------- views ---------- */
st.tm8=st.tm8||'a8';
V.trends=()=>{const all=inSchoolAll().filter(GP[st.group][2]),R=yearRows(all);
  if(R.length<2)return`<h1>Long-term trends</h1><p class="lede">Load at least two cohorts to see trends: for example last year's results alongside this year's data drops. In <a href="#data">Your data</a>, add a "Leaving year" column (or type the year when importing) and choose "Add to the current data".</p>`;
  const m=MEASY.find(x=>x[0]===st.tm8)||MEASY[0],S=trendSentences(R),T=subjTrends(all,st.nctx),Y=T.Y;
  const persist=T.rows.filter(r=>r.below3),strong=T.rows.filter(r=>r.above3);
  return`<h1>${esc(scopeName())}: long-term trends, ${R[0].y} to ${R[R.length-1].y}</h1>
  <p class="lede">Each cohort at its final results, set against national results for the same summer, with the current cohort's latest predictions for comparison. One year can mislead; a pattern across three is worth acting on. Ofsted's inspection data summary also looks across three years.</p>
  ${S.length?`<section class="panel"><h2>What the trend shows</h2><ul class="find">${S.map(x=>`<li>${x}</li>`).join('')}${persist.length?`<li><b>Below national expectation for its intake in each of the last three results years:</b> ${persist.map(r=>esc(r.name)).join(', ')}. A consistent pattern like this is unlikely to be chance.</li>`:''}${strong.length?`<li><b>Above national expectation in each of the last three results years:</b> ${strong.map(r=>esc(r.name)).join(', ')}. Worth learning from.</li>`:''}</ul></section>`:''}
  <div class="chips" role="group" aria-label="Measure">${MEASY.map(x=>`<button data-ty="${x[0]}" aria-pressed="${x[0]===m[0]}">${x[1]}</button>`).join('')}</div>
  <section class="panel"><div class="fig" style="min-height:320px"><svg id="tyChart" role="img" aria-label="${m[1]} by cohort against national"></svg></div>${legend([{name:'Here',c:C.all},{name:'Disadvantaged here',c:C.dis},{name:'National',c:'var(--muted)'}])}<p class="note">The last point is a prediction where the cohort has not yet sat its exams.</p></section>
  <section class="panel"><h2>Headline measures by cohort</h2>${yearsTable(R)}</section>
  <section class="panel"><h2>Subjects over time, against national expectation for the intake</h2>${natCtxSwitch()}
   <div class="scroll"><table class="stack"><thead><tr><th>Subject</th>${Y.map(y=>`<th class="n">${y}${isActual(y)?'':' (pred.)'}</th>`).join('')}<th class="n">Trend</th><th>Pattern</th></tr></thead><tbody>
   ${T.rows.map(r=>`<tr><td>${esc(r.name)}</td>${Y.map(y=>{const o=r.y[y];if(!o)return'<td class="n note">–</td>';if(o.sva==null)return`<td class="n note" title="No baseline">${f0p(o.p4)} 4+</td>`;const sig=Math.abs(o.sva)>o.ci;return`<td class="n ${sig?cls(o.sva):''}" title="${o.n} entries; ±${o.ci.toFixed(2)}">${f2s(o.sva)}${sig?'':' <span class="note">≈</span>'}</td>`}).join('')}<td class="n">${spark(Y.filter(isActual).map(y=>r.y[y]?.sva??null))}</td><td>${r.below3?'<span class="tag band-b">Below 3 years running</span>':r.above3?'<span class="tag band-a">Above 3 years running</span>':''}</td></tr>`).join('')}
   </tbody></table></div><p class="note">Average grade above or below the national average for students with the same KS2 starting point${st.nctx==='ks2dis'?' and disadvantage status':''} (CAT4 where KS2 is missing). ≈ marks a difference within the 95% margin. National expectations use the 2023/24 transition matrices for every year, the latest with KS2; national grading has been broadly stable since 2023, but 2022 and earlier were graded more generously.</p></section>
  ${gapYearsPanel(all)}${schoolYearsPanel(GP[st.group][2])}`};
V.trends.after=()=>{const all=inSchoolAll().filter(GP[st.group][2]),R=yearRows(all),m=MEASY.find(x=>x[0]===st.tm8)||MEASY[0];
  $$('[data-ty]').forEach(b=>b.onclick=()=>{st.tm8=b.dataset.ty;render()});natCtxWire();trendWire();
  if(!$('#tyChart'))return;const dv=r=>m[0]==='a8'?r.dis.a8:m[0]==='em5'?r.dis.em5:m[0]==='em4'?r.dis.em4:m[0]==='p8'?(r.dis.p8??r.dis.cat8):null;
  lineChart($('#tyChart'),R.map(r=>String(r.y)+(r.actual?'':' (pred.)')),[{name:'Here',c:C.all,vals:R.map(m[3])},...(['gap','dis'].includes(m[0])?[]:[{name:'Disadvantaged',c:C.dis,vals:R.map(dv)}]),{name:'National',c:'var(--muted)',dash:1,vals:R.map(m[4])}],m[2])};

V.natsub=()=>{const L=cur(),d=st.drop,rows=subjNatAll(L,d,st.year);
  if(!rows.length)return`<h1>Subjects against national</h1><p class="lede">No subject has ${MIN_N} or more entries at ${esc(d)}.</p>`;
  const sig=rows.filter(o=>o.sva!=null&&Math.abs(o.sva)>o.ci),up=sig.filter(o=>o.sva>0),dn=sig.filter(o=>o.sva<0).sort((a,b)=>a.sva-b.sva);
  const raw=rows.filter(o=>o.nat&&o.sva!=null).map(o=>({o,r:o.p4-o.nat.all[1],c:o.p4-o.e4})).filter(x=>Math.sign(x.r)!==Math.sign(x.c)&&Math.abs(x.r)>=5).sort((a,b)=>Math.abs(b.r-b.c)-Math.abs(a.r-a.c));
  return`<h1>${esc(scopeName())}: subjects against national at ${esc(d)}</h1>
  <p class="lede">Raw comparisons with national results ignore who a school teaches. Here every grade is also compared with the national average for students with the same starting point in the same subject, using the DfE's own national data, so a subject with a lower-attaining intake is not penalised and one with a high-attaining intake is not flattered.</p>
  <section class="panel"><h2>What stands out</h2><ul class="find">
   ${up.length?`<li>Above national expectation for their intake: ${up.map(o=>`<b>${esc(o.name)}</b> (${f2s(o.sva)})`).join(', ')}.</li>`:''}
   ${dn.length?`<li>Below national expectation for their intake: ${dn.map(o=>`<b>${esc(o.name)}</b> (${f2s(o.sva)})`).join(', ')}.</li>`:'<li>No subject is reliably below national expectation for its intake.</li>'}
   ${raw.length?`<li>For ${raw.length} subject${raw.length>1?'s':''} the raw and intake-adjusted pictures point in opposite directions, most of all ${raw.slice(0,3).map(x=>`<b>${esc(x.o.name)}</b> (grade 4+ ${s1(x.r)} points against all entries nationally, ${s1(x.c)} against students like these)`).join('; ')}. Judge subjects on the intake-adjusted figure.</li>`:''}
   <li>${rows.filter(o=>o.sva==null).length?`${rows.filter(o=>o.sva==null).map(o=>esc(o.name)).join(', ')} ha${rows.filter(o=>o.sva==null).length>1?'ve':'s'} no national transition data or too few students with a baseline, so only raw comparisons are shown.`:'Every subject listed has national transition data.'}</li></ul></section>
  <section class="panel"><h2>Intake-adjusted comparison</h2>${natCtxSwitch()}<div class="fig" style="min-height:${Math.max(200,rows.filter(o=>o.sva!=null).length*30+60)}px"><svg id="natCI" role="img" aria-label="Each subject's grade difference from national expectation with 95% margin"></svg></div></section>
  <section class="panel"><h2>All subjects</h2>${subjNatTable(rows,st.year)}</section>`};
V.natsub.after=()=>{natCtxWire();const el=$('#natCI');if(!el)return;const rows=subjNatAll(cur(),st.drop,st.year).filter(o=>o.sva!=null);
  const draw=()=>{const W=el.clientWidth;if(!W)return;const small=W<520,L=small?110:190,R=small?50:70,lo=-1.5,hi=1.5,X=v=>L+(clamp(v,lo,hi)-lo)/(hi-lo)*(W-L-R),rh=30;let o='';
    for(const t of[-1.5,-1,-.5,0,.5,1,1.5])o+=`<line x1="${X(t)}" x2="${X(t)}" y1="10" y2="${rows.length*rh+14}" stroke="var(--line)" ${t?'':'stroke-width="2"'}/><text x="${X(t)}" y="${rows.length*rh+30}" text-anchor="middle" font-size="12" fill="var(--muted)">${t>0?'+'+t:t}</text>`;
    rows.forEach((r,i)=>{const y=22+i*rh,col=Math.abs(r.sva)>r.ci?(r.sva>0?'var(--pos)':'var(--neg)'):'var(--muted)';
      o+=`<text x="${L-8}" y="${y+4}" text-anchor="end" font-size="13" fill="var(--ink)">${esc(small&&r.name.length>14?r.name.slice(0,13)+'…':r.name)}</text><line x1="${X(r.sva-r.ci)}" x2="${X(r.sva+r.ci)}" y1="${y}" y2="${y}" stroke="${col}" stroke-width="4" stroke-linecap="round" stroke-opacity=".45"/><circle cx="${X(r.sva)}" cy="${y}" r="6" fill="${col}"/><text x="${W-R+8}" y="${y+4}" font-size="13" font-weight="600" fill="${col}">${f2s(r.sva)}</text>`});
    o+=`<text x="${(L+W-R)/2}" y="${rows.length*rh+48}" text-anchor="middle" font-size="12" fill="var(--muted)">grades per entry, against national students with the same starting point</text>`;
    el.setAttribute('viewBox',`0 0 ${W} ${rows.length*rh+56}`);el.style.height=(rows.length*rh+56)+'px';el.innerHTML=o};new ResizeObserver(draw).observe(el);draw()};

/* ---------- report building blocks ---------- */
function rYears(all){const R=yearRows(all);if(R.length<2)return'<p class="muted">Only one cohort is loaded. Load earlier results to see trends.</p>';
  const S=trendSentences(R);return(S.length?`<ul>${S.map(x=>`<li>${x}</li>`).join('')}</ul>`:'')+`<table><thead><tr><th>Cohort</th><th>Basis</th><th class="n">Students</th><th class="n">A8</th><th class="n">vs nat.</th><th class="n">5+ E&amp;M</th><th class="n">vs nat.</th><th class="n">Value added</th><th class="n">Disadv. gap</th><th class="n">Nat. gap</th></tr></thead><tbody>
  ${R.map(r=>`<tr><td>${r.y}</td><td>${r.actual?'Results':'Prediction'}</td><td class="n">${r.A.n}</td><td class="n">${f1(r.A.a8)}</td><td class="n ${cls(r.A.a8-r.N.a8)}">${s1(r.A.a8-r.N.a8)}</td><td class="n">${f0p(r.A.em5)}</td><td class="n ${cls(r.A.em5-r.N.em5)}">${s1(r.A.em5-r.N.em5)}</td><td class="n">${r.A.p8!=null?f2s(r.A.p8)+' P8':r.A.cat8!=null?f2s(r.A.cat8)+' CAT8':'–'}</td><td class="n">${f1(r.gap)}</td><td class="n">${f1(r.natGap)}</td></tr>`).join('')}</tbody></table>`+cap('Each cohort at its final results (predictions for cohorts still in school), against national results for the same summer.')}
function rSubjNat(L,d,short){const rows=subjNatAll(L,d,st.year);if(!rows.length)return'';const R=short?[...rows.slice(0,3),...rows.slice(-3)].filter((x,i,a)=>a.indexOf(x)===i):rows;
  return`<table><thead><tr><th>Subject</th><th class="n">Entries</th><th class="n">Vs national, intake-adjusted</th><th class="n">95% margin</th><th class="n">4+ here</th><th class="n">4+ national</th><th class="n">4+ expected</th><th class="n">7+ here</th><th class="n">7+ national</th></tr></thead><tbody>
  ${R.map(o=>`<tr><td>${esc(o.name)}</td><td class="n">${o.n}</td><td class="n ${o.sva!=null&&Math.abs(o.sva)>o.ci?cls(o.sva):''}"><b>${o.sva==null?'–':f2s(o.sva)}</b></td><td class="n">${o.ci==null?'–':'±'+o.ci.toFixed(2)}</td><td class="n">${f0p(o.p4)}</td><td class="n">${o.nat?f0p(o.nat.all[1]):'–'}</td><td class="n">${o.e4==null?'–':f0p(o.e4)}</td><td class="n">${f0p(o.p7)}</td><td class="n">${o.nat?f0p(o.nat.all[3]):'–'}</td></tr>`).join('')}</tbody></table>`+
  cap(`Average grade against the national average for students with the same KS2 starting point (DfE transition matrices ${NATTM_YEAR}; CAT4 where KS2 is missing). National columns: all entries nationally in ${rows.find(r=>r.nat)?.nat.y||'the latest year'}. Differences inside the margin are not reliable.`)}
function rSubjYears(all,code){const Y=D.years.filter(y=>basisDrop(y));const rows=Y.map(y=>{const o=subjNat(all.filter(s=>s.year===y),basisDrop(y),code,y);return o&&o.n>=MIN_N?{y,o}:null}).filter(Boolean);if(rows.length<2)return'';
  return`<h3>Across cohorts</h3><table><thead><tr><th>Cohort</th><th class="n">Entries</th><th class="n">Average</th><th class="n">Vs national, intake-adjusted</th><th class="n">4+ here</th><th class="n">4+ national</th><th class="n">7+ here</th><th class="n">7+ national</th></tr></thead><tbody>${rows.map(({y,o})=>`<tr><td>${y}${isActual(y)?'':' (prediction)'}</td><td class="n">${o.n}</td><td class="n">${o.avg.toFixed(2)}</td><td class="n ${o.sva!=null&&Math.abs(o.sva)>o.ci?cls(o.sva):''}">${o.sva==null?'–':f2s(o.sva)+' ±'+o.ci.toFixed(2)}</td><td class="n">${f0p(o.p4)}</td><td class="n">${o.nat?f0p(o.nat.all[1]):'–'}</td><td class="n">${f0p(o.p7)}</td><td class="n">${o.nat?f0p(o.nat.all[3]):'–'}</td></tr>`).join('')}</tbody></table>`}
