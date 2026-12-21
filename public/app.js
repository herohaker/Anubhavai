'use strict';
const by = id => document.getElementById(id);
const input = by('input'), out = by('output'), state = by('status');
const run = by('run'), copy = by('copy'), tone = by('tone');
const max = 10000;
const copyText = text => navigator.clipboard.writeText(text);
const examples = {
 humanize: 'In the modern digital landscape, it is essential to leverage effective communication strategies. Individuals can achieve meaningful improvements by utilizing straightforward language and keeping their audience at the forefront of every decision.',
 detect: 'In today’s fast-paced world, effective communication plays a pivotal role in success. It is important to note that clear language fosters meaningful connections. When I rewrote the notice for our building, I cut three paragraphs and put the water shutoff time in the first line.'
};
let mode = 'humanize', current = '', pending = null;
function el(tag, text, cls) { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; if (cls) node.className = cls; return node; }
function count() {
 const s = input.value.trim(), n = s ? s.split(/\s+/u).length : 0;
 by('counts').textContent = n + ' ' + (n === 1 ? 'word' : 'words') + ' · ' + input.value.length.toLocaleString('en-US') + ' / 10,000 characters';
 run.disabled = !s || Boolean(pending);
 by('clear').disabled = !input.value;
}
function reset() {
 current = ''; copy.disabled = true;
 const empty = el('div', undefined, 'empty');
 empty.append(el('span', mode === 'detect' ? '◎' : '✦'),el('strong', mode === 'detect' ? 'Your analysis will appear here' : 'Your rewrite will appear here'),el('p', 'Start with a few lines in the editor.'));
 out.replaceChildren(empty);
}
function setMode(next) {
 if (pending) { pending.abort(); pending = null; }
 mode = next; const detect = mode === 'detect';
 const word = el('em', detect ? 'AI-like?' : 'like you.');
 by('title').replaceChildren(document.createTextNode(detect ? 'Does it sound ' : 'Make it sound '),word);
 by('intro').textContent = detect ? 'Review patterns that can make writing sound AI-generated. See sentence-level signals, not a verdict about authorship.' : 'Turn stiff, generic writing into clearer text with a natural voice. Keep your ideas. Lose the awkward phrasing.';
 by('result-title').textContent = detect ? 'Detection result' : 'Your rewritten text';
 by('result-note').textContent = detect ? 'Style signals can be wrong. Never treat them as proof.' : 'Same meaning, more natural wording';
 by('tone-label').hidden = detect; by('detector-note').hidden = !detect;
 by('run-label').textContent = detect ? 'Check for AI' : 'Humanize text';
 document.title = 'अनुभव Humanizer AI | ' + (detect ? 'AI Detector' : 'Write more naturally');
 document.querySelectorAll('[data-mode]').forEach(a=>{const active=a.dataset.mode===next; a.classList.toggle('active',active); if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 state.textContent = ''; reset(); count();
}
function setInput(s) { if (pending) { pending.abort(); pending = null; by('run-label').textContent = mode === 'detect' ? 'Check for AI' : 'Humanize text'; } input.value = s.slice(0,max); state.textContent = s.length > max ? 'Text was trimmed to 10,000 characters.' : ''; reset(); count(); }
document.querySelectorAll('[data-mode]').forEach(a=>a.addEventListener('click', e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
 e.preventDefault(); if(mode!==a.dataset.mode){ history.pushState(null,'',a.getAttribute('href')); setMode(a.dataset.mode); }
}));
function fromPath() { setMode(location.pathname === '/ai-detector' ? 'detect' : 'humanize'); }
window.addEventListener('popstate',fromPath); fromPath();
input.addEventListener('input',()=>{ if (pending) { pending.abort(); pending = null; } reset(); count(); state.textContent=''; by('run-label').textContent=mode==='detect'?'Check for AI':'Humanize text'; });
by('clear').addEventListener('click',()=>{setInput('');input.focus();});
by('sample').addEventListener('click',()=>{setInput(examples[mode]);input.focus();});
by('paste').addEventListener('click',async()=>{try{setInput(await navigator.clipboard.readText());}catch{state.textContent='Clipboard access unavailable. Paste directly in the editor.';}input.focus();});
by('upload').addEventListener('click',()=>by('file').click());
by('file').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 if(!/\.txt$/i.test(f.name) || f.size>60000){state.textContent='Choose a plain .txt file under 60 KB.';return;}
 try{setInput(await f.text());input.focus();}catch{state.textContent='Could not read that file.';}
});
copy.addEventListener('click',async()=>{try{await copyText(current); state.textContent='Copied.';}catch{state.textContent='Clipboard unavailable. Select the result to copy it.';}});
function show(data){
 if(mode==='humanize'){current=data.text;out.replaceChildren(el('p',data.text,'rewrite'));}
 else{
  const card=el('div',undefined,'score');card.append(el('strong',data.score+' / 100'),el('p','AI-like style signals · ' + data.summary));out.replaceChildren(card);
  for (const s of data.signals){const row=el('div',s.sentence,'signal');row.dataset.level=s.level;row.append(el('small',s.reason));out.append(row);}
  current='AI-like style signals: '+data.score+'/100 (not proof of authorship)\n'+data.summary+'\n'+data.signals.map(s=>s.sentence+' — '+s.reason).join('\n');
 }
 copy.disabled=false;
}
run.addEventListener('click',async()=>{
 const request=new AbortController(); pending=request; reset(); count();
 state.textContent='Working…';by('run-label').textContent=mode==='detect'?'Checking…':'Rewriting…';
 try{
  const res=await fetch('/api/text',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode,text:input.value,tone:tone.value}),signal:request.signal});
  const data=await res.json();
  if(pending!==request)return;
  if(!res.ok)throw Error(data.error||'Something went wrong.');
  show(data);state.textContent='Result ready.';
 }catch(e){if(pending===request && e.name!=='AbortError')state.textContent=e.message||'Could not reach server.';}
 finally{if(pending===request){pending=null;count();by('run-label').textContent=mode==='detect'?'Check for AI':'Humanize text';}}
});
