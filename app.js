import './pdf-support.js';
import * as pdfjs from './vendor/pdf.mjs';
pdfjs.GlobalWorkerOptions.workerSrc = new URL('./paper-worker.mjs', import.meta.url).href;
const app = document.querySelector('#app');
const modal = document.querySelector('#modal');
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const themeKey = 'gate-practice-theme';
const root = document.documentElement;
let theme = 'light';
try {
  if (localStorage.getItem(themeKey) === 'dark') theme = 'dark';
} catch {}
root.dataset.theme = theme;

function themeButton() {
  return `<button type="button" class="theme-toggle" data-theme-toggle aria-pressed="${theme === 'dark'}">Dark mode</button>`;
}
app.addEventListener('click', event => {
  const button = event.target.closest('[data-theme-toggle]');
  if (!button) return;
  theme = theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = theme;
  button.setAttribute('aria-pressed', String(theme === 'dark'));
  try { localStorage.setItem(themeKey, theme); } catch {}
});

const storeKey = 'gate-practice-history-v1';
let history = [];
try { history = JSON.parse(localStorage.getItem(storeKey) || '[]'); } catch {}
let session, timer, viewToken = 0, page = 'Practice';
let uploadState, bankPromise;
const documents = new Map();
const asset = path => new URL(path, import.meta.url).href;
const pdfOptions = {
  cMapUrl: asset('vendor/cmaps/'), cMapPacked:true,
  standardFontDataUrl: asset('vendor/standard_fonts/'), wasmUrl: asset('vendor/wasm/'),
  isEvalSupported:false,
};
function pdfDocument(source) {
  if (typeof source !== 'string') return pdfjs.getDocument({...pdfOptions,data:source}).promise;
  if (!documents.has(source)) {
    const pending = pdfjs.getDocument({...pdfOptions,url:asset(source)}).promise;
    documents.set(source,pending);
    pending.catch(() => documents.delete(source));
  }
  return documents.get(source);
}
function loadBank() {
  bankPromise ??= fetch(asset('bank.json')).then(r => {
    if (!r.ok) throw Error('Could not load the question bank.');
    return r.json();
  }).catch(err => { bankPromise = undefined; throw err; });
  return bankPromise;
}
const official = 'https://gate2027.iitm.ac.in';
const archive = 'https://gate2026.iitg.ac.in/QPs-answer-keys.html';
const external = 'target="_blank" rel="noopener"';
// Question numbers are from the three 2026 master papers, in CS1, CS2 and DA order.
const subjectGroups = {
  CS: [
    ['Engineering Mathematics', [11,12,13,20,32,46,55,57,58], [11,14,26,27,31,36,62,63,64]],
    ['Programming and Data Structures', [23,24,27,33,34,39,40,61,62], [12,17,19,30,49,50,60,61]],
    ['Algorithms', [17,41,47,49,50], [24,25,32,37,38,39]],
    ['Digital Logic', [21,22,36,37,48], [16,28,34,40,59]],
    ['Computer Organization and Architecture', [14,15,16,38,59,60], [18,44,52,56,57]],
    ['Theory of Computation', [25,26,51,52], [13,29,47,48]],
    ['Compiler Design', [28,42,53], [35,41,45]],
    ['Operating Systems', [29,35,54,63,64], [23,51,53,54,55]],
    ['Databases', [30,31,43,65], [15,20,42,46]],
    ['Computer Networks', [18,19,44,45,56], [21,22,33,43,58,65]],
  ],
  DA: [
    ['Probability and Statistics', [19,20,28,33,34,44,45,53,54,57,62,63,64]],
    ['Linear Algebra', [21,22,46,52,65]],
    ['Calculus and Optimization', [27,35]],
    ['Programming, Data Structures and Algorithms', [15,16,25,31,39,40,49,50,58]],
    ['Databases and Data Warehousing', [17,18,26,32,41,42,43,51,59,60,61]],
    ['Machine Learning', [11,12,23,29,36,37,47,55,56]],
    ['Artificial Intelligence', [13,14,24,30,38,48]],
  ],
};
const aptitude = 'General Aptitude';
function subjectPool(bank, code, index) {
  const papers = bank.filter(q => q.year === 2026 && q.code === code);
  if (index === -1) return papers.filter(q => q.sec === 'GA');
  const [, ...sets] = subjectGroups[code][index];
  return papers.filter(q => {
    const set = q.paper.endsWith('cs2') ? 1 : 0;
    return sets[set].includes(q.n);
  });
}
function subjectPractice() {
  shell(`<section class="hero"><div><div class="eyebrow">GATE 2027 preparation</div>
    <h1>Subject-wise practice</h1><p>Pick a subject and practise with questions from the 2026 GATE papers and their official answer keys.</p></div></section>
    <h2 class="sectionhead">Build a subject test</h2><div class="cards practice-cards">
    <article class="card random-card"><div class="fields">
      <label>Paper<select id="subjectBranch"><option value="CS">Computer Science (CS)</option><option value="DA">Data Science & AI (DA)</option></select></label>
      <label>Subject<select id="subjectPick"></select></label>
      <label>Questions<select id="subjectLength"></select></label>
    </div><button class="btn primary wide" id="subjectStart" disabled>Start subject test</button>
    <p id="subjectInfo" class="notice" role="status"></p></article></div>`);
  const branch = $('#subjectBranch'), subject = $('#subjectPick'), length = $('#subjectLength');
  const start = $('#subjectStart'), info = $('#subjectInfo');
  let pool = [];
  async function refresh() {
    const code = branch.value;
    const index = Number(subject.value);
    start.disabled = true;
    info.textContent = 'Loading questions…';
    try {
      const bank = await loadBank();
      if (!start.isConnected || code !== branch.value || index !== Number(subject.value)) return;
      pool = subjectPool(bank, code, index);
      const options = [...new Set([5, 10, pool.length].filter(count => count > 0 && count <= pool.length))];
      length.replaceChildren(...options.map(count => new Option(
        `${count} questions · ${count * 3} min${count === pool.length ? ' (all)' : ''}`, count
      )));
      start.disabled = !pool.length;
      info.textContent = pool.length ? `${pool.length} questions available from GATE 2026.` : 'No questions available for this subject.';
    } catch {
      if (start.isConnected) info.textContent = 'Could not load questions. Select a subject to retry.';
    }
  }
  function refreshSubjects() {
    subject.replaceChildren(new Option(aptitude, -1),
      ...subjectGroups[branch.value].map(([label], index) => new Option(label, index)));
    refresh();
  }
  branch.onchange = refreshSubjects;
  subject.onchange = refresh;
  start.onclick = () => {
    const count = Number(length.value);
    const questions = shuffle(pool).slice(0, count);
    begin(`GATE ${branch.value} · ${subject.selectedOptions[0].text}`, questions, count * 3);
  };
  refreshSubjects();
}
import {createPaper} from './defence.js';
const exams=['GATE','CDS','AFCAT'];
let exam=location.hash.slice(1).toUpperCase();
if(!exams.includes(exam))exam='GATE';
let ota=false, selectedPaper=0;
const cdsPapers='https://cms.upsc.gov.in/active-examinations/combined-defence-services-examination-ii-2026/';
const afPapers='https://www.careerairforce.gov.in/afcat-model-questions';
function defence(){
  const cds=exam==='CDS', drill=page==='Subjects';
  const subjects=cds?['English','General Knowledge','Elementary Mathematics']:['Verbal Ability in English','General Awareness','Numerical Ability','Reasoning & Military Aptitude'];
  const available=cds&&ota?subjects.slice(0,2):subjects;
  const options=available.map((name,i)=>`<option value="${i}">${name}</option>`).join('');
  const source=cds?cdsPapers:afPapers;
  const paperName=cds?'CDS II 2026 papers':'IAF model papers & keys';
  shell(`<section class="hero" style="background:linear-gradient(115deg,${cds?'#103932,#08745c':'#13285e,#1768a6'})">
    <div><div class="eyebrow">2027 preparation · ${cds?'Combined Defence Services':'Air Force Common Admission Test'}</div>
    <h1>${exam} ${drill?'subjects':'practice'}</h1>
    <p>${cds?'Take each written paper separately. OTA requires English and General Knowledge. IMA, INA and AFA also require Elementary Mathematics.':'Take a mixed mock across English, general awareness, numerical ability and reasoning & military aptitude.'}</p></div>
    <svg viewBox="0 0 200 140" class="crest" aria-hidden="true" width="180" fill="#dcf387">${cds?'<path d="M100 6 159 28V67Q157 103 100 134Q43 103 41 67V28Z" fill="none" stroke="currentColor" stroke-width="5"/><path d="m100 28 9 19 21 3-15 15 4 21-19-10-19 10 4-21-15-15 21-3zM63 81l37 20 37-20v10l-37 21-37-21z"/>':'<path d="M100 6Q109 12 109 52L190 93V104L108 76 106 111 134 128V134L100 127 66 134V128L94 111 92 76 10 104V93L91 52Q91 12 100 6"/>'}</svg>
    </section>
    <div class="format-strip"><div><b>${cds?'100 / 120':'100'}</b><span>questions per paper</span></div><div><b>120</b><span>minutes</span></div><div><b>${cds?100:300}</b><span>marks per paper</span></div><div><b>${cds?'−⅓':' +3 / −1'}</b><span>${cds?'of item marks if wrong':'correct / wrong'}</span></div></div>
    ${cds?`<label class="field">Academy<select id="academy"><option>IMA / INA / AFA</option><option ${ota?'selected':''}>OTA</option></select></label>`:''}
    <h2 class="sectionhead">${drill?'Choose a subject':'Choose your practice mode'}</h2>
    <div class="cards practice-cards">
    <article class="card"><h3>${drill?'Subject drill':'Timed mock'}</h3>
    <p>Original practice questions with worked answers. ${cds?'This online version simulates a pen-and-paper test.':drill?'Practise one section at a time.':'This practice mix uses 25 questions per subject. Scores are raw.'}</p>
    ${cds||drill?`<label class="field">${drill?'Subject':'Paper'}<select id="subject">${options}</select></label>`:''}
    <label class="field">Test length<select id="length"><option value="0">Full paper</option><option value="10">10 questions</option><option value="20">20 questions</option><option value="40">40 questions</option></select></label>
    <p id="summary"></p><button class="btn primary" id="start">Start ${exam} ${drill?'drill':'mock'}</button></article>
    <article class="card"><h3>Use an official paper</h3>
    <p><a href="${source}" ${external}>${paperName} ↗</a>${cds?'':` · ${['I','II'].map(set=>`<a href="https://careerairforce.gov.in/sites/default/files/Selection%20Process/AFCAT%20Model%20Question%20Paper-${set}.pdf" ${external}>PDF ${set}</a>`).join(' · ')}`} · Download a paper and open it here. Browse pages in order and use the answer palette. Files stay on this device.</p>
    ${cds?`<label class="field">PDF paper<select id="kind">${options}</select></label>`:''}
    <label class="field">Question paper<input type="file" id="file" accept="application/pdf,.pdf"></label>
    <label class="field">Answer key (optional)<input id="letters" placeholder="A B D C …" autocomplete="off"></label>
    <p id="hint"></p><div role="alert" class="error" id="issue"></div>
    <button class="btn primary" id="pdfStart">Start PDF test</button></article></div>`);
  if(cds)$('#academy').onchange=e=>{
    ota=!!e.target.selectedIndex;
    if(ota&&selectedPaper===2)selectedPaper=0;
    dashboard(page);
  };
  const size=i=>cds&&i<2?120:100;
  const marks=i=>cds?100/size(i):3;
  const info=(i,n)=>({type:'MCQ',clips:[],marks:marks(i),n,paper:exam,sec:subjects[i]||exam});
  const index=()=>Number($('#subject')?.value??-1);
  const count=()=>+$('#length').value||size(index());
  const duration=()=>Math.ceil(120*count()/size(index()));
  function update(){
    $('#summary').textContent=count()+' questions · '+duration()+' min · '+Number((count()*marks(index())).toFixed(2))+' marks';
  }
  if(drill)$('#length').firstElementChild.remove();
  if(cds)$('#subject').selectedIndex=$('#kind').selectedIndex=selectedPaper;
  if($('#subject'))$('#subject').onchange=()=>{if(cds)selectedPaper=index();update()};
  $('#length').onchange=update;
  update();
  $('#start').onclick=()=>{
    const i=index(), n=count();
    const rows=i>=0?createPaper(i,n,shuffle).map(q=>({...q,i})):
      shuffle(subjects.flatMap((_,j)=>createPaper(j,Math.ceil(n/4),shuffle).map(q=>({...q,i:j})))).slice(0,n);
    begin(exam+' · '+(subjects[i]||'Mixed mock'),rows.map((q,k)=>({...info(q.i,k+1),...q})),duration());
  };
  const pdfIndex=()=>Number($('#kind')?.value??-1);
  const hint=()=>$('#hint').textContent='Enter '+size(pdfIndex())+' letters A–D for the matching set, or leave blank for unscored practice. No worked steps for PDFs.';
  if(cds)$('#kind').onchange=hint;
  hint();
  const start=$('#pdfStart');
  start.onclick=async()=>{
    const file=$('#file').files[0], i=pdfIndex(), n=size(i), issue=$('#issue');
    const key=$('#letters').value.toUpperCase().replace(/[\s,]+/g,'');
    if(!file)return issue.textContent='Choose a PDF first.';
    if(key&&(key.length!==n||/[^A-D]/.test(key)))return issue.textContent='Expected '+n+' letters A–D in question order.';
    start.disabled=true;
    issue.textContent='Opening PDF…';
    try{
      const doc=await pdfDocument(new Uint8Array(await file.arrayBuffer()));
      if(!start.isConnected)return doc.destroy();
      begin(exam+' · '+(subjects[i]||'Paper')+' · PDF',Array.from({length:n},(_,k)=>({...info(i,k+1),key:key[k]})),120,doc);
    }catch{issue.textContent='Could not open this paper. Try an unlocked PDF.';start.disabled=false;}
  };
}

