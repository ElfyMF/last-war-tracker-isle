// Version 6 schedule viewer add-on for the existing Last War Tracker index.html.
// Load with <script type="module" src="./schedule-widget.js"></script> before </body>.
import {initializeApp,getApps,getApp} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js';
import {getFirestore,collection,onSnapshot,doc,getDoc} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
import {getAuth,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
const config={apiKey:'AIzaSyAQ7UDy28ov8fvMKa7pNoyBWS9pDROMwZA',authDomain:'last-war-event-tracker.firebaseapp.com',projectId:'last-war-event-tracker',appId:'1:1040567737522:web:6cd0d823c8aa21cf6cfdab'};
const app=getApps().find(a=>a.options.projectId===config.projectId)||initializeApp(config,'scheduleViewer');
const db=getFirestore(app),auth=getAuth(app);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const add=(s,n)=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const $=id=>document.getElementById(id);
let schedules=[],players=[],isManager=false,active=false,authSeq=0;
const nav=document.querySelector('nav.nav');
if(!nav)throw Error('Last War main navigation not found');
const button=document.createElement('button');button.type='button';button.dataset.tab='publishedschedule';button.textContent='Train schedule';nav.append(button);
const panel=document.createElement('section');panel.id='publishedschedulePanel';panel.hidden=true;
panel.innerHTML=`<div class="card"><div class="toolbar"><h2>🚂 Published Conductor Schedule</h2><label class="label">From <input id="publishedFrom" type="date"></label><label class="label">Through <input id="publishedTo" type="date"></label></div><p class="hint">Public view of approved conductor assignments. VIPs are assigned in-game. Locked entries show 🔒. Updates appear automatically.</p><div id="publishedScheduleList" aria-live="polite"></div><div id="publishedScheduleError" class="message" role="status"></div><a id="schedulerManagerLink" href="./scheduler.html" hidden style="display:inline-block;background:#f5be52;color:#192234;padding:12px;border-radius:9px;text-decoration:none;font-weight:800">🚂 Open Conductor Scheduler (Managers)</a></div>`;
nav.insertAdjacentElement('afterend',panel);
$('publishedFrom').value=today();$('publishedTo').value=add(today(),13);
function name(id){return players.find(p=>p.id===id)?.name||'Unknown player'}
function render(){const a=$('publishedFrom').value,b=$('publishedTo').value;if(!a||!b||a>b){$('publishedScheduleList').textContent='Choose a valid date range.';return}const byKey=new Map(schedules.filter(s=>s.date>=a&&s.date<=b).map(s=>[s.date+'_'+s.number,s]));const dates=[...new Set(schedules.filter(s=>s.date>=a&&s.date<=b).map(s=>s.date))].sort();$('publishedScheduleList').innerHTML=dates.length?dates.map(d=>{const train=n=>{const r=byKey.get(d+'_'+n);return r?`${esc(r.playerId?name(r.playerId):'Unassigned')} ${r.locked?'🔒':''}`:'Not published'};return `<div class="line"><strong>${esc(d)}</strong><div class="grid2" style="margin-top:8px"><div class="train-card"><strong>Train 1</strong><div>${train(1)}</div></div><div class="train-card"><strong>Train 2</strong><div>${train(2)}</div></div></div></div>`}).join(''):'<p class="hint">No published conductor assignments in this date range.</p>'}
$('publishedFrom').addEventListener('change',render);$('publishedTo').addEventListener('change',render);
// Existing app handles its own tabs. Intercept our tab, hide existing panels,
// and restore the original Events tab when another existing tab is selected.
nav.addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;const ours=b.dataset.tab==='publishedschedule';active=ours;panel.hidden=!ours;if(ours){for(const n of ['events','roster','history','trains','trainhistory','trainstats']){const p=$(n+'Panel');if(p)p.hidden=true}nav.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===button));render()}else{panel.hidden=true}});
for(const [coll,cb] of [['trainSchedules',s=>{schedules=s.docs.map(d=>({id:d.id,...d.data()}));render()}],['players',s=>{players=s.docs.map(d=>({id:d.id,...d.data()}));render()}]])onSnapshot(collection(db,coll),cb,err=>{$('publishedScheduleError').textContent=coll+': '+err.message});
onAuthStateChanged(auth,async u=>{const seq=++authSeq;isManager=false;$('schedulerManagerLink').hidden=true;if(!u)return;try{const d=await getDoc(doc(db,'managers',u.uid));if(seq!==authSeq)return;isManager=d.exists()&&d.data().active===true;$('schedulerManagerLink').hidden=!isManager}catch(err){$('publishedScheduleError').textContent='Manager link check: '+err.message}});
