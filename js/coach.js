/* Daily plan, forecast and history. The plan locks in its cards for the day
   unless the player changes exam scope or date. */
function Coach({game:g, page, q, view, on, start, save, esc, newDay, explanation, coachTask}) {
  const {selected,exam,checklist,star,answer,misses} = Training;
  const link = (k,s) => `<button class="btn" data-activity="${k}">${s}</button>`;
  const left = days => days===null ? 'Set exam date' : days===0 ? 'Exam today' : days===1 ? 'Exam tomorrow' : days+' days until exam';
  function coach() {
    const tasks=checklist(g);
    const next=tasks.find(t=>!t.done);
    const {days,pace}=exam();
    const boss=EXAM_CONFIG.tests.find(t=>t.key===g.plan.boss);
    page('Personal Coach',`<div class="v-strip"><b>${esc(Players.name())} · ${g.plan.done.length}/5</b><span>About ${Training.minutes(g)} min</span></div>
      <p>Today’s focus is <strong>${esc(boss.name)}</strong>. Your coach weighs repeat mistakes and estimated recall across your selected exam parts. With no history, the plan starts with the first selected part.</p>
      ${next ? `<button class="btn primary" data-task="${next.key}">${g.plan.done.length?'Continue':'Start training'} →</button>`: '<p role="status"><strong>Plan complete · +250 XP earned</strong></p>'}
      <h2>Today’s training plan</h2>
      ${tasks.map(t=>`<button class="v-task" data-task="${t.key}" ${t.done?'disabled':''}>
        <span>${t.done?'✓':'○'}</span>${esc(t.title)}<b>${t.done?'Done':'→'}</b></button>`).join('')}
      <p>Earn 250 XP and today’s chest for all five tasks. Find at least one term to finish Brain Dump. Only <a href="#study">Study</a> updates your review schedule.</p>
      <p>You can also unlock the same chest with three daily missions. You only need one path.</p>
      <div class="v-controls">${link('chest',Shop.chestLabel(g))}${link('countdown',left(days))}${link('decay','Memory Decay Map')}</div>
      ${pace ? `<p>Aim for ${pace} new cards per day in Study before the exam.</p>`:''}`);
    view.querySelectorAll('[data-task]').forEach(b=>b.onclick=()=>{
      if (newDay()) return;
      const k=b.dataset.task;
      if (k==='daily' || k==='boss') start(k==='daily'?k:g.plan.boss);
      else coachTask(k);
    });
  }
  function countdown() {
    const {date,days,pace,unseen}=exam();
    const cards=selected();
    const before=days===null?0:Date.parse(date+'T23:59:59');
    const studied=cards.map(c=>Store.load().cards[c.id]).filter(c=>c?.lastReview);
    const rusty=studied.filter(c=>Readiness.recall(c,before)<.9).length;
    page('Exam Countdown',`<div class="v-strip"><b>${left(days)}</b><span>${studied.length} / ${cards.length} studied</span></div>
      <p>Use the exam date in Settings to plan how many new cards to study each day.</p>
      <form data-date class="v-controls"><label>Exam date<input type="date" value="${esc(date)}" min="${g.day}" max="9999-12-31" required></label>
      <button class="btn primary">Save date</button>${date?'<button type="button" class="btn" data-clear>Clear date</button>':''}</form>
      ${days===null?'<p>Set an upcoming date for your personalized schedule.</p>':`<h2>${days?'Your daily pace':'Final review'}</h2>
        <p>${days?`${unseen} unseen · Aim for ${pace} new cards a day plus due reviews. Your usual Study limit still applies when higher.`:'Review your weakest cards and work through the final sweep on Home.'}</p>
        <p>Without further review, ${rusty} of your studied cards are projected below 90% recall by exam day.</p>
        <div class="v-controls"><a href="#study">Start Study</a>${link('coach','Personal Coach') }${link('decay','Forecast')}</div>
        <h2>Coming up</h2>
        ${Array.from({length:Math.min(days+1,7)},(_,i)=>{
          const day=new Date(); day.setDate(day.getDate()+i);
          const start=day.setHours(0,0,0,0), end=day.setHours(23,59,59,999);
          const reviews=studied.filter(c=>c.due<=end && (!i || c.due>=start)).length;
          const fresh=Math.min(pace,Math.max(0,unseen-pace*i));
          return `<div class="v-row"><b>${i===0?'Today':Store.todayKey(start)}</b><span>${days===i?'Exam day':fresh+' new · '+reviews+' scheduled'}</span></div>`;
        }).join('')}
        <p class="v-note">Review counts reflect today’s schedule. Each new review can change future dates.</p>`}`);
    const change = date => {
      Store.load().settings.examDate=date;
      Vault.prepare(g); save(); countdown();
    };
    q('[data-date]').onsubmit=e=>{ e.preventDefault(); change(q('input').value); };
    on('[data-clear]',()=>change(''));
  }
  function decay() {
    const studied=selected().filter(c=>Store.load().cards[c.id]?.lastReview);
    const now=Date.now();
    const recall=(c,d)=>Readiness.recall(Store.load().cards[c.id],now+d*86400000);
    const estimate=d=>studied.filter(c=>recall(c,d)<.9).length;
    const data=Array.from({length:31},(_,i)=>estimate(i));
    page('Memory Decay Map',`<div class="v-strip"><b>${studied.length} studied</b><span>Next 30 days</span></div>
      <p>Cards projected below 90% recall if you do no further reviews. Only studied cards in your selected exam parts count. Choose a day to inspect your forecast.</p>
      ${studied.length?`<div class="v-decay">${data.map((v,i)=>`<button aria-label="Day ${i}, ${v} below target" title="Day ${i} · ${v}" data-day="${i}" style="--risk:${Math.round(100*v/studied.length)}%"></button>`).join('')}</div>
        <div class="v-line"><small>Now</small><small>+15 days</small><small>+30 days</small></div>
        <label>Days ahead<input type="range" min="0" max="30" value="7"></label>
        <div data-forecast></div>`:'<p>Review a card in <a href="#study">Study</a> to start your forecast.</p>'}
      <div class="v-controls">${link('coach','Today’s plan')}${link('map','Knowledge Map')}</div>`);
    if (!studied.length) return;
    function update(d) {
      view.querySelectorAll('[data-day]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.day)===d)));
      q('input').value=d;
      const rows=studied.map(c=>({c,p:recall(c,d)})).sort((a,b)=>a.p-b.p);
      q('[data-forecast]').innerHTML=`<h2>${d?'Day '+d:'Today'} · ${data[d]} below target</h2>
        <p>Lowest estimated recall</p>${rows.slice(0,8).map(({c,p})=>`<details><summary>${Math.round(p*100)}% · ${esc(c.question)}</summary>
          <p>${esc(answer(c.id))}</p>${explanation(c)}${star(c.id)}</details>`).join('')}`;
      Training.wireStars(q('[data-forecast]'),save,()=>{});
    }
    q('input').oninput=e=>update(Number(e.target.value));
    view.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>update(Number(b.dataset.day)));
    update(7);
  }
  function journal() {
    const rows=QUESTION_BANK.filter(c=>misses(g,c.id)).sort((a,b)=>misses(g,b.id)-misses(g,a.id) ||
      (g.journal[b.id]?.at||0)-(g.journal[a.id]?.at||0));
    page('Mistake Journal',`<div class="v-strip"><b>${rows.length} cards</b><span>${rows.filter(c=>misses(g,c.id)>1).length} repeat misses</span></div>
      <p>Study and game misses, most frequent first. Notes save as you type. Star a card to practice it from <a href="#starred">Starred</a>.</p>
      ${link('revenge','Revenge Round')}${link('minute','One-minute review')}
      ${rows.length?'<label>Find mistakes<input type="search" placeholder="Search cards or notes"></label><label><input type="checkbox"> Repeat misses only</label>':'<p>Your first missed card will appear here.</p>'}
      <div data-entries>${rows.map(c=>{
        const item=g.journal[c.id];
        return `<details data-entry="${c.id}"><summary>${misses(g,c.id)}× · ${esc(c.question)}</summary>
          ${item?.last?`<p>Last game response · ${esc(item.last)}</p>`:''}
          <p>Answer · <b>${esc(answer(c.id))}</b></p>${explanation(c)}
          <label>My note<textarea rows="3" maxlength="500">${esc(item?.note || '')}</textarea></label>${star(c.id)}</details>`;
      }).join('')}</div><p role="status" data-empty hidden>No matches.</p>`);
    if (!rows.length) return;
    const entries=[...view.querySelectorAll('[data-entry]')];
    const filter=()=>{
      const value=q('[type=search]').value.trim().toLowerCase();
      for (const el of entries) {
        const id=el.dataset.entry;
        el.hidden=(q('[type=checkbox]').checked && misses(g,id)<2) ||
          !(el.textContent+' '+el.querySelector('textarea').value).toLowerCase().includes(value);
      }
      q('[data-empty]').hidden=entries.some(el=>!el.hidden);
    };
    q('[type=search]').oninput=filter;
    q('[type=checkbox]').onchange=filter;
    entries.forEach(el=>el.querySelector('textarea').oninput=e=>{
      const id=el.dataset.entry;
      const row=g.journal[id] ||= {count:0,last:'',at:0};
      row.note=e.target.value; save();
    });
  }
  function dashboard() {
    const rows=Object.entries(g.ledger).filter(([k,r])=>r.tries || r.rounds || g.best[k]);
    const sum=field=>rows.reduce((n,[,r])=>n+r[field],0);
    const percent=r=>r.tries?Math.round(100*r.hits/r.tries)+'%':'—';
    page('Game stats',`<div class="v-strip"><b>${(g.xp+g.pastXP).toLocaleString()} XP</b><span>${g.right} lifetime correct</span></div>
      <p>${sum('rounds')} rounds · ${sum('hits')}/${sum('tries')} correct · ${g.streak} daily streak</p>
      <p>Round counts and accuracy start with this update. Earlier high scores and lifetime totals are preserved. Brain Dump counts each target term, including misses.</p>
      ${rows.length?`<table class="v-results"><thead><tr><th>Game</th><th>Rounds</th><th>Hits</th><th>Best pts</th></tr></thead><tbody>
        ${rows.map(([k,r])=>`<tr><th>${Training.modes[k]}</th><td>${r.rounds}</td><td>${percent(r)}</td><td>${Math.max(r.best,g.best[k]||0)}</td></tr>`).join('')}</tbody></table>`:'<p>Play a round to see the breakdown.</p>'}
      <div class="v-controls">${link('journal','Mistake Journal')}${link('keys','My Keyring')}</div>`);
  }
  return {coach,countdown,decay,journal,dashboard};
}
