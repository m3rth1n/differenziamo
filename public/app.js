{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const GG=['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
const MM=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parse=s=>{const[a,b,c]=String(s).split('-').map(Number);return new Date(a,(b||1)-1,c||1)};
const fmt=d=>`${GG[d.getDay()]} ${d.getDate()} ${MM[d.getMonth()]}`;
const add=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').trim();
const slug=s=>norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80)||'x';
const COL={plastic:'#f2c200',metall:'#f2c200',lattin:'#f2c200',carta:'#1f6fd1',cartone:'#1f6fd1',vetro:'#1e9e57',organic:'#7a4b2a',umido:'#7a4b2a',secco:'#6b7075',indiff:'#6b7075',residu:'#6b7075',verde:'#6fae3a',sfalc:'#6fae3a',potatur:'#6fae3a',pannol:'#f4a6c9',tessil:'#d9653b',ingombr:'#9a7b5f'};
const hex=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c:null;
function colore(f,cal){const x=(cal.frazioni||[]).find(z=>norm(z.nome)===norm(f));const k=Object.keys(COL).find(k=>norm(f).includes(k));return (x&&hex(x.colore))||(k?COL[k]:'#8a8f94')}
const ink=c=>{const n=parseInt(c.slice(1),16),l=(0.299*(n>>16)+0.587*(n>>8&255)+0.114*(n&255))/255;return l>.6?'#17191c':'#fff'};
const LS={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};

/* ---------- logica del calendario ---------- */
function base(cal,d){
  const s=ymd(d),out=[];
  if(cal.valido_dal&&s<cal.valido_dal)return out;if(cal.valido_al&&s>cal.valido_al)return out;
  const wd=d.getDay()||7;
  for(const r of cal.settimanale||[]){
    if(+r.giorno!==wd)continue;
    if(+r.ogni===2&&r.dal){const diff=Math.round((d-parse(r.dal))/864e5);if(diff<0||Math.floor(diff/7)%2)continue}
    for(const f of r.frazioni||[])if(!out.includes(f))out.push(f);
  }
  for(const x of cal.date||[])if(x.data===s)for(const f of x.frazioni||[])if(!out.includes(f))out.push(f);
  return out;
}
function giorno(cal,d){
  const s=ymd(d);let f=base(cal,d);const nota=[];
  for(const e of cal.eccezioni||[]){
    if(e.data===s){if(e.nessuna_raccolta||e.sposta_a)f=[];if(e.nota)nota.push(e.nota);if(e.sposta_a)nota.push('Recupero '+fmt(parse(e.sposta_a)))}
    if(e.sposta_a===s){for(const x of base(cal,parse(e.data)))if(!f.includes(x))f.push(x);nota.push('Recupero della raccolta di '+fmt(parse(e.data)))}
  }
  return{f,nota};
}
const chips=(fs,cal)=>`<div class="chips">${fs.map(f=>`<span class="chip"><b style="background:${colore(f,cal)}"></b>${esc(f)}</span>`).join('')}</div>`;
const bin=(c,n,empty)=>`<figure class="bin"><svg viewBox="0 0 90 112" aria-hidden="true"><ellipse cx="45" cy="106" rx="36" ry="5" fill="#000" opacity=".13"/>${empty?`<path d="M16 32h58l-6 68a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4z" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="2.5" stroke-dasharray="6 5"/><rect x="10" y="20" width="70" height="12" rx="4" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="2.5"/>`:`<path d="M15 32h60l-6 68a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4z" fill="${c}"/><path d="M15 32h60l-1 9H16z" fill="#000" opacity=".16"/><path d="M31 48v44M45 48v44M59 48v44" stroke="#000" stroke-opacity=".13" stroke-width="3" stroke-linecap="round"/><path d="M21 34l5 66" stroke="#fff" stroke-opacity=".25" stroke-width="3"/><rect x="38" y="12" width="14" height="10" rx="3" fill="${c}"/><rect x="8" y="20" width="74" height="13" rx="4" fill="${c}"/><rect x="10" y="21" width="70" height="3.5" rx="1.7" fill="#fff" opacity=".4"/>`}</svg><figcaption>${esc(n)}</figcaption></figure>`;

/* ---------- archivio (Netlify) con riserva locale ---------- */
let docs=[],cur=null,online=false,ITA=null,caricaITA=null;
// I calendari stanno nel file calendari.json (aggiornato su GitHub).
async function caricaArchivio(){
  try{
    const r=await fetch('calendari.json',{cache:'no-store'});
    if(!r.ok)throw new Error(r.status);
    const list=(await r.json()).calendari||[];
    LS.set('diff-cache',JSON.stringify(list));$('#dbNote').textContent='';
    setDocs(list.map(normDoc));
  }catch{
    let cache=[];try{cache=JSON.parse(LS.get('diff-cache')||'[]')}catch{}
    setDocs(cache.map(normDoc));
    if(cache.length)$('#dbNote').textContent='Sei offline: vedi i calendari salvati su questo telefono.';
  }
}
const normDoc=x=>({sigla:LS.get('diff-sigla-'+x.id)||x.sigla||'',id:String(x.id),codice:String(x.codice||''),comune:String(x.comune||x.id),zona:String(x.zona||''),aggiornato:x.aggiornato,cal:clean(x.cal||{})});

function renderPick(){
  const p=$('#pick');
  if(cur){
    const sig=cur.sigla?` (${cur.sigla})`:'';
    p.innerHTML=`<button type="button" id="comuneTop" aria-label="Il tuo comune: ${esc(cur.comune)}. Tocca per cambiarlo"><small>Il tuo comune</small><strong>${esc(cur.comune)}${esc(sig)}</strong>${cur.zona?`<em>${esc(cur.zona)}</em>`:''}<em>Tocca per cambiare</em></button>`;
  }else p.innerHTML='<button type="button" id="aggiungiTop">+ Aggiungi comune</button>';
}
$('#pick').onclick=e=>{if(e.target.closest('button'))location.hash='comuni'};
function info(cal,el){
  el.innerHTML=`<h3>${esc(cal.comune||'Comune')}${cal.zona?' · '+esc(cal.zona):''}</h3><dl>
  ${cal.orario_esposizione?`<dt>Quando esporre</dt><dd>${esc(cal.orario_esposizione)}</dd>`:''}
  <dt>Frazioni</dt><dd>${chips((cal.frazioni||[]).map(f=>f.nome),cal)||'—'}</dd>
  <dt>Validità</dt><dd>${cal.valido_dal?esc(fmt(parse(cal.valido_dal))):'—'} → ${cal.valido_al?esc(fmt(parse(cal.valido_al))):'—'}</dd>
  ${(cal.note||[]).length?`<dt>Note dal calendario</dt><dd>${cal.note.map(esc).join('<br>')}</dd>`:''}</dl>`;
}
function daysList(cal,from,n,el){
  let h='';const oggi=ymd(new Date()),domani=ymd(add(new Date(),1));
  for(let i=0;i<n;i++){const d=add(from,i),g=giorno(cal,d),k=ymd(d);
    h+=`<li><span class="d">${k===oggi?'Oggi':k===domani?'Domani':esc(GG[d.getDay()].slice(0,3)+' '+d.getDate())}<small>${esc(d.getDate()+' '+MM[d.getMonth()].slice(0,3))}</small></span><div>${g.f.length?chips(g.f,cal):'<span class="none">Nessuna raccolta</span>'}${g.nota.map(x=>`<div class="note">${esc(x)}</div>`).join('')}</div></li>`}
  el.innerHTML=h;
}
function renderCal(){
  const now=new Date();$('#oggi').textContent='Oggi è '+fmt(now);
  if(!cur){
    $('#hTitle').textContent='Il calendario del tuo comune, sempre in tasca';
    $('#hWhat').textContent='Nessun comune scelto';
    $('#hSub').innerHTML='<a class="btn" href="#comuni" style="margin-top:10px">+ Aggiungi comune</a>';
    $('#bins').className='bins';$('#bins').innerHTML=bin('','Plastica',1)+bin('','Carta',1)+bin('','Vetro',1);
    $('#days').innerHTML='';$('#oggiNota').innerHTML='';$('#pills').innerHTML='<p class="small">Scegli un comune per vedere i prossimi ritiri.</p>';
    $('#info').innerHTML='<h3>Come funziona</h3><p>Aggiungi il tuo comune: vedrai cosa esporre ogni sera, i prossimi ritiri e i prossimi giorni.</p>';return;
  }
  const cal=cur.cal,dom=add(now,1),g=giorno(cal,dom),t=giorno(cal,now);
  $('#hTitle').textContent='Stasera esponi';
  $('#hWhat').textContent=g.f.length?g.f.join(' + '):'Niente, stasera riposo';
  $('#hSub').textContent=[g.f.length?'Ritiro '+fmt(dom)+(cal.orario_esposizione?' · '+cal.orario_esposizione:''):'',...g.nota,t.f.length?'Oggi era previsto: '+t.f.join(', '):''].filter(Boolean).join(' — ');
  $('#bins').className='bins'+(g.f.length>3?' n4':'');
  $('#bins').innerHTML=g.f.length?g.f.map(f=>bin(colore(f,cal),f)).join(''):bin('','Nessun bidone',1);
  daysList(cal,dom,14,$('#days'));
  $('#oggiNota').innerHTML=`<strong>Oggi (${esc(GG[now.getDay()].slice(0,3)+' '+now.getDate()+' '+MM[now.getMonth()].slice(0,3))})</strong> ${t.f.length?'era previsto: '+chips(t.f,cal):'nessuna raccolta prevista'}`;info(cal,$('#info'));
  const nomi=[...new Set([...(cal.frazioni||[]).map(f=>f.nome),...(cal.settimanale||[]).flatMap(r=>r.frazioni),...(cal.date||[]).flatMap(r=>r.frazioni)])];
  const prox=nomi.map(n=>{for(let i=0;i<400;i++){const d=add(now,i+1);if(giorno(cal,d).f.some(x=>norm(x)===norm(n)))return{n,d,i:i+1}}return{n,d:null,i:1e9}}).sort((a,b)=>a.i-b.i);
  $('#pills').innerHTML=prox.map(p=>{const c=colore(p.n,cal);return`<div class="pill" style="background:${c};color:${ink(c)}"><span>${esc(p.n)}</span><em>${p.d?esc(GG[p.d.getDay()].slice(0,3)+' '+p.d.getDate()+'/'+(p.d.getMonth()+1))+' · '+(p.i===1?'domani':p.i+' gg'):'nessuna data'}</em></div>`}).join('')||'<p class="small">Nessuna frazione nel calendario.</p>';
  $('#info').insertAdjacentHTML('beforeend',promHtml());schedProm();
  $('#info').insertAdjacentHTML('beforeend',`<details class="avanzate"><summary>Avanzate – Home Assistant e calendario</summary>
    <p class="note"><strong>Attenzione:</strong> il file copia tutti i ritiri dei prossimi 12 mesi nel calendario dove lo importi, e poi l’app non può più toglierli né aggiornarli. Importalo solo in un calendario <strong>dedicato</strong> (o in Home Assistant), mai in quello personale.</p>
    <div class="row"><button class="ghost" id="ics">Scarica il file del calendario (.ics)</button></div><p class="note" id="icsSt"></p></details>`);
}
/* ---------- promemoria ---------- */
const prom=()=>{try{return Object.assign({on:false,ora:'20:00'},JSON.parse(LS.get('diff-prom')||'{}'))}catch{return{on:false,ora:'20:00'}}};
function promHtml(){const p=prom();return`<div class="prom"><h3>Promemoria</h3>
  <label class="chk"><input type="checkbox" id="pOn"${p.on?' checked':''}> Avvisami la sera prima</label>
  <label class="ora">alle ore <input type="time" id="pOra" value="${esc(p.ora)}"${p.on?'':' disabled'}></label>
  <p class="note" id="pSt">${promStato(p)}</p></div>`}
function promStato(p){
  if(!p.on)return'Promemoria spento.';
  const per=('Notification' in window)?Notification.permission:'no';
  const app=per==='granted'?'Ti arriva la notifica alle '+p.ora+' della sera prima.':per==='denied'?'Le notifiche sono bloccate nel browser.':'';
  return [app||'Ti avviso alle '+p.ora+' della sera prima.','Per ora la notifica arriva solo se l’app è aperta o in background.'].join(' ');
}
let promT=null;
function schedProm(){
  clearTimeout(promT);const p=prom();if(!p.on||!cur||!('Notification' in window)||Notification.permission!=='granted')return;
  const [h,m]=p.ora.split(':').map(Number),now=new Date(),at=new Date(now);at.setHours(h,m,0,0);
  if(at<=now)return; // per oggi l'orario è passato: si riprogramma alla prossima apertura
  const g=giorno(cur.cal,add(now,1));if(!g.f.length)return;
  promT=setTimeout(async()=>{
    const body='Stasera esponi: '+g.f.join(' + ')+(cur.cal.orario_esposizione?' ('+cur.cal.orario_esposizione+')':'');
    try{const r=await navigator.serviceWorker?.getRegistration();if(r)r.showNotification('Differenziamo · '+cur.comune,{body,icon:'icon-192.png',tag:'prom'});else new Notification('Differenziamo · '+cur.comune,{body,icon:'icon-192.png'})}catch{}
  },at-now);
}
function salvaProm(){
  const p={on:$('#pOn').checked,ora:$('#pOra').value||'20:00'};LS.set('diff-prom',JSON.stringify(p));
  $('#pOra').disabled=!p.on;$('#pSt').textContent=promStato(p);schedProm();
}
$('#info').addEventListener('change',async e=>{
  if(e.target.id==='pOn'&&e.target.checked&&'Notification' in window&&Notification.permission==='default'){try{await Notification.requestPermission()}catch{}}
  if(e.target.id==='pOn'||e.target.id==='pOra')salvaProm();
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedProm()});

function icsOf(cal){
  const now=new Date(),st=ymd(now).replace(/-/g,'')+'T000000Z',L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Differenziamo//IT','CALSCALE:GREGORIAN','X-WR-CALNAME:Raccolta differenziata'];
  const pr=prom(),al=pr.on?(()=>{const[h,m]=pr.ora.split(':').map(Number);return 1440-(h*60+m)})():null;
  const t=s=>String(s).replace(/[\\;,]/g,m=>'\\'+m).replace(/\n/g,' ');
  for(let i=1;i<367;i++){const d=add(now,i),g=giorno(cal,d);if(!g.f.length)continue;const a=ymd(d).replace(/-/g,''),b=ymd(add(d,1)).replace(/-/g,'');
    g.f.forEach((f,j)=>L.push('BEGIN:VEVENT','UID:'+a+'-'+slug(f)+'@differenziamo','DTSTAMP:'+st,'DTSTART;VALUE=DATE:'+a,'DTEND;VALUE=DATE:'+b,'SUMMARY:'+t(f),...(g.nota.length?['DESCRIPTION:'+t(g.nota.join(' · '))]:[]),'TRANSP:TRANSPARENT',
      ...(al!==null&&j===0?['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+t('Stasera esponi: '+g.f.join(' + ')),'TRIGGER:-PT'+al+'M','END:VALARM']:[]),'END:VEVENT'))}
  L.push('END:VCALENDAR');return L.join('\r\n');
}
$('#info').addEventListener('click',e=>{
  if(!e.target.closest('#ics')||!cur)return;
  const fn='raccolta-'+slug(cur.comune)+(cur.zona?'-'+slug(cur.zona):'')+'.ics';
  const url=URL.createObjectURL(new Blob([icsOf(cur.cal)],{type:'text/calendar'}));
  const a=document.createElement('a');a.href=url;a.download=fn;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),5000);$('#icsSt').textContent='Scaricato: '+fn;
});
function pick(id){cur=docs.find(d=>d.id===id)||null;if(cur)LS.set('diff-comune',cur.id);renderPick();renderCal()}
function setDocs(list){const m=new Map();list.forEach(d=>m.set(d.id,d));docs=[...m.values()].sort((a,b)=>a.comune.localeCompare(b.comune,'it'));cur=docs.find(d=>d.id===(cur?.id||LS.get('diff-comune')))||null;renderPick();renderCal();if(ITA){const v=$('#sCom').value;riempiCom();$('#sCom').value=v;statoCom()}}

function route(){
  const v=['calendario','comuni'].includes(location.hash.slice(1))?location.hash.slice(1):'calendario';
  $('#v-calendario').hidden=$('#v-calendario2').hidden=v!=='calendario';$('#v-comuni').hidden=v!=='comuni';
  document.querySelectorAll('nav a').forEach(a=>a.toggleAttribute('aria-current',a.hash==='#'+v));
  if(v==='comuni')apriComuni();
}
addEventListener('hashchange',route);route();renderCal();renderPick();

function clean(o){
  const arr=x=>Array.isArray(x)?x:[];const day=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')?s:'';
  const fr=arr(o.frazioni).filter(f=>f&&f.nome).map(f=>({nome:String(f.nome).slice(0,40),colore:hex(f.colore)||''}));
  return{comune:String(o.comune||'').slice(0,80),zona:String(o.zona||'').slice(0,80),zone_presenti:arr(o.zone_presenti).map(String).slice(0,30),
    valido_dal:day(o.valido_dal),valido_al:day(o.valido_al),orario_esposizione:String(o.orario_esposizione||'').slice(0,160),frazioni:fr,
    settimanale:arr(o.settimanale).filter(r=>r&&r.giorno>=1&&r.giorno<=7).map(r=>({giorno:+r.giorno,frazioni:arr(r.frazioni).map(String),ogni:+r.ogni===2?2:1,dal:day(r.dal)})),
    date:arr(o.date).filter(x=>x&&day(x.data)).map(x=>({data:x.data,frazioni:arr(x.frazioni).map(String)})),
    eccezioni:arr(o.eccezioni).filter(x=>x&&day(x.data)).map(x=>({data:x.data,nessuna_raccolta:!!x.nessuna_raccolta,sposta_a:day(x.sposta_a),nota:String(x.nota||'').slice(0,160)})),
    note:arr(o.note).map(x=>String(x).slice(0,200)).slice(0,12)};
}

/* ---------- scelta del comune: regione, provincia, comune ---------- */
const zoneDi=(nome,codice)=>docs.filter(d=>(codice&&d.codice===codice)||(!d.codice&&norm(d.comune)===norm(nome)));
function disponibile(nome,codice){return zoneDi(nome,codice)[0]||null}
const opt=(v,t,c)=>`<option value="${esc(v)}"${c?` class="${c}"`:''}>${esc(t)}</option>`;
function riempiProv(){
  const r=ITA.regioni[+$('#sReg').value];
  $('#sProv').innerHTML=opt('',r?'Scegli la provincia':'Prima scegli la regione')+(r?r.p.map((p,i)=>opt(i,`${p.n} (${p.s})`)).join(''):'');
  $('#sProv').disabled=!r;riempiCom();
}
function riempiCom(){
  const r=ITA.regioni[+$('#sReg').value],p=r&&r.p[+$('#sProv').value];
  $('#sCom').innerHTML=opt('',p?'Scegli il comune':'Prima scegli la provincia')+(p?p.c.map((c,i)=>{const ok=disponibile(c[0],c[1]);return opt(i,c[0]+(ok?'  ✓':''),ok?'ok':'')}).join(''):'');
  $('#sCom').disabled=!p;statoCom();
}
function scelto(){
  const r=ITA&&ITA.regioni[+$('#sReg').value],p=r&&r.p[+$('#sProv').value],c=p&&$('#sCom').value!==''&&p.c[+$('#sCom').value];
  return c?{nome:c[0],codice:c[1],sigla:p.s,provincia:p.n,regione:r.n}:null;
}
function statoCom(){
  const c=scelto(),el=$('#sCom'),st=$('#sStato');
  el.classList.remove('ok','no');st.className='status';$('#manda').hidden=true;$('#sZone').hidden=true;$('#sZone').innerHTML='';
  if(!c){$('#sVai').disabled=true;st.textContent='';return}
  const d=disponibile(c.nome,c.codice);
  el.classList.add(d?'ok':'no');$('#sVai').disabled=false;
  const nz=zoneDi(c.nome,c.codice).length;
  if(d){st.classList.add('ok');st.textContent=nz>1?`${c.nome} ha ${nz} zone con calendari diversi. Premi la freccia per scegliere la tua.`:`Il calendario di ${c.nome} è disponibile. Premi la freccia per usarlo.`}
  else st.textContent=`${c.nome} non è ancora nell'app. Premi la freccia per le opzioni.`;
  LS.set('diff-sel',JSON.stringify([$('#sReg').value,$('#sProv').value]));
}
function preseleziona(){
  // il comune attuale, altrimenti l'ultima regione/provincia scelta
  let ri=-1,pi=-1,ci=-1;
  if(cur)ITA.regioni.some((r,a)=>r.p.some((p,b)=>p.c.some((c,k)=>{if((cur.codice&&c[1]===cur.codice)||norm(c[0])===norm(cur.comune)){ri=a;pi=b;ci=k;return true}})));
  if(ri<0){try{[ri,pi]=JSON.parse(LS.get('diff-sel')||'[]').map(x=>x===''?-1:+x)}catch{}}
  if(ri>=0){$('#sReg').value=ri;riempiProv();if(pi>=0){$('#sProv').value=pi;riempiCom();if(ci>=0){$('#sCom').value=ci;statoCom()}}}
}
function apriComuni(){
  if(ITA){riempiCom();return}
  if(!caricaITA)caricaITA=fetch('comuni-italia.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{
    ITA=d;
    $('#sReg').innerHTML=opt('','Scegli la regione')+d.regioni.map((r,i)=>opt(i,r.n)).join('');
    $('#sReg').disabled=false;preseleziona();
  }).catch(()=>{caricaITA=null;$('#sReg').innerHTML=opt('','Elenco non disponibile: controlla la connessione')});
}
$('#sReg').onchange=riempiProv;
$('#sProv').onchange=riempiCom;
$('#sCom').onchange=statoCom;
$('#sVai').onclick=()=>{
  const c=scelto();if(!c)return;
  const d=disponibile(c.nome,c.codice);
  const usa=d=>{d.sigla=c.sigla;LS.set('diff-sigla-'+d.id,c.sigla);pick(d.id);location.hash='calendario';scrollTo({top:0})};
  const zz=zoneDi(c.nome,c.codice);
  if(zz.length>1){
    const box=$('#sZone');box.hidden=false;
    box.innerHTML=`<p>In quale zona abiti?</p>`+zz.map(z=>`<button type="button" data-z="${esc(z.id)}">${esc(z.zona||z.comune)}</button>`).join('');
    box.querySelectorAll('button').forEach(b=>b.onclick=()=>usa(zz.find(z=>z.id===b.dataset.z)));
  }
  else if(d)usa(d)
  else{ // opzioni provvisorie: per ora invio del calendario
    $('#manda').hidden=false;$('#mandaTitolo').textContent=`${c.nome} non è ancora nell'app`;
    $('#mComune').value=`${c.nome} (${c.sigla})`;$('#manda').scrollIntoView({behavior:'smooth'});
  }
};

/* ---------- invio del calendario (Netlify Forms) ---------- */
{
  let foto=[];
  const thumbs=()=>{
    $('#mThumbs').innerHTML=foto.map((f,i)=>`<figure><img alt="Pagina ${i+1}" src="${f.url}"><button type="button" class="ghost" data-rm="${i}" aria-label="Rimuovi">✕</button></figure>`).join('');
    $('#mInvia').disabled=!foto.length;
  };
  const aggiungi=list=>{for(const f of list){if(foto.length>=4)break;if(f.type.startsWith('image/'))foto.push({f,url:URL.createObjectURL(f)})}thumbs();if(foto.length>=4)$('#mSt').textContent='Massimo 4 foto.'};
  $('#mCam').onchange=$('#mGal').onchange=e=>{aggiungi(e.target.files);e.target.value=''};
  $('#mThumbs').onclick=e=>{const b=e.target.closest('[data-rm]');if(b){foto.splice(+b.dataset.rm,1);thumbs();$('#mSt').textContent=''}};
  // riduce ogni foto a ~1600 px in JPEG: 4 foto stanno sotto il limite di 8 MB per invio
  const riduci=async file=>{
    try{const im=await createImageBitmap(file),k=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');
      c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
      return await new Promise(r=>c.toBlob(b=>r(b||file),'image/jpeg',.82))}catch{return file}
  };
  $('#mandaForm').onsubmit=async e=>{
    e.preventDefault();
    const st=$('#mSt');st.className='status';
    const comune=$('#mComune').value.trim();
    if(!comune){st.className='status err';st.textContent='Scrivi il nome del comune.';$('#mComune').focus();return}
    if(!foto.length){st.className='status err';st.textContent='Aggiungi almeno una foto.';return}
    $('#mInvia').disabled=true;st.textContent='Invio in corso…';
    try{
      const fd=new FormData();
      fd.append('form-name','calendario');fd.append('bot-field','');
      fd.append('comune',comune);fd.append('zona',$('#mZona').value.trim());fd.append('email',$('#mEmail').value.trim());
      for(let i=0;i<foto.length;i++){const b=await riduci(foto[i].f);fd.append('foto'+(i+1),b,`${slug(comune)}-pagina-${i+1}.jpg`)}
      const r=await fetch('/',{method:'POST',body:fd});
      if(!r.ok)throw new Error('errore '+r.status);
      foto=[];thumbs();$('#mZona').value='';
      st.textContent='Grazie! Abbiamo ricevuto il calendario di '+comune+'. Lo aggiungeremo presto.';
    }catch(err){st.className='status err';st.textContent='Invio non riuscito ('+err.message+'). Controlla la connessione e riprova.';$('#mInvia').disabled=!foto.length}
  };
}

/* ---------- installazione sul telefono ---------- */
{
  const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
  let evento=null;
  const aiuto=t=>{$('#installaTesto').textContent=t;$('#installaAiuto').hidden=false;scrollTo({top:0,behavior:'smooth'})};
  if(!standalone){
    $('#installa').hidden=false;
    addEventListener('beforeinstallprompt',e=>{e.preventDefault();evento=e});
    $('#installa').onclick=async()=>{
      if(evento){evento.prompt();const r=await evento.userChoice.catch(()=>null);if(r&&r.outcome==='accepted')$('#installa').hidden=true;evento=null;return}
      if(ios)aiuto('Su iPhone: tocca il pulsante Condividi di Safari (il quadrato con la freccia in su), poi "Aggiungi alla schermata Home".');
      else aiuto('Apri il menu del browser (i tre puntini in alto a destra) e scegli "Installa app" oppure "Aggiungi a schermata Home". Se non compare, apri questa pagina con Chrome.');
    };
    addEventListener('appinstalled',()=>{$('#installa').hidden=true;$('#installaAiuto').hidden=true});
  }
  $('#installaChiudi').onclick=()=>$('#installaAiuto').hidden=true;
}

caricaArchivio();
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
