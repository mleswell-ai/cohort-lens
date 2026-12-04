/* Cohort Lens — filters, shared renderers and the analysis views (headlines, context, subjects, groups, tracker, students, trust, accuracy, impact). */
/* ---------- state & filters ---------- */
const GROUPS=[['all','All students',()=>true],['dis','Disadvantaged',s=>s.dis],['nondis','Not disadvantaged',s=>!s.dis],['f','Girls',s=>s.gender==='F'],['m','Boys',s=>s.gender==='M'],['send','SEN support',s=>s.send==='K'],['ehcp','EHCP',s=>s.send==='E'],['nosen','No SEND',s=>s.send==='N'],['eal','EAL',s=>s.eal],['low','Low prior attainment (KS2)',s=>s.ks2!=null&&s.ks2<100],['mid','Middle prior attainment (KS2)',s=>s.ks2!=null&&s.ks2>=100&&s.ks2<110],['high','High prior attainment (KS2)',s=>s.ks2!=null&&s.ks2>=110],['vb','CAT4 verbal-leaning',s=>s.cat?.prof==='Verbal'],['sb','CAT4 spatial-leaning',s=>s.cat?.prof==='Spatial'],['noks2','No KS2 result',s=>s.ks2==null],['nocat','No CAT4 score',s=>!s.cat],['pa','Persistent absence (under 90%)',s=>s.att!=null&&s.att<90],['intv','Any intervention',s=>s.intv?.length>0]];
const GP=Object.fromEntries(GROUPS.map(g=>[g[0],g]));
const st={school:'all',year:null,drop:null,group:'all',measure:'a8',quick:'all',q:'',sort:{k:'a8',dir:-1},ssort:{k:'res',dir:-1},open:null};
try{Object.assign(st,JSON.parse(localStorage.getItem('cl-filters')||'{}'))}catch(e){}
if(!GP[st.group])st.group='all';
const save=()=>{try{localStorage.setItem('cl-filters',JSON.stringify({school:st.school,group:st.group,measure:st.measure}))}catch(e){}};
const inSchoolAll=()=>D.students.filter(s=>st.school==='all'||s.school===st.school); // every cohort
const inSchool=()=>inSchoolAll().filter(s=>s.year===st.year);                     // the selected cohort
const drops=()=>dropsOf(st.year);
const cur=()=>inSchool().filter(GP[st.group][2]);
const prevDrop=()=>{const L=drops(),i=L.indexOf(st.drop);return i>0?L[i-1]:null};
const scopeName=()=>(st.school==='all'?'Trust':st.school)+(st.group==='all'?'':' · '+GP[st.group][1]);
function fillFilters(){
  if(st.school!=='all'&&!D.schools.includes(st.school))st.school='all';
  if(!D.years.includes(st.year))st.year=D.years.includes(curLeavers())?curLeavers():D.years[D.years.length-1];
  if(!drops().includes(st.drop)){const L=drops();st.drop=L[L.length-1]}
  $('#fYear').innerHTML=D.years.slice().reverse().map(y=>`<option value="${y}" ${y===st.year?'selected':''}>${esc(yLabel(y))}</option>`).join('');
  $('#fSchool').innerHTML='<option value="all">All schools (trust)</option>'+D.schools.map(s=>`<option ${s===st.school?'selected':''}>${esc(s)}</option>`).join('');
  $('#fDrop').innerHTML=drops().map(d=>`<option ${d===st.drop?'selected':''}>${esc(d)}</option>`).join('');
  $('#fGroup').innerHTML=GROUPS.map(g=>`<option value="${g[0]}" ${g[0]===st.group?'selected':''}>${g[1]}</option>`).join('')}
$('#fSchool').onchange=e=>{st.school=e.target.value;save();render()};
$('#fDrop').onchange=e=>{st.drop=e.target.value;render()};
$('#fYear').onchange=e=>{st.year=+e.target.value;st.drop=null;render()};
$('#fGroup').onchange=e=>{st.group=e.target.value;save();render()};

/* ---------- subject stats ---------- */
const baseA8=(s,d)=>s.pg?s.pg.a8:s.calc[d]?.catEst??null;
function subjectStats(list,d,pd){const m={};
  for(const s of list){const g=s.grades[d];if(!g)continue;const b=baseA8(s,d),gv=Object.values(g),own=gv.length>=3?avg(gv):null;
    for(const[c,v]of Object.entries(g)){const o=m[c]??={code:c,name:SUB[c].name,gs:[],vt:[],res:[],rel:[],below:0,tg:0,prev:[],cls:{}};
      o.gs.push(v);const t=s.targets[c];if(t!=null){o.vt.push(v-t);o.tg++;if(v<t)o.below++}
      if(b!=null)o.res.push(v-b/10);if(own!=null)o.rel.push(v-own);if(pd&&s.grades[pd]?.[c]!=null)o.prev.push(s.grades[pd][c]);
      const k=(st.school==='all'&&D.schools.length>1?s.school.split(' ').map(w=>w[0]).join('')+' ':'')+(s.cls[c]||'Unassigned');const cl=o.cls[k]??={name:k,gs:[],res:[],rel:[],vt:[]};cl.gs.push(v);if(own!=null)cl.rel.push(v-own);if(b!=null)cl.res.push(v-b/10);if(t!=null)cl.vt.push(v-t)}}
  return Object.values(m).map(o=>({code:o.code,name:o.name,n:o.gs.length,avg:avg(o.gs),p4:pct(o.gs.filter(g=>g>=4).length,o.gs.length),p5:pct(o.gs.filter(g=>g>=5).length,o.gs.length),p7:pct(o.gs.filter(g=>g>=7).length,o.gs.length),vt:avg(o.vt),below:o.tg?pct(o.below,o.tg):null,res:avg(o.res),rel:avg(o.rel),chg:o.prev.length?avg(o.gs)-avg(o.prev):null,gs:o.gs,
    cls:Object.values(o.cls).map(c=>({name:c.name,n:c.gs.length,avg:avg(c.gs),res:avg(c.res),rel:avg(c.rel),vt:avg(c.vt)})).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}))}))}

// Rank subjects by residual; when most have no baseline (no KS2 or CAT4), use the own-average comparison throughout.
function subjRanked(L,d,pd){const SS=subjectStats(L,d,pd),useRel=SS.filter(x=>x.res!=null).length<SS.length/2,rk=useRel?'rel':'res';
  return{useRel,rows:SS.filter(x=>x.n>=8&&x[rk]!=null).map(x=>({...x,res:x[rk]})).sort((a,b)=>b.res-a.res)}}

/* ---------- small renderers ---------- */
const chg=(v,p,fmt,unit='')=>{if(v==null||p==null)return'<span class="chg note">no earlier drop</span>';const d=v-p;return`<span class="chg ${d>0.004?'up':d<-0.004?'down':''}">${d>0?'▲':d<0?'▼':'■'} ${fmt(d)}${unit} vs ${esc(prevDrop())}</span>`};
function divBars(rows,lbl){const mx=Math.max(.5,...rows.map(r=>Math.abs(r.v)));
  return rows.map(r=>{const w=Math.abs(r.v)/mx*50;const pos=r.v>=0;return`<div class="dv"><span title="${esc(r.name)}">${esc(r.name)}</span><span class="trk" role="img" aria-label="${esc(r.name)} ${s1(r.v)}"><i class="bar" style="background:var(${pos?'--pos':'--neg'});${pos?'left:50%':'right:50%'};width:${w}%"></i></span><span class="v ${pos?'up':'down'}">${lbl(r.v)}</span></div>`}).join('')}
function hBars(rows,max,fmt){return rows.map(r=>`<div class="hb"><span>${esc(r.name)}</span><span class="trk"><i style="width:${r.v==null?0:clamp(r.v/max*100,0,100)}%;${r.c?'background:'+r.c:''}"></i>${r.mark!=null?`<b style="left:${clamp(r.mark/max*100,0,100)}%" title="national"></b>`:''}</span><span class="v">${fmt(r.v)}</span></div>`).join('')}
const LENS=[['p8','Progress 8','var(--ink)'],['cat8','CAT8','var(--pos)'],['cva','CVA','var(--neg)']];
function ciChart(rows){const lo=-1.2,hi=1.2,X=v=>clamp((v-lo)/(hi-lo)*100,0,100);
  return`<div class="ciaxis"><span></span><span class="ax" aria-hidden="true">${[-1,-.5,0,.5,1].map(t=>`<i style="left:${X(t)}%">${t>0?'+'+t:t===0?'0':'−'+Math.abs(t)}</i>`).join('')}</span><span></span></div>`+
  rows.map(r=>`<div class="cirow ${r.hl?'hl':''}"><span class="cin">${esc(r.name)}</span><span class="citrk" role="img" aria-label="${esc(r.name)}: ${LENS.map(([k,l])=>l+' '+f2s(r.a[k])).join(', ')}">${LENS.map(([k,,col],i)=>{const v=r.a[k],ci=r.a[k+'CI'];if(v==null)return'';const a=X(v-(ci||0)),b=X(v+(ci||0));return`<span class="lane" style="top:${6+i*19}px"><i class="wh" style="left:${a}%;width:${b-a}%;background:${col}"></i><i class="dot" style="left:${X(v)}%;background:${col}"></i></span>`}).join('')}</span><span class="civ">${LENS.map(([k,l,col])=>`<span><b style="color:${col}">${l}</b> ${f2s(r.a[k])}</span>`).join('')}</span></div>`).join('')}