function shell(body) {
  const gate=exam==='GATE';
  document.title=exam+' Practice Desk | 2027 Prep';
  app.innerHTML = `<header class="site-header"><div class="header-inner">
    <button class="brand" data-page="Practice"><span class="logo" aria-hidden="true">${exam[0]}</span><span>${exam} Practice Desk</span></button>
    <nav aria-label="Main navigation">
      <button class="navbtn ${page==='Practice'?'current':''}" data-page="Practice">Practice</button>
      <button class="navbtn ${page==='Subjects'?'current':''}" data-page="Subjects">Subject practice</button>
      <button class="navbtn ${page==='Attempt history'?'current':''}" data-page="Attempt history">Attempt history</button>
      <a class="navbtn" href="${gate?official+"/exam_papers_and_syllabus":exam==="CDS"?cdsPapers:"https://www.careerairforce.gov.in/afcat-syllabus"}" ${external}>${exam==="CDS"?"UPSC papers":"2027 syllabus"}</a>
    </nav>${themeButton()}</div></header>
    <main class="content"><div class="switch" role="group" aria-label="Choose exam">${exams.map(e=>`<button class="btn" data-exam="${e}" aria-pressed="${exam===e}">${e}</button>`).join('')}</div>${body}</main>
    <footer class="site-footer">${gate?`<span>Independent GATE practice tool</span><a href="${official}/question_paper_pattern" ${external}>2027 exam pattern</a><a href="${archive}" ${external}>Official 2026 papers and keys</a>`:`<span>Independent ${exam} practice · Unanswered questions score zero</span><a href="${exam==='CDS'?cdsPapers:afPapers}" ${external}>Official papers</a>`}</footer>`;
  app.querySelectorAll('[data-exam]').forEach(el=>el.onclick=()=>{
    exam=el.dataset.exam;
    window.history.replaceState(null,'','#'+exam);
    dashboard();
  });
  app.querySelectorAll('[data-page]').forEach(el => el.onclick = () => dashboard(el.dataset.page));
}
function dashboard(next = 'Practice') {
  page = next;
  session = undefined;
  uploadState = undefined;
  viewToken++;
  if(exam!=='GATE' && page!=='Attempt history')return defence();
  if (page === 'Subjects') return subjectPractice();
  if (page !== 'Practice') {
    shell(`<h1 style="margin-bottom:18px">Attempt history</h1><div class="history">${history.filter(item=>(item.exam||'GATE')===exam).length ? history.filter(item=>(item.exam||'GATE')===exam).map(item => `<article class="card"><div><strong>${esc(item.title)}</strong><p>${new Date(item.at).toLocaleString('en-IN')} · ${item.answered}/${item.count} answered</p></div><strong>${item.max ? `${item.score} / ${item.max}` : 'Responses saved'}</strong></article>`).join('') : '<article class="card"><p>Your submitted mocks will appear here.</p></article>'}</div>`);
    return;
  }
  shell(`<section class="hero prep-hero">
   <div class="hero-intro"><div class="eyebrow">GATE 2027 preparation</div><h1>Make exam day<br> feel familiar.</h1>
   <p>Practise with authentic GATE questions or bring your own paper into a timed mock.</p></div>
   <div class="hero-schedule"><span>Official exam dates</span><strong>February <br>2027</strong>
    <div class="date-grid" aria-label="February exam dates">${[6,7,13,14,20,21].map(day=>`<span>${day}</span>`).join('')}</div>
    <a href="${official}/important_dates" ${external}>View IIT Madras schedule</a>
   </div></section>
   <div class="format-strip"><div><b>65</b><span>questions</span></div><div><b>180</b><span>minutes</span></div><div><b>100</b><span>marks</span></div><div><b>MCQ · MSQ · NAT</b><span>question types</span></div></div>
   <h2 class="sectionhead">Choose your practice mode</h2>
   <div class="cards practice-cards">
   <article class="card random-card"><span class="icon" aria-hidden="true">⤨</span><h3>Random PYQ mock</h3>
    <p>Build a scored mock from official Computer Science or Data Science & AI papers, including the 2026 sets.</p>
    <label class="field">Paper<select id="branch"><option value="CS">Computer Science (CS)</option><option value="DA">Data Science & AI (DA)</option></select></label>
    <div class="fields"><label>Question source<select id="year"><option value="all">All available years</option><option value="2026">Latest papers · 2026</option></select></label>
    <label>Test length<select id="length"><option value="15">15 questions · 40 min</option><option value="30">30 questions · 85 min</option><option value="65">65 questions · 180 min</option></select></label></div>
    <button class="btn primary wide" id="random">Start random mock</button>
    <div class="card-links"><span id="coverage"></span><a id="paperSyllabus" ${external}>2027 syllabus</a></div><p class="notice error" id="randomMessage" role="status"></p>
   </article>
   <article class="card upload-card"><span class="icon" aria-hidden="true">▤</span><h3>Upload a question paper</h3>
    <p>Keep the original question order, equations and diagrams. Your files stay in your browser.</p>
    <label class="field">Question paper PDF<input type="file" id="file" accept="application/pdf,.pdf"></label>
    <div class="fields"><label>Time (minutes)<input id="minutes" type="number" min="1" max="360" value="180" required></label><label>Question count (if needed)<input id="count" type="number" min="1" max="100" placeholder="Auto-detect"></label></div>
    <details><summary>Optional answer key PDF</summary><label class="field"><span class="sr">Answer key PDF</span><input type="file" id="keyFile" accept="application/pdf,.pdf"></label><p class="source">Check the detected coverage before starting.</p></details>
    <button class="btn wide" id="upload">Prepare PDF mock</button><p class="notice" id="uploadMessage" role="status"></p>
   </article></div>`);
  const coverage = () => {
    const code = $('#branch').value;
    const latest = $('#year').value === '2026';
    const label = latest ? (code === 'CS' ? '2026 · 2 sets' : '2026 · 1 paper') :
      (code === 'CS' ? '2023–2026 · 7 sets' : '2024–2026 · 3 papers');
    $('#coverage').textContent = label;
    $('#paperSyllabus').href = `${official}/static/doc/GATE2027_Syllabus/${code}_GATE2027_Syllabus.pdf`;
  };
  $('#branch').onchange = $('#year').onchange = coverage;
  coverage();
  $('#random').onclick = startRandom;
  $('#upload').onclick = prepareUpload;
  $('#keyFile').onchange = $('#file').onchange = $('#count').oninput = () => {
    uploadState = undefined;
    $('#upload').textContent = 'Prepare PDF mock';
    $('#uploadMessage').textContent = '';
  };
}
function shuffle(items) {
  const list = [...items];
  for (let i = list.length-1; i>0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [list[i],list[j]] = [list[j],list[i]];
  }
  return list;
}
async function startRandom(event) {
  const btn = event.currentTarget;
  const code = $('#branch').value;
  const size = +$('#length').value;
  const year = $('#year').value;
  btn.disabled = true;
  $('#randomMessage').textContent = '';
  try {
    const bank = (await loadBank()).filter(q => q.code === code && (year === 'all' || q.year === Number(year)));
    if (!btn.isConnected) return;
    const counts = {15:[1,1,6,7],30:[2,3,11,14],65:[5,5,25,30]}[size];
    const questions = [['GA',1],['GA',2],[code,1],[code,2]].flatMap(([sec,marks],i) => {
      // Some papers repeat General Aptitude questions. Use at most one source per slot.
      const pool = shuffle(bank.filter(q => q.sec===sec && q.marks===marks));
      const used = new Set();
      return pool.filter(q => sec !== 'GA' || (!used.has(q.n) && used.add(q.n))).slice(0,counts[i]);
    });
    if (questions.length !== size) throw Error('There are too few questions for this test length.');
    begin(`GATE ${code} · ${year === 'all' ? 'Random PYQ mock' : year + ' PYQ mock'}`, questions, {15:40,30:85,65:180}[size]);
  } catch (err) {
    if (btn.isConnected) $('#randomMessage').textContent = err.message;
  } finally { btn.disabled = false; }
}
async function scan(doc) {
  const pages = [];
  for (let i=1;i<=doc.numPages;i++) {
    const pdfPage = await doc.getPage(i);
    const v = pdfPage.getViewport({scale:1});
    const rows = [];
    const items = (await pdfPage.getTextContent()).items.filter(item => item.str?.trim());
    for (const item of items) {
      const [x,y] = v.convertToViewportPoint(item.transform[4],item.transform[5]);
      if (v.rotation) continue;
      let row = rows.find(row => Math.abs(row.y-y)<3);
      if (!row) { row = {y,parts:[]}; rows.push(row); }
      row.parts.push({x,text:item.str.trim()});
    }
    pages.push({h:v.height,w:v.width,rows:rows.sort((a,b)=>a.y-b.y).map(row => {
      const parts = row.parts.sort((a,b)=>a.x-b.x);
      return {y:row.y,x:parts[0].x,text:parts.map(p=>p.text).join(' ')};
    })});
  }
  return pages;
}
function detectQuestions(pages) {
  const hits = [];
  pages.forEach((p,i) => p.rows.forEach(row => {
    const match = row.text.match(/^Q\s*\.?\s*(\d{1,3})\b(?!\s*[-–—]\s*Q)/i) ??
      (row.x < p.w*.2 ? row.text.match(/^(\d{1,3})[.)]\s+\S/) : null);
    if (match && row.x<p.w*.26) hits.push({...row,page:i,n:+match[1]});
  }));
  const anchors = [];
  for (const hit of hits) {
    if (hit.n===anchors.length+1) anchors.push(hit);
  }
  return anchors.map((h,i) => {
    const next = anchors[i+1];
    const clips = [];
    for(let j=h.page;j<=Math.min(next?.page ?? pages.length-1,pages.length-1);j++){
      const p=pages[j];
      const start=j===h.page ? h.y-22 : 0;
      const end=j===next?.page ? next.y-23 : p.h;
      if(end-start>25) clips.push([j+1,Math.max(0,start),end,0,p.w]);
    }
    return {n:h.n,clips,type:'',sec:h.n<=10?'GA':'',start:h.page+1};
  });
}
function keyRows(pages) {
  const entries = new Map();
  for (const p of pages) for(const {text} of p.rows) {
    const m = text.match(/^(\d+)\s+(?:\d+|S\d+|FN|AN)\s+(MCQ|MSQ|NAT)\s+(\S+)\s+(.+?)\s+([12])$/i);
    if(m && (m[4] === 'MTA' || validKey(m[2].toUpperCase(),m[4]))) entries.set(+m[1],{type:m[2].toUpperCase(),sec:m[3],key:m[4],marks:+m[5]});
  }
  return entries;
}
async function prepareUpload(event) {
  const btn=event.currentTarget, message=$('#uploadMessage');
  const duration=$('#minutes');
  if (!duration.reportValidity()) return;
  if (uploadState) {
    begin(uploadState.title,uploadState.questions,+duration.value,uploadState.doc);
    return;
  }
  const file=$('#file').files[0];
  const keyFile=$('#keyFile').files[0];
  const count=$('#count');
  if(!count.reportValidity()) return;
  if(!file){message.textContent='Choose a question paper PDF first.';return;}
  const manual=+count.value;
  btn.disabled=true;
  const fields=['#file','#keyFile','#count'].map($);
  fields.forEach(field=>field.disabled=true);
  message.textContent='Reading the paper in your browser…';
  try {
    const doc=await pdfDocument(new Uint8Array(await file.arrayBuffer()));
    const detected=detectQuestions(await scan(doc));
    const total=manual || detected.length || 65;
    let keys=new Map();
    let keyError=false;
    if(keyFile){
      try {
        const keyDoc=await pdfDocument(new Uint8Array(await keyFile.arrayBuffer()));
        try {keys=keyRows(await scan(keyDoc));} finally {await keyDoc.destroy();}
      } catch {keyError=true;}
    }
    if(!btn.isConnected){await doc.destroy();return;}
    const mapped=detected.length>=2 && (!manual || detected.length===manual)
      && (!keys.size || Math.max(...keys.keys())===detected.length);
    const actualTotal=manual || (mapped ? total : (keys.size ? Math.max(...keys.keys()) : 65));
    const questions=Array.from({length:actualTotal},(_,i)=>{
      const q=mapped ? detected[i] : {n:i+1,type:'',sec:'',clips:[]};
      return {...q,...keys.get(i+1)};
    });
    uploadState={title:file.name.replace(/\.pdf$/i,''),questions,doc};
    const graded=questions.filter(q=>q.key).length;
    message.textContent=`${doc.numPages} pages · ${actualTotal} questions. ${mapped ? 'Question-by-question view.' : 'Full-paper view with manual page navigation. Set the question count above if needed.'} ${graded ? `Answer key matched ${graded}/${actualTotal} question numbers. Confirm the key belongs to this paper.` : keyError ? 'The key PDF could not be read. Responses will be shown without a score.' : 'No readable key entries. Responses will be shown without a score.'}`;
    btn.textContent='Start PDF mock';
  } catch {
    message.textContent='This PDF could not be opened. Choose a readable, unlocked PDF.';
  } finally {btn.disabled=false;fields.forEach(field=>field.disabled=false);}
}
function begin(title,questions,minutes,doc) {
  session={title,questions,deadline:Date.now()+minutes*60000,index:0,doc,pdfPage:1,answers:[],types:[],marked:new Set(),seen:new Set(),draft:''};
  renderExam();
  clearInterval(timer);
  timer=setInterval(tick,250);
  tick();
}
function tick() {
  if(!session || session.finished) return;
  const seconds=Math.max(0, Math.ceil((session.deadline-Date.now())/1000));
  const clock=$('#clock');
  if(clock) {
    clock.textContent=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(x=>String(x).padStart(2,'0')).join(':');
    clock.classList.toggle('low',seconds<=300);
  }
  if(!seconds) finish(true);
}
const statusNames={answered:'Answered',unanswered:'Not answered',review:'For review',both:'Answered & for review',untouched:'Not visited'};
function stateFor(s,i) {
  if(s.marked.has(i))return s.answers[i] ? 'both' : 'review';
  if(s.answers[i])return 'answered';
  return s.seen.has(i) ? 'unanswered' : 'untouched';
}
function palette(s) {
  $('#palette').innerHTML=s.questions.map((_,i)=>`<button class="num ${stateFor(s,i)} ${i===s.index?'active':''}" data-index="${i}" aria-label="Question ${i+1}, ${statusNames[stateFor(s,i)]}" ${i===s.index?'aria-current="true"':''}>${i+1}</button>`).join('');
  $('#palette').querySelectorAll('button').forEach(el=>el.onclick=()=>go(+el.dataset.index));
}
function go(index) {
  session.index=index;
  renderExam();
}
const typeLabels={MCQ:'Single choice',MSQ:'Multiple select',NAT:'Numerical answer'};
function renderExam() {
  const s=session,q=s.questions[s.index];
  s.seen.add(s.index);
  s.draft=s.answers[s.index]?.value || '';
  const type=q.type || s.types[s.index] || 'MCQ';
  const full=!q.clips.length && !!s.doc;
  app.innerHTML=`<main class="exam"><header class="top"><strong>${esc(s.title)}</strong><div class="row">${themeButton()}<button class="btn" id="calculator" ${exam==='GATE'?'':'hidden'}>Calculator</button><span class="clock" id="clock" aria-label="Time remaining"></span><button class="btn primary" id="submit">Submit test</button></div></header>
   <div class="examGrid"><article class="card question"><div class="qbar"><strong>Question ${s.index+1} of ${s.questions.length}</strong><div class="row"><span class="pill">${esc(q.sec || 'Paper')}${q.marks ? ' · '+Number(q.marks.toFixed(3))+(q.marks===1?' mark':' marks') : ''}</span>${q.type? `<span class="pill">${typeLabels[type]}</span>` : `<label class="sr" for="type">Response type</label><select id="type" style="width:auto">${Object.entries(typeLabels).map(([k,v])=>`<option value="${k}" ${type===k?'selected':''}>${v}</option>`).join('')}</select>`}</div></div>
   ${full?`<div class="qbar"><label for="pageNumber">Paper page</label><input id="pageNumber" type="number" min="1" max="${s.doc.numPages}" value="${s.pdfPage}" style="width:75px"><span>of ${s.doc.numPages}</span><button class="btn" id="prevPage">Previous page</button><button class="btn" id="nextPage">Next page</button></div>`:''}
   <div id="paper" class="paper" aria-label="Original question"><p>Loading question…</p></div><div id="answers" class="answers"></div>
   <div class="actions"><button class="btn" id="prev" ${s.index===0?'disabled':''}>Previous</button><button class="btn" id="clear">Clear response</button><button class="btn" id="mark">${s.marked.has(s.index)?'Remove review mark':'Mark for review & next'}</button><button class="btn primary" id="save">${s.index===s.questions.length-1?'Save response':'Save & next'}</button></div></article>
   <aside class="card"><h2 style="font-size:18px">Question palette</h2><div class="palette" id="palette"></div><div class="legend">${Object.entries(statusNames).map(([k,v])=>`<span><i class="num ${k}"></i>${v}</span>`).join('')}</div>${q.src?`<p class="source"><a href="${q.src}" target="_blank" rel="noopener">Source paper</a> · ${q.year} · ${esc(q.paper.includes('cs')?q.paper.split('-')[1].toUpperCase():q.code)} · Q${q.n}</p>`:''}</aside></div></main>`;
  function renderPaper(){
    const paper=$('#paper');
    if(q.prompt){
      paper.textContent=q.prompt;
      paper.style.cssText="padding:24px;font-size:1.15rem;line-height:1.65;font-weight:700";
      return;
    }
    const clips=full?[[s.pdfPage,0,null,0,null]]:q.clips;
    showClips(paper,s.doc || q.pdf,clips);
  }
  renderPaper();
  if(full){
    const changePage=value=>{
      s.pdfPage=Math.min(s.doc.numPages,Math.max(1,Math.trunc(+value)||1));
      $('#pageNumber').value=s.pdfPage;
      $('#prevPage').disabled=s.pdfPage===1;
      $('#nextPage').disabled=s.pdfPage===s.doc.numPages;
      renderPaper();
    };
    $('#pageNumber').onchange=e=>changePage(e.target.value);
    $('#prevPage').onclick=()=>changePage(s.pdfPage-1);
    $('#nextPage').onclick=()=>changePage(s.pdfPage+1);
    $('#prevPage').disabled=s.pdfPage===1;
    $('#nextPage').disabled=s.pdfPage===s.doc.numPages;
  }
  palette(s);
  renderAnswers(type);
  if($('#type')) $('#type').onchange=e=>{
    s.types[s.index]=e.target.value;
    s.draft='';
    renderAnswers(e.target.value);
  };
  $('#prev').onclick=()=>go(s.index-1);
  $('#clear').onclick=()=>{
    s.draft='';
    delete s.answers[s.index];
    renderAnswers(q.type || s.types[s.index] || 'MCQ');
    palette(s);
  };
  $('#save').onclick=()=>save(false);
  $('#mark').onclick=()=>{
    if(s.marked.delete(s.index)){ $('#mark').textContent='Mark for review & next'; palette(s); }
    else save(true);
  };
  $('#calculator').onclick=openCalculator;
  $('#submit').onclick=openSubmit;
  tick();
}
async function showClips(container,source,clips) {
  const token=++viewToken;
  container.innerHTML='<p>Loading question…</p>';
  container.scrollTop=0;
  try {
    const doc=typeof source==='string'?await pdfDocument(source):source;
    for (const [n,top,bottom,left,right] of clips) {
      if (token!==viewToken || !container.isConnected) return;
      const page=await doc.getPage(n);
      const base=page.getViewport({scale:1});
      const scale=Math.min(2.5,Math.max(1.25,(container.clientWidth-30)/base.width*devicePixelRatio));
      const vp=page.getViewport({scale});
      const canvas=document.createElement('canvas');
      canvas.width=Math.ceil(((right || base.width)-left)*scale);
      canvas.height=Math.ceil(((bottom || base.height)-top)*scale);
      canvas.setAttribute('aria-label',`Question paper page ${n}`);
      await page.render({canvas,viewport:vp,transform:[1,0,0,1,-left*scale,-top*scale]}).promise;
      if (token!==viewToken || !container.isConnected) return;
      container.querySelector('p')?.remove();
      container.append(canvas);
    }
  } catch {
    if(token===viewToken && container.isConnected) container.innerHTML='<p class="error">The question page could not be rendered.</p>';
  }
}
function renderAnswers(type) {
  const box=$('#answers');
  const s=session;
  const choices=s.questions[s.index].choices;
  if(choices)box.style.cssText="display:grid;gap:10px";
  box.innerHTML=type==='NAT'? `<label for="nat">Numerical answer</label><input style="max-width:220px" id="nat" inputmode="decimal" value="${esc(s.draft)}" placeholder="Enter a number"><small id="answerError" class="error" role="status"></small>` :
    `<strong>Select ${type==='MSQ'?'all that apply':'one option'}</strong>`+
    [...'ABCD'].map(c=>`<label class="option"><input type="${type==='MSQ'?'checkbox':'radio'}" name="option" value="${c}" ${s.draft.includes(c)?'checked':''}>${c}${choices?' · '+esc(choices['ABCD'.indexOf(c)]):''}</label>`).join('');
  box.oninput=()=>{
    s.draft=type==='NAT'?$('#nat').value.trim():[...box.querySelectorAll('input:checked')].map(el=>el.value).join('');
    if($('#answerError')) $('#answerError').textContent='';
  };
}
const numeric = s => /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s) && Number.isFinite(Number(s));
function save(mark) {
  const s=session,i=s.index;
  const type=s.questions[i].type || s.types[i] || 'MCQ';
  if(s.draft && type==='NAT' && !numeric(s.draft)){
    $('#answerError').textContent='Enter a valid number.';
    $('#nat').focus();
    return;
  }
  if(s.draft) s.answers[i]={value:s.draft,type};
  else delete s.answers[i];
  if(mark)s.marked.add(i);
  if(i<s.questions.length-1)go(i+1);
  else renderExam();
}
function openSubmit() {
  const n=session.answers.filter(Boolean).length;
  modal.innerHTML=`<h2>Submit this test?</h2><p>${n} of ${session.questions.length} responses saved. Any unsaved selection on the current question will be discarded.</p><div class="row"><button class="btn" id="cancelModal">Keep working</button><button class="btn primary" id="confirmSubmit">Submit test</button></div>`;
  $('#cancelModal').onclick=()=>modal.close();
  $('#confirmSubmit').onclick=()=>finish(false);
  modal.showModal();
}
function openCalculator() {
  const keys=['7','8','9','÷','4','5','6','×','1','2','3','−','0','.','(',')','√','^','+','=','sin','cos','tan','log','ln','π','e','Clear'];
  modal.innerHTML=`<h2>Scientific calculator</h2><p>Trigonometric functions use degrees.</p><label class="sr" for="expression">Expression</label><input id="expression" autocomplete="off"><div class="calcgrid">${keys.map(k=>`<button class="btn" data-key="${k}">${k}</button>`).join('')}</div><p id="calcError" class="error" role="status"></p><button class="btn" id="closeCalc">Close</button>`;
  const input=$('#expression');
  const calculate=()=>{
    try { input.value=String(Number(evaluate(input.value).toPrecision(12))); $('#calcError').textContent=''; }
    catch {$('#calcError').textContent='Check the expression.';}
  };
  modal.querySelectorAll('[data-key]').forEach(el=>el.onclick=()=>{
    const k=el.dataset.key;
    if(k==='=')calculate();
    else if(k==='Clear')input.value='';
    else {
      const pos=input.selectionStart;
      const insert=/^(sin|cos|tan|log|ln|√)$/.test(k)? k+'(' : k;
      input.setRangeText(insert,pos,input.selectionEnd,'end');
    }
    input.focus();
  });
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();calculate();}};
  $('#closeCalc').onclick=()=>modal.close();
  modal.showModal();
}
function evaluate(expression) {
  const source=expression.replace(/\s+/g,'').replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-');
  const tokens=source.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|sin|cos|tan|log|ln|[()+*/^πe√-]/g) || [];
  if(tokens.join('')!==source || tokens.length>120)throw Error('Invalid expression');
  let i=0;
  const functions={sin:x=>Math.sin(x*Math.PI/180),cos:x=>Math.cos(x*Math.PI/180),tan:x=>Math.tan(x*Math.PI/180),log:Math.log10,ln:Math.log,'√':Math.sqrt};
  function atom(){
    const t=tokens[i++];
    if(t==='('){const n=add();if(tokens[i++]!==')')throw Error();return n;}
    if(Object.hasOwn(functions,t)){
      if(tokens[i]!=='(')throw Error();
      return functions[t](atom());
    }
    if(t==='π')return Math.PI;
    if(t==='e')return Math.E;
    if(t && numeric(t))return +t;
    throw Error();
  }
  function power(){const n=atom();if(tokens[i]==='^'){i++;return n**unary();}return n;}
  function unary(){if(tokens[i]==='-'){i++;return -unary();}if(tokens[i]==='+'){i++;return unary();}return power();}
  function mul(){let n=unary();while(['*','/'].includes(tokens[i])) n=tokens[i++]==='*'?n*unary():n/unary();return n;}
  function add(){let n=mul();while(['+','-'].includes(tokens[i])) n=tokens[i++]==='+'?n+mul():n-mul();return n;}
  const n=add();
  if(i!==tokens.length || !Number.isFinite(n))throw Error();
  return n;
}
function alternatives(key){return key.trim().split(/\s+or\s+/i);}
function ranges(key) {
  return alternatives(key).map(option=>option.trim().split(/\s+to\s+/i));
}
function validKey(type,key) {
  return type==='NAT' ? ranges(key).every(values=>values.length<=2 && values.every(numeric)) :
    alternatives(key).every(option=>/^[A-D](?:\s*[;,]\s*[A-D])*$/.test(option));
}
function isCorrect(q,value){
  if(q.type==='NAT')return numeric(value) && ranges(q.key).some(([a,b=a])=>+value>=+a && +value<=+b);
  return alternatives(q.key).some(key=>[...key.match(/[A-D]/g)].sort().join('')===value);
}
const workedSolutions = {
  "da-2024": {
    1: "/study/general-aptitude/grammar-vocabulary/da-2024-ga1",
    2: "/study/general-aptitude/spatial-aptitude/da-2024-ga2",
    3: "/study/general-aptitude/numerical-computation/da-2024-ga3",
    4: "/study/general-aptitude/numerical-computation/da-2024-ga4",
    5: "/study/general-aptitude/data-interpretation/da-2024-ga5",
    6: "/study/general-aptitude/reading-comprehension/da-2024-ga6",
    7: "/study/general-aptitude/statistics-probability/da-2024-ga7",
    8: "/study/general-aptitude/numerical-computation/da-2024-ga8",
    9: "/study/general-aptitude/spatial-aptitude/da-2024-ga9",
    10: "/study/general-aptitude/spatial-aptitude/da-2024-ga10",
    11: "/study/probability-statistics/continuous-distributions/da-2024-q11",
    12: "/study/probability-statistics/counting-axioms/da-2024-q12",
    13: "/study/linear-algebra/eigen-determinants/da-2024-q13",
    14: ["The official key gives A (tree). A DFS edge is a tree edge when it first discovers its destination.", "The stated distance condition alone does not guarantee discovery. Consider edges s–a, a–v, v–w, w–u, u–s and u–v. The shortest distances are d[u] = 1 and d[v] = 2.", "DFS may visit s, a, v, w, u in that order, checking u–v from u before v checks it from v. Then v is already an ancestor and the edge is a back edge. The mock follows the official key, but the question as written permits this counterexample."],
    15: "/study/calculus-optimization/maxima-minima/da-2024-q15",
    16: "/study/data-structures-algorithms/linear-structures/da-2024-q16",
    17: "/study/machine-learning/lda-svm-decision-trees/da-2024-q17",
    18: "/study/machine-learning/logistic-knn-naive-bayes/da-2024-q18",
    19: "/study/machine-learning/clustering/da-2024-q19",
    20: "/study/machine-learning/logistic-knn-naive-bayes/da-2024-q20",
    21: "/study/data-structures-algorithms/searching-sorting-hashing/da-2024-q21",
    22: "/study/machine-learning/lda-svm-decision-trees/da-2024-q22",
    23: "/study/artificial-intelligence/search/da-2024-q23",
    24: "/study/artificial-intelligence/uncertainty/da-2024-q24",
    25: "/study/artificial-intelligence/search/da-2024-q25",
    26: "/study/databases/relational-algebra-calculus/da-2024-q26",
    27: "/study/databases/data-transformation/da-2024-q27",
    28: "/study/data-structures-algorithms/trees-heaps/da-2024-q28",
    29: "/study/artificial-intelligence/logic/da-2024-q29",
    30: "/study/data-structures-algorithms/design-techniques/da-2024-q30",
    31: "/study/databases/sql/da-2024-q31",
    32: "/study/data-structures-algorithms/linear-structures/da-2024-q32",
    33: "/study/calculus-optimization/limits-continuity/da-2024-q33",
    34: "/study/probability-statistics/descriptive-statistics/da-2024-q34",
    35: "/study/linear-algebra/eigen-determinants/da-2024-q35",
    36: "/study/probability-statistics/random-variables/da-2024-q36",
    37: "/study/calculus-optimization/limits-continuity/da-2024-q37",
    38: "/study/data-structures-algorithms/python-programming/da-2024-q38",
    39: "/study/data-structures-algorithms/python-programming/da-2024-q39",
    40: "/study/data-structures-algorithms/searching-sorting-hashing/da-2024-q40",
    41: "/study/data-structures-algorithms/python-programming/da-2024-q41",
    42: "/study/machine-learning/clustering/da-2024-q42",
    43: "/study/machine-learning/neural-networks/da-2024-q43",
    44: "/study/artificial-intelligence/search/da-2024-q44",
    45: "/study/data-structures-algorithms/searching-sorting-hashing/da-2024-q45",
    46: "/study/databases/constraints-normal-forms/da-2024-q46",
    47: "/study/linear-algebra/vector-spaces/da-2024-q47",
    48: "/study/linear-algebra/linear-systems/da-2024-q48",
    49: "/study/linear-algebra/special-matrices/da-2024-q49",
    50: "/study/calculus-optimization/maxima-minima/da-2024-q50",
    51: "/study/data-structures-algorithms/graph-algorithms/da-2024-q51",
    52: "/study/data-structures-algorithms/trees-heaps/da-2024-q52",
    53: "/study/machine-learning/lda-svm-decision-trees/da-2024-q53",
    54: "/study/artificial-intelligence/logic/da-2024-q54",
    55: "/study/databases/file-organization-indexing/da-2024-q55",
    56: "/study/probability-statistics/continuous-distributions/da-2024-q56",
    57: "/study/probability-statistics/continuous-distributions/da-2024-q57",
    58: "/study/probability-statistics/conditional-bayes/da-2024-q58",
    60: "/study/calculus-optimization/limits-continuity/da-2024-q60",
    61: "/study/linear-algebra/decompositions/da-2024-q61",
    62: "/study/machine-learning/lda-svm-decision-trees/da-2024-q62",
    63: "/study/machine-learning/logistic-knn-naive-bayes/da-2024-q63",
    64: "/study/artificial-intelligence/uncertainty/da-2024-q64",
    65: "/study/probability-statistics/descriptive-statistics/da-2024-q65",
  },
  "da-2025": {
    1: "/study/general-aptitude/logical-reasoning/da-2025-ga1",
    2: "/study/general-aptitude/grammar-vocabulary/da-2025-ga2",
    3: "/study/general-aptitude/data-interpretation/da-2025-ga3",
    4: "/study/general-aptitude/logical-reasoning/da-2025-ga4",
    5: "/study/general-aptitude/geometry-mensuration/da-2025-ga5",
    6: "/study/general-aptitude/grammar-vocabulary/da-2025-ga6",
    7: "/study/general-aptitude/logical-reasoning/da-2025-ga7",
    8: "/study/general-aptitude/geometry-mensuration/da-2025-ga8",
    9: "/study/general-aptitude/numerical-computation/da-2025-ga9",
    10: "/study/general-aptitude/data-interpretation/da-2025-ga10",
    11: "/study/probability-statistics/random-variables/da-2025-q11",
    12: "/study/linear-algebra/linear-systems/da-2025-q12",
    13: "/study/linear-algebra/eigen-determinants/da-2025-q13",
    14: "/study/calculus-optimization/taylor-series/da-2025-q14",
    15: "/study/artificial-intelligence/logic/da-2025-q15",
    16: "/study/databases/constraints-normal-forms/da-2025-q16",
    17: "/study/databases/relational-algebra-calculus/da-2025-q17",
    18: "/study/data-structures-algorithms/searching-sorting-hashing/da-2025-q18",
    19: "/study/probability-statistics/continuous-distributions/da-2025-q19",
    20: "/study/probability-statistics/random-variables/da-2025-q20",
    21: "/study/probability-statistics/continuous-distributions/da-2025-q21",
    22: "/study/machine-learning/neural-networks/da-2025-q22",
    23: "/study/data-structures-algorithms/python-programming/da-2025-q23",
    24: "/study/calculus-optimization/limits-continuity/da-2025-q24",
    25: "/study/linear-algebra/vector-spaces/da-2025-q25",
    26: "/study/artificial-intelligence/uncertainty/da-2025-q26",
    27: "/study/data-structures-algorithms/searching-sorting-hashing/da-2025-q27",
    28: "/study/linear-algebra/eigen-determinants/da-2025-q28",
    29: "/study/data-structures-algorithms/searching-sorting-hashing/da-2025-q29",
    30: "/study/machine-learning/clustering/da-2025-q30",
    31: "/study/probability-statistics/conditional-bayes/da-2025-q31",
    32: "/study/calculus-optimization/limits-continuity/da-2025-q32",
    33: "/study/databases/sql/da-2025-q33",
    34: "/study/machine-learning/regression/da-2025-q34",
    35: "/study/machine-learning/logistic-knn-naive-bayes/da-2025-q35",
    36: "/study/probability-statistics/random-variables/da-2025-q36",
    37: "/study/linear-algebra/eigen-determinants/da-2025-q37",
    38: "/study/linear-algebra/special-matrices/da-2025-q38",
    39: "/study/probability-statistics/continuous-distributions/da-2025-q39",
    40: "/study/probability-statistics/inference/da-2025-q40",
    41: "/study/probability-statistics/continuous-distributions/da-2025-q41",
    42: "/study/machine-learning/neural-networks/da-2025-q42",
    43: "/study/artificial-intelligence/search/da-2025-q43",
    44: "/study/artificial-intelligence/search/da-2025-q44",
    45: "/study/probability-statistics/counting-axioms/da-2025-q45",
    46: "/study/databases/data-warehousing/da-2025-q46",
    47: "/study/data-structures-algorithms/python-programming/da-2025-q47",
    48: "/study/machine-learning/neural-networks/da-2025-q48",
    49: "/study/calculus-optimization/maxima-minima/da-2025-q49",
    50: "/study/linear-algebra/special-matrices/da-2025-q50",
    51: "/study/calculus-optimization/maxima-minima/da-2025-q51",
    52: "/study/linear-algebra/special-matrices/da-2025-q52",
    53: "/study/machine-learning/lda-svm-decision-trees/da-2025-q53",
    54: "/study/probability-statistics/random-variables/da-2025-q54",
    55: "/study/machine-learning/lda-svm-decision-trees/da-2025-q55",
    56: "/study/databases/constraints-normal-forms/da-2025-q56",
    57: "/study/databases/constraints-normal-forms/da-2025-q57",
    58: "/study/data-structures-algorithms/graph-algorithms/da-2025-q58",
    59: "/study/calculus-optimization/limits-continuity/da-2025-q59",
    60: "/study/machine-learning/dimensionality-reduction/da-2025-q60",
    61: "/study/probability-statistics/discrete-distributions/da-2025-q61",
    62: "/study/databases/relational-algebra-calculus/da-2025-q62",
    63: "/study/data-structures-algorithms/python-programming/da-2025-q63",
    64: "/study/data-structures-algorithms/linear-structures/da-2025-q64",
    65: "/study/data-structures-algorithms/graph-algorithms/da-2025-q65",
  },
  "da-2026": {
    1: "/study/general-aptitude/logical-reasoning/da-2026-ga1",
    2: "/study/general-aptitude/numerical-computation/da-2026-ga2",
    3: ["Orient the four long straight edges around the outside of a square, so the curved and angular cuts point inward.", "Compare the central opening. The curved cuts form the round head, the narrow triangular notch forms the beak, and the lower cuts leave a tilted four-sided body.", "Only P has that combination. Q lacks the long beak, R truncates the tilted body, and S changes the round head. Choose A."],
    4: "/study/general-aptitude/numerical-computation/da-2026-ga4",
    5: "/study/general-aptitude/logical-reasoning/da-2026-ga5",
    6: "/study/general-aptitude/grammar-vocabulary/da-2026-ga6",
    7: "/study/general-aptitude/statistics-probability/da-2026-ga7",
    8: "/study/general-aptitude/logical-reasoning/da-2026-ga8",
    9: "/study/general-aptitude/numerical-computation/da-2026-ga9",
    10: "/study/general-aptitude/geometry-mensuration/da-2026-ga10",
    11: "/study/machine-learning/dimensionality-reduction/da-2026-q11",
    12: "/study/machine-learning/model-selection/da-2026-q12",
    13: "/study/artificial-intelligence/search/da-2026-q13",
    14: "/study/artificial-intelligence/logic/da-2026-q14",
    15: "/study/data-structures-algorithms/design-techniques/da-2026-q15",
    16: "/study/data-structures-algorithms/python-programming/da-2026-q16",
    17: "/study/databases/constraints-normal-forms/da-2026-q17",
    18: "/study/databases/data-warehousing/da-2026-q18",
    19: "/study/probability-statistics/counting-axioms/da-2026-q19",
    20: "/study/probability-statistics/counting-axioms/da-2026-q20",
    21: "/study/linear-algebra/special-matrices/da-2026-q21",
    22: "/study/linear-algebra/vector-spaces/da-2026-q22",
    23: "/study/machine-learning/lda-svm-decision-trees/da-2026-q23",
    24: "/study/artificial-intelligence/logic/da-2026-q24",
    25: "/study/data-structures-algorithms/trees-heaps/da-2026-q25",
    26: "/study/databases/constraints-normal-forms/da-2026-q26",
    27: "/study/calculus-optimization/maxima-minima/da-2026-q27",
    28: "/study/probability-statistics/continuous-distributions/da-2026-q28",
    29: "/study/machine-learning/regression/da-2026-q29",
    30: "/study/artificial-intelligence/search/da-2026-q30",
    31: "/study/data-structures-algorithms/searching-sorting-hashing/da-2026-q31",
    32: "/study/databases/file-organization-indexing/da-2026-q32",
    33: "/study/probability-statistics/counting-axioms/da-2026-q33",
    34: "/study/probability-statistics/continuous-distributions/da-2026-q34",
    35: "/study/calculus-optimization/taylor-series/da-2026-q35",
    36: "/study/machine-learning/clustering/da-2026-q36",
    37: "/study/machine-learning/regression/da-2026-q37",
    38: "/study/artificial-intelligence/logic/da-2026-q38",
    39: "/study/data-structures-algorithms/python-programming/da-2026-q39",
    40: "/study/data-structures-algorithms/graph-algorithms/da-2026-q40",
    41: "/study/databases/file-organization-indexing/da-2026-q41",
    42: "/study/databases/relational-algebra-calculus/da-2026-q42",
    43: "/study/databases/data-warehousing/da-2026-q43",
    44: "/study/probability-statistics/random-variables/da-2026-q44",
    45: "/study/probability-statistics/inference/da-2026-q45",
    46: "/study/linear-algebra/eigen-determinants/da-2026-q46",
    47: "/study/machine-learning/model-selection/da-2026-q47",
    48: "/study/artificial-intelligence/logic/da-2026-q48",
    49: "/study/data-structures-algorithms/searching-sorting-hashing/da-2026-q49",
    50: "/study/data-structures-algorithms/python-programming/da-2026-q50",
    51: "/study/databases/sql/da-2026-q51",
    52: "/study/linear-algebra/special-matrices/da-2026-q52",
    53: "/study/probability-statistics/continuous-distributions/da-2026-q53",
    54: "/study/probability-statistics/random-variables/da-2026-q54",
    55: "/study/machine-learning/regression/da-2026-q55",
    56: "/study/machine-learning/neural-networks/da-2026-q56",
    57: "/study/probability-statistics/conditional-bayes/da-2026-q57",
    58: "/study/data-structures-algorithms/python-programming/da-2026-q58",
    59: "/study/databases/relational-algebra-calculus/da-2026-q59",
    60: "/study/databases/sql/da-2026-q60",
    61: "/study/databases/er-model/da-2026-q61",
    62: "/study/probability-statistics/descriptive-statistics/da-2026-q62",
    63: "/study/probability-statistics/descriptive-statistics/da-2026-q63",
    64: "/study/probability-statistics/discrete-distributions/da-2026-q64",
    65: "/study/linear-algebra/special-matrices/da-2026-q65",
  },
  "cs-2023": {
    1: "/study/general-aptitude/grammar-vocabulary/cs-2023-ga1",
    3: "/study/general-aptitude/numerical-computation/cs-2023-ga3",
    4: "/study/general-aptitude/numerical-computation/cs-2023-ga4",
    5: "/study/general-aptitude/spatial-aptitude/cs-2023-ga5",
    6: "/study/general-aptitude/reading-comprehension/cs-2023-ga6",
    7: "/study/general-aptitude/numerical-computation/cs-2023-ga7",
    8: "/study/general-aptitude/reading-comprehension/cs-2023-ga8",
    9: "/study/general-aptitude/logical-reasoning/cs-2023-ga9",
    10: "/study/general-aptitude/spatial-aptitude/cs-2023-ga10",
    11: "/study/compiler-design/lexical-analysis/cs-2023-q11",
    12: "/study/data-structures-algorithms/trees-heaps/cs-2023-q12",
    13: "/study/data-structures-algorithms/linear-structures/cs-2023-q13",
    14: "/study/theory-of-computation/finite-automata/cs-2023-q14",
    15: "/study/discrete-mathematics/recurrences-generating-functions/cs-2023-q15",
    16: "/study/databases/relational-algebra-calculus/cs-2023-q16",
    17: "/study/computer-networks/performance-metrics/cs-2023-q17",
    18: "/study/engineering-mathematics/linear-algebra/cs-2023-q18",
    19: "/study/theory-of-computation/finite-automata/cs-2023-q19",
    20: "/study/data-structures-algorithms/searching-sorting-hashing/cs-2023-q20",
    21: "/study/digital-electronics/sequential/cs-2023-q21",
    22: "/study/operating-systems/processes-threads/cs-2023-q22",
    23: "/study/operating-systems/processes-threads/cs-2023-q23",
    24: "/study/theory-of-computation/turing-machines/cs-2023-q24",
    25: "/study/computer-networks/routing/cs-2023-q25",
    26: "/study/discrete-mathematics/logic/cs-2023-q26",
    27: "/study/operating-systems/cpu-scheduling/cs-2023-q27",
    28: "/study/engineering-mathematics/calculus/cs-2023-q28",
    29: "/study/data-structures-algorithms/complexity/cs-2023-q29",
    30: "/study/engineering-mathematics/linear-algebra/cs-2023-q30",
    31: "/study/engineering-mathematics/calculus/cs-2023-q31",
    32: "/study/digital-electronics/number-systems/cs-2023-q32",
    33: "/study/computer-organization-architecture/pipelining/cs-2023-q33",
    34: "/study/computer-organization-architecture/io-interrupts-dma/cs-2023-q34",
    35: "/study/c-programming/functions-scope/cs-2023-q35",
    36: "/study/c-programming/recursion/cs-2023-q36",
    37: "/study/compiler-design/code-optimization/cs-2023-q37",
    38: "/study/operating-systems/synchronization/cs-2023-q38",
    39: "/study/theory-of-computation/cfg-pda/cs-2023-q39",
    40: "/study/theory-of-computation/cfg-pda/cs-2023-q40",
    41: "/study/computer-organization-architecture/instructions-addressing/cs-2023-q41",
    42: "/study/computer-organization-architecture/memory-cache/cs-2023-q42",
    43: "/study/digital-electronics/sequential/cs-2023-q43",
    44: "/study/digital-electronics/combinational/cs-2023-q44",
    45: "/study/digital-electronics/number-systems/cs-2023-q45",
    46: "/study/data-structures-algorithms/trees-heaps/cs-2023-q46",
    47: "/study/c-programming/recursion/cs-2023-q47",
    48: "/study/discrete-mathematics/counting/cs-2023-q48",
    49: "/study/discrete-mathematics/sets-relations-functions/cs-2023-q49",
    50: "/study/computer-networks/tcp/cs-2023-q50",
    51: "/study/discrete-mathematics/groups/cs-2023-q51",
    52: "/study/computer-networks/dns-http/cs-2023-q52",
    53: "/study/engineering-mathematics/probability-statistics/cs-2023-q53",
    54: "/study/data-structures-algorithms/complexity/cs-2023-q54",
    55: "/study/data-structures-algorithms/design-techniques/cs-2023-q55",
    56: "/study/data-structures-algorithms/graph-algorithms/cs-2023-q56",
    57: "/study/operating-systems/virtual-memory/cs-2023-q57",
    58: "/study/operating-systems/memory-management/cs-2023-q58",
    59: "/study/data-structures-algorithms/linear-structures/cs-2023-q59",
    60: "/study/compiler-design/syntax-directed-translation/cs-2023-q60",
    61: "/study/databases/sql/cs-2023-q61",
    62: "/study/databases/file-organization-indexing/cs-2023-q62",
    63: "/study/theory-of-computation/finite-automata/cs-2023-q63",
    64: "/study/computer-organization-architecture/memory-cache/cs-2023-q64",
    65: "/study/computer-networks/ip-addressing/cs-2023-q65",
  },
  "cs-2024-1": {
    1: "/study/general-aptitude/logical-reasoning/cs-2024-1-ga1",
    2: "/study/general-aptitude/numerical-computation/cs-2024-1-ga2",
    3: "/study/general-aptitude/statistics-probability/cs-2024-1-ga3",
    4: "/study/general-aptitude/numerical-computation/cs-2024-1-ga4",
    5: "/study/general-aptitude/numerical-computation/cs-2024-1-ga5",
    6: "/study/general-aptitude/grammar-vocabulary/cs-2024-1-ga6",
    7: "/study/general-aptitude/geometry-mensuration/cs-2024-1-ga7",
    8: "/study/general-aptitude/data-interpretation/cs-2024-1-ga8",
    9: "/study/general-aptitude/spatial-aptitude/cs-2024-1-ga9",
    10: ["Use AB as the mirror. A square one row below AB needs a square one row above in the same column, and vice versa.", "The one square above AB has no partner below. All five squares below AB also lack partners above.", "Add one partner for each of those six original squares. Exactly 6 additions are necessary and sufficient."],
    11: "/study/engineering-mathematics/calculus/cs-2024-1-q11",
    12: "/study/engineering-mathematics/linear-algebra/cs-2024-1-q12",
    13: "/study/digital-electronics/number-systems/cs-2024-1-q13",
    14: "/study/engineering-mathematics/probability-statistics/cs-2024-1-q14",
    15: "/study/computer-organization-architecture/io-interrupts-dma/cs-2024-1-q15",
    16: "/study/computer-networks/dns-http/cs-2024-1-q16",
    17: "/study/data-structures-algorithms/complexity/cs-2024-1-q17",
    18: "/study/c-programming/c-basics/cs-2024-1-q18",
    19: "/study/c-programming/recursion/cs-2024-1-q19",
    20: "/study/databases/er-model/cs-2024-1-q20",
    21: "/study/databases/file-organization-indexing/cs-2024-1-q21",
    22: "/study/databases/constraints-normal-forms/cs-2024-1-q22",
    23: "/study/theory-of-computation/regular-languages/cs-2024-1-q23",
    24: "/study/operating-systems/processes-threads/cs-2024-1-q24",
    25: "/study/operating-systems/processes-threads/cs-2024-1-q25",
    26: "/study/compiler-design/parsing/cs-2024-1-q26",
    27: "/study/engineering-mathematics/probability-statistics/cs-2024-1-q27",
    28: "/study/digital-electronics/combinational/cs-2024-1-q28",
    29: "/study/computer-networks/tcp/cs-2024-1-q29",
    30: "/study/computer-organization-architecture/pipelining/cs-2024-1-q30",
    31: "/study/computer-networks/ip-addressing/cs-2024-1-q31",
    32: "/study/discrete-mathematics/sets-relations-functions/cs-2024-1-q32",
    33: "/study/c-programming/c-basics/cs-2024-1-q33",
    34: "/study/discrete-mathematics/graph-theory/cs-2024-1-q34",
    35: "/study/databases/relational-algebra-calculus/cs-2024-1-q35",
    36: "/study/computer-networks/performance-metrics/cs-2024-1-q36",
    37: "/study/compiler-design/syntax-directed-translation/cs-2024-1-q37",
    38: "/study/compiler-design/parsing/cs-2024-1-q38",
    39: "/study/compiler-design/code-optimization/cs-2024-1-q39",
    40: "/study/operating-systems/synchronization/cs-2024-1-q40",
    41: "/study/data-structures-algorithms/trees-heaps/cs-2024-1-q41",
    42: "/study/data-structures-algorithms/complexity/cs-2024-1-q42",
    43: "/study/data-structures-algorithms/trees-heaps/cs-2024-1-q43",
    44: "/study/databases/constraints-normal-forms/cs-2024-1-q44",
    45: "/study/data-structures-algorithms/graph-algorithms/cs-2024-1-q45",
    46: "/study/databases/transactions-concurrency/cs-2024-1-q46",
    47: "/study/digital-electronics/boolean-logic/cs-2024-1-q47",
    48: "/study/c-programming/c-basics/cs-2024-1-q48",
    49: "/study/engineering-mathematics/linear-algebra/cs-2024-1-q49",
    50: "/study/theory-of-computation/finite-automata/cs-2024-1-q50",
    51: "/study/discrete-mathematics/graph-theory/cs-2024-1-q51",
    52: "/study/discrete-mathematics/groups/cs-2024-1-q52",
    53: "/study/computer-organization-architecture/memory-cache/cs-2024-1-q53",
    54: "/study/computer-organization-architecture/memory-cache/cs-2024-1-q54",
    55: ["Split the original time into 10 ns of serial work and 90 ns of parallel work.", "With k cores the time is T(k) = 10 + 90/k + 10(k − 1) = 90/k + 10k ns.", "The two positive terms sum to at least 2√(900) = 60 ns by AM–GM. Equality occurs when 90/k = 10k, which gives k = 3."],
    56: "/study/computer-organization-architecture/memory-cache/cs-2024-1-q56",
    57: "/study/operating-systems/processes-threads/cs-2024-1-q57",
    58: "/study/computer-networks/ip-addressing/cs-2024-1-q58",
    59: "/study/theory-of-computation/cfg-pda/cs-2024-1-q59",
    60: "/study/data-structures-algorithms/graph-algorithms/cs-2024-1-q60",
    61: "/study/theory-of-computation/finite-automata/cs-2024-1-q61",
    62: "/study/operating-systems/memory-management/cs-2024-1-q62",
    63: "/study/engineering-mathematics/probability-statistics/cs-2024-1-q63",
    64: "/study/digital-electronics/combinational/cs-2024-1-q64",
    65: "/study/computer-networks/ip-addressing/cs-2024-1-q65",
  },
  "cs-2024-2": {
    1: "/study/general-aptitude/grammar-vocabulary/cs-2024-2-ga1",
    2: "/study/general-aptitude/numerical-computation/cs-2024-2-ga2",
    3: "/study/general-aptitude/numerical-computation/cs-2024-2-ga3",
    4: "/study/general-aptitude/numerical-computation/cs-2024-2-ga4",
    5: "/study/general-aptitude/numerical-computation/cs-2024-2-ga5",
    6: "/study/general-aptitude/reading-comprehension/cs-2024-2-ga6",
    7: "/study/general-aptitude/numerical-computation/cs-2024-2-ga7",
    8: "/study/general-aptitude/data-interpretation/cs-2024-2-ga8",
    9: "/study/general-aptitude/spatial-aptitude/cs-2024-2-ga9",
    10: "/study/general-aptitude/logical-reasoning/cs-2024-2-ga10",
    11: "/study/computer-organization-architecture/io-interrupts-dma/cs-2024-2-q11",
    12: "/study/discrete-mathematics/logic/cs-2024-2-q12",
    13: "/study/c-programming/functions-scope/cs-2024-2-q13",
    14: "/study/digital-electronics/number-systems/cs-2024-2-q14",
    15: "/study/data-structures-algorithms/complexity/cs-2024-2-q15",
    16: "/study/engineering-mathematics/calculus/cs-2024-2-q16",
    17: "/study/discrete-mathematics/graph-theory/cs-2024-2-q17",
    18: "/study/engineering-mathematics/probability-statistics/cs-2024-2-q18",
    19: "/study/databases/transactions-concurrency/cs-2024-2-q19",
    20: "/study/databases/er-model/cs-2024-2-q20",
    21: "/study/compiler-design/lexical-analysis/cs-2024-2-q21",
    22: "/study/theory-of-computation/finite-automata/cs-2024-2-q22",
    23: "/study/computer-networks/ip-addressing/cs-2024-2-q23",
    24: "/study/operating-systems/memory-management/cs-2024-2-q24",
    25: "/study/operating-systems/processes-threads/cs-2024-2-q25",
    26: "/study/databases/file-organization-indexing/cs-2024-2-q26",
    27: "/study/databases/transactions-concurrency/cs-2024-2-q27",
    28: "/study/computer-networks/ip-addressing/cs-2024-2-q28",
    29: "/study/compiler-design/syntax-directed-translation/cs-2024-2-q29",
    30: "/study/digital-electronics/boolean-logic/cs-2024-2-q30",
    31: "/study/computer-organization-architecture/pipelining/cs-2024-2-q31",
    32: "/study/computer-networks/ip-addressing/cs-2024-2-q32",
    33: "/study/c-programming/pointers-arrays-strings/cs-2024-2-q33",
    34: "/study/discrete-mathematics/sets-relations-functions/cs-2024-2-q34",
    35: "/study/data-structures-algorithms/design-techniques/cs-2024-2-q35",
    36: "/study/c-programming/pointers-arrays-strings/cs-2024-2-q36",
    37: "/study/operating-systems/cpu-scheduling/cs-2024-2-q37",
    38: "/study/computer-networks/ip-addressing/cs-2024-2-q38",
    39: "/study/data-structures-algorithms/trees-heaps/cs-2024-2-q39",
    40: "/study/compiler-design/parsing/cs-2024-2-q40",
    41: "/study/theory-of-computation/finite-automata/cs-2024-2-q41",
    42: "/study/data-structures-algorithms/design-techniques/cs-2024-2-q42",
    43: "/study/compiler-design/intermediate-code/cs-2024-2-q43",
    44: "/study/engineering-mathematics/probability-statistics/cs-2024-2-q44",
    45: "/study/databases/relational-algebra-calculus/cs-2024-2-q45",
    46: "/study/operating-systems/synchronization/cs-2024-2-q46",
    47: "/study/engineering-mathematics/linear-algebra/cs-2024-2-q47",
    48: "/study/data-structures-algorithms/linear-structures/cs-2024-2-q48",
    49: "/study/digital-electronics/number-systems/cs-2024-2-q49",
    50: "/study/digital-electronics/boolean-logic/cs-2024-2-q50",
    51: "/study/data-structures-algorithms/graph-algorithms/cs-2024-2-q51",
    52: "/study/theory-of-computation/cfg-pda/cs-2024-2-q52",
    53: "/study/computer-organization-architecture/memory-cache/cs-2024-2-q53",
    54: "/study/computer-networks/tcp/cs-2024-2-q54",
    55: "/study/computer-networks/data-link-mac/cs-2024-2-q55",
    56: "/study/databases/constraints-normal-forms/cs-2024-2-q56",
    57: "/study/computer-organization-architecture/instructions-addressing/cs-2024-2-q57",
    58: "/study/computer-organization-architecture/pipelining/cs-2024-2-q58",
    59: "/study/data-structures-algorithms/graph-algorithms/cs-2024-2-q59",
    60: "/study/discrete-mathematics/graph-theory/cs-2024-2-q60",
    61: "/study/computer-organization-architecture/instructions-addressing/cs-2024-2-q61",
    62: "/study/theory-of-computation/finite-automata/cs-2024-2-q62",
    63: "/study/discrete-mathematics/groups/cs-2024-2-q63",
    64: "/study/operating-systems/memory-management/cs-2024-2-q64",
    65: "/study/compiler-design/parsing/cs-2024-2-q65",
  },
  "cs-2025-1": {
    1: "/study/general-aptitude/grammar-vocabulary/cs-2025-1-ga1",
    2: "/study/general-aptitude/grammar-vocabulary/cs-2025-1-ga2",
    3: "/study/general-aptitude/numerical-computation/cs-2025-1-ga3",
    4: "/study/general-aptitude/logical-reasoning/cs-2025-1-ga4",
    5: "/study/general-aptitude/data-interpretation/cs-2025-1-ga5",
    6: "/study/general-aptitude/reading-comprehension/cs-2025-1-ga6",
    7: "/study/general-aptitude/geometry-mensuration/cs-2025-1-ga7",
    8: "/study/general-aptitude/statistics-probability/cs-2025-1-ga8",
    9: "/study/general-aptitude/spatial-aptitude/cs-2025-1-ga9",
    10: "/study/general-aptitude/numerical-computation/cs-2025-1-ga10",
    11: "/study/computer-organization-architecture/io-interrupts-dma/cs-2025-1-q11",
    12: "/study/compiler-design/lexical-analysis/cs-2025-1-q12",
    13: "/study/compiler-design/code-optimization/cs-2025-1-q13",
    14: "/study/operating-systems/memory-management/cs-2025-1-q14",
    15: "/study/databases/transactions-concurrency/cs-2025-1-q15",
    16: "/study/computer-networks/layering-switching/cs-2025-1-q16",
    17: "/study/discrete-mathematics/sets-relations-functions/cs-2025-1-q17",
    18: "/study/data-structures-algorithms/graph-algorithms/cs-2025-1-q18",
    19: ["A produces one or more a symbols because its only choices are a and aA. Similarly, B produces one or more b symbols.", "The start rule aaB generates exactly two a symbols followed by at least one b. The rule Abb generates at least one a followed by exactly two b symbols.", "The union of those two sets is option A."],
    20: "/study/data-structures-algorithms/complexity/cs-2025-1-q20",
    21: "/study/databases/file-organization-indexing/cs-2025-1-q21",
    22: "/study/computer-networks/tcp/cs-2025-1-q22",
    23: "/study/engineering-mathematics/linear-algebra/cs-2025-1-q23",
    24: "/study/digital-electronics/boolean-logic/cs-2025-1-q24",
    25: "/study/digital-electronics/number-systems/cs-2025-1-q25",
    26: "/study/data-structures-algorithms/trees-heaps/cs-2025-1-q26",
    27: "/study/computer-organization-architecture/alu-control-unit/cs-2025-1-q27",
    28: "/study/theory-of-computation/finite-automata/cs-2025-1-q28",
    29: "/study/operating-systems/processes-threads/cs-2025-1-q29",
    30: "/study/discrete-mathematics/counting/cs-2025-1-q30",
    31: "/study/engineering-mathematics/calculus/cs-2025-1-q31",
    32: "/study/engineering-mathematics/probability-statistics/cs-2025-1-q32",
    33: "/study/data-structures-algorithms/searching-sorting-hashing/cs-2025-1-q33",
    34: "/study/c-programming/pointers-arrays-strings/cs-2025-1-q34",
    35: "/study/data-structures-algorithms/trees-heaps/cs-2025-1-q35",
    36: "/study/computer-organization-architecture/memory-cache/cs-2025-1-q36",
    37: "/study/computer-organization-architecture/instructions-addressing/cs-2025-1-q37",
    38: "/study/operating-systems/cpu-scheduling/cs-2025-1-q38",
    39: "/study/databases/relational-algebra-calculus/cs-2025-1-q39",
    40: "/study/computer-networks/ip-addressing/cs-2025-1-q40",
    41: "/study/engineering-mathematics/linear-algebra/cs-2025-1-q41",
    42: "/study/digital-electronics/boolean-logic/cs-2025-1-q42",
    43: "/study/data-structures-algorithms/graph-algorithms/cs-2025-1-q43",
    44: "/study/theory-of-computation/regular-languages/cs-2025-1-q44",
    45: ["For L₂, use S → aSc | aTc and T → bTc | bc. Each generated a or b contributes one trailing c and both runs are nonempty. This is a context-free grammar.", "For L₁, apply the context-free pumping lemma to aᵖbᵖcᵖ⁺¹ with pumping length p. The pumping window cannot touch both the a and c blocks because the entire b block separates them.", "If pumping changes the a and b counts unequally, equality breaks. If it increases them equally, pumping up makes the a count at least p + 1 while the c count stays p + 1, leaving no positive n. If only the c count changes, pumping down leaves at most p c symbols. Thus L₁ is not context-free, and option C is correct."],
    46: "/study/compiler-design/parsing/cs-2025-1-q46",
    47: "/study/databases/constraints-normal-forms/cs-2025-1-q47",
    48: "/study/discrete-mathematics/logic/cs-2025-1-q48",
    49: "/study/discrete-mathematics/groups/cs-2025-1-q49",
    50: "/study/theory-of-computation/finite-automata/cs-2025-1-q50",
    51: "/study/operating-systems/file-systems/cs-2025-1-q51",
    52: "/study/compiler-design/code-optimization/cs-2025-1-q52",
    53: "/study/computer-organization-architecture/memory-cache/cs-2025-1-q53",
    54: "/study/operating-systems/virtual-memory/cs-2025-1-q54",
    55: "/study/databases/sql/cs-2025-1-q55",
    56: "/study/engineering-mathematics/probability-statistics/cs-2025-1-q56",
    57: "/study/computer-networks/ip-addressing/cs-2025-1-q57",
    58: "/study/engineering-mathematics/probability-statistics/cs-2025-1-q58",
    59: "/study/digital-electronics/sequential/cs-2025-1-q59",
    60: "/study/digital-electronics/sequential/cs-2025-1-q60",
    61: "/study/c-programming/recursion/cs-2025-1-q61",
    62: ["The loop tests ptr1→next, so it never removes the first node, even though its value 1 also appears in L2.", "For each following node, find checks whether its value appears in L2. The loop bypasses 12, 9, 11 and 15 in L1. When a node is bypassed, ptr1 stays in place so the next node is still checked.", "The remaining list is 1, 7, 3, 5, 8. It has 5 nodes."],
    63: "/study/c-programming/c-basics/cs-2025-1-q63",
    64: "/study/data-structures-algorithms/graph-algorithms/cs-2025-1-q64",
    65: "/study/data-structures-algorithms/searching-sorting-hashing/cs-2025-1-q65",
  },
  "cs-2025-2": {
    1: ["The sentence contrasts initial hesitation with a willingness to contribute that stayed firm.", "Resolve means firm determination and fits the noun position. Ambivalence suggests uncertainty, satisfaction means contentment, and revolve is a verb.", "The correct choice is C, resolve."],
    2: ["Identify the relation: a nest is a bird’s dwelling.", "Apply the same relation to a bee. A bee colony lives in a hive.", "The correct choice is C, hive."],
    3: ["At x = 0, the equation gives P = Q.", "At x = 1, substitute Q = P to get P(e − e⁻¹) = 0. The factor in parentheses is nonzero.", "Therefore P = Q = 0. Substitution verifies this works for every x, so choose A."],
    4: ["Fold the net with the hollow triangle facing you. The second square to its right folds around to the back, so the solid triangle is opposite the hollow triangle.", "The two blank squares fold into opposite side faces. Neither a solid triangle nor two blank faces can appear adjacent to the hollow triangle as shown in B, C or D.", "The solid dot can sit on top, with the hollow triangle in front and a blank face at the right. This matches A."],
    5: ["The product p₁p₂ is divisible by p₁, which is strictly between 1 and the product since p₂ ≥ 2.", "Therefore the product is composite for every pair of primes, even if they are equal.", "The guaranteed statement is B. For instance, 2 + 3 = 5 also shows why A is not guaranteed."],
    6: ["The phrase ‘Even if I had known’ presents knowing about the hospital stay as a hypothetical past condition.", "Ramya says that knowing would not have changed what she did. The intended inference is that she did not know.", "That matches B. The sentence offers no information about their earlier friendship or the cause of the hospital stay."],
    7: ["Reverse the letters first. IMAGE becomes EGAMI and FIELD becomes DLEIF.", "Advance each reversed letter by one alphabet position. This gives FHBNJ and EMFJG, matching both examples.", "Reverse BEACH to HCAEB, then advance each letter to get IDBFC. Choose B."],
    8: ["At i = 1, X changes from 20 to 16, which is 20 + (−4). Y changes from 20 to −80, which is 20 × (−4).", "At i = 2, the rules give 16 + 10 = 26 and (−80) × 10 = −800.", "At i = 3, they give 26 + 15 = 41 and (−800) × 15 = −12000. Both columns match A."],
    9: ["Set P = (0,0), Q = (2,0), S = (0,2) and L = (2,t). The side MN of the rectangle is parallel to PL and passes through S.", "The rectangle and triangle PLS have the same base PL and the same perpendicular height from S to the line PL.", "The rectangle area is therefore twice the area of PLS, or |det((2,t),(0,2))| = 4 cm². Choose D."],
    10: ["Treat each zone as a vertex and each bridge as an edge. Connecting five zones requires at least four edges.", "Q joins Z1 to Z3, R joins Z2 to Z3, T joins Z3 to Z5, and V joins Z3 to Z4.", "These four bridges connect every zone through Z3 and meet the lower bound. Choose C."],
    11: "/study/engineering-mathematics/linear-algebra/cs-2025-2-q11",
    12: "/study/engineering-mathematics/calculus/cs-2025-2-q12",
    13: "/study/data-structures-algorithms/trees-heaps/cs-2025-2-q13",
    14: "/study/engineering-mathematics/linear-algebra/cs-2025-2-q14",
    15: "/study/discrete-mathematics/logic/cs-2025-2-q15",
    16: "/study/computer-networks/tcp/cs-2025-2-q16",
    17: "/study/computer-networks/routing/cs-2025-2-q17",
    18: "/study/computer-networks/ip-addressing/cs-2025-2-q18",
    19: "/study/c-programming/pointers-arrays-strings/cs-2025-2-q19",
    20: "/study/data-structures-algorithms/searching-sorting-hashing/cs-2025-2-q20",
    21: "/study/compiler-design/intermediate-code/cs-2025-2-q21",
    22: "/study/compiler-design/syntax-directed-translation/cs-2025-2-q22",
    23: "/study/computer-networks/ip-addressing/cs-2025-2-q23",
    24: "/study/theory-of-computation/cfg-pda/cs-2025-2-q24",
    25: "/study/theory-of-computation/turing-machines/cs-2025-2-q25",
    26: "/study/operating-systems/cpu-scheduling/cs-2025-2-q26",
    27: "/study/databases/transactions-concurrency/cs-2025-2-q27",
    28: "/study/computer-organization-architecture/instructions-addressing/cs-2025-2-q28",
    29: "/study/data-structures-algorithms/graph-algorithms/cs-2025-2-q29",
    30: "/study/theory-of-computation/context-free-languages/cs-2025-2-q30",
    31: "/study/digital-electronics/boolean-logic/cs-2025-2-q31",
    32: "/study/computer-organization-architecture/alu-control-unit/cs-2025-2-q32",
    33: "/study/c-programming/c-basics/cs-2025-2-q33",
    34: "/study/digital-electronics/sequential/cs-2025-2-q34",
    35: "/study/data-structures-algorithms/trees-heaps/cs-2025-2-q35",
    36: "/study/computer-networks/performance-metrics/cs-2025-2-q36",
    37: "/study/data-structures-algorithms/graph-algorithms/cs-2025-2-q37",
    38: "/study/data-structures-algorithms/complexity/cs-2025-2-q38",
    39: "/study/computer-organization-architecture/memory-cache/cs-2025-2-q39",
    40: "/study/compiler-design/parsing/cs-2025-2-q40",
    41: "/study/data-structures-algorithms/searching-sorting-hashing/cs-2025-2-q41",
    42: "/study/discrete-mathematics/sets-relations-functions/cs-2025-2-q42",
    43: "/study/digital-electronics/boolean-logic/cs-2025-2-q43",
    44: "/study/engineering-mathematics/linear-algebra/cs-2025-2-q44",
    45: "/study/data-structures-algorithms/linear-structures/cs-2025-2-q45",
    46: "/study/databases/constraints-normal-forms/cs-2025-2-q46",
    47: "/study/operating-systems/virtual-memory/cs-2025-2-q47",
    48: "/study/operating-systems/deadlock/cs-2025-2-q48",
    49: "/study/digital-electronics/number-systems/cs-2025-2-q49",
    50: "/study/digital-electronics/boolean-logic/cs-2025-2-q50",
    51: "/study/compiler-design/parsing/cs-2025-2-q51",
    52: "/study/theory-of-computation/regular-languages/cs-2025-2-q52",
    53: "/study/databases/transactions-concurrency/cs-2025-2-q53",
    54: "/study/databases/sql/cs-2025-2-q54",
    55: "/study/computer-organization-architecture/memory-cache/cs-2025-2-q55",
    56: "/study/computer-organization-architecture/pipelining/cs-2025-2-q56",
    57: "/study/data-structures-algorithms/trees-heaps/cs-2025-2-q57",
    58: "/study/operating-systems/memory-management/cs-2025-2-q58",
    59: "/study/data-structures-algorithms/graph-algorithms/cs-2025-2-q59",
    60: "/study/theory-of-computation/finite-automata/cs-2025-2-q60",
    61: "/study/computer-organization-architecture/pipelining/cs-2025-2-q61",
    62: "/study/c-programming/pointers-arrays-strings/cs-2025-2-q62",
    63: "/study/c-programming/functions-scope/cs-2025-2-q63",
    64: "/study/discrete-mathematics/counting/cs-2025-2-q64",
    65: "/study/engineering-mathematics/probability-statistics/cs-2025-2-q65",
  },
  "cs-2026-1": {
    1: "/study/general-aptitude/grammar-vocabulary/cs-2026-1-ga1",
    2: "/study/general-aptitude/spatial-aptitude/cs-2026-1-ga2",
    3: "/study/general-aptitude/numerical-computation/cs-2026-1-ga3",
    4: "/study/general-aptitude/numerical-computation/cs-2026-1-ga4",
    5: "/study/general-aptitude/logical-reasoning/cs-2026-1-ga5",
    6: "/study/general-aptitude/reading-comprehension/cs-2026-1-ga6",
    7: ["Read the front projection first. The tall section lies at the far left, and the other two columns reach the same middle height.", "Use the top projection to check the footprint. It is a 3-by-3 outline with one front corner missing. Compare the interior edges too, since a matching outline alone is insufficient.", "Structure (iv) matches both projections. In particular, its right-hand upper surface spans the two shorter columns without the extra division shown by (ii). Choose D."],
    8: "/study/general-aptitude/data-interpretation/cs-2026-1-ga8",
    9: "/study/general-aptitude/logical-reasoning/cs-2026-1-ga9",
    10: "/study/general-aptitude/statistics-probability/cs-2026-1-ga10",
    11: "/study/engineering-mathematics/probability-statistics/cs-2026-1-q11",
    12: "/study/discrete-mathematics/counting/cs-2026-1-q12",
    13: "/study/engineering-mathematics/linear-algebra/cs-2026-1-q13",
    14: "/study/computer-organization-architecture/instructions-addressing/cs-2026-1-q14",
    15: "/study/computer-organization-architecture/instructions-addressing/cs-2026-1-q15",
    16: "/study/computer-organization-architecture/pipelining/cs-2026-1-q16",
    17: "/study/data-structures-algorithms/complexity/cs-2026-1-q17",
    18: "/study/computer-networks/tcp/cs-2026-1-q18",
    19: "/study/computer-networks/dns-http/cs-2026-1-q19",
    20: "/study/engineering-mathematics/linear-algebra/cs-2026-1-q20",
    21: "/study/digital-electronics/boolean-logic/cs-2026-1-q21",
    22: "/study/digital-electronics/number-systems/cs-2026-1-q22",
    23: "/study/data-structures-algorithms/trees-heaps/cs-2026-1-q23",
    24: "/study/data-structures-algorithms/searching-sorting-hashing/cs-2026-1-q24",
    25: "/study/theory-of-computation/cfg-pda/cs-2026-1-q25",
    26: "/study/theory-of-computation/finite-automata/cs-2026-1-q26",
    27: "/study/compiler-design/lexical-analysis/cs-2026-1-q27",
    28: ["LL(1) selects a production from one token of lookahead, so it does not backtrack. Left recursion is incompatible with predictive LL parsing.", "If alternatives have a common predictive prefix, factor it out so the parser can make the choice after that prefix. This is the left-factoring requirement the exam is testing.", "SLR can parse grammars outside LL(1), so D is false. The official selection is C only."],
    29: "/study/operating-systems/deadlock/cs-2026-1-q29",
    30: "/study/databases/constraints-normal-forms/cs-2026-1-q30",
    31: "/study/databases/constraints-normal-forms/cs-2026-1-q31",
    32: "/study/engineering-mathematics/calculus/cs-2026-1-q32",
    33: "/study/data-structures-algorithms/trees-heaps/cs-2026-1-q33",
    34: "/study/c-programming/functions-scope/cs-2026-1-q34",
    35: "/study/operating-systems/deadlock/cs-2026-1-q35",
    36: "/study/digital-electronics/number-systems/cs-2026-1-q36",
    37: "/study/digital-electronics/sequential/cs-2026-1-q37",
    38: "/study/computer-organization-architecture/memory-cache/cs-2026-1-q38",
    39: "/study/data-structures-algorithms/linear-structures/cs-2026-1-q39",
    40: ["With 15 nodes, the complete tree is perfect. The root is 8, its children are 4 and 12, and 5 lies below 4 and 6.", "In a BST built by insertion without rotations, each ancestor must be inserted before its descendants. So 8, 4 and 6 all precede 5, making 5 at least fourth.", "The others can appear third: start with (8,12,4), (8,4,2), or (8,12,10). Choose D."],
    41: "/study/data-structures-algorithms/graph-algorithms/cs-2026-1-q41",
    42: "/study/compiler-design/code-optimization/cs-2026-1-q42",
    43: "/study/databases/relational-algebra-calculus/cs-2026-1-q43",
    44: "/study/computer-networks/tcp/cs-2026-1-q44",
    45: "/study/computer-networks/performance-metrics/cs-2026-1-q45",
    46: "/study/engineering-mathematics/calculus/cs-2026-1-q46",
    47: "/study/discrete-mathematics/graph-theory/cs-2026-1-q47",
    48: "/study/digital-electronics/boolean-logic/cs-2026-1-q48",
    49: "/study/data-structures-algorithms/graph-algorithms/cs-2026-1-q49",
    50: "/study/data-structures-algorithms/graph-algorithms/cs-2026-1-q50",
    51: "/study/theory-of-computation/regular-languages/cs-2026-1-q51",
    52: "/study/theory-of-computation/cfg-pda/cs-2026-1-q52",
    53: "/study/compiler-design/syntax-directed-translation/cs-2026-1-q53",
    54: ["A TLB hit supplies a valid translation for a resident page. Therefore a TLB hit paired with a page table miss, as in B, is impossible.", "A page table miss means the page is absent from main memory. Its cache lines were invalidated on eviction, so a cache hit as in C is impossible.", "A missing TLB entry can coexist with a resident, cached page (A), or with a page fault and a cache miss (D). Select B and C."],
    55: "/study/data-structures-algorithms/graph-algorithms/cs-2026-1-q55",
    56: "/study/computer-networks/ip-addressing/cs-2026-1-q56",
    57: "/study/discrete-mathematics/graph-theory/cs-2026-1-q57",
    58: "/study/engineering-mathematics/probability-statistics/cs-2026-1-q58",
    59: "/study/operating-systems/file-systems/cs-2026-1-q59",
    60: "/study/computer-organization-architecture/pipelining/cs-2026-1-q60",
    61: "/study/c-programming/recursion/cs-2026-1-q61",
    62: "/study/data-structures-algorithms/trees-heaps/cs-2026-1-q62",
    63: "/study/operating-systems/processes-threads/cs-2026-1-q63",
    64: "/study/operating-systems/cpu-scheduling/cs-2026-1-q64",
    65: "/study/databases/constraints-normal-forms/cs-2026-1-q65",
  },
  "cs-2026-2": {
    1: "/study/general-aptitude/grammar-vocabulary/cs-2026-2-ga1",
    2: "/study/general-aptitude/spatial-aptitude/cs-2026-2-ga2",
    3: "/study/general-aptitude/statistics-probability/cs-2026-2-ga3",
    4: "/study/general-aptitude/numerical-computation/cs-2026-2-ga4",
    5: "/study/general-aptitude/logical-reasoning/cs-2026-2-ga5",
    6: "/study/general-aptitude/logical-reasoning/cs-2026-2-ga6",
    7: "/study/general-aptitude/spatial-aptitude/cs-2026-2-ga7",
    8: "/study/general-aptitude/logical-reasoning/cs-2026-2-ga8",
    9: "/study/general-aptitude/logical-reasoning/cs-2026-2-ga9",
    10: "/study/general-aptitude/statistics-probability/cs-2026-2-ga10",
    11: "/study/discrete-mathematics/logic/cs-2026-2-q11",
    12: "/study/data-structures-algorithms/trees-heaps/cs-2026-2-q12",
    13: "/study/theory-of-computation/turing-machines/cs-2026-2-q13",
    14: "/study/engineering-mathematics/probability-statistics/cs-2026-2-q14",
    15: "/study/databases/relational-algebra-calculus/cs-2026-2-q15",
    16: "/study/digital-electronics/boolean-logic/cs-2026-2-q16",
    17: "/study/c-programming/functions-scope/cs-2026-2-q17",
    18: "/study/computer-organization-architecture/io-interrupts-dma/cs-2026-2-q18",
    19: "/study/c-programming/functions-scope/cs-2026-2-q19",
    20: "/study/databases/transactions-concurrency/cs-2026-2-q20",
    21: "/study/computer-networks/performance-metrics/cs-2026-2-q21",
    22: "/study/computer-networks/ip-addressing/cs-2026-2-q22",
    23: "/study/operating-systems/cpu-scheduling/cs-2026-2-q23",
    24: "/study/data-structures-algorithms/complexity/cs-2026-2-q24",
    25: "/study/data-structures-algorithms/complexity/cs-2026-2-q25",
    26: "/study/discrete-mathematics/sets-relations-functions/cs-2026-2-q26",
    27: "/study/engineering-mathematics/calculus/cs-2026-2-q27",
    28: "/study/digital-electronics/number-systems/cs-2026-2-q28",
    29: "/study/theory-of-computation/cfg-pda/cs-2026-2-q29",
    30: "/study/data-structures-algorithms/searching-sorting-hashing/cs-2026-2-q30",
    31: "/study/engineering-mathematics/linear-algebra/cs-2026-2-q31",
    32: "/study/data-structures-algorithms/searching-sorting-hashing/cs-2026-2-q32",
    33: "/study/computer-networks/ip-addressing/cs-2026-2-q33",
    34: "/study/digital-electronics/number-systems/cs-2026-2-q34",
    35: "/study/compiler-design/lexical-analysis/cs-2026-2-q35",
    36: "/study/data-structures-algorithms/graph-algorithms/cs-2026-2-q36",
    37: "/study/data-structures-algorithms/graph-algorithms/cs-2026-2-q37",
    38: "/study/data-structures-algorithms/complexity/cs-2026-2-q38",
    39: "/study/data-structures-algorithms/design-techniques/cs-2026-2-q39",
    40: "/study/digital-electronics/boolean-logic/cs-2026-2-q40",
    41: "/study/compiler-design/parsing/cs-2026-2-q41",
    42: "/study/databases/constraints-normal-forms/cs-2026-2-q42",
    43: "/study/computer-networks/data-link-mac/cs-2026-2-q43",
    44: "/study/computer-organization-architecture/instructions-addressing/cs-2026-2-q44",
    45: "/study/compiler-design/code-optimization/cs-2026-2-q45",
    46: "/study/databases/file-organization-indexing/cs-2026-2-q46",
    47: "/study/theory-of-computation/finite-automata/cs-2026-2-q47",
    48: "/study/theory-of-computation/context-free-languages/cs-2026-2-q48",
    49: "/study/data-structures-algorithms/trees-heaps/cs-2026-2-q49",
    50: "/study/data-structures-algorithms/linear-structures/cs-2026-2-q50",
    51: "/study/operating-systems/synchronization/cs-2026-2-q51",
    52: "/study/computer-organization-architecture/memory-cache/cs-2026-2-q52",
    53: "/study/operating-systems/file-systems/cs-2026-2-q53",
    54: "/study/operating-systems/memory-management/cs-2026-2-q54",
    55: "/study/operating-systems/memory-management/cs-2026-2-q55",
    56: "/study/computer-organization-architecture/memory-cache/cs-2026-2-q56",
    57: "/study/computer-organization-architecture/pipelining/cs-2026-2-q57",
    58: "/study/computer-networks/tcp/cs-2026-2-q58",
    59: "/study/digital-electronics/combinational/cs-2026-2-q59",
    60: "/study/c-programming/pointers-arrays-strings/cs-2026-2-q60",
    61: "/study/c-programming/recursion/cs-2026-2-q61",
    62: "/study/engineering-mathematics/linear-algebra/cs-2026-2-q62",
    63: "/study/engineering-mathematics/probability-statistics/cs-2026-2-q63",
    64: "/study/engineering-mathematics/calculus/cs-2026-2-q64",
    65: "/study/computer-networks/performance-metrics/cs-2026-2-q65",
  },
};

