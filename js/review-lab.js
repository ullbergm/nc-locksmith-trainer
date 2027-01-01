/* The engine archives exam totals. Capture just the most recent paper
   for topic feedback, without changing the engine or grading a second time. */
const ReviewLab=(()=>{
  let paper;
  const read=()=>{
    try {
      const s=JSON.parse(sessionStorage.getItem(EXAM_CONFIG.sessionKey));
      if (s?.mode==='exam' && Array.isArray(s.queue) && Array.isArray(s.answers)) return s;
    } catch { /* The visible results still carry the missed questions. */ }
  };
  const root=document.querySelector('#view');
  root.addEventListener('click',e=>{
    const b=e.target.closest('.quiz .choice[data-i]');
    if (!b) return;
    paper=read();
    if (paper) paper.answers.push({id:paper.queue[paper.pos],picked:Number(b.dataset.i)});
  },true);
  function inspect(view) {
    if (view.querySelector('.quiz')) {paper=read();return;}
    const result=view.querySelector('.examresult');
    if (!result || result.querySelector('[href="#autopsy"]')) {paper=null;return;}
    const exam=Store.load().exams.at(-1);
    if (!exam) return;
    const rows=[];
    const choices=new Map(paper?.answers.map(a=>[a.id,a.picked]));
    if (paper?.queue.length===exam.total && paper.queue.every(id=>Vault.bank.has(id))) {
      for (const id of paper.queue) rows.push({id,picked:choices.get(id)??-1});
    } else {
      for (const el of result.querySelectorAll('.missitem')) {
        const c=QUESTION_BANK.find(c=>c.question===el.querySelector('.q').textContent);
        if (c) rows.push({id:c.id,picked:c.choices.indexOf(el.querySelector('.you').textContent.replace(/^Your answer: /,''))});
      }
    }
    paper=null;
    const g=Store.appData('play');
    g.autopsy={date:exam.date,rows};
    Store.save();
    const link=document.createElement('a');
    link.href='#autopsy';link.className='btn primary';link.textContent='Exam Autopsy · Review by topic →';
    result.querySelector('.examtime').after(link);
  }
  const clean=Vault.normalized;
  const facts=new Map();
  for (const [,,rows] of FieldBook.lists) {
    for (const [id,,term,...aliases] of rows) {
      for (const s of [term,...aliases]) {
        const key=clean(s);
        facts.set(key,facts.has(key)&&facts.get(key)!==id?null:id);
      }
    }
  }
  // Compare a named distractor to its own definition where possible.
  // Otherwise isolate the differing words and quote the bank's evidence.
  function contrast(card,alt) {
    const right=card.choices[card.answer];
    const related=Vault.bank.get(facts.get(clean(alt)));
    if (related && related!==card && clean(alt)!==clean(right)) return related.explanation;
    const matches=QUESTION_BANK.filter(c=>c!==card && c.section===card.section &&
      Object.hasOwn(RECALL,c.id) && clean(c.choices[c.answer])===clean(alt) && /[a-z]{3}/i.test(alt));
    if (matches.length===1) return matches[0].explanation;
    const words=s=>new Set(s.toLowerCase().match(/[a-z0-9]+/g)||[]);
    const a=words(alt), b=words(right);
    const diff=[...a].filter(x=>!b.has(x) && (x.length>3||/\d/.test(x)));
    const sentences=card.explanation.split(/(?<=[.!?])\s+(?=[A-Z])/);
    const score=s=>{
      const set=words(s);
      return diff.filter(w=>set.has(w)).length*2+[...set].filter(w=>w.length>3 && !a.has(w) && b.has(w)).length;
    };
    return sentences.sort((x,y)=>score(y)-score(x))[0];
  }
  function difference(alt,correct) {
    const a=alt.split(/\s+/),b=correct.split(/\s+/);
    const same=(x,y)=>x.toLowerCase()===y.toLowerCase();
    while (Math.min(a.length,b.length)>1 && same(a[0],b[0])) {a.shift();b.shift();}
    while (Math.min(a.length,b.length)>1 && same(a.at(-1),b.at(-1))) {a.pop();b.pop();}
    return [a.join(' '),b.join(' ')];
  }
  const button=c=>`<button class="v-rank" data-contrast="${c.id}" aria-expanded="false">Compare the other choices</button><div class="choice-notes" hidden></div>`;
  function wire(view) {
    view.querySelector('.vault').addEventListener('click',e=>{
      const b=e.target.closest('[data-contrast]');
      if (!b) return;
      const node=b.nextElementSibling;
      const card=Vault.bank.get(b.dataset.contrast);
      node.hidden=!node.hidden;
      b.setAttribute('aria-expanded',String(!node.hidden));
      if (node.children.length) return;
      const correct=card.choices[card.answer];
      const text=(tag,content)=>{
        const el=document.createElement(tag);el.textContent=content;node.append(el);
      };
      text('strong','Answer · '+correct);
      const evidence=new Map();
      for (const [i,alt] of card.choices.entries()) {
        if (i===card.answer) continue;
        const reason=contrast(card,alt);
        if (!evidence.has(reason)) evidence.set(reason,[]);
        evidence.get(reason).push(alt);
      }
      for (const [reason,alts] of evidence) {
        for (const alt of alts) {
          const [before,after]=difference(alt,correct);
          text('h4',alt);
          if (before!==alt || after!==correct) text('p','Correction · '+before+' → '+after);
        }
        text('p',reason);
      }
    });
  }
  function screens({game:g,page,esc,explanation,launch,on}) {
    function autopsy() {
      const exam=Store.load().exams.at(-1);
      const next='<a class="btn" href="#exam">Take a mock exam →</a>';
      if (!exam || exam.date!==g.autopsy?.date || !Array.isArray(g.autopsy.rows)) {
        page('Exam Autopsy',`<p>Finish a mock exam to see your topic scores and build a recovery round from your latest paper.</p>${next}`);return;
      }
      const rows=g.autopsy.rows.filter(r=>Vault.bank.has(r?.id) && [-1,0,1,2,3].includes(r.picked));
      const hit=r=>Vault.bank.get(r.id).answer===r.picked;
      const byTopic=new Map();
      for (const r of rows) {
        const c=Vault.bank.get(r.id);
        if (!byTopic.has(c.section)) byTopic.set(c.section,{name:c.sectionName,items:[],lost:0});
        const group=byTopic.get(c.section);
        group.items.push(r);
        if (!hit(r)) group.lost++;
      }
      const groups=[...byTopic.values()].sort((a,b)=>b.lost-a.lost || a.items.length-b.items.length);
      const misses=groups.flatMap(group=>group.items.filter(r=>!hit(r)));
      const ids=misses.map(r=>r.id);
      const left=misses.filter(r=>r.picked===-1).length;
      const full=rows.length===exam.total;
      const answered=exam.total-left;
      const recovery=g.trials.rescue;
      const same=recovery?.exam===exam.date;
      page('Exam Autopsy',`<div class="v-strip"><b>${exam.correct} / ${exam.total}</b><span>${esc(exam.type)}</span>
        <span>${new Date(exam.date).toLocaleDateString()}</span></div>
        <p>${full?`${ids.length-left} missed · ${left} unanswered${answered?' · '+Math.round(exam.seconds/answered)+'s per answer':''}`:'Only the missed questions were available for review.'}</p>
        ${ids.length?`<h2>Start with ${esc(groups[0].name)}</h2>
          <p>${groups[0].lost} point${groups[0].lost===1?'':'s'} to recover in this topic. ${left?'Try a timed session to work on pacing.':'Review each miss, then try it again from memory.'}</p>
          ${same && recovery.finished?`<p>Last recovery · ${recovery.answers.filter(a=>a.hit).length} / ${ids.length} correct</p>`:''}
          <div class="v-controls"><button class="btn primary" data-rescue>${same && !recovery.finished?'Resume':'Start'} recovery · ${ids.length} card${ids.length===1?'':'s'} →</button>
            ${Training.starAll(ids)}${left?'<button class="btn" data-activity="session">Timed session</button>':''}</div>`:
          exam.correct===exam.total?'<h2>Perfect paper</h2>':'<p>There are no saved questions for this paper.</p>'}
        <h2>Topic review</h2>
        ${groups.map(t=>`<details><summary>${esc(t.name)} · ${full?(t.items.length-t.lost)+' / '+t.items.length+' correct':t.lost+' missed'}</summary>
        ${t.items.filter(r=>!hit(r)).map(r=>{
          const c=Vault.bank.get(r.id);
          return `<h3>${esc(c.question)}</h3><p>${r.picked===-1?'Unanswered':'You chose '+esc(c.choices[r.picked])}</p>
            <b>${esc(c.choices[c.answer])}</b>${explanation(c)}${Training.star(c.id)}`;
        }).join('')||'<p>All correct.</p>'}</details>`).join('')}${next}`);
      on('[data-rescue]',()=>launch('rescue',{ids,exam:exam.date}));
    }
    return {autopsy};
  }
  return {inspect,wire,screens,button};
})();