function lineChart(svg,labels,series,fmt){const draw=()=>{const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const small=W<520;
  const all=series.flatMap(s=>s.vals).filter(v=>v!=null);if(!all.length){svg.innerHTML='';return}
  let lo=Math.min(...all),hi=Math.max(...all);const pad=(hi-lo)*.15||1;lo-=pad;hi+=pad;
  const L=small?44:60,R=small?14:150,T=16,B=36;const x=i=>L+(labels.length<2?0:i*(W-L-R)/(labels.length-1)),y=v=>T+(hi-v)/(hi-lo)*(H-T-B);
  let o='';for(let k=0;k<=4;k++){const v=lo+(hi-lo)*k/4;o+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end" font-size="12" fill="var(--muted)">${esc(fmt(v))}</text>`}
  labels.forEach((l,i)=>{o+=`<text x="${x(i)}" y="${H-12}" text-anchor="${i===0?'start':i===labels.length-1?'end':'middle'}" font-size="12" fill="var(--muted)">${esc(small?l.replace(/^Y1[01] /,''):l)}</text>`});
  series.forEach(s=>{const pts=s.vals.map((v,i)=>v==null?null:[x(i),y(v)]).filter(Boolean);
    o+=`<polyline fill="none" stroke="${s.c}" stroke-width="3" ${s.dash?'stroke-dasharray="6 5"':''} points="${pts.map(p=>p.join(',')).join(' ')}"/>`+pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="${s.c}"/>`).join('');
    const last=pts[pts.length-1];if(last&&!small)o+=`<text x="${last[0]+10}" y="${last[1]+4}" font-size="13" font-weight="600" fill="${s.c}">${esc(s.name)}</text>`});
  svg.innerHTML=o};const ro=new ResizeObserver(draw);ro.observe(svg);draw()}
function scatter(svg,pts){const draw=()=>{const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const lo=-3,hi=3,L=44,R=12,T=12,B=40;
  const x=v=>L+(clamp(v,lo,hi)-lo)/(hi-lo)*(W-L-R),y=v=>T+(hi-clamp(v,lo,hi))/(hi-lo)*(H-T-B);
  let o=`<rect x="${L}" y="${T}" width="${W-L-R}" height="${H-T-B}" fill="none" stroke="var(--line)"/>`;
  for(const t of[-2,-1,0,1,2])o+=`<line x1="${x(t)}" x2="${x(t)}" y1="${T}" y2="${H-B}" stroke="var(--line)" ${t?'':'stroke-width="2"'}/><line x1="${L}" x2="${W-R}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)" ${t?'':'stroke-width="2"'}/><text x="${x(t)}" y="${H-B+16}" text-anchor="middle" font-size="12" fill="var(--muted)">${t}</text><text x="${L-6}" y="${y(t)+4}" text-anchor="end" font-size="12" fill="var(--muted)">${t}</text>`;
  o+=`<line x1="${x(lo)}" y1="${y(lo)}" x2="${x(hi)}" y2="${y(hi)}" stroke="var(--muted)" stroke-dasharray="5 5"/>`;
  o+=pts.map(p=>`<circle cx="${x(p.x)}" cy="${y(p.y)}" r="3.6" fill="${p.c}" fill-opacity=".7"/>`).join('');
  o+=`<text x="${(L+W-R)/2}" y="${H-4}" text-anchor="middle" font-size="12" fill="var(--muted)">Progress 8 (KS2 baseline) →</text><text transform="translate(12 ${(T+H-B)/2}) rotate(-90)" text-anchor="middle" font-size="12" fill="var(--muted)">CAT8 (CAT4 baseline) →</text>`;
  svg.innerHTML=o};const ro2=new ResizeObserver(draw);ro2.observe(svg);draw()}
const legend=series=>`<p class="note">${series.map(s=>`<span style="color:${s.c};font-weight:700">━</span> ${esc(s.name)}`).join(' &nbsp; ')}</p>`;
const C={all:'var(--ink)',dis:'var(--neg)',nondis:'var(--pos)'};

/* ---------- cohorts without KS2 ---------- */
function noKs2Note(L){if(!L.length)return'';const miss=L.filter(s=>s.ks2==null).length/L.length;if(miss<.5)return'';const cat=L.filter(s=>s.cat?.mean!=null).length/L.length;
  return`<div class="banner info"><span><b>${Math.round(miss*100)}% of these students have no KS2 result, so Progress 8 is ${miss>.95?'not available':'based on a minority'}.</b> Students who left Year 11 in 2025 or 2026 took no KS2 tests (cancelled in 2020 and 2021), and the DfE publishes no Progress 8 for those years. ${cat>=.5?'CAT8 and contextual value added use CAT4 instead.':'Load CAT4 scores to get CAT8 and contextual value added.'} Subject comparisons fall back to each student's own average, which needs no baseline.</span></div>`}

/* ---------- views ---------- */
const meter=(v,nat,max,lab)=>v==null||!isFinite(nat)?'':`<span class="meter" role="img" aria-label="${lab}: ${v.toFixed(1)} against national ${nat}"><i style="width:${Math.max(0,Math.min(100,v/max*100)).toFixed(1)}%"></i><u style="left:${Math.max(0,Math.min(100,nat/max*100)).toFixed(1)}%"></u></span>`;
V.headlines=()=>{const L=cur(),d=st.drop,pd=prevDrop(),A=agg(L,d),P=pd?agg(L,pd):{};
  if(!A.n)return`<h1>No students match these filters</h1><p class="lede">Try a different school, group or data drop.</p>`;
  const base=inSchool(),dis=agg(base.filter(s=>s.dis),d),nd=agg(base.filter(s=>!s.dis),d);
  const{useRel,rows:subs}=subjRanked(L,d,pd);
  const b=band(A.p8,A.p8CI),LK=likely(L,d);
  const tiles=[['Attainment 8',f1(A.a8),chg(A.a8,P.a8,s1)+(LK?`<span class="range">Likely final ${LK.a8[0].toFixed(1)}–${LK.a8[1].toFixed(1)}</span>`:'')+`<span class="chg note">National ${NB().a8}</span>`,meter(A.a8,parseFloat(NB().a8),90,'Attainment 8')],
    ['Progress 8',f2s(A.p8),A.p8==null?'<span class="chg note">Needs KS2 results</span>':bandTag(b)+chg(A.p8,P.p8,f2s)],
    ['CAT8 (CAT4 baseline)',f2s(A.cat8),A.cat8==null?'<span class="chg note">Needs CAT4 scores</span>':bandTag(band(A.cat8,A.cat8CI))+chg(A.cat8,P.cat8,f2s)],
    ['Grade 5+ English & maths',f0p(A.em5),chg(A.em5,P.em5,s1,' pts')+(LK?`<span class="range">Likely final ${Math.round(LK.em5[0])}–${Math.round(LK.em5[1])}%</span>`:'')+`<span class="chg note">National ${NB().em5}%</span>`,meter(A.em5,parseFloat(NB().em5),100,'Grade 5+ English and maths')],
    ['Grade 4+ English & maths',f0p(A.em4),chg(A.em4,P.em4,s1,' pts')+(LK?`<span class="range">Likely final ${Math.round(LK.em4[0])}–${Math.round(LK.em4[1])}%</span>`:'')],
    ['Grades on or above target',f0p(A.on),chg(A.on,P.on,s1,' pts')]];
  const best=subs[0],worst=subs[subs.length-1],finds=[];
  if(b)finds.push(`Progress 8 is ${f2s(A.p8)} (95% confidence interval ${f2s(A.p8-A.p8CI)} to ${f2s(A.p8+A.p8CI)}): <b>${b[0].toLowerCase()}</b> on the DfE-style banding.`);
  if(pd&&P.a8!=null)finds.push(`Attainment 8 has ${A.a8>=P.a8?'risen':'fallen'} by ${Math.abs(A.a8-P.a8).toFixed(1)} points since ${esc(pd)}; it is ${s1(A.a8-NB().a8)} against the 2025/26 national average.`);
  if(dis.n&&nd.n)finds.push(`Disadvantaged students average ${f1(dis.a8)} against ${f1(nd.a8)} for their peers here, and ${NB().oth.a8} for non-disadvantaged students nationally: the gap the DfE reports is ${f1(NB().oth.a8-dis.a8)} points.`);
  if(best&&worst&&best!==worst)finds.push(`${esc(best.name)} is furthest above expectation (${s1(best.res)} grades per student); ${esc(worst.name)} is furthest below (${s1(worst.res)}).`);
  const sw=L.filter(s=>{const p=chanceEM(s.calc[d],4);return p!=null&&p>=.25&&p<=.75}).length;
  finds.push(`${sw} students have between a 25% and 75% chance of a standard pass (4+) in English and maths: the students for whom extra support is most likely to change the result. <a href="#students" data-quick="swing4">See them</a>.`);
  if(LK)finds.push(`Likely ranges reflect the evidence that about half of teacher predictions match the final grade exactly. They use ${CH.src.charAt(0).toLowerCase()+CH.src.slice(1)}.`);
  return vaultBanner()+aiBanner()+noKs2Note(L)+`<section class="hero"><div class="hero-main"><p class="eyebrow">${esc(scopeName())} · ${esc(d)} · ${A.n} students</p>
  <h1>${b?`Progress 8 is ${f2s(A.p8)}: ${b[0].toLowerCase()} once the margin of error is allowed for`:`${esc(scopeName())}: Attainment 8 ${f1(A.a8)} at ${esc(d)}`}</h1>
  <p class="lede">Attainment 8 is ${f1(A.a8)}, which is ${s1(A.a8-NB().a8)} against the 2025/26 national average of ${NB().a8}. Grades are teacher-assessed for this data drop, so likely final ranges show where 80% of plausible outcomes fall. Progress 8 uses the DfE's revised 2024 estimates for each KS2 starting point; CAT8 uses CAT4 scores instead, as FFT Education Datalab does for cohorts without KS2 results.</p></div>
  ${b?`<div class="hero-fig"><span>Progress 8, 95% confidence interval</span><b>${f2s(A.p8)}</b><span>${f2s(A.p8-A.p8CI)} to ${f2s(A.p8+A.p8CI)}${pd&&P.p8!=null?`, ${A.p8>=P.p8?'up':'down'} ${Math.abs(A.p8-P.p8).toFixed(2)} since ${esc(pd)}`:''}</span></div>`:''}</section>
  <div class="kpis">${tiles.map(t=>`<div class="kpi"><span>${t[0]}</span><b>${t[1]}</b>${t[2]}${t[3]||''}</div>`).join('')}</div>
  <div class="grid2">
   <section class="panel"><h2>Subject residuals: grades above or below expectation</h2><p class="note">${useRel?'Most students have no KS2 or CAT4 baseline, so this compares each grade with the same student\'s average across their subjects.':'Average difference between each grade and the grade expected from the student\'s starting point (KS2, or CAT4 where KS2 is missing).'} Subjects with fewer than 8 entries are hidden.</p>${divBars(subs.map(s=>({name:s.name,v:s.res})),s1)}</section>
   <div><section class="panel"><h2>What stands out</h2><ul class="find">${finds.map(f=>`<li>${f}</li>`).join('')}</ul></section>
   <section class="panel"><h2>Summary for governors</h2><div class="ai" id="sumText">${esc(SUM.key===sumKey()?SUM.text:narrative(L,d,scopeName()))}</div>${SUM.key===sumKey()?'<p class="note">Rewritten by your local model. Check the figures before sharing. <button id="sumReset">Use the built-in version</button></p>':''}${aiPanel('sumAI','Rewrite this')}</section></div>
  </div>
  ${headlineYears(inSchoolAll().filter(GP[st.group][2]))}
  <section class="panel"><h2>English and maths thresholds</h2><div class="scroll"><table><thead><tr><th>Measure</th><th class="n">9–4</th><th class="n">9–5</th><th class="n">9–7</th></tr></thead><tbody>
  ${[['English (best of language/literature)','en'],['Maths','ma']].map(([n,k])=>{const v=L.map(s=>s.calc[d]?.[k]).filter(x=>x!=null);return`<tr><td>${n}</td>${[4,5,7].map(t=>`<td class="n">${f0p(pct(v.filter(g=>g>=t).length,v.length))}</td>`).join('')}</tr>`}).join('')}
  <tr><td>Both English and maths</td>${[4,5,7].map(t=>{const c=L.map(s=>s.calc[d]).filter(Boolean);return`<td class="n">${f0p(pct(c.filter(x=>x.en>=t&&x.ma>=t).length,c.length))}</td>`}).join('')}</tr>
  <tr><td class="note">National, both English and maths (2025/26)</td><td></td><td class="n note">${NB().em5}%</td><td></td></tr></tbody></table></div></section>`};
const SUM={key:'',text:''};const sumKey=()=>st.school+'|'+st.group+'|'+st.drop;
V.headlines.after=()=>{wireBanner();headlineYearsWire(inSchoolAll().filter(GP[st.group][2]));aiWire('sumAI',()=>summaryPrompt($('#sumText').textContent),t=>{SUM.key=sumKey();SUM.text=t.trim();render()});if($('#sumReset'))$('#sumReset').onclick=()=>{SUM.key='';render()}};

V.context=()=>{const d=st.drop,g=GP[st.group][2],A=agg(cur(),d),b=band(A.p8,A.p8CI);
  const rows=D.schools.map(sc=>({name:sc,hl:sc===st.school,a:agg(D.students.filter(s=>s.school===sc).filter(g),d)}));
  if(D.schools.length>1)rows.push({name:'Trust',hl:st.school==='all',a:agg(D.students.filter(g),d)});
  const el=[['Overall','p8'],['English','pen'],['Maths','pma'],['EBacc slots','peb'],['Open slots','pop']];
  const L=cur(),dis=agg(L.filter(s=>s.dis),d),oth=agg(L.filter(s=>!s.dis),d);
  const natRows=[['Attainment 8 (all)',A.a8,NB().a8,f1,s1],['Grade 5+ English & maths (all)',A.em5,NB().em5,f0p,v=>s1(v)+' pts'],['Attainment 8: disadvantaged vs national others',dis.a8,NB().oth.a8,f1,s1],['5+ English & maths: disadvantaged vs national others',dis.em5,NB().oth.em5,f0p,v=>s1(v)+' pts'],['Attainment 8: not disadvantaged',oth.a8,NB().oth.a8,f1,s1]];
  const M=D.ctx[d]?.model;
  const pts=L.map(s=>s.calc[d]).filter(c=>c&&c.p8!=null&&c.cat8!=null);const r=pearson(pts.map(c=>c.p8),pts.map(c=>c.cat8));
  const split=pts.filter(c=>Math.abs(c.p8-c.cat8)>=1).length;
  return noKs2Note(L)+`<h1>${esc(scopeName())}: ${A.p8==null?'progress and context':'Progress 8 '+f2s(A.p8)+(b?', '+b[0].toLowerCase():'')}</h1>
  <p class="lede">Progress 8, CAT8 and contextual value added at ${esc(d)}. Each dot is the score and each line its 95% confidence interval; where a line crosses zero, the difference from average could be chance.</p>
  <section class="panel"><h2>Progress 8, CAT8 and contextual value added</h2>${ciChart(rows)}
   <p class="note">Progress 8: DfE method with revised 2024 estimates and national standard deviation. CAT8: Attainment 8 compared with students who had a similar mean CAT4 score (${D.catTable?'using your uploaded CAT4 estimates table':'benchmarked within this dataset, leave-one-out'}). CVA: as Progress 8, but also adjusting for disadvantage, SEND, EAL and gender, so contextual gaps shrink by design. Read it alongside Progress 8, not instead of it.</p></section>
  <div class="grid2 eq">
   <section class="panel"><h2>Progress 8 by element</h2><div class="scroll"><table><thead><tr><th>Element</th><th class="n">Score</th><th class="n">95% CI</th><th>Band</th><th class="n">Students</th></tr></thead><tbody>
   ${el.map(([n,k])=>{const v=A[k],ci=A[k+'CI'];return`<tr><td>${n}</td><td class="n ${cls(v)}">${f2s(v)}</td><td class="n">${v==null?'–':f2s(v-ci)+' to '+f2s(v+ci)}</td><td>${bandTag(band(v,ci))}</td><td class="n">${A[k+'N']||0}</td></tr>`}).join('')}
   </tbody></table></div><p class="note">English and maths are double-weighted (score ÷ 2); EBacc and open each fill three slots (÷ 3).</p></section>
   <section class="panel"><h2>Against national results</h2><div class="scroll"><table><thead><tr><th>Measure</th><th class="n">Here</th><th class="n">National</th><th class="n">Difference</th></tr></thead><tbody>
   ${natRows.map(([n,v,nv,f,df])=>`<tr><td>${n}</td><td class="n">${f(v)}</td><td class="n">${f(nv)}</td><td class="n ${cls(v==null?null:v-nv)}">${v==null?'–':df(v-nv)}</td></tr>`).join('')}
   </tbody></table></div><p class="note">${NB().label}. Comparing disadvantaged students with non-disadvantaged students nationally follows the DfE's own approach. Your figures are predictions; national figures are results.</p></section>
  </div>
  <div class="grid2 eq">
   <section class="panel"><h2>Attainment against intake</h2><p class="note">Expected Attainment 8 given each school's mix of starting points and context, from the model below. The black mark is what the intake predicts.</p>
   ${hBars(rows.map(r=>({name:r.name,v:r.a.expA8,mark:r.a.exp})),90,f1)}
   <div class="scroll"><table><thead><tr><th>School</th><th class="n">Actual</th><th class="n">Expected</th><th class="n">Difference</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.name)}</td><td class="n">${f1(r.a.expA8)}</td><td class="n">${f1(r.a.exp)}</td><td class="n ${cls(r.a.expA8==null?null:r.a.expA8-r.a.exp)}">${r.a.exp==null?'–':s1(r.a.expA8-r.a.exp)}</td></tr>`).join('')}</tbody></table></div></section>
   <section class="panel"><h2>What the context model learned</h2>${M?`<p class="note">Linear model of Attainment 8 across all ${M.n} students with a starting point (R² ${M.r2.toFixed(2)}). Each row is the change in Attainment 8 points, holding the others equal.</p>
   <table><tbody>${M.terms.filter(t=>t.name!=='Intercept').map(t=>`<tr><td>${t.name}</td><td class="n ${t.name.startsWith('Expected')?'':cls(t.b)}">${t.name.startsWith('Expected')?'× '+t.b.toFixed(2):s1(t.b)}</td></tr>`).join('')}</tbody></table>
   <p class="note">Benchmarked against this dataset only. FFT's CVA uses a national sample and more factors (ethnicity, FSM history, school deprivation), so treat this as a trust-internal lens.</p>`:'<p>Not enough students with a starting point to fit the model.</p>'}</section>
  </div>
  <section class="panel"><h2>Do KS2 and CAT4 tell the same story?</h2>
   <div class="grid2"><div class="fig"><svg id="sc" role="img" aria-label="Scatter of each student's Progress 8 against CAT8"></svg></div>
   <div><p>${pts.length} students have both baselines. Their Progress 8 and CAT8 correlate at <b>r = ${r==null?'–':r.toFixed(2)}</b>.</p><p><b>${split}</b> students differ by a grade or more per subject between the two measures, so a single baseline could mislead about them. <a href="#students" data-quick="split">See them in Students</a>.</p>
   ${legend([{name:'Disadvantaged',c:C.dis},{name:'Not disadvantaged',c:C.nondis}])}<p class="note">FFT Education Datalab found CAT8 and Progress 8 correlate moderately at school level and warn that the two tests are taken at different times and conditions, so a student's rank can differ.</p></div></div></section>`};
V.context.after=()=>{const d=st.drop;const p=cur().filter(s=>s.calc[d]?.p8!=null&&s.calc[d]?.cat8!=null).map(s=>({x:s.calc[d].p8,y:s.calc[d].cat8,c:s.dis?'var(--neg)':'var(--pos)'}));if($('#sc'))scatter($('#sc'),p)};

V.subjects=()=>{const L=cur(),d=st.drop,pd=prevDrop();let rows=subjectStats(L,d,pd);
  const k=st.ssort.k==='res'&&rows.every(r=>r.res==null)?'rel':st.ssort.k,dir=st.ssort.dir;rows.sort((a,b)=>k==='name'?dir*a.name.localeCompare(b.name):dir*((a[k]??-99)-(b[k]??-99)));
  const cols=[['name','Subject',0],['n','Entries',1],['avg','Avg grade',1],['p4','9–4',1],['p5','9–5',1],['p7','9–7',1],['vt','Vs target',1],['below','Below target',1],['res','Vs starting point',1],['rel','Vs own average',1],['chg','Change',1]];
  const fmt={name:x=>esc(x.name),n:x=>x.n,avg:x=>x.avg.toFixed(2),p4:x=>f0p(x.p4),p5:x=>f0p(x.p5),p7:x=>f0p(x.p7),vt:x=>`<span class="${cls(x.vt)}">${s1(x.vt)}</span>`,below:x=>f0p(x.below),res:x=>x.res==null?'<span class="note">no baseline</span>':`<span class="${cls(x.res)}">${s1(x.res)}</span>`,rel:x=>`<span class="${cls(x.rel)}">${s1(x.rel)}</span>`,chg:x=>s1(x.chg)};
  const heat=rows.slice().sort((a,b)=>a.name.localeCompare(b.name));
  return`<h1>${esc(scopeName())}: subject performance at ${esc(d)}</h1>
  <p class="lede">Select a subject to see its classes. <b>Vs starting point</b> is the average grade above or below what each student's KS2 (or CAT4) result predicts. <b>Vs own average</b> compares each grade with the same student's average across all their subjects, so it works with no baseline at all and controls for the students each subject teaches; "vs target" compares with target grades; change is against ${pd?esc(pd):'the previous drop'}.</p>
  <section class="panel"><div class="scroll"><table id="subT"><thead><tr>${cols.map(c=>`<th data-k="${c[0]}" class="${c[2]?'n':''}" aria-sort="${k===c[0]?(dir>0?'ascending':'descending'):'none'}">${c[1]}${k===c[0]?(dir>0?' ▲':' ▼'):''}</th>`).join('')}</tr></thead><tbody>
  ${rows.map(r=>`<tr tabindex="0" data-code="${esc(r.code)}">${cols.map(c=>`<td class="${c[2]?'n':''}">${fmt[c[0]](r)}</td>`).join('')}</tr>`+(st.open===r.code?r.cls.map(c=>`<tr class="sub"><td>↳ ${esc(c.name)}${c.n<CAUTION_N?' <span class="tag">small class</span>':''}</td><td class="n">${c.n}</td><td class="n">${c.avg.toFixed(2)}</td><td colspan="3"></td><td class="n">${s1(c.vt)}</td><td></td><td class="n"><span class="${cls(c.res)}">${s1(c.res)}</span></td><td class="n"><span class="${cls(c.rel)}">${s1(c.rel)}</span></td><td></td></tr>`).join(''):'')).join('')}
  </tbody></table></div></section>
  <section class="panel"><h2>Grade distribution</h2><p class="note">Percentage of entries at each grade. Darker cells hold more students.</p><div class="scroll"><table class="heat" id="distT"><thead><tr><th style="text-align:left">Subject</th>${['U',1,2,3,4,5,6,7,8,9].map(g=>`<th>${g}</th>`).join('')}</tr></thead><tbody>
  ${heat.map(r=>`<tr><td style="text-align:left;white-space:nowrap">${esc(r.name)}</td>${[0,1,2,3,4,5,6,7,8,9].map(g=>{const p=pct(r.gs.filter(x=>Math.floor(x)===g).length,r.n);const mx=Math.min(55,p*1.6);return`<td style="background:color-mix(in srgb,var(--pos) ${mx}%,transparent);${mx>=40?'font-weight:600':''}">${p?Math.round(p):''}</td>`}).join('')}</tr>`).join('')}</tbody></table></div></section>`+subjNatPanel(L,d)+transitionPanel(L,d,heat.map(r=>r.code))};
V.subjects.after=()=>{wireTransition();natCtxWire();$('#subT thead').onclick=e=>{const th=e.target.closest('th');if(!th)return;const k=th.dataset.k;st.ssort={k,dir:st.ssort.k===k?-st.ssort.dir:(k==='name'?1:-1)};render()};
  const tog=tr=>{st.open=st.open===tr.dataset.code?null:tr.dataset.code;render()};
  $('#subT tbody').onclick=e=>{const tr=e.target.closest('tr[data-code]');if(tr)tog(tr)};
  $('#subT tbody').onkeydown=e=>{const tr=e.target.closest('tr[data-code]');if(tr&&(e.key==='Enter'||e.key===' ')){e.preventDefault();tog(tr)}}};

V.groups=()=>{const base=inSchool(),d=st.drop;
  const sig=(v,ci)=>`<span class="${cls(v)}">${f2s(v)}</span>${band(v,ci)&&band(v,ci)[1]!=='av'?' *':''}`;
  const row=(name,list)=>{const a=agg(list,d);if((a.n||0)<MIN_N)return a.n?`<tr><td>${name}</td><td class="n">${a.n}</td><td colspan="7" class="note">Fewer than ${MIN_N} students: suppressed</td></tr>`:'';return`<tr><td>${name}${a.n<CAUTION_N?' <span class="tag">small group</span>':''}</td><td class="n">${a.n||0}</td><td class="n">${f1(a.a8)}</td><td class="n">${sig(a.p8,a.p8CI)}</td><td class="n">${sig(a.cat8,a.cat8CI)}</td><td class="n">${sig(a.cva,a.cvaCI)}</td><td class="n">${f0p(a.em4)}</td><td class="n">${f0p(a.em5)}</td><td class="n">${f0p(a.on)}</td></tr>`};
  const gapRow=(name,a,b)=>{const x=agg(a,d),y=agg(b,d);const g=(p,q,f)=>p==null||q==null?'–':f(p-q);return`<tr class="gap"><td>${name}</td><td></td><td class="n">${g(x.a8,y.a8,s1)}</td><td class="n">${g(x.p8,y.p8,f2s)}</td><td class="n">${g(x.cat8,y.cat8,f2s)}</td><td class="n">${g(x.cva,y.cva,f2s)}</td><td class="n">${g(x.em4,y.em4,s1)}</td><td class="n">${g(x.em5,y.em5,s1)}</td><td class="n">${g(x.on,y.on,s1)}</td></tr>`};
  const F=k=>base.filter(GP[k][2]);
  const pa=[['low','Low'],['mid','Middle'],['high','High']].flatMap(([k,n])=>[{name:n+' · disadvantaged',v:agg(F(k).filter(s=>s.dis),d).a8??null,c:'var(--neg)'},{name:n+' · others',v:agg(F(k).filter(s=>!s.dis),d).a8??null}]);
  return`<h1>${esc(st.school==='all'?'Trust':st.school)}: groups and gaps at ${esc(d)}</h1>
  <p class="lede">Each pupil group side by side. Gap rows show the first group minus the second. An asterisk marks a score whose 95% confidence interval excludes zero. The group filter is ignored here.</p>
  <section class="panel"><div class="scroll"><table class="stack"><thead><tr><th>Group</th><th class="n">Students</th><th class="n">Attainment 8</th><th class="n">Progress 8</th><th class="n">CAT8</th><th class="n">CVA</th><th class="n">4+ En &amp; Ma</th><th class="n">5+ En &amp; Ma</th><th class="n">On target</th></tr></thead><tbody>
  ${row('All students',base)}${row('Disadvantaged',F('dis'))}${row('Not disadvantaged',F('nondis'))}${gapRow('Disadvantaged gap',F('dis'),F('nondis'))}
  ${row('Girls',F('f'))}${row('Boys',F('m'))}${gapRow('Boys minus girls',F('m'),F('f'))}
  ${row('SEN support',F('send'))}${row('EHCP',F('ehcp'))}${row('No SEND',F('nosen'))}${gapRow('SEN support gap',F('send'),F('nosen'))}
  ${row('EAL',F('eal'))}${row('Low prior attainment',F('low'))}${row('Middle prior attainment',F('mid'))}${row('High prior attainment',F('high'))}
  ${row('CAT4 verbal-leaning',F('vb'))}${row('CAT4 spatial-leaning',F('sb'))}${row('No KS2 result',F('noks2'))}${row('Persistent absence (under 90%)',F('pa'))}${row('Any intervention',F('intv'))}
  </tbody></table></div><p class="note">National 2025/26: disadvantaged ${NB().dis.a8} vs others ${NB().oth.a8} (Attainment 8); girls ahead of boys by ${NB().genderA8} points. CAT4 leaning: verbal minus spatial score of 10 or more either way (a Cohort Lens rule of thumb).</p></section>
  <div class="grid2"><section class="panel"><h2>Disadvantaged gap over time</h2><div class="fig"><svg id="gapChart" role="img" aria-label="Attainment 8 for disadvantaged and other students by data drop"></svg></div>${legend([{name:'Not disadvantaged',c:C.nondis},{name:'Disadvantaged',c:C.dis}])}</section>
  <section class="panel"><h2>Attainment 8 by starting point</h2><p class="note">The gap within each KS2 band shows whether it is about starting points or about disadvantage itself.</p>${hBars(pa,90,f1)}</section></div>
  ${gapYearsPanel(inSchoolAll())}${attendancePanel(base,d)}`};
function attendancePanel(base,d){const L=base.filter(s=>s.att!=null&&s.calc[d]);if(L.length<MIN_N)return'';
  const B=[['96% or more',s=>s.att>=96],['90% to 96%',s=>s.att>=90&&s.att<96],['80% to 90% (persistent absence)',s=>s.att>=80&&s.att<90],['Under 80%',s=>s.att<80]];
  const P=L.filter(s=>s.calc[d].p8!=null),r=pearson(P.map(s=>s.att),P.map(s=>s.calc[d].p8));
  return`<section class="panel"><h2>Attendance and outcomes</h2><div class="grid2"><div class="scroll"><table class="stack"><thead><tr><th>Attendance</th><th class="n">Students</th><th class="n">Disadvantaged</th><th class="n">Attainment 8</th><th class="n">Progress 8</th><th class="n">4+ En &amp; Ma</th></tr></thead><tbody>
  ${B.map(([n,f])=>{const g=L.filter(f),a=agg(g,d);return a.n>=MIN_N?`<tr><td>${n}</td><td class="n">${a.n}</td><td class="n">${f0p(pct(g.filter(s=>s.dis).length,g.length))}</td><td class="n">${f1(a.a8)}</td><td class="n ${cls(a.p8)}">${f2s(a.p8)}</td><td class="n">${f0p(a.em4)}</td></tr>`:`<tr><td>${n}</td><td class="n">${a.n||0}</td><td colspan="4" class="note">suppressed</td></tr>`}).join('')}
  </tbody></table></div><div><p>Attendance and Progress 8 correlate at <b>r = ${r==null?'–':r.toFixed(2)}</b> here. FFT Education Datalab found a correlation of about −0.4 between Year 10–11 absence and Progress 8 nationally, the same direction.</p>
  <p class="note">The DfE finds every extra day of absence is linked to lower attainment after accounting for prior attainment and characteristics. It is an association, not proof that absence alone caused the lower grades.</p><p><a href="#students" data-quick="pa">Students with persistent absence</a></p></div></div></section>`}
V.groups.after=()=>{const base=inSchool(),DR=drops();lineChart($('#gapChart'),DR,[{name:'Not disadvantaged',c:C.nondis,vals:DR.map(d=>agg(base.filter(s=>!s.dis),d).a8??null)},{name:'Disadvantaged',c:C.dis,vals:DR.map(d=>agg(base.filter(s=>s.dis),d).a8??null)}],f1);trendWire()};

const MEAS=[['a8','Attainment 8',f1],['p8','Progress 8',f2s],['cat8','CAT8',f2s],['cva','CVA',f2s],['em4','4+ English & maths',f0p],['em5','5+ English & maths',f0p],['on','On or above target',f0p]];
V.tracker=()=>{const L=cur(),m=MEAS.find(x=>x[0]===st.measure)||MEAS[0];
  return`<h1>${esc(scopeName())}: ${m[1]} across data drops</h1>
  <p class="lede">Each line follows the same students through every data drop, so you can see whether predictions are settling and whether gaps are closing.</p>
  <div class="chips" role="group" aria-label="Measure">${MEAS.map(x=>`<button data-m="${x[0]}" aria-pressed="${x[0]===m[0]}">${x[1]}</button>`).join('')}</div>
  <section class="panel"><div class="fig" style="min-height:340px"><svg id="trk" role="img" aria-label="${m[1]} by data drop"></svg></div>${legend([{name:'All selected',c:C.all},{name:'Disadvantaged',c:C.dis},{name:'Not disadvantaged',c:C.nondis}])}</section>
  <section class="panel"><div class="scroll"><table><thead><tr><th>Data drop</th>${MEAS.map(x=>`<th class="n">${x[1]}</th>`).join('')}</tr></thead><tbody>${drops().map(d=>{const a=agg(L,d);return`<tr><td>${esc(d)}</td>${MEAS.map(x=>`<td class="n">${x[2](a[x[0]]??null)}</td>`).join('')}</tr>`}).join('')}</tbody></table></div></section>`};
V.tracker.after=()=>{const L=cur(),m=MEAS.find(x=>x[0]===st.measure)||MEAS[0];
  document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{st.measure=b.dataset.m;save();render()});
  lineChart($('#trk'),drops(),[{name:'All',c:C.all,vals:drops().map(d=>agg(L,d)[m[0]]??null)},{name:'Disadvantaged',c:C.dis,vals:drops().map(d=>agg(L.filter(s=>s.dis),d)[m[0]]??null)},{name:'Others',c:C.nondis,dash:1,vals:drops().map(d=>agg(L.filter(s=>!s.dis),d)[m[0]]??null)}],m[2])};

const QUICK=[['all','Everyone',()=>true],['swing4','25–75% chance of 4+ En & Ma',c=>{const p=chanceEM(c,4);return p!=null&&p>=.25&&p<=.75}],['swing5','25–75% chance of 5+ En & Ma',c=>{const p=chanceEM(c,5);return p!=null&&p>=.25&&p<=.75}],['pa','Persistent absence',(c,s)=>s.att!=null&&s.att<90],['below','Below target in 4+ subjects',c=>c.below>=4],['p8','Progress 8 below −1',c=>c.p8!=null&&c.p8<-1],['split','KS2 and CAT4 disagree',c=>c.p8!=null&&c.cat8!=null&&Math.abs(c.p8-c.cat8)>=1],['disbelow','Disadvantaged and below target in 3+',(c,s)=>s.dis&&c.below>=3],['slots','Empty Attainment 8 slots',c=>emptySlots(c)>0]];
function studentRows(){const d=st.drop,q=st.q.trim().toLowerCase(),f=(QUICK.find(x=>x[0]===st.quick)||QUICK[0])[2];
  let r=cur().filter(s=>s.calc[d]&&f(s.calc[d],s)&&(!q||s.name.toLowerCase().includes(q)||s.id.toLowerCase().includes(q)||String(s.form).toLowerCase().includes(q)));
  const k=st.sort.k,dir=st.sort.dir,val=s=>k==='name'?s.name:k==='ks2'?(s.ks2??-1):k==='cat'?(s.cat?.mean??-1):k==='att'?(s.att??-1):k==='ch4'?(chanceEM(s.calc[d],4)??-1):(s.calc[d][k]??-99);
  r.sort((a,b)=>{const x=val(a),y=val(b);return typeof x==='string'?dir*x.localeCompare(y):dir*(x-y)});return r}
V.students=()=>{const d=st.drop,r=studentRows();const cols=[['name','Student'],['form','Form'],['flags','Flags'],['ks2','KS2'],['cat','CAT4'],['a8','A8'],['p8','P8'],['cat8','CAT8'],['en','En'],['ma','Ma'],['ch4','Chance 4+ En&Ma'],['att','Attend.'],['below','Below tgt']];
  return`<h1>${esc(scopeName())}: ${r.length} students</h1>
  <p class="lede">Pick a list, then select a student to see every subject, data drop, target and starting point.</p>
  <div class="chips" role="group" aria-label="Quick lists">${QUICK.map(x=>`<button data-q="${x[0]}" aria-pressed="${x[0]===st.quick}">${x[1]}</button>`).join('')}</div>
  <div class="toolbar"><input type="search" id="q" placeholder="Search student code or form" value="${esc(st.q)}" aria-label="Search students"><button id="exp">Export this list (CSV)</button><span class="note" id="expMsg"></span></div>
  <section class="panel"><div class="scroll"><table class="stack" id="stuT"><thead><tr>${cols.map(c=>`<th ${['flags','form'].includes(c[0])?'':`data-k="${c[0]}"`} class="${['name','form','flags'].includes(c[0])?'':'n'}">${c[1]}${st.sort.k===c[0]?(st.sort.dir>0?' ▲':' ▼'):''}</th>`).join('')}</tr></thead><tbody>
  ${r.slice(0,300).map(s=>{const c=s.calc[d];return`<tr tabindex="0" data-id="${esc(s.id)}"><td>${esc(s.name)}</td><td>${esc(s.form)}</td><td>${s.dis?'<span class="tag">Dis</span>':''}${s.send!=='N'?`<span class="tag">SEND ${esc(s.send)}</span>`:''}${s.eal?'<span class="tag">EAL</span>':''}${(s.intv||[]).map(x=>`<span class="tag">${esc(x)}</span>`).join('')}</td><td class="n">${s.ks2??'–'}</td><td class="n">${s.cat?.mean??'–'}</td><td class="n">${Math.round(c.a8)}</td><td class="n ${cls(c.p8)}">${f2s(c.p8)}</td><td class="n ${cls(c.cat8)}">${f2s(c.cat8)}</td><td class="n">${gradeTxt(c.en)}</td><td class="n">${gradeTxt(c.ma)}</td><td class="n">${(p=>p==null?'–':Math.round(p*100)+'%<span class="pbar"><i style="width:'+Math.round(p*100)+'%"></i></span>')(chanceEM(c,4))}</td><td class="n ${s.att!=null&&s.att<90?'down':''}">${s.att==null?'–':s.att.toFixed(1)}</td><td class="n">${c.below}</td></tr>`}).join('')}
  </tbody></table></div>${r.length>300?`<p class="note">Showing the first 300. Search or use a quick list to narrow it down; the export includes everyone.</p>`:''}${r.length?'':'<p>No students match.</p>'}</section>`};
function exportCSV(){const d=st.drop,r=studentRows();const cell=v=>{v=String(v??'');return/[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};const n2=v=>v==null?'':v.toFixed(2);
  return['ID,Name,School,Form,Disadvantaged,SEND,EAL,KS2,CAT4 mean,Attendance,Interventions,Attainment 8,Progress 8,CAT8,CVA,English,Maths,Chance 4+ En&Ma,Chance 5+ En&Ma,Below target'].concat(r.map(s=>{const c=s.calc[d],p4=chanceEM(c,4),p5=chanceEM(c,5);return[s.id,s.name,s.school,s.form,s.dis?'Y':'N',s.send,s.eal?'Y':'N',s.ks2??'',s.cat?.mean??'',s.att??'',(s.intv||[]).join('; '),c.a8,n2(c.p8),n2(c.cat8),n2(c.cva),gradeTxt(c.en),gradeTxt(c.ma),p4==null?'':Math.round(p4*100)+'%',p5==null?'':Math.round(p5*100)+'%',c.below].map(cell).join(',')})).join('\n')}
async function offer(filename,data,msgEl){
  // Inside a sandboxed preview, downloads go through its download prompt; everywhere else (offline file, school intranet) a normal browser download.
  if(window.claude?.use){try{const dl=await window.claude.use('downloads');if(dl){await dl.save({filename,data});msgEl.textContent='Saved.';return}}catch(e){if(e?.code&&e.code!=='unavailable'){msgEl.textContent='Download was declined.';return}}}
  try{const type=/\.csv$/.test(filename)?'text/csv':/\.doc$/.test(filename)?'application/msword':/\.cohortlens$/.test(filename)?'application/json':'text/html';const url=URL.createObjectURL(new Blob([/\.(csv|doc)$/.test(filename)?'\ufeff'+data:data],{type:type+';charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);msgEl.textContent='Downloaded '+filename+'.';return}catch(e){}
  try{await navigator.clipboard.writeText(data);msgEl.textContent=/\.csv$/.test(filename)?'Copied to your clipboard: paste it into a spreadsheet.':'Copied to your clipboard: paste it into a Word document or email.'}catch(e){msgEl.textContent='Download is not available in this view.'}}
V.students.after=()=>{document.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{st.quick=b.dataset.q;render()});
  const q=$('#q');q.oninput=()=>{st.q=q.value;const p=q.selectionStart;render();const n=$('#q');n.focus();n.setSelectionRange(p,p)};
  $('#exp').onclick=()=>offer(`students-${st.drop.replace(/\W+/g,'-')}.csv`,exportCSV(),$('#expMsg'));
  $('#stuT thead').onclick=e=>{const th=e.target.closest('th[data-k]');if(!th)return;const k=th.dataset.k;st.sort={k,dir:st.sort.k===k?-st.sort.dir:(k==='name'?1:-1)};render()};
  const op=tr=>openStudent(tr.dataset.id);$('#stuT tbody').onclick=e=>{const tr=e.target.closest('tr[data-id]');if(tr)op(tr)};
  $('#stuT tbody').onkeydown=e=>{const tr=e.target.closest('tr[data-id]');if(tr&&e.key==='Enter')op(tr)}};
function openStudent(id){const s=D.students.find(x=>x.id===id);if(!s)return;const dr=$('#drawer'),d=st.drop;
  const codes=SUBJ.map(x=>x.code).filter(c=>dropsOf(s.year).some(dd=>s.grades[dd]?.[c]!=null));const c=s.calc[d];
  const cat=s.cat?`CAT4: verbal ${s.cat.v??'–'}, quantitative ${s.cat.q??'–'}, non-verbal ${s.cat.n??'–'}, spatial ${s.cat.s??'–'}; mean ${s.cat.mean}${s.cat.prof&&s.cat.prof!=='Even'?' ('+s.cat.prof.toLowerCase()+'-leaning)':''}`:'No CAT4 score';
  dr.innerHTML=`<button id="close" style="float:right">Close</button><h2>${esc(s.name)}</h2>
  <p class="note">${esc(s.id)} · ${esc(s.school)} · form ${esc(s.form)} · ${s.dis?'disadvantaged · ':''}${s.send!=='N'?'SEND '+esc(s.send)+' · ':''}${s.eal?'EAL · ':''}${s.gender==='F'?'girl':s.gender==='M'?'boy':''}<br>
  KS2 ${s.ks2??'not available'}${s.pg?` (prior attainment group ${s.pg.pag}: DfE-estimated Attainment 8 ${s.pg.a8}, English ≈ ${(s.pg.en/2).toFixed(1)}, maths ≈ ${(s.pg.ma/2).toFixed(1)})`:''}<br>${esc(cat)}${s.att!=null?`<br>Attendance ${s.att.toFixed(1)}%${s.att<90?' (persistent absence)':''}`:''}${s.intv?.length?`<br>Interventions: ${s.intv.map(esc).join(', ')}`:''}</p>
  ${c?`<div class="kpis"><div class="kpi"><span>Attainment 8</span><b>${Math.round(c.a8)}</b></div><div class="kpi"><span>Progress 8</span><b class="${cls(c.p8)}">${f2s(c.p8)}</b></div><div class="kpi"><span>CAT8</span><b class="${cls(c.cat8)}">${f2s(c.cat8)}</b></div><div class="kpi"><span>CVA</span><b class="${cls(c.cva)}">${f2s(c.cva)}</b></div></div>
  <p class="note">At ${esc(d)}. Progress 8 by element: English ${f2s(c.pen)}, maths ${f2s(c.pma)}, EBacc ${f2s(c.peb)}, open ${f2s(c.pop)}.</p>`:''}
  <div class="scroll"><table><thead><tr><th>Subject</th>${dropsOf(s.year).map(x=>`<th class="n">${esc(x.replace(/^Y1[01] /,''))}</th>`).join('')}<th class="n">Target</th><th class="n">Chance of target</th></tr></thead><tbody>
  ${codes.map(cd=>{const t=s.targets[cd];return`<tr><td>${esc(SUB[cd].name)}<br><span class="note">${esc(s.cls[cd]||'')}</span></td>${dropsOf(s.year).map(x=>{const g=s.grades[x]?.[cd];return`<td class="n ${g!=null&&t!=null?(g<t?'down':g>t?'up':''):''}">${gradeTxt(g)}</td>`}).join('')}<td class="n"><b>${gradeTxt(t)}</b></td><td class="n">${(()=>{const g=s.grades[d]?.[cd];const p=t==null||g==null?null:pGE(g,Math.round(t));return p==null?'–':Math.round(p*100)+'%'})()}</td></tr>`}).join('')}
  </tbody></table></div><p class="note">Magenta: below target. Blue: above target. Chance of target is the probability of reaching the target grade in the final exam, given the grade at ${esc(d)} and how accurate teacher predictions typically are.</p>`;
  dr.classList.add('open');$('#close').onclick=closeDrawer;$('#close').focus()}
function closeDrawer(){$('#drawer').classList.remove('open')}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer()});

V.trust=()=>{const d=st.drop,g=GP[st.group][2];
  const rows=D.schools.map(sc=>{const L=D.students.filter(s=>s.school===sc),a=agg(L.filter(g),d),di=agg(L.filter(s=>s.dis),d),nd=agg(L.filter(s=>!s.dis),d);return{sc,a,gap:di.n&&nd.n?nd.a8-di.a8:null}});
  const all=agg(D.students.filter(g),d);
  const mult=(title,k,max,fmt,mark)=>`<section class="panel"><h3>${title}</h3>${hBars(rows.map(r=>({name:r.sc,v:k==='gap'?r.gap:r.a[k]??null,mark})),max,fmt)}${mark!=null?'<p class="note">Black mark: national 2025/26.</p>':''}</section>`;
  return`<h1>Trust comparison at ${esc(d)}${st.group==='all'?'':' · '+GP[st.group][1]}</h1>
  <p class="lede">All schools on one scale, with each school's Progress 8 band. Use the student group filter to compare, for example, disadvantaged outcomes across the trust. The school filter is ignored here.</p>
  <section class="panel"><div class="scroll"><table class="stack"><thead><tr><th>School</th><th class="n">Students</th><th class="n">Attainment 8</th><th class="n">Progress 8</th><th>P8 band</th><th class="n">CAT8</th><th class="n">CVA</th><th class="n">5+ En &amp; Ma</th><th class="n">EBacc entry</th><th class="n">Disadv. A8 gap</th></tr></thead><tbody>
  ${rows.concat(D.schools.length>1?[{sc:'Trust',a:all,gap:null,t:1}]:[]).map(r=>`<tr class="${r.t?'gap':''}"><td>${esc(r.sc)}</td><td class="n">${r.a.n||0}</td><td class="n">${f1(r.a.a8)}</td><td class="n ${cls(r.a.p8)}">${f2s(r.a.p8)}</td><td>${bandTag(band(r.a.p8,r.a.p8CI))}</td><td class="n ${cls(r.a.cat8)}">${f2s(r.a.cat8)}</td><td class="n ${cls(r.a.cva)}">${f2s(r.a.cva)}</td><td class="n">${f0p(r.a.em5)}</td><td class="n">${f0p(r.a.eb)}</td><td class="n">${f1(r.gap)}</td></tr>`).join('')}
  </tbody></table></div><p class="note">EBacc entry is kept for internal curriculum monitoring; the DfE removed EBacc performance measures from 2025/26.</p></section>
  <div class="grid2 eq">${mult('Attainment 8','a8',90,f1,st.group==='dis'?NB().dis.a8:st.group==='all'?NB().a8:null)}${mult('Grade 5+ English & maths','em5',100,f0p,st.group==='dis'?NB().dis.em5:st.group==='all'?NB().em5:null)}</div>
  <div class="grid2 eq">${mult('Grade 4+ English & maths','em4',100,f0p)}${mult('Disadvantaged gap (A8 points; shorter is better)','gap',25,f1)}</div>${schoolYearsPanel(g)}`};


/* ---------- prediction accuracy ---------- */
st.acc={p:null,r:null};
function accDrops(){const r=drops().includes(st.acc.r)?st.acc.r:(finalDrop(st.year)||drops()[drops().length-1]);const i=drops().indexOf(r);const p=drops().includes(st.acc.p)&&st.acc.p!==r?st.acc.p:(drops()[i-1]||drops()[0]);return[p,r]}
V.accuracy=()=>{const[pd,rd]=accDrops(),L=cur(),A=accuracy(L,pd,rd),isRes=rd===finalDrop(st.year);
  const sel=(id,v)=>`<select id="${id}">${drops().map(d=>`<option ${d===v?'selected':''}>${esc(d)}</option>`).join('')}</select>`;
  const head=`<div class="inline"><label>Grades from${sel('accP',pd)}</label><label>Compared with${sel('accR',rd)}</label><label>Which drop holds actual exam results?<select id="accRes"><option value="">None yet</option>${drops().map(d=>`<option ${d===finalDrop(st.year)?'selected':''}>${esc(d)}</option>`).join('')}</select></label></div>`;
  if(!A||pd===rd)return`<h1>Prediction accuracy</h1><p class="lede">Choose two different data drops that share students and subjects.</p>${head}${accuracyYears(inSchoolAll().filter(GP[st.group][2]))}`;
  const S=A.all,bySub=Object.entries(A.pairs.reduce((m,x)=>((m[x.c]??=[]).push(x),m),{})).map(([c,P])=>({name:SUB[c]?.name||c,...A.sum(P)})).filter(x=>x.n>=MIN_N).sort((a,b)=>b.bias-a.bias);
  const G=[['All students',()=>true],['Disadvantaged',s=>s.dis],['Not disadvantaged',s=>!s.dis],['Girls',s=>s.gender==='F'],['Boys',s=>s.gender==='M'],['SEN support',s=>s.send==='K'],['High prior attainment',s=>s.ks2!=null&&s.ks2>=110],['Persistent absence',s=>s.att!=null&&s.att<90]];
  const cm=Array.from({length:10},()=>Array(10).fill(0));A.pairs.forEach(x=>cm[clamp(Math.round(x.p),0,9)][clamp(Math.round(x.r),0,9)]++);const mx=Math.max(...cm.flat());
  return`<h1>${esc(scopeName())}: ${Math.round(S.exact)}% of ${esc(pd)} grades matched ${esc(rd)}</h1>
  <p class="lede">${isRes?'How well did teacher-assessed grades predict the actual results?':'How stable are teacher-assessed grades between these two data drops? Once actual results are loaded, mark that drop as results to measure true prediction accuracy.'} Positive differences mean the earlier grade was higher.</p>${head}
  <div class="kpis"><div class="kpi"><span>Exactly the same grade</span><b>${f0p(S.exact)}</b><span class="chg note">Research: about 44% for GCSE forecasts</span></div><div class="kpi"><span>Within one grade</span><b>${f0p(S.within1)}</b></div><div class="kpi"><span>Average difference</span><b class="${cls(S.bias)}">${s1(S.bias)}</b><span class="chg note">grades, earlier minus later</span></div><div class="kpi"><span>Earlier grade higher</span><b>${f0p(S.over)}</b></div><div class="kpi"><span>Earlier grade lower</span><b>${f0p(S.under)}</b></div><div class="kpi"><span>Grade pairs compared</span><b>${S.n}</b></div></div>
  <section class="panel"><h2>Use this for grade chances</h2><p>Grade chances and likely ranges currently use <b>${esc(CH.src)}</b> (exact match ${Math.round(CH.exact*100)}%, bias ${s1(CH.bias)}).</p>
   <div class="toolbar"><button class="primary" id="calib">Use these figures (${Math.round(S.exact)}% exact, bias ${s1(S.bias)})</button><button id="calibReset">Go back to the research defaults</button></div>
   <p class="note">${isRes?'Calibrating from your own past results is the most accurate option.':'These two drops are not results, so calibrating from them measures stability, not accuracy. Use with care.'}</p></section>
  <div class="grid2 eq"><section class="panel"><h2>By subject</h2><div class="scroll"><table><thead><tr><th>Subject</th><th class="n">Pairs</th><th class="n">Exact</th><th class="n">Within 1</th><th class="n">Average difference</th></tr></thead><tbody>
   ${bySub.map(x=>`<tr><td>${esc(x.name)}</td><td class="n">${x.n}</td><td class="n">${f0p(x.exact)}</td><td class="n">${f0p(x.within1)}</td><td class="n ${cls(x.bias)}">${s1(x.bias)}</td></tr>`).join('')}</tbody></table></div>
   <p class="note">FFT Education Datalab (2025) found predictions usually slightly above results, with most subjects within a quarter of a grade on average, and fewer than half of pupil-level predictions matching in most subjects.</p></section>
  <section class="panel"><h2>By group</h2><div class="scroll"><table class="stack"><thead><tr><th>Group</th><th class="n">Pairs</th><th class="n">Exact</th><th class="n">Average difference</th></tr></thead><tbody>
   ${G.map(([n,f])=>{const P=A.pairs.filter(x=>f(x.s));if(P.length<MIN_N)return'';const q=A.sum(P);return`<tr><td>${n}</td><td class="n">${q.n}</td><td class="n">${f0p(q.exact)}</td><td class="n ${cls(q.bias)}">${s1(q.bias)}</td></tr>`}).join('')}</tbody></table></div>
   <p class="note">Check whether any group is systematically over- or under-predicted. UCL research on A-level predictions found high-attaining students from poorer backgrounds were more likely to be under-predicted.</p></section></div>
  <section class="panel"><h2>Earlier grade against later grade</h2><div class="scroll"><table class="cm"><thead><tr><th>${esc(pd)} ↓ / ${esc(rd)} →</th>${['U',1,2,3,4,5,6,7,8,9].map(g=>`<th>${g}</th>`).join('')}</tr></thead><tbody>
   ${cm.map((r,i)=>`<tr><th>${i===0?'U':i}</th>${r.map((v,j)=>{const m=v?Math.max(6,Math.round(v/mx*55)):0;return`<td style="background:color-mix(in srgb,var(${i===j?'--pos':'--neg'}) ${m}%,transparent);${m>=40?'font-weight:600':''}">${v||''}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>
   <p class="note">Blue diagonal: same grade. Magenta: different. Cells show the number of student-subject grades.</p></section>${accuracyYears(inSchoolAll().filter(GP[st.group][2]))}`};
V.accuracy.after=()=>{const[pd,rd]=accDrops();accuracyYearsWire(inSchoolAll().filter(GP[st.group][2]));
  $('#accP').onchange=e=>{st.acc.p=e.target.value;render()};$('#accR').onchange=e=>{st.acc.r=e.target.value;render()};
  $('#accRes').onchange=e=>{markResults(st.year,e.target.value);st.acc.r=finalDrop(st.year);render()};
  if($('#calib'))$('#calib').onclick=()=>{const A=accuracy(cur(),pd,rd);setChances(A.all.exact/100,A.all.bias,`your own data (${pd} compared with ${rd})`);render()};
  if($('#calibReset'))$('#calibReset').onclick=()=>{setChances(.45,.1,'Published research: about 45% of final GCSE predictions are exactly right, with slight over-prediction');render()}};

/* ---------- intervention impact ---------- */
st.imp={name:null,before:null,after:null,subj:null};
V.impact=()=>{const names=[...new Set(D.students.flatMap(s=>s.intv||[]))].sort();
  if(!names.length)return`<h1>Intervention impact</h1><p class="lede">No interventions are recorded. Add a column called "Intervention" to your import (for example "Maths tutoring"; separate several with semicolons) and Cohort Lens will compare those students with similar students who did not take part.</p>`;
  const I=st.imp;if(!names.includes(I.name))I.name=names[0];const di=drops().indexOf(st.drop);
  if(!drops().includes(I.after))I.after=st.drop;if(!drops().includes(I.before)||I.before===I.after)I.before=drops()[Math.max(0,drops().indexOf(I.after)-1)];
  if(!I.subj)I.subj=matchSubject(I.name.toLowerCase())||(/literacy|reading|writing|oracy/i.test(I.name)?'ENL':/numeracy|arithmetic/i.test(I.name)?'MA':'A8');
  const R=impact(cur(),I.name,I.before,I.after,I.subj),unit=I.subj==='A8'?'grades per subject (Attainment 8 ÷ 10)':'grades';
  const sel=(id,v,opts)=>`<select id="${id}">${opts.map(([k,n])=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(n)}</option>`).join('')}</select>`;
  const ctl=`<div class="inline"><label>Intervention${sel('iName',I.name,names.map(n=>[n,n]))}</label><label>Before${sel('iB',I.before,drops().map(d=>[d,d]))}</label><label>After${sel('iA',I.after,drops().map(d=>[d,d]))}</label><label>Outcome${sel('iS',I.subj,[['A8','Attainment 8 (all subjects)'],...SUBJ.filter(s=>D.students.some(x=>x.grades[I.after]?.[s.code]!=null)).map(s=>[s.code,s.name])])}</label></div>`;
  if(!R||R.diff==null)return`<h1>${esc(I.name)}</h1>${ctl}<p class="lede">Not enough matched students to estimate an effect (${R?.n||0} in the intervention with grades at both drops; at least ${MIN_N} are needed).</p>`;
  const lo=R.diff-R.ci,hi=R.diff+R.ci,verdict=lo>0?'probably helped':hi<0?'students did worse than similar peers':'no clear difference yet';
  return`<h1>${esc(I.name)}: ${s1(R.diff)} ${I.subj==='A8'?'grades':'grades'} compared with similar students (${verdict})</h1>
  <p class="lede">Each of the ${R.matched} matched students is compared with students who had the same ${I.subj==='A8'?'Attainment 8':esc(SUB[I.subj]?.name||I.subj)} grade at ${esc(I.before)} and the same disadvantage status but did not take part. Matching on the starting grade guards against regression to the mean, where low scorers tend to improve anyway.</p>${ctl}
  <div class="kpis"><div class="kpi"><span>Students in the intervention</span><b>${R.n}</b><span class="chg note">${R.matched} matched</span></div><div class="kpi"><span>Their change</span><b class="${cls(R.tChange)}">${s1(R.tChange)}</b><span class="chg note">${unit}</span></div><div class="kpi"><span>Similar students' change</span><b class="${cls(R.cChange)}">${s1(R.cChange)}</b></div><div class="kpi"><span>Difference</span><b class="${cls(R.diff)}">${f2s(R.diff)}</b><span class="chg note">95% CI ${f2s(lo)} to ${f2s(hi)}</span></div><div class="kpi"><span>Effect size</span><b>${R.es==null?'–':R.es.toFixed(2)}</b><span class="chg note">difference ÷ SD of comparison change</span></div></div>
  <section class="panel"><h2>Reading this fairly</h2><ul class="find"><li>${lo>0?'The whole confidence interval is above zero, so the gain is unlikely to be chance alone.':hi<0?'The whole confidence interval is below zero.':'The confidence interval includes zero, so the data cannot yet distinguish this from no effect.'}</li>
   <li>This is not a randomised trial. Students chosen for an intervention may differ in ways the data does not show (motivation, attendance, home support), so treat this as indicative. The EEF's evaluations use comparison groups for exactly this reason.</li>
   <li>Teacher-assessed grades can move for reasons unrelated to the intervention. Recheck when actual results arrive.</li></ul></section>
  <section class="panel"><h2>Students in the intervention</h2><div class="scroll"><table class="stack"><thead><tr><th>Student</th><th>School</th><th class="n">${esc(I.before)}</th><th class="n">${esc(I.after)}</th><th class="n">Change</th></tr></thead><tbody>
   ${R.rows.slice().sort((a,b)=>b.ch-a.ch).slice(0,60).map(x=>`<tr><td>${esc(x.s.name)}${x.s.dis?' <span class="tag">Dis</span>':''}</td><td>${esc(x.s.school)}</td><td class="n">${I.subj==='A8'?(x.b*10).toFixed(0):gradeTxt(x.b)}</td><td class="n">${I.subj==='A8'?(x.a*10).toFixed(0):gradeTxt(x.a)}</td><td class="n ${cls(x.ch)}">${s1(x.ch)}</td></tr>`).join('')}</tbody></table></div>${R.rows.length>60?`<p class="note">Showing 60 of ${R.rows.length}. Export the full list from Students using the "Any intervention" group.</p>`:''}</section>`};
V.impact.after=()=>{const I=st.imp,on=(id,k)=>{if($('#'+id))$('#'+id).onchange=e=>{I[k]=e.target.value;if(k==='name')I.subj=null;render()}};on('iName','name');on('iB','before');on('iA','after');on('iS','subj')};