function workedSolution(q) {
  if(q.steps)return '<ol>'+q.steps.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol><p><b>'+q.key+' · '+esc(q.choices['ABCD'.indexOf(q.key)])+'</b></p>';
  if (q.key === 'MTA') {
    return '<p>GATE awarded full marks for this question to every candidate, regardless of their response.</p>';
  }
  if (!q.year) {
    return '<p>Worked steps are unavailable for this uploaded paper. You can compare your response with the answer key if you supplied one.</p>';
  }
  const paper = q.code.toLowerCase() + '-' + q.paper.replace('-cs', '-');
  const solution = workedSolutions[paper]?.[q.n];
  if (Array.isArray(solution)) {
    return `<ol>${solution.map(step => `<li>${esc(step)}</li>`).join('')}</ol>`;
  }
  if (solution?.startsWith('/study/')) {
    return `<p><a href="https://iaeacademy.in${esc(solution)}" ${external}>Read the full worked solution for Q${q.n} on IAE Academy</a></p>`;
  }
  return '<p>A worked solution is unavailable for this question.</p>';
}

function mountReview(s, rows) {
  const selector = $('#reviewQuestion');
  const prev = $('#reviewPrev'), next = $('#reviewNext');
  const panel = $('#reviewPanel');
  function show(index) {
    selector.value = String(index);
    prev.disabled = index === 0;
    next.disabled = index === rows.length - 1;
    const {q, value, label, points} = rows[index];
    const source = q.src ? `<a href="${esc(q.src)}" ${external}>Original question paper</a>` : '';
    const manualPage = s.doc && !q.clips.length;
    panel.innerHTML = `<h3>Question ${index + 1}${q.year ? ` <small>· ${q.year} ${esc(q.paper.includes('cs') ? q.paper.split('-')[1].toUpperCase() : q.code)} · original Q${q.n}</small>` : ''}</h3>
      <div class="resultRows"><div>
        <span>Your answer · <strong>${esc(value || 'Unanswered')}</strong></span>
        <span>Answer key · <strong>${esc(q.key || 'Unavailable')}</strong></span>
        <span>${label}${q.key ? ` · ${Number(points.toFixed(2))} marks` : ''}</span>
      </div></div>
      <h3>Step-by-step solution</h3>
      ${workedSolution(q)}
      ${source ? `<p class="source">${source}</p>` : ''}
      <h3>Original question</h3>
      ${manualPage ? `<label class="field">Paper page <select id="reviewPage">${Array.from({length:s.doc.numPages},(_,i)=>`<option value="${i+1}">${i+1}</option>`).join('')}</select></label>` : ''}
      <div class="paper" id="reviewPaper" aria-label="Original question paper"></div>`;
    const paperView = $('#reviewPaper');
    if(q.prompt){
      paperView.innerHTML='<p>'+esc(q.prompt)+'</p><ol type="A">'+q.choices.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>';
    }else if (manualPage) {
      const pagePicker = $('#reviewPage');
      pagePicker.value = String(s.pdfPage);
      const renderPage = () => {
        s.pdfPage = Number(pagePicker.value);
        showClips(paperView, s.doc, [[s.pdfPage,0,null,0,null]]);
      };
      pagePicker.onchange = renderPage;
      renderPage();
    } else {
      showClips(paperView, s.doc || q.pdf, q.clips);
    }
  }
  selector.onchange = () => show(Number(selector.value));
  prev.onclick = () => show(Number(selector.value) - 1);
  next.onclick = () => show(Number(selector.value) + 1);
  show(0);
}

