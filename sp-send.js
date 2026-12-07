/* sp-send.js — envoi d'un bilan de séance dans SuiviProf EPS (colonne « 📲 Bilan d'application »).
   Commun aux applis Prof de Mes Apps EPS (même adresse vinztoc.github.io → même localStorage que SuiviProf).
   SPSend.open({
     app:'step', appn:'Suivi Step', ic:'🏃',        // identifiant, nom et icône de l'application
     date:'2026-12-07', key:'…',                    // date de la séance, clé unique de la séance dans l'appli
     nom:'Step 07/12',                              // nom de la colonne
     sur:20, show:3,                                // facultatif : note sur…, nb de critères visibles dans la case
     rows:[{e:{id,nom,prenom,classe,groupes}, v:{it:[['Séries','4'],['FC moy.','152 bpm','ok']], n:14.5, x:'détail'}}],
     done:msg=>…                                    // facultatif : message de fin
   }) */
(function(){
const SPK='SuiviProfEPS_carnet_v1';
/* Ouverture depuis SuiviProf (« + » → Bilan d'application) : ?sp={"cl":classe,"sid":séance} */
const SPQ=(()=>{try{return JSON.parse(new URLSearchParams(location.search).get('sp')||'null')}catch(e){return null}})();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const frD=d=>String(d||'').split('-').reverse().join('/');
const grpOf=e=>(Array.isArray(e.groupes)?e.groupes:String(e.groupes??'').split('|')).map(x=>String(x).trim()).filter(Boolean);
const inCl=(e,cl)=>e.classe===cl||grpOf(e).includes(cl);
const uid=()=>Math.random().toString(36).slice(2,9);
const read=()=>{try{return JSON.parse(localStorage.getItem(SPK)||'null')}catch(e){return null}};
const CSS=`.sps-ov{position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:99999;padding:14px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
.sps-box{background:#fff;color:#1b2333;border-radius:16px;max-width:520px;width:100%;max-height:92vh;overflow:auto;padding:18px 18px 14px;box-shadow:0 12px 40px rgba(0,0,0,.35)}
.sps-box h3{margin:0 0 6px;font-size:1.15rem;color:#0f4c81}.sps-box p{margin:6px 0;font-size:.9rem;line-height:1.35}
.sps-box label{display:block;font-size:.85rem;font-weight:700;margin:10px 0 0;color:#1b2333;text-transform:none;letter-spacing:0}.sps-box select{display:block;width:100%;margin-top:4px;padding:9px;border-radius:10px;border:1px solid #b9c4d6;font-size:.95rem;background:#fff;color:#1b2333}
.sps-i{border-radius:10px;padding:8px 10px;font-size:.85rem;margin-top:10px}.sps-i.ok{background:#e6f7ee;color:#11613a}.sps-i.ko{background:#fdeceb;color:#8f241b}
.sps-row{display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap}.sps-row button{border:0;border-radius:10px;padding:10px 16px;font-weight:800;font-size:.95rem;cursor:pointer}
.sps-go{background:#1f9d55;color:#fff}.sps-no{background:#e4e8ef;color:#1b2333}.sps-prev{font-size:.8rem;background:#f3f6fb;border-radius:10px;padding:8px 10px;margin-top:8px;color:#334}`;
function modal(html,bind){if(!document.getElementById('sps-css')){const st=document.createElement('style');st.id='sps-css';st.textContent=CSS;document.head.appendChild(st)}
 const ov=document.createElement('div');ov.className='sps-ov';ov.innerHTML=`<div class="sps-box">${html}</div>`;document.body.appendChild(ov);
 ov.addEventListener('click',ev=>{if(ev.target===ov||ev.target.closest('[data-x]'))ov.remove()});bind&&bind(ov);return ov}
/* Correspondance d'un élève de l'appli avec la base Mes Apps EPS (id, sinon nom + prénom + classe) */
const N=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim();
async function match(rows){let B=[];try{B=window.EPS&&EPS.all?await EPS.all():[]}catch(e){}
 const byId=new Map(B.map(e=>[e.id,e]));
 return rows.map(r=>{const e=r.e||{};let b=e.id&&byId.get(e.id);
  if(!b)b=B.find(x=>N(x.nom)===N(e.nom)&&N(x.prenom)===N(e.prenom)&&(!e.classe||N(x.classe)===N(e.classe)||grpOf(x).some(g=>N(g)===N(e.classe))));
  if(!b)b=B.filter(x=>N(x.nom)===N(e.nom)&&N(x.prenom)===N(e.prenom)).length===1?B.find(x=>N(x.nom)===N(e.nom)&&N(x.prenom)===N(e.prenom)):null;
  return b?{e:b,v:r.v}:(e.id&&e.classe?{e,v:r.v}:null)}).filter(Boolean)}
async function open(P){
 const K=read();
 if(!K||!K.classes||!Object.keys(K.classes).length)return modal(`<h3>SuiviProf introuvable</h3><p>Aucun carnet SuiviProf sur cet appareil. Ouvre <b>SuiviProf</b> depuis Mes Apps EPS Prof dans ce navigateur (même adresse), crée la classe et ses séances, puis reviens ici.</p><div class="sps-row"><button class="sps-no" data-x>Fermer</button></div>`);
 const D=await match(P.rows||[]);
 if(!D.length)return modal(`<h3>Rien à envoyer</h3><p>Aucun élève de cette séance n'a été retrouvé dans la base Mes Apps EPS. Importe la classe dans le portail, puis réessaie.</p><div class="sps-row"><button class="sps-no" data-x>Fermer</button></div>`);
 const cls=Object.keys(K.classes).sort((a,b)=>a.localeCompare(b,'fr',{numeric:true}));
 const fit=cl=>D.filter(x=>inCl(x.e,cl)).length;let best=cls[0],bs=-1;cls.forEach(c=>{const v=fit(c);if(v>bs){bs=v;best=c}});if(SPQ&&cls.includes(SPQ.cl))best=SPQ.cl;
 const seances=(K0,cl)=>(K0.classes[cl].cycles||[]).flatMap(c=>(c.seances||[]).filter(x=>!x.annulee).map(x=>({c,x}))).sort((a,b)=>String(a.x.date).localeCompare(String(b.x.date)));
 const exist=(K0,cl)=>{for(const c of K0.classes[cl].cycles||[])for(const x of c.seances||[])for(const col of x.cols||[])if(col.type==='appb'&&col.o&&col.o.app===P.app&&col.o.key===P.key)return{c,x,col};return null};
 const ex1=D[0].v&&D[0].v.it||[];
 modal(`<h3>📤 Envoyer dans SuiviProf</h3><p>Colonne <b>« ${esc(P.nom)} »</b>${P.date?' du '+esc(frD(P.date)):''} : bilan de séance de chaque élève (${esc(ex1.map(x=>x[0]).join(', '))}${typeof D[0].v.n==='number'?', note':''}).</p>
  <label>Classe ou groupe<select id="spcl">${cls.map(c=>`<option ${c===best?'selected':''}>${esc(c)}</option>`).join('')}</select></label>
  <label>Séance<select id="spse"></select></label><div id="spi" class="sps-i"></div>
  <div class="sps-row"><button class="sps-no" data-x>Annuler</button><button class="sps-go" id="spok">Envoyer</button></div>`,ov=>{
  const q=s=>ov.querySelector(s);
  const upd=()=>{const cl=q('#spcl').value,L=seances(K,cl),ex=exist(K,cl),pre=ex?ex.x.id:SPQ&&SPQ.cl===cl&&L.some(o=>o.x.id===SPQ.sid)?SPQ.sid:((L.find(o=>o.x.date===P.date)||L.filter(o=>o.x.date<=P.date).pop()||{}).x||{}).id;
   q('#spse').innerHTML=L.length?L.map(o=>`<option value="${esc(o.x.id)}" ${o.x.id===pre?'selected':''}>${esc(frD(o.x.date))}${o.x.titre?' · '+esc(o.x.titre):''} · ${esc(o.c.nom||'')}</option>`).join(''):'<option value="">Aucune séance dans cette classe</option>';
   const n=fit(cl);q('#spi').className='sps-i '+(n&&L.length?'ok':'ko');
   q('#spi').textContent=(ex?'Cette colonne existe déjà (séance du '+frD(ex.x.date)+') : elle sera mise à jour. ':L.length&&!L.some(o=>o.x.date===P.date)?'Aucune séance le '+frD(P.date)+' dans cette classe : choisis la séance. ':'')+`${n} élève(s) de ${cl} dans ce bilan.`};
  q('#spcl').onchange=upd;upd();
  q('#spok').onclick=()=>{const cl=q('#spcl').value,sid=q('#spse').value;if(!sid)return;
   const K2=read();if(!K2||!K2.classes[cl])return;let c,col;const ex=exist(K2,cl);
   if(ex){c=ex.c;col=ex.col}else{for(const cc of K2.classes[cl].cycles||[]){const x=(cc.seances||[]).find(z=>z.id===sid);if(x){c=cc;c.seq=(c.seq||0)+1;col={id:uid(),code:'c'+c.seq,type:'appb',nom:'',cat:'Observation',o:{}};x.cols=x.cols||[];x.cols.push(col);x.fold=false;break}}}
   if(!col)return;
   col.nom=P.nom;col.o=Object.assign(col.o||{},{app:P.app,appn:P.appn,ic:P.ic||'📲',date:P.date,key:P.key,sur:P.sur||null,show:P.show||3,maj:Date.now()});
   c.vals=c.vals||{};Object.values(c.vals).forEach(r=>{if(r)delete r[col.id]});
   const ids=D.filter(x=>inCl(x.e,cl));ids.forEach(x=>{(c.vals[x.e.id]=c.vals[x.e.id]||{})[col.id]=x.v});
   try{localStorage.setItem(SPK,JSON.stringify(K2));ov.remove();const msg=`✅ Colonne ${ex?'mise à jour':'ajoutée'} dans SuiviProf (${ids.length} élève(s), ${cl}).`;
    if(P.done)P.done(msg,true);if(SPQ)modal(`<h3>Envoyé</h3><p>${esc(msg)}</p><p>Retourne dans l'onglet SuiviProf : la colonne y est déjà.</p><div class="sps-row"><button class="sps-no" data-x>Rester ici</button><button class="sps-go" id="spcl2">Fermer cet onglet</button></div>`,o=>o.querySelector('#spcl2').onclick=()=>{window.close();setTimeout(()=>o.remove(),300)});else if(!P.done)modal(`<h3>Envoyé</h3><p>${esc(msg)}</p><div class="sps-row"><a class="sps-go" style="text-decoration:none;border-radius:10px;padding:10px 16px;font-weight:800" href="https://vinztoc.github.io/SuiviProf_EPS/" target="_blank" rel="noopener">Ouvrir SuiviProf</a><button class="sps-no" data-x>Fermer</button></div>`)}
   catch(e){q('#spi').className='sps-i ko';q('#spi').textContent='❌ Écriture impossible dans SuiviProf.'}}})}
/* Petit sélecteur de séance enregistrée (liste datée) puis envoi */
function pick(P){/* P = {titre, list:[{lab, sub, go:()=>…}]} */
 if(!P.list.length)return modal(`<h3>${esc(P.titre||'Envoyer vers SuiviProf')}</h3><p>Aucune séance enregistrée pour l'instant.</p><div class="sps-row"><button class="sps-no" data-x>Fermer</button></div>`);
 modal(`<h3>${esc(P.titre||'📤 Envoyer vers SuiviProf')}</h3><p>Choisis la séance à envoyer :</p><label>Séance<select id="spl">${P.list.map((x,i)=>`<option value="${i}">${esc(x.lab)}</option>`).join('')}</select></label><div class="sps-prev" id="spv"></div>
  <div class="sps-row"><button class="sps-no" data-x>Annuler</button><button class="sps-go" id="spn">Continuer</button></div>`,ov=>{
  const s=ov.querySelector('#spl'),pv=()=>{ov.querySelector('#spv').textContent=P.list[+s.value].sub||''};s.onchange=pv;pv();
  ov.querySelector('#spn').onclick=()=>{const x=P.list[+s.value];ov.remove();x.go()}})}
/* Lance l'envoi automatiquement quand l'appli a été ouverte depuis SuiviProf */
function auto(fn,ms){if(!SPQ)return;const go=()=>setTimeout(()=>{try{fn()}catch(e){console.error(e)}},ms||900);document.readyState==='complete'?go():addEventListener('load',go)}
window.SPSend={open,pick,frD,auto,fromSP:!!SPQ};
})();
