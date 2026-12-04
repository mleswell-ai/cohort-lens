/* Cohort Lens — router and start-up. Views live in V (views.js, reports.js, import.js, ai.js). Routes are plain #hash names. */
function renderStatus(){const el=$('#status');if(!el)return;
  const data=D.source==='demo'?'<span class="pill">Sample data · fictional schools and pupils</span>':D.students.length?`<span class="pill on"><i></i>${D.students.length} students loaded</span>`:'<span class="pill">No data loaded</span>';
  el.innerHTML=data+`<a class="pill${aiOn()?' on':''}" href="#privacy" style="text-decoration:none"><i></i>${aiOn()?'Local AI: '+esc(AI.model):'Local AI off'}</a>`}
function render(){const v=(location.hash.slice(1)||'headlines');const view=V[v]?v:'headlines';
  $$('#tabs a').forEach(a=>a.toggleAttribute('aria-current',a.getAttribute('href')==='#'+view));
  renderStatus();
  if(!D.students.length&&!['data','privacy','ask','compare'].includes(view)){$('#view').innerHTML='<div class="empty"><h1>No data loaded</h1><p class="lede">Load your files in <a href="#data">Your data</a>, or reload the page to bring back the sample data.</p></div>';return}
  fillFilters();$('#view').innerHTML=(D.source==='demo'?'<div class="banner demo" role="note"><b>Demonstration data only.</b><span>Every school, pupil and figure here is invented. The schools are Fictional School A to D and pupils appear as codes (such as S0001), never as names. No real schools, trusts or pupils are used.</span></div>':'')+V[view]();V[view].after?.();
  $$('[data-quick]').forEach(a=>a.onclick=()=>{st.quick=a.dataset.quick});
  $$('.scroll').forEach(e=>{if(e.scrollWidth>e.clientWidth+1){e.tabIndex=0;e.setAttribute('role','region');e.setAttribute('aria-label','Scrollable table')}});
  document.title=($('#view h1')?.textContent||'Cohort Lens').slice(0,60)+' · Cohort Lens'}
window.addEventListener('hashchange',()=>{closeDrawer();render();scrollTo(0,0)});
demo();render();aiDetect();if($('#ver'))$('#ver').textContent='Version '+VERSION;
