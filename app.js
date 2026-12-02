import * as pdfjs from './vendor/pdf.mjs';
pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.mjs', import.meta.url).href;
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
function shell(body) {
  app.innerHTML = `<header class="site-header"><div class="header-inner">
    <button class="brand" data-page="Practice"><span class="logo" aria-hidden="true">G</span><span>GATE Practice Desk</span></button>
    <nav aria-label="Main navigation">
      <button class="navbtn ${page==='Practice'?'current':''}" data-page="Practice">Practice</button>
      <button class="navbtn ${page==='Subjects'?'current':''}" data-page="Subjects">Subject practice</button>
      <button class="navbtn ${page==='Attempt history'?'current':''}" data-page="Attempt history">Attempt history</button>
      <a class="navbtn" href="${official}/exam_papers_and_syllabus" ${external}>2027 syllabus</a>
    </nav>${themeButton()}</div></header>
    <main class="content">${body}</main>
    <footer class="site-footer"><span>Independent GATE practice tool</span><a href="${official}/question_paper_pattern" ${external}>2027 exam pattern</a><a href="${archive}" ${external}>Official 2026 papers and keys</a></footer>`;
  app.querySelectorAll('[data-page]').forEach(el => el.onclick = () => dashboard(el.dataset.page));
}
function dashboard(next = 'Practice') {
  page = next;
  session = undefined;
  uploadState = undefined;
  viewToken++;
  if (page === 'Subjects') return subjectPractice();
  if (page !== 'Practice') {
    shell(`<h1 style="margin-bottom:18px">Attempt history</h1><div class="history">${history.length ? history.map(item => `<article class="card"><div><strong>${esc(item.title)}</strong><p>${new Date(item.at).toLocaleString('en-IN')} · ${item.answered}/${item.count} answered</p></div><strong>${item.max ? `${item.score} / ${item.max}` : 'Responses saved'}</strong></article>`).join('') : '<article class="card"><p>Your submitted mocks will appear here.</p></article>'}</div>`);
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
  app.innerHTML=`<main class="exam"><header class="top"><strong>${esc(s.title)}</strong><div class="row">${themeButton()}<button class="btn" id="calculator">Calculator</button><span class="clock" id="clock" aria-label="Time remaining"></span><button class="btn primary" id="submit">Submit test</button></div></header>
   <div class="examGrid"><article class="card question"><div class="qbar"><strong>Question ${s.index+1} of ${s.questions.length}</strong><div class="row"><span class="pill">${esc(q.sec || 'Paper')}${q.marks ? ' · '+q.marks+(q.marks===1?' mark':' marks') : ''}</span>${q.type? `<span class="pill">${typeLabels[type]}</span>` : `<label class="sr" for="type">Response type</label><select id="type" style="width:auto">${Object.entries(typeLabels).map(([k,v])=>`<option value="${k}" ${type===k?'selected':''}>${v}</option>`).join('')}</select>`}</div></div>
   ${full?`<div class="qbar"><label for="pageNumber">Paper page</label><input id="pageNumber" type="number" min="1" max="${s.doc.numPages}" value="${s.pdfPage}" style="width:75px"><span>of ${s.doc.numPages}</span><button class="btn" id="prevPage">Previous page</button><button class="btn" id="nextPage">Next page</button></div>`:''}
   <div id="paper" class="paper" aria-label="Original question"><p>Loading question…</p></div><div id="answers" class="answers"></div>
   <div class="actions"><button class="btn" id="prev" ${s.index===0?'disabled':''}>Previous</button><button class="btn" id="clear">Clear response</button><button class="btn" id="mark">${s.marked.has(s.index)?'Remove review mark':'Mark for review & next'}</button><button class="btn primary" id="save">${s.index===s.questions.length-1?'Save response':'Save & next'}</button></div></article>
   <aside class="card"><h2 style="font-size:18px">Question palette</h2><div class="palette" id="palette"></div><div class="legend">${Object.entries(statusNames).map(([k,v])=>`<span><i class="num ${k}"></i>${v}</span>`).join('')}</div>${q.src?`<p class="source"><a href="${q.src}" target="_blank" rel="noopener">Source paper</a> · ${q.year} · ${esc(q.paper.includes('cs')?q.paper.split('-')[1].toUpperCase():q.code)} · Q${q.n}</p>`:''}</aside></div></main>`;
  function renderPaper(){
    const paper=$('#paper');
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
  box.innerHTML=type==='NAT'? `<label for="nat">Numerical answer</label><input style="max-width:220px" id="nat" inputmode="decimal" value="${esc(s.draft)}" placeholder="Enter a number"><small id="answerError" class="error" role="status"></small>` :
    `<strong>Select ${type==='MSQ'?'all that apply':'one option'}</strong>`+
    [...'ABCD'].map(c=>`<label class="option"><input type="${type==='MSQ'?'checkbox':'radio'}" name="option" value="${c}" ${s.draft.includes(c)?'checked':''}>${c}</label>`).join('');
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
  const max=rows.reduce((n,r)=>n+(r.q.key?r.q.marks:0),0);
  const score=Number(rows.reduce((n,r)=>n+r.points,0).toFixed(2));
  const answered=s.answers.filter(Boolean).length;
  const correct=rows.filter(r=>r.label==='Correct').length;
  const missed=rows.filter(r=>r.label==='Incorrect').length;
  history.unshift({title:s.title,at:Date.now(),score,max,answered,count:rows.length});
  try {localStorage.setItem(storeKey,JSON.stringify(history.slice(0,50)));}catch {}
  app.innerHTML=`<main class="results"><div class="result-tools">${themeButton()}</div><section class="hero"><div><div class="eyebrow">${expired?'Time expired':'Test submitted'}</div><h1>${max?`${score} / ${max} marks`:'Responses saved'}</h1><p>${esc(s.title)}${max && rows.some(r=>!r.q.key)?' · Score covers questions matched to the key.':''}</p></div></section>
  <div class="stats"><div class="card"><b>${answered}/${rows.length}</b>Answered</div>${max?`<div class="card"><b>${correct}</b>Correct</div><div class="card"><b>${missed}</b>Incorrect</div>`:''}<div class="card"><b>${rows.length-answered}</b>Unanswered</div></div>
  <div class="row" style="margin:0 0 15px"><button class="btn primary" id="home">Back to practice</button><button class="btn" id="export">Download responses</button></div>
  <section class="card"><h2>Review responses</h2><div class="resultRows">${rows.map(({q,value,label,points},i)=>`<div><strong>Q${i+1}${q.year?` <small>· ${q.year} Q${q.n}</small>`:''}</strong><span>Your answer · ${esc(value || '—')}</span><span>Key · ${esc(q.key || '—')}</span><span>${label}${q.key?` · ${Number(points.toFixed(2))}`:''}</span></div>`).join('')}</div></section></main>`;
  $('#home').onclick=()=>{s.doc?.destroy();dashboard(page === 'Subjects' ? 'Subjects' : 'Practice');};
  $('#export').onclick=()=>{
    const csv=[['Question','Paper','Source question','Type','Response','Key','Status','Marks'],...rows.map(({q,value,label,points},i)=>[i+1,q.paper || '',q.n,q.type || s.answers[i]?.type,value,q.key,label,q.key?points.toFixed(2):''])].map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='gate-mock-responses.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
}
window.addEventListener('beforeunload',e=>{
  if(session && !session.finished){e.preventDefault();e.returnValue='';}
});
dashboard();