function finish(expired) {
  const s=session;
  if(!s || s.finished)return;
  s.finished=true;
  clearInterval(timer);
  if(modal.open)modal.close();
  const rows=s.questions.map((q,i)=>{
    const value=s.answers[i]?.value;
    let label='Unanswered',points=0;
    if(q.key==='MTA'){label='Marks to all';points=q.marks;}
    else if(value){
      label=q.key ? (isCorrect(q,value)?'Correct':'Incorrect') : 'Saved';
      if(label==='Correct')points=q.marks;
      else if(label==='Incorrect' && q.type==='MCQ')points=-q.marks/3;
    }
    return {q,value,label,points};
  });
  const max=Number(rows.reduce((n,r)=>n+(r.q.key?r.q.marks:0),0).toFixed(2));
  const score=Number(rows.reduce((n,r)=>n+r.points,0).toFixed(2));
  const answered=s.answers.filter(Boolean).length;
  const correct=rows.filter(r=>r.label==='Correct').length;
  const missed=rows.filter(r=>r.label==='Incorrect').length;
  history.unshift({exam,title:s.title,at:Date.now(),score,max,answered,count:rows.length});
  try {localStorage.setItem(storeKey,JSON.stringify(history.slice(0,50)));}catch {}
  app.innerHTML=`<main class="results"><div class="result-tools">${themeButton()}</div><section class="hero"><div><div class="eyebrow">${expired?'Time expired':'Test submitted'}</div><h1>${max?`${score} / ${max} marks`:'Responses saved'}</h1><p>${esc(s.title)}${max && rows.some(r=>!r.q.key)?' · Score covers questions matched to the key.':''}</p></div></section>
  <div class="stats"><div class="card"><b>${answered}/${rows.length}</b>Answered</div>${max?`<div class="card"><b>${correct}</b>Correct</div><div class="card"><b>${missed}</b>Incorrect</div>`:''}<div class="card"><b>${rows.length-answered}</b>Unanswered</div></div>
  <div class="row" style="margin:0 0 15px"><button class="btn primary" id="home">Back to practice</button><button class="btn" id="export">Download responses</button></div>
  <section class="card"><h2>Review answers and solutions</h2>
    <div class="fields"><label>Question<select id="reviewQuestion">${rows.map(({label},i)=>`<option value="${i}">Question ${i+1} · ${label}</option>`).join('')}</select></label>
    <div class="row"><button class="btn" id="reviewPrev">Previous</button><button class="btn" id="reviewNext">Next</button></div></div>
    <div id="reviewPanel"></div>
  </section></main>`;
  mountReview(s, rows);
  $('#home').onclick=()=>{s.doc?.destroy();dashboard(page === 'Subjects' ? 'Subjects' : 'Practice');};
  $('#export').onclick=()=>{
    const csv=[['Question','Paper','Source question','Type','Response','Key','Status','Marks'],...rows.map(({q,value,label,points},i)=>[i+1,q.paper || '',q.n,q.type || s.answers[i]?.type,value,q.key,label,q.key?points.toFixed(2):''])].map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download=exam.toLowerCase()+'-mock-responses.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
}
window.addEventListener('beforeunload',e=>{
  if(session && !session.finished){e.preventDefault();e.returnValue='';}
});
dashboard();
