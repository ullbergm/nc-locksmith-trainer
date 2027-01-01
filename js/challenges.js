/* Extra games share a small round player. Submitted answers and deadlines
   are saved immediately. Timers use wall time and stop with their screen. */
function Challenges({game:g, view, q, on, page, esc, save, toast, newDay, awards, explanation, visit}) {
  const { modes, selected, answer, star, starAll } = Training;
  const { bank, shuffled } = Vault;
  const { cases, lists, riddles, reasons } = FieldBook;
  const steps = [0,100,200,300,500,1000,2000,4000,8000,16000,32000,64000,125000,250000,500000,1000000];
  const money = n => '$'+n.toLocaleString('en-US');
  const total = r => r.results.reduce((s,x)=>s+x.points,0);
  const hits = r => r.results.filter(x=>x.points>0).length;
  const quick = k => ['clock','minute','duel'].includes(k);
  const timer = k => ['clock','minute','dump'].includes(k);
  const time = ms => (Math.max(0,ms)/1000).toFixed(1)+' s';
  const activity = (k,label) => `<button class="btn" data-activity="${k}">${label}</button>`;
  const options = rows => rows.map(([title],i) => `<option value="${i}">${esc(title)}</option>`).join('');
  const chosen = () => Number(q('[data-set]')?.value || 0);
  const permutation = (a,n) => Array.isArray(a) && a.length === n && a.every((v,i) => Number.isInteger(v) && v >= 0 && v < n && a.indexOf(v) === i);
  const counts = n => Number.isSafeInteger(n) && n>=0;
  const topicName = n => QUESTION_BANK.find(c=>c.section===n)?.sectionName || 'All topics';

  // The versioned link contains only the draw seed, topic, score and time.
  function decode(value) {
    if (typeof value !== 'string' || !/^v1-\d{1,2}-\d{1,9}-\d{1,2}-\d{1,13}$/.test(value)) return;
    const [,topic,seed,score,ms] = value.split('-').map(Number);
    if (topic<=13 && score<=10 && seed && ms) return {topic,seed,score,ms};
  }
  function duelDeck(topic,seed) {
    const ids = QUESTION_BANK.filter(c=>!topic || topic===c.section).map(c=>c.id);
    let state=seed;
    for (let i=ids.length-1;i>0;i--) {
      state = (state*16807)%2147483647;
      const j = state%(i+1);
      [ids[i],ids[j]] = [ids[j],ids[i]];
    }
    return ids.slice(0,10);
  }
  function valid(k,r) {
    if (!r || !counts(r.started) || r.key!==k || !counts(r.set) || !Array.isArray(r.deck) ||
        !r.deck.length || r.deck.length>QUESTION_BANK.length || !r.deck.every(id=>bank.has(id)) ||
        !Array.isArray(r.results) || r.results.length>r.deck.length ||
        !r.results.every((x,i)=> x && counts(x.points) && x.points<=100 && x.id===r.deck[i] &&
          typeof x.choice==='string' && typeof x.detail==='string') ||
        !counts(r.end) || !counts(r.finished) || !counts(r.clues) || r.clues>3 ||
        typeof r.draft!=='string' || (r.branch && k==='cases' && !r.results.length) ||
        !permutation(r.order,4) || !permutation(r.reasons,3) || !Array.isArray(r.used) ||
        (r.feedback && !r.results.length) || (!r.finished && !r.feedback && r.results.length>=r.deck.length)) return false;
    switch (k) {
      case 'mystery': return r.deck.every(id=>riddles[id]);
      case 'why': return r.deck.every(id=>reasons[id]) && (r.first===null || [0,1,2,3].includes(r.first));
      case 'cases': return !!cases[r.set] && r.deck.length===4;
      case 'final': return r.deck.length===15 && bank.has(r.spare);
      case 'dump': return !!lists[r.set] && r.deck.join()===lists[r.set][2].map(x=>x[0]).join() &&
        Array.isArray(r.found) && r.found.every(id=>r.deck.includes(id)) && new Set(r.found).size===r.found.length;
      case 'duel': return counts(r.set) && r.set<=13 && counts(r.seed) && r.seed>0 && r.seed<1e9 && r.deck.join()===duelDeck(r.set,r.seed).join();
      default: return true;
    }
  }
  const saved = k => valid(k,g.sessions[k]) ? g.sessions[k] : null;
  const clockLeft = r => r.end-Date.now();
  function tick(r) {
    const el = q('[data-timer]');
    if (!el) return;
    const update = () => {
      if (!el.isConnected || r.finished || newDay()) return;
      const left = clockLeft(r);
      if (timer(r.key) && left<=0) return finish(r);
      el.textContent = timer(r.key) ? Math.ceil(left/1000)+'s' : time(Date.now()-r.started);
      el.classList.toggle('urgent',timer(r.key) && left<=10000);
      setTimeout(update,100);
    };
    setTimeout(update,0);
  }
  function drawDeck(k,set,seed) {
    if (k==='duel') return duelDeck(set,seed);
    if (k==='dump') return lists[set][2].map(x=>x[0]);
    if (k==='cases') return cases[set][2].map(x=>x[0]);
    if (k==='mystery' || k==='why') return shuffled(Object.keys(k==='why'?reasons:riddles)).slice(0,5);
    if (k==='review' || k==='focus') return g.plan[k].slice();
    const cards=Growth.adapt(g,selected()).map(id=>Vault.bank.get(id));
    if (k==='final') {
      const difficulty = c=> Vault.value(Store.load().cards[c.id],Date.now()) +
        (Vault.weak(g,c.id)?40:0) + Math.min(42,c.choices.join('').length/8);
      return cards.slice(0,16).sort((a,b)=>difficulty(a)-difficulty(b)).map(c=>c.id);
    }
    return (k==='teach' ? cards.slice(0,5) : cards).map(c=>c.id);
  }
  function resetCard(r) {
    r.order=shuffled([0,1,2,3]);
    r.reasons=shuffled([0,1,2]);
    r.first=null;
    r.clues=0;
    r.feedback=false;
    r.manual=false;
    r.half=false;
    r.draft='';
    r.shown=false;
  }
  function begin(key,set=0,invite='') {
    if (newDay()) return;
    const seed=decode(invite)?.seed || 1+Math.floor(Math.random()*999999999);
    const started=Date.now();
    const r={ key,set,seed,invite,started,end:started+(key==='clock'?120000:60000),
      deck:drawDeck(key,set,seed),results:[],used:[],finished:0,found:[] };
    if (key==='final') r.spare=r.deck.splice(7,1)[0];
    resetCard(r);
    g.sessions[key]=r;
    save();
    render(r);
  }
  const intros = {
    mystery:'Five mystery terms. Identify each from one clue for 100 points. Each extra clue costs 25 points. Try once or reveal the answer.',
    final:'Climb 15 questions from familiar to challenging. One miss ends the game. Lock in fictional winnings at questions 5 and 10. Each lifeline works once. Earn 25 XP per hit.',
    clock:'Start with two minutes. Each hit adds 5 seconds and 25 XP. A miss costs 10 seconds. Race through the selected cards until time runs out.',
    minute:'One minute. Review as many of your selected cards as you can for 25 XP each. Check your misses at the end.',
    why:'Choose an answer, then choose the reason it works. Earn 50 points only if both are right. Five cards.',
    teach:'Explain five answers in your own words before comparing with the card. Grade yourself honestly for 25 XP per match. Your drafts stay in this profile.',
    dump:'Recall as many terms from a category as you can in 60 seconds. Type one at a time. Specific terms earn more. Synonyms count once.',
    cases:'Take a four-step service call. A wrong decision changes the next job on the ticket. Earn up to $400 in shop cash and a five-star rating.',
    duel:'Play ten cards, then send a link. Friends on the same bank get the same questions. Most correct wins, with elapsed time as the tiebreaker.',
  };
  function menu(k) {
    const r=saved(k);
    const paused=r && !r.finished;
    const invite = new URLSearchParams(location.search).get('duel');
    const opponent = decode(invite);
    const incoming = k==='duel' && opponent && r?.invite!==invite;
    const rows = k==='dump' ? lists : cases;
    const select = k==='duel' ? `<label>Topic<select data-set>${options(Array.from({length:14},(_,i)=>[topicName(i)]))}</select></label>`
      : ['cases','dump'].includes(k) ? `<label>${k==='cases'?'Case':'Category'}<select data-set>${options(rows)}</select></label>` : '';
    const badge = {final:'15 rounds · $1,000,000',clock:'120 seconds',minute:'60 seconds',cases:'3 case files',dump:lists.length+' categories · 60s',duel:'10 cards · Share a link'}[k] || '5 cards';
    page(modes[k],`<div class="v-strip"><b>${badge}</b><span>Best · ${g.ledger[k].best} pts</span></div>
      <p>${intros[k]}</p>
      ${timer(k) || k==='duel' ? '<p class="v-note">Time keeps running if you leave.</p>' : ''}
      ${k==='duel' && invite && !opponent ? '<p>That challenge link is invalid. Start a new draw below.</p>' : ''}
      ${incoming ? `<div class="v-upgrade"><strong>${esc(topicName(opponent.topic))} · Beat ${opponent.score}/10 in ${time(opponent.ms)}</strong>
        <p>${paused?'Finish your current round first.':'The timer starts when you accept.'}</p>
        <button class="btn primary" data-accept ${paused?'disabled':''}>Accept challenge</button></div>` : ''}
      ${paused ? `<button class="btn primary" data-resume>${timer(k) && clockLeft(r)<=0 ? 'See results' : 'Resume round'}${['dump','cases'].includes(k) ? ' · '+esc(rows[r.set][0]) : ''}</button>` :
        `<div class="v-controls">${select}<button class="btn primary" data-begin>Start ${k==='cases'?'case':k==='duel'?'new challenge':'round'} →</button>
        ${r ? '<button class="btn" data-resume>Last results</button>':''}</div>`}
      ${k==='cases' ? activity('market','Visit my shop') : ''}`);
    on('[data-begin]',()=>begin(k,chosen()));
    on('[data-resume]',()=>render(r));
    on('[data-accept]',()=>begin(k,opponent.topic,invite));
  }
  function coachTask(k) {
    const r=saved(k);
    if (r && !r.finished) {
      if (k==='dump' && r.set!==g.plan.category) toast('Finish your open category first, then return for today’s category.');
      return render(r);
    }
    begin(k,k==='dump'?g.plan.category:0);
  }
  function render(r) {
    if (newDay()) return;
    visit('challenge',r.key);
    if (r.finished) return results(r);
    if (timer(r.key) && clockLeft(r)<=0) return finish(r);
    if (r.key==='dump') return dump(r);
    if (r.feedback) return feedback(r);
    question(r);
  }
  const bar = r => `<div class="v-strip"><b>${total(r)} pts</b>
    <span>${r.key==='dump' ? r.found.length+' / '+r.deck.length+' found' : quick(r.key) ? hits(r)+' correct · '+r.results.length+' tried' : 'Card '+(r.results.length+1)+' / '+r.deck.length}</span>
    ${timer(r.key)||r.key==='duel'?'<strong data-timer></strong>':''}</div>`;
  function form(label) {
    return `<form class="v-answer"><input type="text" aria-label="${label}" placeholder="${label}" maxlength="150" autocomplete="off" spellcheck="false" required><button class="btn primary">Submit</button></form>`;
  }
  function typed(submit) {
    const el=q('.v-answer input');
    if (matchMedia('(pointer: fine)').matches) el.focus({preventScroll:true});
    q('.v-answer').onsubmit=e=>{
      e.preventDefault();
      if (el.value.trim()) submit(el.value.trim());
      el.value='';
      if (el.isConnected) el.focus();
    };
  }
  function dump(r) {
    const [title,desc,rows]=lists[r.set];
    page('Brain Dump',`${bar(r)}<h2>${title}</h2><p>${desc}</p>${form('Enter a term')}
      <p role="status" data-message>Press Enter after each term.</p>
      <div class="v-words"></div><button class="btn" data-end>Finish & review</button>`);
    const update = () => {
      q('.v-strip b').textContent = rows.filter(x=>r.found.includes(x[0])).reduce((s,x)=>s+x[1],0)+' pts';
      q('.v-strip span').textContent = r.found.length+' / '+rows.length+' found';
      q('.v-words').innerHTML=rows.filter(x=>r.found.includes(x[0])).map(([,pts,label])=>`<span>${label} +${pts}</span>`).join('');
    };
    update();
    tick(r);
    typed(value=>{
      if (newDay()) return;
      if (clockLeft(r)<=0) return finish(r);
      const word=Vault.normalized(value).replace(/^key(?=bow|shoulder|tip|blade|bitting)/,'');
      const match=rows.find(row=>row.slice(2).some(alias=>Vault.normalized(alias)===word));
      if (!match || r.found.includes(match[0])) {
        q('[data-message]').textContent=match?'Already counted. Try another.':'Outside this list. Try another term.';
        return;
      }
      r.found.push(match[0]);
      Training.signal(g,true);
      save();
      if (r.found.length===rows.length) return finish(r);
      q('[data-message]').textContent=match[2]+' · +'+match[1]+' pts';
      update();
    });
    on('[data-end]',()=>finish(r));
  }

  function question(r) {
    const k=r.key, i=r.results.length;
    const card=bank.get(r.deck[i]);
    const reasoning=k==='why' && r.first!==null;
    const prompt=k==='cases' ? cases[r.set][2][i][r.branch?3:1] : card.question;
    const choices=reasoning ? reasons[card.id] : card.choices;
    const order=reasoning ? r.reasons : r.half ? r.order.slice(r.order.indexOf(card.answer)<2?0:2,r.order.indexOf(card.answer)<2?2:4) : r.order;
    let body=`${bar(r)}
      ${k==='final'? `<h2>For ${money(steps[i+1])}</h2>
        <div class="v-steps">${steps.slice(1).map((v,j)=>`<i class="${j===i?'active':j<i?'hit':''}">${j+1}</i>`).join('')}</div>
        <p>Guaranteed · ${money(steps[5*Math.floor(i/5)])}</p>
        <div class="v-controls">${['50/50','Consult manual','Replace card'].map((label,n)=>`<button class="btn" data-aid="${n}" ${r.used.includes(n)?'disabled':''}>${label}</button>`).join('')}</div>
        ${r.manual?`<div class="v-hint">Reference · ${explanation(card)}</div>`:''}`:''}
      ${k==='cases'?`<h2>${cases[r.set][0]}</h2><p>${cases[r.set][1]}</p><div class="v-ticket">Step ${i+1} · ${r.branch?'Complication':'Service ticket'}<b>${5-i+hits(r)} / 5 stars</b></div>`:''}
      ${quick(k)&&i?`<p role="status" class="v-last">${r.results.at(-1).points?'Correct · +25 pts'+(k==='clock'?' · +5s':''):'Miss'+(k==='clock'?' · −10s':'')+' · '+esc(answer(r.results.at(-1).id))}</p>`:''}`;
    if (k==='mystery') {
      body+=`<h2>What am I? · ${100-r.clues*25} pts</h2>
        <ol class="v-clues">${riddles[card.id].slice(0,r.clues+1).map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
        ${form('Your answer')}<div class="v-controls">
        <button class="btn" data-clue ${r.clues===3?'disabled':''}>Next clue · −25 pts</button>
        <button class="btn" data-reveal>Reveal · 0 pts</button></div>`;
    } else if (k==='teach') {
      body+=`<h2>${esc(prompt)}</h2>${r.shown ? `<p>Your explanation · ${esc(r.draft)}</p>
        <div class="v-hint"><strong>${esc(answer(card.id))}</strong>${explanation(card)}</div>
        <p>Did you include the main idea and explain why?</p>
        <button class="btn primary" data-grade>Yes, matched</button><button class="btn" data-again>Needs review</button>`:
        `<form data-teach><label>Explain the answer in your own words<textarea rows="5" required maxlength="500">${esc(r.draft)}</textarea></label><button class="btn primary">Compare explanation</button></form>`}`;
    } else {
      body+=`<h2 class="qtext">${esc(prompt)}</h2>
        ${reasoning?`<p>Your answer · ${esc(card.choices[r.first])}</p><h2>Which reason supports it?</h2>`:''}
        <div class="choices">${order.map((n,j)=>`<button class="choice" data-pick="${n}"><kbd>${j+1}</kbd>${esc(choices[n])}</button>`).join('')}</div>`;
    }
    page(modes[k],body);
    if (timer(k)||k==='duel') tick(r);
    if (k==='mystery') {
      q('input').value=r.draft;
      typed(v=>submit(r,Vault.matches(card,v),v));
      on('[data-reveal]',()=>submit(r,false,'Revealed'));
      on('[data-clue]',()=>{ r.draft=q('input').value; r.clues++; save(); render(r); });
    }
    if (q('[data-teach]')) {
      q('textarea').oninput=e=>{ r.draft=e.target.value; save(); };
      q('[data-teach]').onsubmit=e=>{
        e.preventDefault();
        r.draft=q('textarea').value.trim();
        if (!r.draft) return;
        r.shown=true; save(); render(r);
      };
    }
    on('[data-grade]',()=>submit(r,true,r.draft));
    on('[data-again]',()=>submit(r,false,r.draft));
    view.querySelectorAll('[data-aid]').forEach(b=>b.onclick=()=>{
      const n=Number(b.dataset.aid);
      if (r.used.includes(n)) return;
      r.used.push(n);
      if (n===0) r.half=true;
      if (n===1) r.manual=true;
      if (n===2) { r.deck[i]=r.spare; resetCard(r); }
      save(); render(r);
    });
    view.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{
      const n=Number(b.dataset.pick);
      if (k==='why' && !reasoning) { r.first=n; save(); render(r); return; }
      if (reasoning) {
        const detail=(r.first===card.answer?'Answer correct':'Answer missed')+' · '+(n===0?'reason correct':'reason missed')+' — '+choices[n];
        submit(r,r.first===card.answer && n===0,card.choices[r.first],detail);
      } else submit(r,n===card.answer,choices[n]);
    });
  }
  function record(r,id,points,choice,detail='',quiet=false) {
    r.results.push({id,points,choice:choice.slice(0,500),detail});
    Training.track(g,r.key,id,!!points,choice,quiet);
    g.xp+=points;
    if (points) {
      g.right++;
      g.missed=g.missed.filter(x=>x!==id);
    }
    else {
      if (!g.missed.includes(id)) g.missed.push(id);
      g.retries[id] ||= 12.5;
    }
  }
  function submit(r,ok,choice,detail) {
    if (newDay() || r.finished || r.feedback) return;
    const k=r.key;
    if (timer(k) && clockLeft(r)<=0) return finish(r);
    const id=r.deck[r.results.length];
    const price=k==='why'?50:k==='mystery'?100-r.clues*25:25;
    record(r,id,ok?price:0,choice,detail);
    if (k==='clock') r.end+=ok?5000:-10000;
    if (k==='cases' && r.results.length<4) {
      r.branch=!ok;
      r.deck[r.results.length]=cases[r.set][2][r.results.length][ok?0:2];
    }
    if (r.results.length===r.deck.length || (k==='final' && !ok) || (timer(k) && clockLeft(r)<=0)) return finish(r);
    r.feedback=!quick(k);
    if (!r.feedback) resetCard(r);
    awards(); save(); render(r);
  }
  function review(r,x) {
    const c=bank.get(x.id);
    return `<p>${x.choice?'Your response · '+esc(x.choice):'Missed term'}</p>
      ${x.detail ? `<p>${esc(x.detail)}</p>`:''}
      ${['dump','cases','mystery'].includes(r.key)?`<p>Study card · ${esc(c.question)}</p>`:''}
      <strong>${esc(answer(x.id))}</strong>
      ${r.key==='why'?`<p>Reason · ${esc(reasons[x.id][0])}</p>`:''}
      ${explanation(c)}${star(x.id)}`;
  }
  function feedback(r) {
    const x=r.results.at(-1);
    page(modes[r.key],`<div class="explain ${x.points?'okbg':'wrongbg'}"><b>${x.points?'Correct · +'+x.points+' pts':'Needs review'}</b>
      ${review(r,x)}</div><button id="next" class="btn primary">Continue →</button>`);
    on('#next',()=>{resetCard(r); save(); render(r);});
  }
  function finish(r) {
    if (newDay() || r.finished) return;
    r.finished=Date.now();
    if (r.key==='dump') {
      const rows=lists[r.set][2];
      for (const [id,points,label] of rows) record(r,id,r.found.includes(id)?points:0,r.found.includes(id)?label:'','',true);
      if (r.set===g.plan.category && r.found.length) Training.complete(g,'dump');
    }
    if (r.key==='cases') {g.cash+=100*hits(r); g.rep+=hits(r);}
    Training.finish(g,r.key,total(r));
    awards(); save(); results(r);
  }
  function results(r) {
    const k=r.key;
    const n=hits(r);
    const ms=Math.max(1,r.finished-r.started);
    const misses=r.results.filter(x=>!x.points).map(x=>x.id);
    const rival=decode(r.invite);
    const url=new URL(location.href);
    url.search=''; url.hash='duel';
    url.searchParams.set('duel',`v1-${r.set}-${r.seed}-${n}-${ms}`);
    const verdict=rival && (n-rival.score || rival.ms-ms);
    const extra={
      final:`<h2>${money(steps[n===15?15:5*Math.floor(n/5)])} in virtual winnings</h2><p>${n===15?'You climbed all 15 steps.':'You keep your last guaranteed checkpoint.'}</p>`,
      cases:`<h2>Customer satisfaction · ${n+1}/5</h2><p>+${money(n*100)} shop cash · +${n} reputation</p>${activity('market','Visit my shop')}`,
      dump:r.found.length?'':'<p>Find at least one term to count this round toward your plan.</p>',
      duel:`<h2>${esc(topicName(r.set))} · ${time(ms)}</h2>
        ${rival ? `<p>${verdict===0?'Tie':verdict>0?'You won':'Friend won'} · Friend scored ${rival.score}/10 in ${time(rival.ms)}</p>`:''}
        <label>Challenge link<input readonly data-link value="${esc(url.href)}"></label>
        <button class="btn" data-share>Copy challenge link</button>
        <p>Includes your score and time. Share with a friend who can access this site. Scores are self-reported.</p>`,
    };
    page(modes[k],`<div class="v-strip"><b>${n} / ${r.results.length} correct</b><span>+${total(r)} XP</span></div>
      ${extra[k]||''}
      <div class="v-controls">${activity('coach','Training plan →')}
        ${['focus','review'].includes(k)?'':activity(k,'Play again') }${starAll(misses)}</div>
      <h2>Round review</h2>${r.results.map((x,i)=>{
        const label=k==='dump'?lists[r.set][2][i][2]:bank.get(x.id).question;
        return `<details ${x.points?'':'open'}><summary>${x.points?'+'+x.points:'Miss'} · ${esc(label)}</summary>${review(r,x)}</details>`;
      }).join('')}`);
    on('[data-share]',async()=>{
      try { await navigator.clipboard.writeText(url.href); toast('Challenge link copied.'); }
      catch { q('[data-link]')?.select(); }
    });
  }
  const screens=Object.fromEntries(Object.keys(intros).map(k=>[k,()=>menu(k)]));
  function resumeChallenge(key) {
    const r=saved(key);
    if (!r || !(Object.hasOwn(intros,key) || key==='focus' || key==='review')) return false;
    render(r);
    return true;
  }
  return { ...screens,coachTask,resumeChallenge };
}
