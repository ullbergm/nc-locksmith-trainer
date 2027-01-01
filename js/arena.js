/* Campaign and standalone games use the same saved round state. Decks
   contain only bank IDs. Each submission is recorded before navigation. */
function Arena({game:g,view,q,on,save,page,esc,explanation,awards,newDay,visit,toast}) {
  const {bank,shuffled}=Vault;
  const {modes,answer,star}=Training;
  const intros={
    swipe:'Does the proposed answer fit the question? Swipe right for true or left for false. Buttons and number keys work too.',
    reverse:'Start with the answer. Which of the four prompts does it answer?',
    blind:'Try to recall the answer before seeing any choices. Write your attempt, then pick a choice to check it.',
    weak:'Practice the ten highest-priority cards in your selected exam parts. Repeat misses and fading memories come first.',
    double:'Start with 10 points at stake. After a hit, bank your points as XP or double them on the next card. A miss ends the round with zero. Eight hits bank automatically.',
    rush:'Face the five exam bosses in a row. Each takes three hits to defeat. You have five hearts for the entire run. This mode uses every exam part.',
    last:'Take on three simulated opponents with three lives each. Every miss costs a life. They improve each turn. Be the last player left or lead on lives after 20 cards.',
    escape:'You’re locked in the city archive. Solve three rooms in three minutes. Each pair of correct answers reveals a numbered clue. Use the clues in the final puzzle. Misses cost 10 seconds.',
    session:'Choose your time, subject and exercise. The clock runs while you’re away. End early at any time to review what you covered.',
    confirm:'Very quick correct responses are flagged for a second look, based on your recent response times. A fast answer can be a sign of fluency too. Recall the answer again to clear the flag.',
  };
  const keys=[...Object.keys(intros),'campaign','revisit','rescue','skill'];
  const rooms=['The mail room','The records desk','The clock tower'];
  const rivals=['Sam','Ellis','Jo'];
  const correct=r=>r.answers.filter(a=>a.hit).length;
  const score=r=>r.key==='double'?r.pot:correct(r)*25;
  const timed=r=>r.end>0;
  const partPool=p=>Vault.pool(EXAM_CONFIG.tests,p);
  const active=r=>r && !r.finished;
  function valid(k) {
    const r=g.trials[k];
    if (!keys.includes(k) || r?.key!==k || !Array.isArray(r.deck) || !r.deck.length ||
        r.deck.length>QUESTION_BANK.length || !r.deck.every(id=>bank.has(id)) ||
        !Array.isArray(r.answers) || r.answers.length>r.deck.length ||
        !r.answers.every(a=>bank.has(a?.id) && typeof a.response==='string' && typeof a.hit==='boolean') ||
        !Number.isSafeInteger(r.end) || !Number.isSafeInteger(r.pot) || !Number.isSafeInteger(r.step) ||
        !['swipe','reverse','blind','boss','quiz','mixed'].includes(r.format) ||
        !Array.isArray(r.bots) || r.bots.length!==3 || !r.bots.every(n=>Number.isInteger(n) && n>=0 && n<=3) ||
        !Array.isArray(r.codes) || r.codes.length!==3 || !r.codes.every(n=>Number.isInteger(n)&&n>=1&&n<=9) ||
        (r.feedback && !r.answers.length) || (r.finished && !Number.isSafeInteger(r.points)) ||
        (k==='rush' && r.deck.length!==35) ||
        (['campaign','revisit'].includes(k) && (r.step<0 || r.step>=Campaign.stages)) ||
        (!r.finished && !r.feedback && r.answers.length>=r.deck.length)) return null;
    return r;
  }
  function menu(k) {
    const prev=valid(k), resume=active(prev);
    const band=g.adaptive?globalThis.TrainerGames.level(g.events):'off';
    const setup=k==='session' && !resume?`<label>Length<select data-length>${[5,10,15].map(n=>`<option value="${n}">${n} minutes</option>`).join('')}</select></label>
      <label>Subject<select data-scope><option value="">Selected exam parts</option>
      ${EXAM_CONFIG.tests.filter(t=>t.key!=='full').map(t=>`<option value="${t.key}">${esc(t.name)}</option>`).join('')}</select></label>
      <label>Exercise<select data-exercise><option value="mixed">Mixed practice</option><option value="quiz">Multiple choice</option><option value="reverse">Reverse Flashcards</option><option value="blind">Blind Recall</option><option value="swipe">Swipe Right</option></select></label>`:'';
    const n=g.confirm.length;
    page(modes[k],`<div class="v-strip"><b>${k==='confirm'?n+' flagged':k==='weak'?'Top 10':'Difficulty · '+band}</b><span>Best · ${g.ledger[k].best} pts</span></div>
      <p>${intros[k]}</p>${setup}
      <div class="v-controls">${k==='confirm' && !n && !resume?'<p>No answers waiting for confirmation.</p>':
        `<button class="btn primary" data-round>${resume?'Resume':'Start'} →</button>`}
        ${prev?.finished?'<button class="btn" data-previous>Last results</button>':''}</div>
      ${k==='weak'?`<p>Each card’s priority uses its estimated recall and your recent mistakes. If there’s no history yet, we’ll start with a sample.</p>`:''}
      ${['escape','session'].includes(k)?'<p class="v-note">The countdown keeps running after you leave.</p>':''}
      <button class="btn" data-activity="history">Answer history</button>`);
    on('[data-round]',()=>launch(k,{minutes:Number(q('[data-length]')?.value),part:q('[data-scope]')?.value,format:q('[data-exercise]')?.value}));
    on('[data-previous]',()=>render(prev));
  }
  function launch(key,opts={}) {
    if (newDay()) return;
    const previous=valid(key);
    if (active(previous) && (key!=='revisit' || previous.step===opts.step) &&
      (key!=='skill' || (opts.part===previous.part && opts.rank===previous.rank)) &&
      (key!=='rescue' || previous.exam===opts.exam) &&
      (key!=='campaign' || previous.step===opts.step)) return render(previous);
    let cards=opts.part?partPool(opts.part):Training.selected();
    let size=10,end=0,deck=opts.ids;
    const step=opts.step??0;
    let format=['swipe','reverse','blind'].includes(key)?key:'quiz';
    if (key==='campaign') {
      if (step!==g.campaign.step || step>=Campaign.stages) return;
      cards=Campaign.pool(Campaign.district(step));
      format=Campaign.job(step);
      size=format==='boss'?Campaign.target(step)+2:5;
    }
    if (key==='rush') deck=Vault.parts.flatMap(part=>Growth.adapt(g,partPool(part)).slice(0,7));
    if (key==='confirm') { deck=g.confirm.slice(0,10); format='blind'; }
    if (key==='last') size=20;
    if (key==='double') size=8;
    if (key==='weak') deck=Training.priority(g,shuffled(cards)).slice(0,10).map(x=>x.id);
    if (key==='escape') {end=Date.now()+180000;size=25;}
    if (key==='session') {end=Date.now()+opts.minutes*60000; format=opts.format;size=cards.length;}
    if (key==='skill') {
      format=['swipe','blind','mixed'][opts.rank];
      if (!opts.rank) end=Date.now()+60000;
      size=[cards.length,6,12][opts.rank];
    }
    deck ||= Growth.adapt(g,cards).slice(0,size);
    if (!deck.length) return toast('No eligible cards yet.');
    const r={key,step,part:opts.part,rank:opts.rank,exam:opts.exam,deck,format,end,answers:[],pot:0,
      bots:[3,3,3],codes:shuffled([1,2,3,4,5,6,7,8,9]).slice(0,3),finished:false};
    g.trials[key]=r;
    render(r);
  }
  function formatAt(r) {
    return r.format==='mixed'?['quiz','reverse','swipe','blind'][r.answers.length%4]:r.format;
  }
  function nextID(r) {
    if (r.key!=='rush') return r.deck[r.answers.length];
    const n=Math.floor(correct(r)/3);
    return r.deck[7*n+r.answers.filter(a=>partPool(Vault.parts[n]).some(c=>c.id===a.id)).length];
  }
  function title(r) {
    if (r.key==='campaign') return Campaign.title(r.step);
    return modes[r.key];
  }
  function meter(r) {
    const hits=correct(r), n=r.answers.length, lost=n-hits;
    let label=`${hits} correct · ${n} / ${r.deck.length} answered`;
    if (r.format==='boss') label=`${Campaign.target(r.step)-hits} HP · ${3-lost} hearts`;
    if (r.key==='rush') label=`${Vault.bosses[Vault.parts[Math.floor(hits/3)]]} · ${3-hits%3} HP · ${5-lost} hearts`;
    if (r.key==='double') label=`${r.pot?'Double to '+2*r.pot:'Worth 10'} pts · ${n} / 8 hits`;
    if (r.key==='last') label=`${3-lost} lives · Round ${n+1}`;
    if (r.key==='escape') label=hits===6?'The archive exit':rooms[Math.floor(hits/2)]+' · '+(hits%2)+' / 2 hits';
    return `<div class="v-strip"><b>${label}</b>${timed(r)?'<span data-time-left></span>':''}</div>
      ${r.key==='last'?`<div class="v-words">${r.bots.map((l,i)=>`<span>${rivals[i]} · ${l?'♥'.repeat(l):'Out'}</span>`).join('')}</div>`:''}
      ${r.key==='escape'?`<div class="door-clues">${rooms.map((s,i)=>`<span>${s}<b>${hits>=(i+1)*2?r.codes[i]:'?'}</b></span>`).join('')}</div>`:''}`;
  }
  function timer(r) {
    const el=q('[data-time-left]');
    if (!el) return;
    const update=()=>{
      if (!el.isConnected || r.finished || newDay()) return;
      const left=Math.ceil((r.end-Date.now())/1000);
      if (left<=0) return finish(r,false);
      el.textContent=`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')} left`;
      setTimeout(update,200);
    };
    update();
  }
  function late(r) {
    if (r.finished || newDay()) return true;
    if (timed(r) && r.end<=Date.now()) { finish(r,false);return true; }
    return false;
  }
  function render(r) {
    visit('arena',r.key);
    if (r.finished) return results(r);
    if (late(r)) return;
    if (r.feedback) return feedback(r);
    if (r.key==='escape' && correct(r)===6) {
      page('Escape Room',`${meter(r)}<h2>Reconstruct the exit code</h2>
        <p>The clock strikes first, the post arrives second and the records are filed last. Enter the three clues in that order.</p>
        <form class="v-answer"><input aria-label="Exit code" inputmode="numeric" required pattern="[0-9]{3}" maxlength="3"><button class="btn primary">Unlock</button></form>
        <p role="status">A wrong code costs 10 seconds.</p>`);
      q('form').onsubmit=e=>{
        e.preventDefault(); if (late(r)) return;
        const [mail,desk,clock]=r.codes;
        if (q('input').value===[clock,mail,desk].join('')) return finish(r,true);
        r.end-=10000;save(); q('[role=status]').textContent='Wrong order · −10 seconds. Try again.'; q('input').select();
      };
      timer(r);return;
    }
    const id=nextID(r),card=bank.get(id), style=formatAt(r);
    const {answer:correctIndex}=card;
    let prompt=esc(card.question), choices=card.choices, correctPick=correctIndex;
    if (!Array.isArray(r.order) || r.order.length!==4 || ![0,1,2,3].every(i=>r.order.includes(i))) r.order=shuffled([0,1,2,3]);
    let order=r.order;
    if (style==='swipe') {
      if (![0,1,2,3].includes(r.claim)) r.claim=Math.random()<.5?correctIndex:order.find(i=>i!==correctIndex);
      prompt+=`<span class="proposed">${esc(card.choices[r.claim])}</span>`;
      choices=['← False','True →']; correctPick=Number(r.claim===correctIndex); order=[0,1];
    }
    if (style==='reverse') {
      prompt=`Which question has this answer?<span class="proposed">${esc(answer(id))}</span>`;
      if (!Array.isArray(r.others) || r.others.length!==3 || !r.others.every(key=>bank.has(key))) {
        const distractors=shuffled(QUESTION_BANK.filter(c=>c.section!==card.section &&
          c.choices.every(x=>Vault.normalized(x)!==Vault.normalized(answer(id)))));
        r.others=distractors.slice(0,3).map(c=>c.id);
      }
      choices=[card.question,...r.others.map(key=>bank.get(key).question)];
      correctPick=0;
    }
    const hidden=style==='blind'&&!r.attempt;
    const chips=order.map((pick,i)=>`<button class="choice" data-try="${pick}"><kbd>${i+1}</kbd>${esc(choices[pick])}</button>`).join('');
    save();
    page(title(r),`${meter(r)}
      ${r.key==='campaign'?`<p class="v-note">${Campaign.stops[Campaign.district(r.step)][0]} · ${style==='boss'?'Three misses end the battle.':'Get 3 of 5 right.'}</p>`:''}
      <h2 class="qtext ${style==='swipe'?'swipe-zone':''}">${prompt}</h2>
      ${style==='swipe'?'<p>Does the proposed answer fit? Swipe or choose below.</p>':''}
      ${hidden?`<form data-blind><label>Try from memory before seeing the choices<textarea required maxlength="300" placeholder="Write your best guess"></textarea></label>
        <button class="btn primary">Reveal choices</button></form>`:
        `${r.attempt?`<p>Your attempt · ${esc(r.attempt)}</p>`:''}<div class="choices">${chips}</div>`}
      ${r.key==='session'?'<button class="btn" data-end-session>Finish now</button>':''}`);
    if (r.attempt) Growth.present(r.recallMs);
    if (hidden) q('[data-blind]').onsubmit=e=>{
      e.preventDefault(); if (late(r)) return;
      const attempt=q('textarea').value.trim();
      if (attempt) {r.recallMs=Growth.elapsed();r.attempt=attempt;render(r);}
    };
    on('[data-end-session]',()=>{if(!late(r))finish(r,true);});
    view.querySelectorAll('[data-try]').forEach(b=>b.onclick=()=>{
      const i=Number(b.dataset.try);
      submit(r,id,i===correctPick,style==='swipe'?choices[i]+' · '+card.choices[r.claim]:choices[i]);
    });
    if (style==='swipe') {
      const zone=q('.swipe-zone');
      let x;
      zone.onpointerdown=e=>{x=e.clientX; zone.setPointerCapture(e.pointerId);};
      zone.onpointerup=e=>{
        if (Math.abs(e.clientX-x)>48) q(`[data-try="${Number(e.clientX>x)}"]`)?.click();
        x=undefined;
      };
    }
    timer(r);
  }
  function submit(r,id,hit,pick) {
    if (late(r)||r.feedback) return;
    const {key}=r;
    const response=r.attempt ? r.attempt+' → '+pick : pick;
    r.answers.push({id,hit,response});
    Training.track(g,key,id,hit,response);
    if (hit) {
      g.right++;g.missed=g.missed.filter(k=>k!==id);
    } else {
      if (!g.missed.includes(id)) g.missed.push(id);
      g.retries[id] ||= 12.5;
    }
    const n=correct(r), lost=r.answers.length-n;
    if (key==='escape'&&!hit) r.end-=10000;
    if (key==='double') {
      r.pot=hit?(r.pot*2||10):0;
      if (!hit || n===8) return finish(r,hit);
    }
    if (key==='rush') {
      if (hit && n%3===0) Vault.earnMission(g,'boss');
      if (n===15 || lost===5) return finish(r,n===15);
    }
    if (key==='last') {
      r.bots=globalThis.TrainerGames.contest(r.bots,r.answers.length,r.bots.map(()=>Math.random()));
      if (lost===3 || !r.bots.some(Boolean) || r.answers.length===20) return finish(r,3-lost>Math.max(...r.bots));
    }
    if (key==='campaign' && r.format==='boss') {
      if (n===Campaign.target(r.step)) { Vault.earnMission(g,'boss'); return finish(r,true); }
      if (lost===3) return finish(r,false);
    }
    if (r.answers.length===r.deck.length) return finish(r,key==='campaign'?n>=3:key!=='escape'&&n>=Math.ceil(r.deck.length*.6));
    r.feedback=true;
    awards();save();render(r);
  }
  function review(a) {
    const c=bank.get(a.id);
    return `<p>Your response · ${esc(a.response)}</p><strong>${esc(answer(a.id))}</strong>${explanation(c)}${star(a.id)}`;
  }
  function feedback(r) {
    const a=r.answers.at(-1);
    page(title(r),`${meter(r)}<div class="explain ${a.hit?'okbg':'wrongbg'}">
      <b>${a.hit?'Correct':'Miss'}</b>${review(a)}</div>
      <div class="v-controls">${r.key==='double'?`<button class="btn primary" data-bank>Bank ${r.pot} XP</button>`:''}
      <button class="btn primary" id="next">${r.key==='double'?'Risk it for '+(r.pot*2):'Continue'} →</button></div>`);
    on('[data-bank]',()=>{if(!late(r))finish(r,true);});
    on('#next',()=>{
      if (late(r)) return;
      for(const name of ['claim','others','order','attempt','recallMs','feedback']) delete r[name];
      render(r);
    });
    timer(r);
  }
  function finish(r,won) {
    if (r.finished || newDay()) return;
    r.finished=true;r.won=won;r.points=score(r);
    g.xp+=r.points;
    Training.finish(g,r.key,r.points);
    if (r.key==='campaign' || r.key==='revisit') Campaign.advance(g,r);
    awards();save();results(r);
  }
  function results(r) {
    const k=r.key, map=k==='campaign'||k==='revisit';
    const miss=r.answers.filter(a=>!a.hit).map(a=>a.id);
    const label=map?(r.won?'Job complete':'Try the job again'):k==='escape'?(r.won?'Escaped the archive!':'Time ran out'):
      k==='double'?(r.pot?'Points banked':'Pot lost'):k==='rush'?(r.won?'All five defeated':'Out of hearts'):
      k==='last'?(r.won?'Last player standing':'The rivals held on'):'Round complete';
    const dest=map?'campaign':k==='rescue'?'autopsy':k==='skill'?'skills':k;
    page(label,`<div class="v-strip"><b>${correct(r)} / ${r.answers.length} correct</b><span>+${r.points} XP</span></div>
      ${r.reward?`<p>Stamp earned · ${esc(r.reward)} · +$250 · +2 reputation</p>`:''}
      <div class="v-controls">${map?'<button class="btn primary" data-district-next>Continue route →</button>':''}
      <button class="btn" data-activity="${dest}">${map?'City map':k==='rescue'?'Exam Autopsy':k==='skill'?'Skill tree':'Back to '+title(r)}</button>
      ${Training.starAll(miss)}</div><h2>Round review</h2>
      ${r.answers.map(a=>`<details ${a.hit?'':'open'}><summary>${a.hit?'✓':'Miss'} · ${esc(bank.get(a.id).question)}</summary>${review(a)}</details>`).join('')}`);
    on('[data-district-next]',()=>districtPage(Campaign.district(g.campaign.step)));
  }
  function restoreArena(k) {
    const r=valid(k);
    if (!r) return false;
    render(r);return true;
  }
  const {campaign,districtPage}=Campaign.screens({game:g,page,on,view,visit,newDay,launch});
  return {launch,restoreArena,districtPage,campaign,...Object.fromEntries(Object.keys(intros).map(k=>[k,()=>menu(k)]))};
}
