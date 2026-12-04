/* Cohort Lens — sample data generator (seeded, fictional). Four schools, four cohorts (three that have left with results,
   plus the current Year 11 with four data drops), KS2, CAT4, attendance and two interventions (one with a built-in effect, one without),
   so every report, including the long-term trends, has something to show. Like the real cohorts, those leaving in 2025 and 2026 have no KS2 results. */
function demo(){
  const rnd=rng(20261130),gs=()=>gauss(rnd),pick=a=>a[Math.floor(rnd()*a.length)];
  const FN=['Amelia','Oliver','Isla','Noah','Ava','Leo','Mia','Arthur','Freya','Harry','Grace','Oscar','Lily','Jack','Sophie','Theo','Evie','Alfie','Ruby','Charlie','Zara','Mohammed','Poppy','Ethan','Chloe','Kai','Maya','Reuben','Ella','Toby','Aisha','Finley','Hannah','Jacob','Layla','Dylan','Erin','Kacper','Nia','Sam'];
  const LN=['Smith','Jones','Taylor','Brown','Williams','Wilson','Davies','Evans','Thomas','Roberts','Walker','Wright','Khan','Patel','Hughes','Green','Hall','Wood','Clarke','Turner','Hill','Cooper','Ward','Morris','Moore','King','Baker','Harris','Lewis','Young','Allen','Mitchell','Nowak','Carter','Price','Bennett','Shaw','Ellis','Fox','Reid'];
  // [name, cohort size, school effect, disadvantaged share, KS2 intake shift, effect change per year (trend)]
  const schools=[['Saltmarsh Academy',180,.22,.16,2,.04],['Northgate School',150,-.05,.4,-2,.09],['Kingsferry Academy',165,.05,.26,0,-.02],['Linden Vale Academy',140,-.2,.46,-3,-.06]];
  const cl=curLeavers();
  // cohorts: three that have left (mock + results) and the current Year 11 (four teacher-assessed drops)
  const past=y=>['Y11 mock '+y,'Results '+y];
  const cohorts=[[cl-3,past(cl-3),[.05,.32]],[cl-2,past(cl-2),[.05,.32]],[cl-1,past(cl-1),[.05,.32]],[cl,['Y10 Autumn','Y10 Spring','Y10 Summer','Y11 Nov mock'],[-.45,-.2,.05,.25]]];
  const noKs2=y=>y===2025||y===2026; // KS2 tests were cancelled in 2020 and 2021
  // subject effects, with a slow drift each year so subject trends differ (maths improving, French and computing falling)
  const eff={ENL:0,ENT:.1,MA:-.1,CS:-.2,BI:.45,CH:.35,PH:.45,CO:-.45,HI:-.1,GE:0,FR:-.6,SP:-.4,RE:.1,ART:.4,MU:.2,DT:-.35,PE:-.25,DR:.3,BS:-.3,FN:-.1};
  const drift={MA:.12,FR:-.1,CO:-.08,HI:.07,ENL:.04,DT:.06};
  const opts=['ART','MU','DT','PE','DR','BS','FN','CO'];const studs=[],drops=[];let id=1;
  for(const[year,ydrops,shift]of cohorts){const yi=year-cl;drops.push(...ydrops);
    for(const[sch,n0,se0,dp,ksh,tr]of schools){const list=[],n=Math.round(n0*(1+yi*.02)),se=se0+tr*(yi+3)-.06*(yi+3);
      for(let i=0;i<n;i++){const dis=rnd()<dp+.01*(yi+3);const send=rnd()<.12?'K':rnd()<.03?'E':'N';
        const k2=clamp(Math.round((104+ksh+(dis?-3:0)+(send!=='N'?-4:0)+gs()*6.3)*2)/2,80,120),z=(k2-104)/6.3;
        const cm=clamp(100+15*(.72*z+.69*gs()),69,141),bias=rnd(),bv=bias<.15?7:bias<.3?-7:0;
        const bat={v:cm+bv+gs()*5,q:cm+gs()*5,n:cm+gs()*5,s:cm-bv+gs()*5};for(const b in bat)bat[b]=clamp(Math.round(bat[b]),69,141);
        const cat=rnd()<.08?null:{...bat,mean:Math.round((bat.v+bat.q+bat.n+bat.s)/4)};
        const att=Math.round(clamp(96-(dis?2.5:0)-(send!=='N'?1.5:0)+gs()*2.5-(rnd()<.12?4+rnd()*14:0),55,100)*10)/10;
        const ability=.65*k2+.35*(104+(cm-100)*.42);
        const s={id:'S'+String(id++).padStart(4,'0'),name:pick(FN)+' '+pick(LN),school:sch,year,form:'11'+'ABCDEF'[Math.floor(rnd()*6)],gender:rnd()<.5?'F':'M',dis,send,eal:rnd()<.1,ks2:!noKs2(year)&&rnd()>=.04?k2:null,cat,att,intv:[],targets:{},grades:{},cls:{},_k:ability,_u:gs()*.6+(rnd()<.1?.3:0)+(att-95)*.045};
        const take=['ENL','ENT','MA','RE'];if(rnd()<.3)take.pop();
        take.push(...(ability>=107&&rnd()<.55?['BI','CH','PH']:['CS']));
        if(rnd()<(ability>=106?.6:.28))take.push(rnd()<.55?'FR':'SP');
        const h=rnd();if(h<.4)take.push('HI');else if(h<.78)take.push('GE');else if(h<.86)take.push('HI','GE');
        while(take.length<10){const o=pick(opts);if(!take.includes(o))take.push(o)}
        s.take=take;list.push(s)}
      const ce={};
      for(const code of SUBJ.map(x=>x.code)){const tk=list.filter(s=>s.take.includes(code));if(!tk.length)continue;
        if(['ENL','ENT','MA'].includes(code))tk.sort((a,b)=>b._k-a._k);
        const per=Math.max(1,Math.ceil(tk.length/26)),size=Math.ceil(tk.length/per);
        tk.forEach((s,j)=>{const c='11'+(code==='ENT'||code==='ENL'?'En':code.charAt(0)+code.slice(1).toLowerCase())+(Math.floor(j/size)+1);s.cls[code]=c;if(ce[c]==null)ce[c]=gs()*.3})}
      for(const s of list){const g0=pagOf(s._k).a8/10;
        for(const code of s.take){s.targets[code]=clamp(Math.round(g0+.25+eff[code]*.5),1,9);const pe=gs()*.5,e=eff[code]+(drift[code]||0)*(yi+3);
          ydrops.forEach((d,j)=>{const g=g0+se+s._u+(s.dis?-.3:0)+(s.send==='K'?-.25:s.send==='E'?-.5:0)+(s.eal?.15:0)+e+ce[s.cls[code]]+shift[j]+pe+gs()*.5;(s.grades[d]??={})[code]=clamp(Math.round(g),0,9)})}
        if(year===cl){ // interventions for the current cohort, assigned on Y10 Summer grades. Maths tutoring has a real effect; the literacy programme has none.
          const ma=s.grades['Y10 Summer'].MA,en=s.grades['Y10 Summer'].ENL;
          if(ma!=null&&ma>=3&&ma<=4&&rnd()<.35){s.intv.push('Maths tutoring');if(rnd()<.4)s.grades['Y11 Nov mock'].MA=Math.min(9,s.grades['Y11 Nov mock'].MA+1)}
          if(en!=null&&en<=3&&rnd()<.5)s.intv.push('Literacy catch-up')}
        delete s._k;delete s._u;delete s.take;studs.push(s)}}}
  D={students:studs,drops,schools:schools.map(x=>x[0]),source:'demo',catTable:D.catTable,ctx:{},results:null,years:[],dropYear:{}};compute()}
