/* Secondary screens for The Vault. Keep the main route and question player
   in play.js. All activities share one app-owned progress record. */
function VaultScreens(context) {
  const { game, view, q, on, draw, back, esc, start, save, newDay, awards } = context;
  const pending = key => Vault.pending(game, key);
  const resume = (key, other) => pending(key) ? 'Resume' : other;
  const answer = id => {
    const card = Vault.bank.get(id);
    return card.choices[card.answer];
  };
  const icons = {
    dump: 'M8 17h8l1-4a7 7 0 1 0-10 0Zm1 4h6M12 17v-6l3-3m-3 3L9 8',
    mystery: 'M5 10h14v12H5ZM8 10V6a4 4 0 1 1 8 0v4m-6 5a2 2 0 1 1 3 2m-1 2h.1',
    final: 'M2 6l5 5 5-8 5 8 5-5-3 12H5Zm3 15h14',
    clock: 'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 14l4-4m-4-4V2m-3 0h6M18 8l3-3',
    cases: 'M3 6h6l2-3h10v17H3Zm0 4h18m-13 5h7',
    duel: 'M4 3l16 18M20 3L4 21M3 15l6 6m6 0 6-6M4 3h5M4 3v5M20 3h-5m5 0v5',
    coach: 'M12 22a10 10 0 1 1 10-10M12 17a5 5 0 1 1 5-5m-5 0L22 2m-1 5h-4V3',
    why: 'M4 4h16v13h-5l-4 4v-4H4ZM9 9l2 3 5-5',
    teach: 'M3 4h18v12H3ZM8 21l4-5 4 5M7 9h8m-8 3h4',
    journal: 'M4 2h16v20H4ZM8 2v20m3-14h5m-5 4h4',
    decay: 'M2 3v18h20M5 6c6 0 4 10 16 10m-4-4 4 4-4 4',
    countdown: 'M3 5h18v16H3ZM8 2v5m8-5v5M3 10h18M8 15l3 3 5-5',
    dashboard: 'M3 3v18h18M8 17v-4m5 4V5m5 12v-8',
    chest: 'M3 10v10h18V10q0-6-6-6H9q-6 0-6 6Zm0 0h18m-11 0v4h4v-4',
    prestige: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
    custom: 'M5 4h14v16H5Zm4 8h6m-3-3v6',
    listen: 'M3 17v-5a9 9 0 1 1 18 0v5M3 13h4v8H3Zm18 0h-4v8h4Z',
    print: 'M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6Zm11-3h1',
    glossary: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    profiles: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 1 1 16 0Z',
    options: 'M3 6h18M3 12h18M3 18h18M8 4v4m7 2v4M6 16v4',
    survival: 'M12 21 3 12C-3 4 7 0 12 7 17 0 27 4 21 12ZM3 12h5l2-3 3 6 2-3h6',
    pairs: 'M3 4h8v13H3zM14 7h7v13h-7zM6 10h2m8 4h3',
    weekly: 'M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v5m-5 1h10',
    error: 'M15 15l6 6M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M8 8l4 4m0-4-4 4',
    picture: 'M3 4h18v16H3zM4 17l6-6 4 4 2-2 5 5M16 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
    job: 'M3 10v11h18V10M2 10l2-7h16l2 7q-2 4-5 0-2 4-5 0-2 4-5 0-3 4-5 0ZM7 21v-6h5v6',
    bet: 'M2 18a10 10 0 1 1 20 0ZM12 17l5-8M6 12l2 1m4-6v2',
    confusion: 'M3 6h3c6 0 6 12 12 12h3l-3-3m3 3-3 3M3 18h3c6 0 6-12 12-12h3l-3-3m3 3-3 3',
    revenge: 'M3 5v6h6M3 11a9 9 0 1 1 2 8M9 15l2 2 5-6',
    map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17m6-14v17',
    keys: 'M9 14a6 6 0 1 1 5-5L21 16v5h-5v-3h-3v-3zM7 7h.1',
  };
  icons.minute = icons.clock;
  icons.market = icons.job;
  Object.assign(icons,{
    campaign:icons.map,skill:icons.keys,skills:'M12 21V3m0 8L5 6V3m7 13 7-5V6m-9 15h4',
    escape:icons.mystery,swipe:'M3 12h18M9 6l-6 6 6 6m6-12 6 6-6 6',
    reverse:icons.confusion,double:icons.bet,rush:icons.survival,last:icons.final,blind:icons.dump,
    weak:icons.revenge,session:icons.countdown,confirm:icons.why,history:icons.journal,
    report:icons.dashboard,records:icons.weekly,season:icons.prestige,autopsy:icons.error,
    order:icons.options,blitz:icons.clock,odd:icons.why,connections:icons.pairs,
  });
  const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="${icons[key]}"/></svg>`;
  const tile = (key, title, detail) => `<button class="v-tile" data-activity="${key}">
    ${icon(key)}<span><strong>${title}</strong><small>${detail}</small></span><span aria-hidden="true">›</span></button>`;

  function library() {
    const due = Vault.due(game).length;
    const count = Object.keys(game.retries).length;
    const weeklyDone = game.history.some(h => h.week === game.week);
    return `<section class="v-library" id="v-arcade" role="tabpanel" aria-labelledby="tab-arcade" hidden>
      <h2>Arcade</h2><div class="v-shelf">
      ${tile('dump', 'Brain Dump', '60 seconds · Free recall')}
      ${tile('mystery','Mystery Lock','Guess from four clues')}
      ${tile('final','Final Answer','15 steps · 3 lifelines')}
      ${tile('clock','Against the Clock','+5s on every hit')}
      ${tile('cases','Case Files','Branching service calls')}
      ${tile('duel','Friend Challenges','Send a 10-card match')}
      ${tile('survival', 'Survival', resume('survival', `Best · ${game.survivalBest} correct`))}
      ${tile('pairs', 'Match the Pairs', game.pairs && !game.pairs.time ? 'Resume board' : '6 timed boards')}
      ${tile('weekly', 'Weekly Tournament', weeklyDone ? 'View medal' : resume('weekly', '30 cards · 1 attempt'))}
      ${tile('job', 'Locksmith Simulator', `$${game.cash} · ${game.rep} reputation`)}
      ${tile('picture', 'Picture ID', pending('tap') || pending('picture') ? 'Resume drill' : 'Identify or tap parts')}
      ${tile('error', 'Spot the Error', resume('error', 'Find and fix one detail'))}
      ${tile('escape','Escape Room','Three rooms · 3 minutes')}
      ${tile('swipe','Swipe Right','True or false')}
      ${tile('reverse','Reverse Flashcards','Find the question')}
      ${tile('double','Double or Nothing','Bank or risk it all')}
      ${tile('rush','Boss Rush','Five bosses · Five hearts')}
      ${tile('last','Last Man Standing','Three simulated rivals')}
      ${tile('odd','The Odd One Out','Find the exception and why')}
      ${tile('blitz','Category Blitz','Sort terms in 60 seconds')}
      ${tile('connections','Locksmith Connections','Find four hidden groups')}
      ${tile('order','Order It','Arrange the terms')}
      </div></section>
      <section class="v-library" id="v-practice" role="tabpanel" aria-labelledby="tab-practice" hidden><h2>Personal practice</h2><div class="v-shelf">
      ${tile('coach','Personal Coach',game.plan.done.length+' / 5 today')}
      ${tile('minute','One-minute review','Quick mixed drill')}
      ${tile('why','Why is it correct?', 'Prove your answer')}
      ${tile('teach','Teach It Back','Explain in your words')}
      ${tile('journal','Mistake Journal','Repeat misses & notes')}
      ${tile('decay','Memory Decay Map','30-day recall forecast')}
      ${tile('revenge', 'Revenge Round', due || pending('return') ? 'Next-day bonus ready' : resume('revenge', count ? `${count} to recover` : 'Recover missed points'))}
      ${tile('confusion', 'Confusion Trainer', resume('confusion', `${game.confident.length} high-confidence misses`))}
      ${tile('bet', 'Confidence Bet', resume('bet', 'Wager 10, 30 or 100'))}
      ${tile('map', 'Knowledge Map', '13 topics · Study recall')}
      ${tile('countdown','Exam Countdown','Pace your study plan')}
      ${tile('glossary','Glossary','Find terms & definitions')}
      ${tile('blind','Blind Recall','Write before you choose')}
      ${tile('weak','Weakest Link','Your 10 toughest cards')}
      ${tile('confirm','Lucky Guess Check',game.confirm.length+' to confirm')}
      ${tile('session','Session builder','5, 10 or 15 minutes')}
      ${tile('history','Answer history','Review response times')}
      ${tile('report','Weekly report card','Trends & heatmap')}
      ${tile('autopsy','Exam Autopsy','Review your latest mock exam')}
      </div></section>
      <section class="v-library" id="v-career" role="tabpanel" aria-labelledby="tab-career" hidden><h2>Shop & career</h2><div class="v-shelf">
      ${tile('campaign','Campaign Mode',Math.floor(game.campaign.step/3)+' / 8 stamps')}
      ${tile('skills','Skill tree','Five branches')}
      ${tile('records','Achievement Wall','Records & milestones')}
      ${tile('season','Monthly event','Daily Spin & seals')}
      ${tile('market','My locksmith shop',`$${game.cash} · Furnish the shop`)}
      ${tile('chest','Daily Mystery Chest',Shop.chestLabel(game)==='Daily Mystery Chest'?game.missions.length+'/3 missions or '+game.plan.done.length+'/5 tasks':Shop.chestLabel(game))}
      ${tile('keys', 'My Keyring', `${game.keys.length} of 6 keys · Career`)}
      ${tile('prestige','Prestige','Unlock at level 100')}
      ${tile('dashboard','Game stats',game.right+' correct in Play')}
      ${tile('profiles','Player profiles',esc(Players.name()))}
      </div></section>
      <section class="v-library" id="v-tools" role="tabpanel" aria-labelledby="tab-tools" hidden><h2>Study tools</h2><div class="v-shelf">
      ${tile('custom','My flashcards','Create, import & review')}
      ${tile('print','Print flashcards','Foldable cards')}
      ${tile('listen','Audio review','Hands-free playback')}
      ${tile('options','Play settings','Comfort & reminders')}
      </div></section>`;
  }

  const primary = (key, label) => `<button class="btn primary" data-launch="${key}">${resume(key, label)} →</button>`;
  function page(title, content) {
    draw(`<div class="v-round v-activity">${back}<h1 tabindex="-1">${title}</h1>${content}</div>`);
    view.querySelectorAll('[data-launch]').forEach(btn => btn.addEventListener('click', () => start(btn.dataset.launch)));
  }

  function survival() {
    page('Survival', `<div class="v-strip"><b>♥ ♥ ♥</b><span>Today · ${game.todayBest}</span><span>Best · ${game.survivalBest}</span></div>
      <p>How many can you get right? You have three lives. Every five correct answers in a row raises your multiplier, up to 10×. Every tenth correct answer restores a heart.</p>
      <p>Cards get tougher as you go. A mini-boss appears every 20 cards for double points. A miss there costs two lives.</p>
      ${primary('survival', 'Start survival')}`);
  }

  function weekly() {
    const record = game.history.find(h => h.week === game.week);
    const history = game.history.slice(-8);
    page('Weekly Tournament', `<div class="v-strip">${icon('weekly')}<b>Week of ${game.week}</b><span>${record ? Vault.medal(record.right) : 'One attempt'}</span></div>
      <p>Six questions from each of the five exam parts, regardless of your study selection. Finish before Monday at local midnight. Compare your score with friends on the same question bank.</p>
      <p>Bronze for finishing · Silver at 15 · Gold at 21 · Platinum at 27</p>
      ${!record ? primary('weekly', 'Start tournament') : game.runs.weekly ? primary('weekly', 'View results') : ''}
      <h2>Recent tournaments</h2>
      ${history.length ? `<ul class="v-chart">${history.reverse().map(h =>
        `<li><span>${h.week}</span><progress max="30" value="${h.right}" aria-label="Correct answers on ${h.week}"></progress>
         <b>${h.right}/30 · ${Vault.medal(h.right)}</b></li>`).join('')}</ul>` : '<p>Your first medal will appear here.</p>'}`);
  }

  function map() {
    const now = Date.now();
    const cards = Store.load().cards;
    const topics = [...new Set(QUESTION_BANK.map(c => c.section))];
    page('Knowledge Map', `<p>Estimated recall from Study, averaged across every card in each topic. Unseen cards count as zero. Select a topic for a five-card sprint. Only Study changes these meters.</p>
      <div class="v-topics">${topics.map(n => {
        const rows = QUESTION_BANK.filter(c => c.section === n);
        const learned = rows.filter(c => cards[c.id]?.lastReview).length;
        const score = Math.round(rows.reduce((s,c) => s + Readiness.recall(cards[c.id], now), 0) / rows.length * 100);
        const resumeHere = game.sprints[n] || (pending('topic') && game.runs.topic.topic === n);
        return `<button data-topic="${n}"><strong>${esc(rows[0].sectionName)}</strong><b>${score}%</b>
          <span class="v-gauge"><i style="width:${score}%"></i></span>
          <small>${learned}/${rows.length} studied · ${resumeHere ? 'Resume' : 'Play'} →</small></button>`;
      }).join('')}</div>`);
    view.querySelectorAll('[data-topic]').forEach(b => b.addEventListener('click', () => start('topic', Number(b.dataset.topic))));
  }

  function revenge() {
    const n = Object.keys(game.retries).length;
    const due = Vault.due(game).length;
    const later = Object.keys(game.returns).length - due;
    page('Revenge Round', `<p>Get back half the points at stake on each missed card, in rounds of up to 20. The original score stays on record. Remember it again tomorrow for another 50 XP.</p>
      ${pending('return') || due ? `<h2>Next-Day Recall</h2>${primary('return', `Play ${Math.min(due,20)} bonus cards`)}` : ''}
      ${later ? `<p>${later} due tomorrow</p>` : ''}
      <h2>Missed cards</h2>
      ${pending('revenge') || n ? primary('revenge', `Recover ${Math.min(n,20)} cards`) : '<p>No missed cards waiting. Misses in Play will appear here.</p>'}`);
  }

  function confusion() {
    const mistakes = Vault.confusions(game);
    page('Confusion Trainer', `<p>Practice the correct answer beside the alternative you chose. Your most frequent mix-ups and high-confidence misses come first.</p>
      ${primary('confusion', mistakes.length ? 'Compare answers' : 'Try a cylinder comparison')}
      <h2>High-confidence misses · ${game.confident.length}</h2>
      <p>A 100-point miss in Confidence Bet marks a card for extra practice.</p>
      ${mistakes.length ? `<h2>Choice history</h2>${mistakes.slice(0,20).map(m => {
        const card = Vault.bank.get(m.id);
        return `<details><summary>${m.confident ? '★ ' : ''}${m.count}× · ${esc(card.question)}</summary>
          <p>You chose <strong>${esc(card.choices[m.pick])}</strong></p>
          <p>Correct answer · <strong>${esc(answer(m.id))}</strong></p><p>${esc(card.explanation)}</p></details>`;
      }).join('')}` : '<p>Start with a sample. This list grows as you play multiple-choice games.</p>'}`);
  }

  function picture() {
    page('Picture ID', `<p>Identify parts, key blanks, hardware finishes, locks and door handing. Each round has five diagrams.</p>
      ${Diagrams.render('t2-004', false)}
      <div class="v-controls">${primary('picture', 'Identify pictures')}${primary('tap', 'Tap the part')}</div>
      <p>Tap the Part uses numbered locations on a key or cylinder. Choose a number with the keyboard or tap it on the diagram.</p>`);
  }

  function shop() {
    const upgrade = Workshop.upgrades[game.shop];
    const ready = upgrade && game.cash >= upgrade[1] && game.rep >= upgrade[2];
    page('Locksmith Simulator', `${Shop.scene(game)}
      <div class="v-strip"><b>$${game.cash.toLocaleString()}</b><span>Tier ${game.shop + 1} · ${game.rep} reputation</span></div>
      <p>Handle three service calls per shift. A correct answer earns $${Workshop.fees[game.shop]} in shop cash and one reputation point. Spend your earnings on equipment to unlock more complex jobs.</p>
      ${primary('job', 'Start shift')}
      <button class="btn" data-activity="market">Furnish shop</button>
      <button class="btn" data-activity="cases">Case Files</button>
      <h2>Shop upgrades</h2>
      ${Workshop.upgrades.map(([label,price,rep,detail],i) =>
        `<div class="v-upgrade"><b>${label} · ${i < game.shop ? 'Installed' : `$${price} / ${rep} reputation`}</b>
          <p>${detail}</p>${i === game.shop ? `<button class="btn" data-buy ${ready && !pending('job') ? '' : 'disabled'}>${pending('job') ? 'Finish shift to upgrade' : 'Buy upgrade'}</button>` : ''}</div>`).join('')}
      <small>All jobs, prices and shop earnings are fictional.</small>`);
    on('[data-buy]', () => { Vault.buy(game); save(); shop(); });
  }

  function keyArt(i,color) {
    const bows = [
      '<circle cx="33" cy="38" r="27"/>',
      '<rect x="8" y="10" width="52" height="56" rx="12"/>',
      '<path d="M5 38 20 8H48L63 38 48 68H20Z"/>',
      '<path d="M2 38 34 4 66 38 34 72Z"/>',
      '<path d="M7 14 34 4 61 14V42L34 72 7 42Z"/>',
      '<path d="M16 24C5-1 59-1 48 24 74 15 74 61 48 52 59 78 5 78 16 52-3 61-3 15 16 24Z"/>',
    ];
    return `<svg viewBox="0 0 180 80" aria-hidden="true">
      <g stroke="#49331c" stroke-linejoin="round" stroke-width="2" fill="${color}">
        <path d="M40 26H174V48H163V62H150V48H137V${51+i*2}H126V48H96V55H80V48H40Z"/>
        <path d="M48 33H168" stroke="#fff" opacity=".65" stroke-width="4"/>
        <path d="M48 41H166" opacity=".55"/>
        ${bows[i]}
        <circle cx="33" cy="38" r="16" stroke="#fff" opacity=".65" fill="none"/>
        <circle cx="33" cy="38" r="10" fill="var(--card)"/>
      </g></svg>`;
  }

  function keys() {
    const {level, rank, next} = Vault.career(game);
    page('My Keyring', `<div class="v-strip">${icon('keys')}<b>${rank}</b><span>Level ${level}</span></div>
      <p>${game.xp.toLocaleString()} XP · ${game.right} correct in Play · ${next ? `${(next[0]-1)*500-game.xp} XP to ${next[1]}` : 'Top rank reached'}</p>
      <p>These are game ranks. They confer no professional credentials.</p>
      <details><summary>Career path</summary>${Workshop.ranks.map(([min,title]) =>
        `<p>${level >= min ? '✓' : '○'} Level ${min} · ${title}</p>`).join('')}</details>
      <button class="btn" data-activity="prestige">Prestige · ${game.prestige}</button>
      ${Shop.active(game,'key') || game.prestige ? `<div class="v-collection">
        ${Shop.active(game,'key')?`<article class="owned">${keyArt(5,'#ff9750')}Sunburst</article>`:''}
        ${game.prestige?`<article class="owned">${keyArt(4,'#b6d3e3')}Platinum · ${game.prestige}</article>`:''}</div>`:''}
      <h2>Collection · ${game.keys.length}/6</h2>
      <div class="v-collection">${Workshop.keys.map(([title, rarity, goal, color], i) => {
        const owned = game.keys.includes(i);
        return `<article class="${owned ? 'owned' : ''}"><small>#0${i+1} · ${rarity}</small>
          ${keyArt(i,color)}<strong>${title} · ${owned ? 'Earned' : 'Locked'}</strong><p>${goal}</p></article>`;
      }).join('')}</div>`);
  }

  const seconds = ms => (ms / 1000).toFixed(1) + ' s';
  function pairs() {
    const p = game.pairs;
    const running = p && !p.time;
    page('Match the Pairs', `<p>Choose a label and its matching answer in either order. The clock runs until every pair is matched, even if you leave. Each mistake costs five seconds of time bonus.</p>
      ${running ? `<button class="btn primary" data-resume>Resume ${esc(p.board)} →</button>` : ''}
      <div class="v-topics">${Object.keys(Workshop.boards).map(board => `<button data-board="${esc(board)}" ${running ? 'disabled' : ''}>
        <strong>${esc(board)}</strong><span>${Object.keys(Workshop.boards[board]).length} pairs</span>
        <small>${game.times[board] ? `Best ${seconds(game.times[board])}` : 'Start timer →'}</small></button>`).join('')}</div>`);
    on('[data-resume]', board);
    view.querySelectorAll('[data-board]').forEach(b => b.addEventListener('click', () => {
      if (newDay()) return;
      Vault.beginPairs(game, b.dataset.board);
      save();
      board();
    }));
  }

  function board() {
    const p = game.pairs;
    context.visit('board');
    if (p.time) return boardResult(p);
    const labels = Workshop.boards[p.board];
    const tiles = side => p[side].map(id => `<button class="v-pair" data-side="${side}" data-id="${esc(id)}" aria-pressed="false"
      ${p.matched.includes(id) ? 'disabled' : ''}>${esc(side === 'left' ? labels[id] : answer(id))}</button>`).join('');
    page(esc(p.board), `<div class="v-strip"><b data-time></b><span data-count></span></div>
      <div class="v-board"><div>${tiles('left')}</div><div>${tiles('right')}</div></div>
      <p data-match aria-live="polite"></p>`);
    const clock = q('[data-time]');
    const tick = () => {
      if (!clock.isConnected) return;
      clock.textContent = seconds(Math.max(0, Date.now() - p.start));
      setTimeout(tick, 100);
    };
    tick();
    const update = () => { q('[data-count]').textContent = `${p.matched.length}/${p.left.length} · ${p.mistakes} misses`; };
    update();
    let first;
    view.querySelectorAll('.v-pair').forEach(b => b.addEventListener('click', () => {
      if (newDay()) return;
      if (first) first.setAttribute('aria-pressed','false');
      if (!first || first.dataset.side === b.dataset.side) {
        first = b === first ? null : b;
        if (first) first.setAttribute('aria-pressed','true');
        return;
      }
      const [left, right] = first.dataset.side === 'left' ? [first,b] : [b,first];
      const id = left.dataset.id;
      Vault.pair(game, id, right.dataset.id);
      awards();
      save();
      update();
      const ok = id === right.dataset.id;
      if (ok) left.disabled = right.disabled = true;
      q('[data-match]').textContent = ok ? `Matched · ${labels[id]} = ${answer(id)}`
        : `Try again. ${labels[id]} and ${answer(right.dataset.id)} do not match.`;
      first = null;
      if (p.time) boardResult(p);
    }));
  }
  function boardResult(p) {
    const labels=Workshop.boards[p.board];
    page('Board cleared!', `<div class="v-strip"><b>+${p.points} XP</b><span>${seconds(p.time)} · ${p.mistakes} misses</span></div>
        <p>${esc(p.board)} · Best time ${seconds(game.times[p.board])}</p>
        <button class="btn primary" data-boards>Choose another board</button>
        ${p.mistakes ? '<button class="btn" data-retry>Revenge Round</button>' : ''}
        <h2>Answer key</h2>${p.left.map(id => `<p>${esc(labels[id])} · <b>${esc(answer(id))}</b></p>`).join('')}`);
    on('[data-boards]', screens.pairs);
    on('[data-retry]', screens.revenge);
  }

  function bet() {
    page('Confidence Bet', `<p>Choose a wager after reading each card. A correct answer wins that many points. A miss deducts the same amount from this five-card round.</p>
      <p>You keep any positive balance as XP. Your existing XP is safe. A 100-point miss goes to the Confusion Trainer.</p>
      ${primary('bet','Start round')}`);
  }
  const shared = { ...context, page, keyArt, shop:()=>screens.job() };
  const { coachTask, resumeChallenge, ...challenges } = Challenges(shared);
  const { resumeCustom, ...tools } = Toolbox.screens(shared);
  const { launch,restoreArena,districtPage, ...arena }=Arena(shared);
  const {restorePuzzle,...puzzles}=Puzzles(shared);
  const {wireDirectory,...directory}=Directory.screens({...shared,openMenu:k=>screens[k]()});
  const menus = { ...directory,...arena,...puzzles,...ReviewLab.screens({...shared,launch}), ...Growth.screens({...shared,launch}), ...challenges, ...Coach({ ...shared, coachTask }),
    ...tools, ...Shop.screens(shared),
    survival, pairs, weekly, job: shop, picture, error: () => start('error'),
    revenge, confusion, bet, map, keys };
  const hasMenu = key => key !== 'error' && Object.hasOwn(menus,key);
  const screens = Object.fromEntries(Object.entries(menus).map(([key,show])=>[key,()=>{
    if (hasMenu(key)) context.visit('menu',key);
    show();
  }]));
  function wire() {
    view.querySelectorAll('[data-activity]').forEach(b => b.addEventListener('click', () => {
      if (!newDay()) screens[b.dataset.activity]();
    }));
  }

  return { library, wire, wireDirectory, board, hasMenu, resumeChallenge, resumeCustom, restoreArena,restorePuzzle,districtPage, ...screens };
}
