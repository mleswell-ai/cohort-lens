/* Cohort Lens — target setting.
   Each student-subject target = the DfE 2024 national average for the student's KS2 prior attainment group, per slot
   (English and maths element averages ÷ 2; EBacc and open slot averages ÷ 3), plus a chosen challenge uplift.
   Students without KS2 use their CAT4-based estimate. Existing higher targets can be kept. Nothing changes until "Apply". */

const TG={uplift:1/3,keep:true,undo:null};
const UPLIFT=[[0,'National average progress','What students with the same starting point achieve on average nationally'],[1/3,'A third of a grade above','A modest stretch: roughly what schools with above-average progress achieve'],[2/3,'Two-thirds of a grade above','Ambitious: high-progress schools'],[1,'A whole grade above','Very ambitious; use with care']];
function expectedGrade(s,code,d){const sub=SUB[code];if(!sub)return null;
  if(s.pg){if(sub.slot==='EN')return s.pg.en/2;if(sub.slot==='MA')return s.pg.ma/2;return sub.eb?s.pg.eb/3:s.pg.op/3}
  const ce=s.calc[d]?.catEst;return ce==null?null:ce/10}
function proposals(list,d){const out=[];
  for(const s of list){const g=s.grades[d];if(!g)continue;
    for(const[code,cur]of Object.entries(g)){const e=expectedGrade(s,code,d);if(e==null){out.push({s,code,cur,old:s.targets[code]??null,exp:null,t:null});continue}
      let t=clamp(Math.round(e+TG.uplift),1,9);const old=s.targets[code]??null;if(TG.keep&&old!=null&&old>t)t=old;
      out.push({s,code,cur,old,exp:e,t,p:pGE(cur,t)})}}
  return out}
V.targets=()=>{const d=st.drop,L=cur(),P=proposals(L,d),ok=P.filter(x=>x.t!=null),none=P.length-ok.length;
  const by={};ok.forEach(x=>(by[x.code]??=[]).push(x));
  const rows=Object.entries(by).map(([c,a])=>({name:SUB[c]?.name||c,n:a.length,t:avg(a.map(x=>x.t)),old:avg(a.filter(x=>x.old!=null).map(x=>x.old)),cur:avg(a.map(x=>x.cur)),p:avg(a.map(x=>x.p)),up:pct(a.filter(x=>x.old!=null&&x.t>x.old).length,a.length)})).sort((a,b)=>a.name.localeCompare(b.name));
  const changed=ok.filter(x=>x.old!==x.t).length,far=ok.filter(x=>x.t-x.cur>=2).length,mp=avg(ok.map(x=>x.p));
  return`<h1>Target setting: ${ok.length.toLocaleString()} targets for ${esc(scopeName())}</h1>
  <p class="lede">Targets start from what students with the same starting point achieve nationally, subject slot by subject slot, using the DfE's 2024 estimates, then add the stretch you choose. Nothing changes until you apply them.</p>
  <section class="panel"><h2>Choose the level of challenge</h2><div class="chips" role="group" aria-label="Challenge">${UPLIFT.map(([v,n])=>`<button data-up="${v}" aria-pressed="${Math.abs(v-TG.uplift)<1e-6}">${n}</button>`).join('')}</div>
   <p class="note">${UPLIFT.find(u=>Math.abs(u[0]-TG.uplift)<1e-6)[2]}.</p>
   <label style="display:flex;gap:8px;align-items:center;font-size:14px"><input type="checkbox" id="tgKeep" ${TG.keep?'checked':''} style="width:18px;height:18px"> Keep any existing target that is higher</label></section>
  <div class="kpis"><div class="kpi"><span>Targets proposed</span><b>${ok.length.toLocaleString()}</b><span class="chg note">${none?none+' without a starting point':'all grades covered'}</span></div>
   <div class="kpi"><span>Different from current targets</span><b>${f0p(pct(changed,ok.length))}</b><span class="chg note">${changed.toLocaleString()} targets</span></div>
   <div class="kpi"><span>Average chance of reaching target</span><b>${mp==null?'–':Math.round(mp*100)+'%'}</b><span class="chg note">from the grade at ${esc(d)}</span></div>
   <div class="kpi"><span>Two or more grades above current grade</span><b>${f0p(pct(far,ok.length))}</b><span class="chg note">check these are realistic</span></div></div>
  <section class="panel"><h2>By subject</h2><div class="scroll"><table><thead><tr><th>Subject</th><th class="n">Students</th><th class="n">Current grade</th><th class="n">Current target</th><th class="n">Proposed target</th><th class="n">Raised</th><th class="n">Chance of reaching</th></tr></thead><tbody>
   ${rows.map(r=>`<tr><td>${esc(r.name)}</td><td class="n">${r.n}</td><td class="n">${r.cur.toFixed(2)}</td><td class="n">${r.old==null?'–':r.old.toFixed(2)}</td><td class="n"><b>${r.t.toFixed(2)}</b></td><td class="n">${f0p(r.up)}</td><td class="n">${Math.round(r.p*100)}%</td></tr>`).join('')}</tbody></table></div></section>
  <section class="panel"><h2>Use the targets</h2><div class="toolbar"><button class="primary" id="tgApply">Apply to Cohort Lens</button>${TG.undo?'<button id="tgUndo">Undo</button>':''}<button id="tgExp">Download for your MIS (CSV)</button><span class="note" id="tgMsg"></span></div>
   <ul class="find note"><li>Targets are a starting point for professional judgement, not a limit. Research on teacher expectations suggests that low expectations can depress achievement, so avoid presenting targets to students as ceilings.</li>
   <li>Estimates by slot are national averages for students with the same KS2 score; they do not account for subject difficulty, which varies.</li>
   <li>Students without a KS2 score use their CAT4-based estimate; students with neither get no proposal.</li></ul></section>`};
V.targets.after=()=>{const d=st.drop;
  $$('[data-up]').forEach(b=>b.onclick=()=>{TG.uplift=+b.dataset.up;render()});$('#tgKeep').onchange=e=>{TG.keep=e.target.checked;render()};
  $('#tgApply').onclick=()=>{const P=proposals(cur(),d).filter(x=>x.t!=null);TG.undo=P.map(x=>[x.s,x.code,x.old]);P.forEach(x=>x.s.targets[x.code]=x.t);compute();render();$('#tgMsg').textContent=`Applied ${P.length.toLocaleString()} targets. "Vs target" figures across Cohort Lens now use them.`};
  if($('#tgUndo'))$('#tgUndo').onclick=()=>{for(const[s,c,o]of TG.undo){if(o==null)delete s.targets[c];else s.targets[c]=o}TG.undo=null;compute();render()};
  $('#tgExp').onclick=()=>{const cell=v=>{v=String(v??'');return/[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
    const P=proposals(cur(),d).filter(x=>x.t!=null);
    const csv=['UPN,Name,School,Form,Subject,Grade at '+d+',Current target,Proposed target,Chance of reaching'].concat(P.map(x=>[x.s.id,x.s.name,x.s.school,x.s.form,SUB[x.code]?.name||x.code,gradeTxt(x.cur),x.old==null?'':gradeTxt(x.old),x.t,Math.round(x.p*100)+'%'].map(cell).join(','))).join('\n');
    offer('targets-'+d.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.csv',csv,$('#tgMsg'))}};
