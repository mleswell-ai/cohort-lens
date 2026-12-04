// Calculation unit tests for Cohort Lens (no browser needed). Usage: node tests/unit_tests.js
// Loads app/js/core.js into a sandbox and checks Attainment 8, Progress 8, grade parsing, bands and the chances model
// against hand-worked examples and the DfE's published 2024 estimates.
const fs=require('fs'),vm=require('vm'),path=require('path');
const ctx=vm.createContext({console,Math,JSON,Object,Array,String,Number,Set,Map,Date,parseFloat,isNaN,Uint8Array,TextEncoder,TextDecoder});
for(const f of['national.js','core.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..','app','js',f),'utf8'),ctx);
let pass=0,fail=0;const near=(a,b,t=1e-6)=>Math.abs(a-b)<=t;
function t(name,cond){cond?pass++:fail++;console.log((cond?'PASS ':'FAIL ')+name)}
const run=code=>vm.runInContext(code,ctx);
const A8=grades=>run(`attain8(${JSON.stringify(grades)}.map(([c,g])=>({s:SUB[c],g})))`);

// Attainment 8
let r=A8([['ENL',5],['ENT',6],['MA',4],['CS',5],['HI',6],['FR',3],['ART',7],['DT',4],['RE',5]]);
t('A8 worked example = 53 (En 12, Ma 8, EBacc 16, open 17)',r.a8===53&&r.en===12&&r.ma===8&&r.eb===16&&r.op===17);
t('Combined science (5-4 = 4.5) fills two EBacc slots',A8([['CS',4.5],['MA',4]]).eb===9);
t('English language alone is single-weighted',A8([['ENL',6],['MA',5]]).en===6);
t('English double-weighted only when both are taken (best grade x2)',A8([['ENL',4],['ENT',7]]).en===14);
t('Unused English grade counts in the open bucket',A8([['ENL',4],['ENT',7]]).op===4);
t('Only the best three EBacc grades count; the rest move to open',(()=>{const x=A8([['BI',7],['CH',6],['PH',5],['HI',8],['GE',4]]);return x.eb===21&&x.op===9})());
t('Empty slots score zero',A8([['MA',5]]).a8===10);

// Prior attainment groups and Progress 8 (DfE revised 2024, Annex J table 40)
t('KS2 59 -> PAG 1, estimate 15.96',run('pagOf(59).pag')===1&&run('pagOf(59).a8')===15.96);
t('KS2 100 -> PAG 14 (99.5 to 100), estimate 35.47',run('pagOf(100).pag')===14&&run('pagOf(100).a8')===35.47);
t('KS2 100.5 -> PAG 15 (100.5 to 101), estimate 37.27',run('pagOf(100.5).pag')===15&&run('pagOf(100.5).a8')===37.27);
t('KS2 109.5 -> PAG 24, estimate 57.61',run('pagOf(109.5).a8')===57.61);
t('KS2 120 -> PAG 34, estimate 82.03',run('pagOf(120).pag')===34&&run('pagOf(120).a8')===82.03);
t('Missing KS2 -> no estimate',run('pagOf(null)')===null);
const pg=run('pagOf(104)');r=A8([['ENL',5],['ENT',6],['MA',4],['CS',5],['HI',6],['FR',3],['ART',7],['DT',4],['RE',5]]);
const p8=(r.a8-pg.a8)/10,pen=(r.en-pg.en)/2,pma=(r.ma-pg.ma)/2,peb=(r.eb-pg.eb)/3,pop=(r.op-pg.op)/3;
t('Progress 8 at KS2 104 = (53 - 42.98)/10 = 1.002',near(p8,1.002));
// DfE's published element averages for PAG 18 sum to 42.97 against an overall 42.98 (rounding in the DfE table), so allow 0.002.
t('Element scores recombine to overall P8 (2En+2Ma+3EB+3Open)/10, within DfE rounding',near((2*pen+2*pma+3*peb+3*pop)/10,p8,.002));
t('95% CI for 100 pupils = 1.96 x 1.415869 / 10 = 0.2775',near(1.96*run('SD.p8')/10,0.27751,1e-4));

// Bands
t('Band: +0.6 with CI 0.2 -> Well above average',run('band(.6,.2)[0]')==='Well above average');
t('Band: +0.3 with CI 0.2 -> Above average',run('band(.3,.2)[0]')==='Above average');
t('Band: +0.1 with CI 0.2 -> Average',run('band(.1,.2)[0]')==='Average');
t('Band: -0.3 with CI 0.2 -> Below average',run('band(-.3,.2)[0]')==='Below average');
t('Band: -0.7 with CI 0.2 -> Well below average',run('band(-.7,.2)[0]')==='Well below average');

// Grade parsing
const G=v=>run(`gradeVal(${JSON.stringify(v)})`);
t('Grades: "5+" "5-" "5=" -> 5',G('5+')===5&&G('5-')===5&&G('5=')===5);
t('Grades: "U" -> 0, "X"/"ABS"/blank -> none',G('U')===0&&G('X')===null&&G('ABS')===null&&G('')===null);
t('Grades: double award "5-4" -> 4.5, borderline "5/6" -> 5.5',G('5-4')===4.5&&G('5/6')===5.5);
t('Grades: legacy A* 8.5, C 4, G 1',G('A*')===8.5&&G('C')===4&&G('G')===1);
t('Grades: Level 2 Distinction* 8.5, Merit 5.5, Pass 4',G('Distinction*')===8.5&&G('Merit')===5.5&&G('Pass')===4);
t('Grades: nonsense -> unrecognised (undefined)',G('banana')===undefined);

