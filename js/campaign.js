/* Three jobs per stop. Each stop owns its topic selection so changing an
   exam filter never makes a required job impossible to finish. */
const Campaign = (() => {
  const stops = [
    ['Apprentice Workshop', [1,2], 'swipe', 'reverse', 'The Foreman', 'Brass blank', 'Read the labels on the first shipment of key blanks.'],
    ['Residential District', [3,5], 'reverse', 'blind', 'The Caretaker', 'Porch key', 'Identify the mechanisms in a row of restored houses.'],
    ['Commercial District', [4,6,7,8], 'blind', 'swipe', 'The Contractor', 'Steel rose', 'Check the hardware order for a new office block.'],
    ['Automotive Garage', [9], 'swipe', 'blind', 'The Wheelman', 'Enamel fob', 'Sort the service tickets waiting in the garage.'],
    ['Electronic Access Center', [11], 'reverse', 'swipe', 'The Gatekeeper', 'Cobalt tag', 'Match the equipment on the access desk to its purpose.'],
    ['Safe & Vault Division', [10], 'blind', 'reverse', 'The Safecracker', 'Dial pin', 'Give the museum a tour of its mechanical safe.'],
    ['Licensing Headquarters', [12,13], 'swipe', 'reverse', 'The Commissioner', 'Guild seal', 'Check the practice paperwork at the licensing desk.'],
    ['Final Certification Challenge', EXAM_CONFIG.tests.find(t=>t.key==='full').sections,
      'reverse','blind','The Vault Keeper','City crest','Bring all five subjects together in your final game challenge.'],
  ];
  const stages=stops.length*3;
  const icons=[
    'M3 21V8l9-6 9 6v13H3Zm5 0V10h8v11m-8-7h8',
    'M1 12 12 2l11 10M5 9v12h14V9M10 21v-7h4v7',
    'M4 21V3h11v18M15 10h5v11H2M8 7h3m-3 4h3m-3 4h3',
    'M2 18v-6l3-2 3-5h8l3 5 3 2v6H2Zm3-8h14M6 14h2m8 0h2M5 18v2m14-2v2',
    'M3 5h18v14H3Zm0 4h18M7 14h3m5 0h2',
    'M3 3h18v18H3ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 6v3m0 6v3m-6-6h3m6 0h3',
    'M2 9l10-7 10 7H2Zm3 3v6m7-6v6m7-6v6M2 21h20',
    'M3 6l5 4 4-7 4 7 5-4-2 12H5Zm2 15h14',
  ];
  const emblem = n => `<svg width="28" height="28" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${icons[n]}"/></svg>`;
  const number = n => Number.isSafeInteger(n) && n>=0 ? n:0;
  function prepare(g) {
    const old=g.campaign;
    g.campaign={ step:Math.min(stages,number(old?.step)), visited:stops.map((_,i)=> number(old?.visited?.[i])),
      evidence:stops.map((_,i)=> Array.isArray(old?.evidence?.[i]) ? old.evidence[i].filter(id=>Vault.bank.has(id)).slice(-24) : []) };
  }
  const district = step => Math.min(stops.length-1,Math.floor(step/3));
  const job = step => step%3===2 ? 'boss' : stops[district(step)][2+step%3];
  const pool = n => QUESTION_BANK.filter(c=>stops[n][1].includes(c.section));
  const target = step => step%3!==2 ? 3 : step===stages-1 ? 6 : 4;
  const title = step => job(step)==='boss' ? 'Defeat '+stops[district(step)][4] : Training.modes[job(step)];
  function faded(g,n) {
    const path=g.campaign;
    if (n>=district(path.step) && path.step<stages) return [];
    return path.evidence[n].filter(id=>{
      const card=Store.load().cards[id];
      const last=Math.max(path.visited[n],card?.lastReview||0);
      if (Date.now()-last<86400000) return false;
      return card?.lastReview ? Readiness.recall(card,Date.now())<.9 : Date.now()-last>=7*86400000;
    });
  }
  function advance(g,r) {
    const state=g.campaign, n=district(r.step);
    if (!r.won) return;
    if (r.key==='revisit') {
      state.visited[n]=Date.now();
      return;
    }
    if (r.step!==state.step || state.step===stages) return;
    state.evidence[n]=[...new Set([...state.evidence[n],...r.answers.map(a=>a.id)])];
    state.step++;
    if (state.step%3===0) {
      state.visited[n]=Date.now();
      r.reward=stops[n][5];
      g.rep+=2;
      g.cash+=250;
    }
  }
  function banner(g) {
    const {step}=g.campaign;
    const n=district(step);
    return `<button class="district-banner" data-activity="campaign">
      ${emblem(n)}<span><small>Campaign · ${Math.floor(step/3)} / 8 districts</small>
      <strong>${step===stages?'City complete':stops[n][0]}</strong></span><b>${step===stages?'Map':step?'Continue':'Start'} →</b></button>`;
  }
  function screens({game:g,page,on,view,visit,newDay,launch}) {
    function campaign() {
      const {step}=g.campaign;
      const next=district(step);
      page('Locksmith campaign',`<div class="district-sky">
        <div class="v-label">City route · ${step} / ${stages} jobs</div>
        <h2>${step===stages?'Your shop serves the whole city':stops[next][0]}</h2>
        <button class="btn v-gold" data-district="${next}">${step===stages?'View final stamp':step?'Continue route':'Start campaign'} →</button></div>
        <p>Complete two jobs and a boss at each stop. Collect eight stamps and earn shop cash. The route covers every subject, regardless of your Study filters.</p>
        <div class="district-map">${stops.map(([label,,,,,stamp],n)=>{
          const cleared=step>n*3+2, locked=step<n*3;
          return `<button data-district="${n}" class="${cleared?'cleared':locked?'locked':'current'}" ${locked?'disabled':''}>
            <i>${emblem(n)}</i><span><small>0${n+1} · ${cleared?stamp:locked?'Locked':(step%3)+' / 3 jobs'}</small>
            <strong>${label}</strong></span><b>${cleared?(faded(g,n).length?'Revisit':'✓'):locked?'':'→'}</b></button>`;
        }).join('')}</div>
        <p class="v-note">Revisits are optional. Study cards below 90% estimated recall can return after a day. Other cards return after a week. You keep your stamps. This game awards no professional credential.</p>`);
      view.querySelectorAll('[data-district]').forEach(b=>b.onclick=()=>districtPage(Number(b.dataset.district)));
    }
    function districtPage(n) {
      const step=g.campaign.step;
      if (!Number.isInteger(n) || !stops[n] || step<n*3) return campaign();
      visit('district','campaign',n);
      const [label,,,,boss,stamp,story]=stops[n];
      const needs=faded(g,n);
      page(label,`<div class="v-strip">${emblem(n)}<b>District ${n+1}</b><span>${step>=3*n+3?'✓ '+stamp:stamp+' · $250'}</span></div>
        <p>${story}</p>
        ${[0,1,2].map(j=>{
          const s=n*3+j, done=step>s, active=step===s;
          return `<button class="v-task" data-job-step="${s}" ${active?'':'disabled'}>
            <span>${done?'✓':j+1}</span><strong>${title(s)}</strong><b>${done?'Complete':active?'Play →':'Locked'}</b></button>`;
        }).join('')}
        <p>Score 3 out of 5 on each job. Defeat ${boss} with ${target(n*3+2)} hits before three misses. Your progress saves after every card.</p>
        <div class="v-controls">${needs.length?`<button class="btn primary" data-revisit>Revisit ${Math.min(5,needs.length)} fading cards</button>`:''}
        <button class="btn" data-activity="campaign">City map</button></div>`);
      on('[data-job-step]:enabled',()=>{if(!newDay())launch('campaign',{step});});
      on('[data-revisit]',()=>{if(!newDay())launch('revisit',{step:n*3,ids:needs.slice(0,5)});});
    }
    return {campaign,districtPage};
  }
  return {stops,stages,district,job,pool,target,title,prepare,advance,emblem,banner,screens};
})();
