/* Cohort Lens — encrypted save and reopen.
   Data is encrypted in the browser with AES-256-GCM. The key comes from the user's passphrase via PBKDF2-SHA256
   (600,000 iterations, random 16-byte salt); a fresh 12-byte IV is used for every save. Only the encrypted blob is stored,
   either on this device (IndexedDB) or as a downloadable .cohortlens file. The passphrase is never stored; if it is lost,
   the data cannot be recovered. Unencrypted metadata is limited to the save time and counts (students, schools, drops). */

const VAULT={meta:null,msg:''};
const te=new TextEncoder(),td=new TextDecoder();
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function idb(){return new Promise((ok,no)=>{try{const r=indexedDB.open('cohort-lens',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}catch(e){no(e)}})}
async function kv(mode,k,v){const db=await idb();return new Promise((ok,no)=>{const tx=db.transaction('kv',mode==='get'?'readonly':'readwrite'),os=tx.objectStore('kv');
  const q=mode==='get'?os.get(k):mode==='put'?os.put(v,k):os.delete(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})}
async function deriveKey(pass,salt,iter){const base=await crypto.subtle.importKey('raw',te.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
function snapshot(){return{app:VERSION,savedAt:new Date().toISOString(),
  D:{students:D.students.map(({pg,calc,...s})=>s),drops:D.drops,schools:D.schools,source:D.source,catTable:D.catTable,results:D.results,marked:D.marked||{}},
  subjects:SUBJ.filter(x=>!SUBJ_ALIAS[x.code]).map(({code,name})=>({code,name})),brand:BRAND}}
async function seal(pass){const obj=snapshot(),salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),iter=600000;
  const key=await deriveKey(pass,salt,iter),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,te.encode(JSON.stringify(obj))));
  return{format:'cohort-lens-encrypted',v:1,cipher:'AES-256-GCM',kdf:'PBKDF2-SHA256',iter,salt:b64(salt),iv:b64(iv),meta:{savedAt:obj.savedAt,students:D.students.length,schools:D.schools.length,drops:D.drops.length,app:VERSION},data:b64(ct)}}
async function unseal(box,pass){if(box?.format!=='cohort-lens-encrypted')throw new Error('This is not a Cohort Lens file.');
  const key=await deriveKey(pass,unb64(box.salt),box.iter);let pt;
  try{pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(box.iv)},key,unb64(box.data))}catch(e){throw new Error('That passphrase is not right, or the file has been changed.')}
  return JSON.parse(td.decode(pt))}
function restore(o){for(const x of o.subjects||[])if(!SUB[x.code]){const s={code:x.code,name:x.name,slot:'OP',eb:null,dbl:false};SUBJ.push(s);SUB[x.code]=s}
  D={...o.D,ctx:{}};if(o.brand)Object.assign(BRAND,o.brand);compute();fillFilters()}
const when=iso=>new Date(iso).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
async function vaultLoadMeta(){try{const b=await kv('get','project');VAULT.meta=b?.meta||null}catch(e){VAULT.meta=null}}

function vaultPanel(){const m=VAULT.meta;
  return`<section class="panel"><h2>Save your work</h2>
   <p class="note">Saved data is encrypted on this device with a passphrase only you know. Without the passphrase it cannot be opened, by anyone, including you, so keep it somewhere safe.</p>
   <form id="vSave" class="inline" autocomplete="off"><label>Passphrase (10+ characters)<input type="password" id="vP1" autocomplete="new-password" minlength="10" style="width:200px"></label><label>Repeat it<input type="password" id="vP2" autocomplete="new-password" style="width:200px"></label></form>
   <div class="toolbar"><button class="primary" id="vSaveDev">Save on this device</button><button id="vSaveFile">Download encrypted file</button></div>
   <h3 style="margin-top:14px">Open saved work</h3>
   ${m?`<p>On this device: <b>${when(m.savedAt)}</b> · ${m.students.toLocaleString()} students · ${m.schools} school${m.schools===1?'':'s'} · ${m.drops} data drops</p>`:'<p class="note">Nothing saved on this device yet.</p>'}
   <div class="inline"><label>Passphrase<input type="password" id="vPo" autocomplete="current-password" style="width:200px"></label>${m?'<button class="primary" id="vOpenDev">Open saved work</button>':''}<label>Or open a .cohortlens file<input type="file" id="vFile" accept=".cohortlens,application/json"></label></div>
   ${m?'<div class="toolbar"><button id="vDel">Delete the saved copy on this device</button></div>':''}<p class="note" id="vMsg" role="status">${esc(VAULT.msg)}</p></section>`}
function vaultWire(){const msg=$('#vMsg');if(!msg)return;const set=t=>{msg.textContent=t};
  const pass=()=>{const a=$('#vP1').value,b=$('#vP2').value;if(a.length<10){set('Use a passphrase of at least 10 characters, for example three random words.');return null}if(a!==b){set('The two passphrases do not match.');return null}return a};
  if(!window.crypto?.subtle){set('Encrypted saving needs a secure page (https, localhost or a file on this computer).');return}
  $('#vSaveDev').onclick=async()=>{const p=pass();if(!p)return;set('Encrypting…');try{const box=await seal(p);await kv('put','project',box);VAULT.meta=box.meta;VAULT.msg=`Saved and encrypted at ${when(box.meta.savedAt)}.`;render()}catch(e){set('Could not save on this device: '+(e.message||e)+'. Try "Download encrypted file" instead.')}};
  $('#vSaveFile').onclick=async()=>{const p=pass();if(!p)return;set('Encrypting…');try{const box=await seal(p);await offer('cohort-lens-'+box.meta.savedAt.slice(0,10)+'.cohortlens',JSON.stringify(box),msg)}catch(e){set('Could not create the file: '+e.message)}};
  const open=async box=>{const p=$('#vPo').value;if(!p){set('Enter the passphrase first.');return}set('Decrypting…');try{restore(await unseal(box,p));VAULT.msg=`Opened work saved ${when(box.meta.savedAt)}.`;location.hash='headlines';render()}catch(e){set(e.message)}};
  if($('#vOpenDev'))$('#vOpenDev').onclick=async()=>{try{open(await kv('get','project'))}catch(e){set('Could not read the saved copy.')}};
  $('#vFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{open(JSON.parse(await f.text()))}catch(err){set('That file could not be read.')}};
  if($('#vDel'))$('#vDel').onclick=async()=>{await kv('del','project');VAULT.meta=null;VAULT.msg='The saved copy on this device has been deleted.';render()}}
function vaultBanner(){return VAULT.meta&&D.source==='demo'?`<div class="banner noprint"><span><b>You have saved work on this device</b> from ${when(VAULT.meta.savedAt)} (${VAULT.meta.students.toLocaleString()} students). You are looking at sample data.</span><span class="toolbar" style="margin:0"><a href="#data">Open it</a></span></div>`:''}
vaultLoadMeta().then(()=>{if(VAULT.meta&&['headlines','data'].includes(location.hash.slice(1)||'headlines'))render()});