// Chances model
const sig=run('sigmaFor(.45)');t('Chances: sigma gives 45% exact matches',near(2*run(`Phi(.5/${sig})`)-1,.45,1e-4));
t('Chances: within one grade about 92% (research: most predictions within one grade)',(()=>{const w=2*run(`Phi(1.5/${sig})`)-1;return w>.88&&w<.95})());
t('Chances: P(4+) given a working grade of 4 is above 50%',run('pGE(4,4)')>.5&&run('pGE(4,4)')<.8);
t('Chances: higher working grade -> higher chance',run('pGE(5,4)')>run('pGE(4,4)')&&run('pGE(4,4)')>run('pGE(3,4)'));

// Attainment 8 slot counts (used by the entries check)
t('Slots: full curriculum fills 3 EBacc and 3 open, both Englishes',(()=>{const x=A8([['ENL',5],['ENT',6],['MA',4],['CS',5],['HI',6],['FR',3],['ART',7],['DT',4],['RE',5]]);return x.ebN===3&&x.opN===3&&x.enN===2&&x.maN===2})());
t('Slots: no language and one humanity leaves EBacc 2/3 (combined science fills 2)',(()=>{const x=A8([['ENL',5],['MA',4],['CS',5],['ART',6]]);return x.ebN===2&&x.opN===1&&x.enN===1})());
t('Slots: surplus EBacc grades fill open slots',(()=>{const x=A8([['BI',6],['CH',6],['PH',6],['HI',6],['GE',6]]);return x.ebN===3&&x.opN===2})());

// EBacc entry and subject matching
t('EBacc entry: En Lang + Lit, Maths, Comb Sci, History, French',run(`ebaccEntered(new Set(['ENL','ENT','MA','CS','HI','FR']))`)===true);
t('EBacc entry fails without a language',run(`ebaccEntered(new Set(['ENL','ENT','MA','CS','HI']))`)===false);
t('Subject headings: "Eng Lit (WAG)" -> ENT, "Science Trilogy" -> CS, "D&T" -> DT',run(`matchSubject('eng lit wag')`)==='ENT'&&run(`matchSubject('science trilogy')`)==='CS'&&run(`matchSubject('d&t')`)==='DT');


// v6: cohorts, national data, KS2 bands
t('National headline 2025/26 matches DfE (A8 46.2, 5+ E&M 46.3, disadvantaged 35.6)',run('NATY[2026].all.a8')===46.2&&run('NATY[2026].all.em5')===46.3&&run('NATY[2026].dis.a8')===35.6);
t('National headline 2023/24 A8 45.9 with P8 for disadvantaged -0.57',run('NATY[2024].all.a8')===45.9&&run('NATY[2024].dis.p8')===-0.57);
t('Maths 2025/26: 71.8% of pupils at 9-4 (440,294 of 612,915)',run('NATSUB[2026].MA.all[1]')===71.8);
t('Transition matrix: maths mean grade rises with every KS2 band from 80 upwards',run('NATTM.MA.all.slice(1,11).every((r,i,a)=>!i||r[1]>a[i-1][1])'));
t('KS2 104 -> band 102.5-104.5 (index 5); 120 -> top band; 79 -> lowest',run('bandOf({ks2:104}).b')===5&&run('bandOf({ks2:120}).b')===10&&run('bandOf({ks2:79}).b')===0);
t('CAT4 100 (50th percentile) maps to the band holding the national median',run('bandOf({ks2:null,cat:{mean:100}}).b')===run('KS2_CUM.findIndex(c=>c>=0.5)')&&run("bandOf({ks2:null,cat:{mean:100}}).src")==='cat');
t('No KS2 and no CAT4 -> no band',run('bandOf({ks2:null,cat:null})')===null);
t('Leaving year parsing: "Results 2025" -> 2025, "2024/25" -> 2025, "2025-2026" -> 2026, "Y11 mock" -> none',run('yearFrom("Results 2025")')===2025&&run('yearFrom("2024/25")')===2025&&run('yearFrom("2025-2026")')===2026&&run('yearFrom("Y11 mock")')===null);
t('National comparator: a past cohort uses its own year; the current cohort uses the latest',run('natFor(2024).a8')===45.9&&run('natFor(2027).a8')===run('NAT.a8')&&run('natFor(2027).y')===2026);
run(`D={students:[{id:'a',year:2025,grades:{'Y11 mock 2025':{MA:5},'Results 2025':{MA:6}},targets:{},cls:{}},{id:'b',year:2027,grades:{'Y11 Nov mock':{MA:4}},targets:{},cls:{}}],drops:['Y11 Nov mock','Y11 mock 2025','Results 2025'],schools:['S'],catTable:null,ctx:{},results:null};compute()`);
t('Drops are grouped by cohort and ordered by year',run('JSON.stringify(D.drops)')===JSON.stringify(['Y11 mock 2025','Results 2025','Y11 Nov mock'])&&run('D.dropYear["Y11 Nov mock"]')===2027);
t('A cohort\'s final drop is its results drop; the current cohort has none yet',run('finalDrop(2025)')==='Results 2025'&&run('finalDrop(2027)')===null);
t('Marking results for a cohort overrides the name-based guess',(run('markResults(2025,"Y11 mock 2025")'),run('finalDrop(2025)'))==='Y11 mock 2025');
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
