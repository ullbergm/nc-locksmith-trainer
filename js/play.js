/* Locksmith-only route. Loaded before the engine so Play gets normal tab
   navigation, keyboard shortcuts, local backups and reset behavior. */
// The engine handles changes of hash. Inside one hash, each tab, menu and
// round gets a history entry. No individual guesses or player data go into
// history. Forward always reads the current round from the active profile.
const VaultTrail = (() => {
  let active;
  window.addEventListener('popstate',event => {
    if (event.state?.vault && active?.hash === location.hash && document.querySelector('#view > .vault')) {
      active.restore(event.state.vault);
    }
  });
  return (hash,restore) => {
    const returning = active?.hash !== hash || !document.querySelector('#view > .vault');
    active = { hash, restore };
    return returning && location.hash === hash ? history.state?.vault : null;
  };
})();

self.APP_VIEWS = Object.assign(self.APP_VIEWS || {}, {
  coach: ctx => self.APP_VIEWS.play(ctx, 'coach'),
  duel: ctx => self.APP_VIEWS.play(ctx, 'duel'),
  options: ctx => self.APP_VIEWS.play(ctx, 'options'),
  autopsy: ctx => self.APP_VIEWS.play(ctx, 'autopsy'),
  play({ view, cfg, data, save, toast, esc, go }, initial) {
    const game = data('play');
    Vault.prepare(game);
    const tests = Vault.available(cfg);
    const { bosses, parts, status } = Vault;
    const q = s => view.querySelector(s);
    const on = (s, fn) => q(s)?.addEventListener('click', fn);
    const arrow = '<span aria-hidden="true">→</span>';
    const back = '<button class="v-back" data-back><span aria-hidden="true">←</span> The Vault</button>';
    const wheel = '<img class="v-wheel" src="icons/vault.svg" alt="" width="256" height="256">';
    const name = key => Vault.names[key];
    const pending = key => Vault.pending(game, key);
    const hearts = lives => `<span class="v-lives" role="img" aria-label="${lives} of 3 lives">${
      [1, 2, 3].map(i => i <= lives ? '♥' : '♡').join(' ')}</span>`;
    const seal = kind => `<img class="v-seal" src="icons/${kind}.svg" alt="" width="88" height="88">`;
    const screens = VaultScreens({ game, view, q, on, draw, back, esc, start, battleMenu, save, newDay, awards, toast, explanation, visit });
    let previousTile;
    const tabs = ['Today','Arcade','Practice','Career','Tools','Missions'];
    const tabKey = cfg.sessionKey + ':vault-tab';
    let selectedTab = 'Today';
    try {
      const last = sessionStorage.getItem(tabKey);
      if (tabs.includes(last)) selectedTab = last;
    } catch { /* Private browsing can disable session storage. */ }
    const hash = '#' + (initial || 'play');
    let current;
    let restoring = false;
    let seeded = false;

    function visit(kind,key='',topic) {
      if (restoring) return;
      const next = { hash, profile:Players.active, tab:selectedTab, kind, key, topic };
      if (current && current.kind===kind && current.key===key && current.topic===topic && current.tab===selectedTab) return;
      Directory.played(game,kind,key);
      // go() renders the destination before assigning the new hash. Seed the
      // first entry lazily so we never overwrite the preceding engine route.
      if (location.hash===hash) {
        try {
          if (current) {
            const tile = document.activeElement?.closest('.v-tile')?.dataset.activity;
            if (!seeded || tile) history.replaceState({vault:{...current,tile}},'');
            history.pushState({vault:next},'');
          } else history.replaceState({vault:next},'');
          seeded=true;
        } catch { /* Navigation still works if history is unavailable. */ }
      }
      current=next;
    }

    function restore(entry) {
      if (!entry || entry.profile!==Players.active || entry.hash!==hash || !tabs.includes(entry.tab)) return false;
      selectedTab=entry.tab;
      previousTile=entry.tile;
      current=entry;
      seeded=true;
      restoring=true;
      try {
        if (newDay()) return true;
        const {kind,key,topic}=entry;
        if (kind==='tab') hub();
        else if (kind==='district') screens.districtPage(topic);
        else if (kind==='arena' && screens.restoreArena(key)) return true;
        else if (kind==='puzzle' && screens.restorePuzzle(key)) return true;
        else if (kind==='bosses') battleMenu();
        else if (kind==='menu' && screens.hasMenu(key)) screens[key]();
        else if (kind==='challenge' && screens.resumeChallenge(key)) return true;
        else if (kind==='board' && game.pairs) screens.board();
        else if (kind==='custom' && screens.resumeCustom()) return true;
        else if (kind==='run' && Object.hasOwn(game.runs,key)) {
          let run=game.runs[key];
          if (key==='topic' && run.topic!==topic) {
            if (!Object.hasOwn(game.sprints,topic)) { screens.map(); return true; }
            run=Vault.begin(game,key,tests,{topic});
            save();
          }
          if (status(run).complete) results(run);
          else question(run);
        } else hub();
        return true;
      } finally { restoring=false; }
    }
    // Persist key awards from exam history even if the player only visits
    // their collection. A later failed exam cannot take a key away.
    save();

    function awards() {
      const unlocked = Vault.unlock(game);
      if (unlocked.length) toast(`Keyring unlocked · ${unlocked.join(', ')}`);
    }

    function draw(content, focus = 'h1') {
      Growth.present();
      view.innerHTML = `<div class="vault ${Shop.theme(game)}">${content}</div>`;
      on('[data-back]', hub);
      screens.wire();
      screens.wireDirectory(current);
      ReviewLab.wire(view);
      on('[data-mission="daily"]', () => start('daily'));
      on('[data-mission="recall"]', () => start('risk'));
      on('[data-mission="boss"]', battleMenu);
      Training.wireStars(view, save, toast);
      const choices = [...view.querySelectorAll('.choice:enabled')];
      if (game.prefs.hand !== 'both' && (choices.length || q('#next'))) {
        const actions = choices.length ? choices : [q('#next')];
        const dock = document.createElement('div');
        dock.className = 'v-dock';
        actions.forEach((el,i) => {
          const button = document.createElement('button');
          button.className = 'btn primary';
          button.textContent = choices.length ? String(i+1) : 'Continue →';
          button.setAttribute('aria-label',el.textContent);
          button.onclick = () => el.click();
          dock.appendChild(button);
        });
        q('.vault').appendChild(dock);
      }
      q(focus)?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }

    // A tab may stay open past local midnight. Never score yesterday's
    // daily twice or give today's mission bonus for yesterday's answers.
    function newDay() {
      if (Store.todayKey() === game.day) return false;
      Vault.prepare(game);
      save();
      hub();
      toast('A new daily challenge is ready.');
      return true;
    }

    function wireTabs() {
      const buttons = [...view.querySelectorAll('.v-tabs [role=tab]')];
      function activate(index,focus=true) {
        selectedTab = tabs[index];
        buttons.forEach((b,i) => {
          const active = i===index;
          b.setAttribute('aria-selected', String(active));
          b.tabIndex = active ? 0 : -1;
          q('#'+b.getAttribute('aria-controls')).hidden = !active;
        });
        if (focus) {
          visit('tab');
          if (q('.v-tabs').getBoundingClientRect().top <= 1) window.scrollTo(0,0);
          buttons[index].focus({preventScroll:true});
          try { sessionStorage.setItem(tabKey,selectedTab); } catch { /* In-memory tab still works. */ }
        }
      }
      try { sessionStorage.setItem(tabKey,selectedTab); } catch { /* Optional */ }
      buttons.forEach((b,i) => {
        b.onclick = () => { if (!newDay()) activate(i); };
        b.onkeydown = event => {
          const target = { ArrowRight:(i+1)%tabs.length, ArrowLeft:(i+tabs.length-1)%tabs.length,
            Home:0, End:tabs.length-1 };
          if (!Object.hasOwn(target,event.key)) return;
          event.preventDefault();
          if (!newDay()) activate(target[event.key]);
        };
      });
      activate(tabs.indexOf(selectedTab),false);
    }

    function hub() {
      if (initial) return go('play');
      if (newDay()) return;
      visit('tab');
      const daily = game.runs.daily;
      const day = daily && status(daily);
      const done = day?.complete;
      const date = new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      const victories = parts.filter(k => game.cleared.includes(k)).length;
      const { level, rank } = Vault.career(game);
      draw(`<header class="v-head">
          <h1 tabindex="-1">The Vault</h1>
          <div class="v-stats">
            <div><button class="v-rank" data-activity="keys">${Shop.badge(game)}Lv. ${level} · ${rank}</button><span>${game.xp.toLocaleString()} XP</span>
              <progress value="${level === 100 ? 500 : game.xp % 500}" max="500" aria-label="XP toward next level"></progress></div>
            <span class="v-streak"><svg aria-hidden="true" viewBox="0 0 24 28" width="21" height="25">
              <path fill="#c65721" d="M10 0c0 8-10 11-8 20 2 10 19 11 20-2 0-4-2-8-5-10 0 4-1 5-3 6 2-6 0-11-4-14"/>
              <path fill="#ffcf62" d="M11 13c0 4-5 6-4 10 1 5 10 5 10-1 0-3-3-6-6-9"/></svg>
              ${game.streak}-day streak<small>Daily Challenge</small></span>
          </div>
        </header>
        <div class="v-tabs" role="tablist" aria-label="Vault sections">
          ${tabs.map(label => `<button role="tab" id="tab-${label.toLowerCase()}" aria-controls="v-${label.toLowerCase()}">${label}</button>`).join('')}
        </div>
        <div role="tabpanel" id="v-today" aria-labelledby="tab-today">
        ${Campaign.banner(game)}
        <section class="v-hero">
          <div class="v-art" aria-hidden="true">${wheel}</div>
          <div class="v-copy">
            <div class="v-label">${date} <span>◆</span> 7 cards</div>
            <h2>Daily Challenge</h2>
            <p>${done ? `${day.won ? 'Vault opened' : 'Round complete'} · ${day.right}/7 correct · ${day.total} pts`
              : daily ? `${daily.results.length} of 7 answered · ${day.total} pts`
                : 'Get 5 of 7 right to open the vault. Tougher cards earn more points.'}</p>
            <button class="btn v-gold" data-start="daily">${done ? 'View results' : daily ? 'Resume challenge' : 'Start challenge'} ${arrow}</button>
            ${game.best.daily ? `<span class="v-best">Best ${game.best.daily} pts</span>` : ''}
          </div>
        </section>
        <div class="v-shortcuts">
          <button data-activity="coach"><strong>Today’s plan</strong> · ${game.plan.done.length}/5</button>
          <button data-activity="chest">${Shop.chestLabel(game)} →</button>
          <button data-activity="options">Play settings</button>
        </div>
        <div class="v-modes">
          <button class="v-mode" data-bosses>${seal('boss')}<span>
            <strong>Boss Battles</strong>
            <span>Take on missed cards and defeat five bosses.</span>
            <b>${game.cleared.includes('full') ? 'Vault Keeper defeated' : `${victories} / 5 bosses beaten`} ${arrow}</b></span></button>
          <button class="v-mode" data-start="risk">${seal('risk')}<span>
            <strong>Risk It</strong>
            <span>Type from memory. Each hint costs points.</span>
            <b>${pending('risk') ? 'Resume round' : game.best.risk ? `Best ${game.best.risk} pts` : '5 cards'} ${arrow}</b></span></button>
        </div>
        </div>
        ${screens.library()}
        <section class="v-tasks" id="v-missions" role="tabpanel" aria-labelledby="tab-missions" hidden>
          ${Vault.checklist(game)}
          <p>Finish all three missions or your full training plan to earn one chest today.</p>
          <div class="v-controls">
            <button class="btn primary" data-activity="chest">${Shop.chestLabel(game)} →</button>
            <button class="btn" data-activity="coach">Training plan · ${game.plan.done.length}/5</button>
          </div>
        </section>
        <p class="v-note">Play keeps its own score. Your study schedule and exam readiness stay the same.</p>
        <details class="v-rules"><summary>How scoring works</summary>
          <p>Every 500 XP raises your level through level 100. Finish the daily round on consecutive days to build a streak. Daily missions reset at local midnight.</p>
          <p>Daily cards range from 10 to 100 points based on recent misses and estimated recall. New cards start at 50. The seven cards stay fixed once you start.</p>
          <p>Boss Battles start with your missed cards. Three correct in a row doubles damage until you miss. In Risk It, answers earn 100 points from memory, 60 after a hint, 30 with two choices or 10 with four. Use a short term or number. Capitalization doesn’t matter, but spelling counts.</p>
          <p>Daily Challenge, Boss Battles, Risk It, Survival, Confidence Bet, timed quizzes, Final Answer and Teach It Back use the exam parts in <a href="#settings">Settings</a>. Other games use their own topics. The weekly tournament covers all five exam parts.</p>
        </details>`);
      wireTabs();
      on('[data-start="daily"]', () => start('daily'));
      on('[data-start="risk"]', () => start('risk'));
      on('[data-bosses]', battleMenu);
      view.querySelectorAll('.v-tile').forEach(tile => {
        tile.addEventListener('click', () => { previousTile = tile.dataset.activity; });
        if (tile.dataset.activity === previousTile) {
          tile.focus({ preventScroll: true });
          tile.scrollIntoView({ block: 'center' });
        }
      });
      previousTile = null;
    }

    function battleMenu() {
      visit('bosses');
      const opponents = tests.filter(t => t.key !== 'full').map(t => ({
        ...t, misses: Vault.pool(tests, t.key).filter(card => Vault.weak(game, card.id)).length,
      })).sort((a, b) => b.misses - a.misses);
      const locked = !parts.every(k => game.cleared.includes(k)) || opponents.length < parts.length;
      draw(`<div class="v-round">${back}
        <h1 tabindex="-1">Boss Battles</h1>
        <p>Take down 8 HP before you lose three hearts. Each hit deals 1 damage. From the third correct answer in a row, hits deal 2.</p>
        <div class="v-opponents">
          ${[...opponents, { key: 'full', name: 'Final battle · 12 HP' }].map(t => {
            const key = t.key;
            const beaten = game.cleared.includes(key);
            const disabled = key === 'full' && locked;
            const label = pending(key) ? 'Resume' : beaten ? 'Rematch' : 'Battle';
            return `<button class="v-mode" data-start="${key}" data-boss="${key}" ${disabled ? 'disabled' : ''}>
              ${seal('boss')}<span><strong>${bosses[key]}${beaten ? ' ✓' : ''}</strong>
              <span>${esc(t.name)}${t.misses ? ` · ${t.misses} to revisit` : ''}</span></span>
              <b>${disabled ? 'Locked' : label + ' ' + arrow}</b></button>`;
          }).join('')}
        </div>
        ${locked ? `<p class="v-note">Beat all five bosses and select the full exam in <a href="#settings">Settings</a> to face the Vault Keeper.</p>` : ''}
      </div>`);
      view.querySelectorAll('[data-start]').forEach(b => b.addEventListener('click', () => start(b.dataset.start)));
    }

    function start(key, topic, missed) {
      if (newDay()) return;
      const run = Vault.begin(game, key, tests, { topic, missed });
      if (!run) return screens.revenge();
      visit('run',key,run.topic);
      save();
      if (status(run).complete) results(run);
      else question(run);
    }

    function meter(run) {
      const { lives, hp, total, right } = status(run);
      const boss = !!bosses[run.key];
      const survival = run.key === 'survival';
      const cells = boss ? Vault.maxHealth(run.key) : survival ? 20 : run.deck.length;
      const i = Vault.index(run);
      const offset = survival ? Math.floor(i / 20) * 20 : 0;
      const hit = run.feedback && run.results.at(-1).points;
      const goal = right >= 5 ? 'Vault open' : run.results.length - right > 2 ? 'Finish for XP' : `${5 - right} more to open`;
      const mini = survival && (i+1) % 20 === 0;
      const left = boss ? `${hp} / ${cells} HP` : survival ? `Card ${i+1} · ${right} right` : `Card ${i+1} of ${cells}`;
      const caption = run.key === 'daily' ? goal : boss || survival ? `${total} pts` : `${right} correct`;
      return `<div class="v-meter ${hit ? 'v-hit' : ''}" data-boss="${run.key}" style="--turn: ${right * 29}deg">
          ${boss || mini ? seal('boss') : run.key === 'daily' ? wheel : seal('risk')}
          <div>
            <div class="v-line"><strong>${mini ? 'Mini-boss' : name(run.key)}</strong>${boss || survival ? hearts(lives) : `<b>${total} pts</b>`}</div>
            <div class="v-cells" aria-hidden="true">${Array.from({ length: cells }, (_, k) => {
              const r = run.results[k+offset];
              const kind = boss ? (k < hp ? 'hp' : '') : r ? (r.points ? 'hit' : 'miss') : k+offset === i ? 'active' : '';
              return `<i class="${kind}" data-tier="${run.key === 'daily' ? run.values[k] : ''}"></i>`;
            }).join('')}</div>
            <div class="v-line"><span>${left}</span><span>${caption}</span></div>
          </div>
        </div>`;
    }

    function challenge(run, card, result) {
      if (run.key === 'picture' || run.key === 'tap') return Diagrams.render(card.id, run.key === 'tap', result, run.order);
      if (run.key === 'job') {
        const [tier, title] = Workshop.jobs[card.id];
        return `<div class="v-ticket"><b>${esc(title)}</b><span>$${Workshop.fees[tier]} job</span></div>`;
      }
      if (run.key === 'survival' && (Vault.index(run)+1) % 20 === 0) {
        return '<p class="v-hint">Mini-boss · Double points for a hit. A miss costs two hearts.</p>';
      }
      if (run.key === 'error') {
        const [bad, ...pieces] = Workshop.errors[card.id];
        const found = result || run.found;
        return `<div class="v-fault">${pieces.map((p,i) =>
          `<button data-fragment="${i}" ${found ? 'disabled' : ''} class="${found && bad === i ? 'fault' : ''}">${esc(p)}</button>`).join(' ')}</div>
          ${found ? '<p>Which answer corrects the crossed-out detail?</p>' :
            run.clue ? '<p role="status">That part is correct. Try another for half points.</p>' : '<p>One detail is wrong. Tap the phrase that needs fixing.</p>'}`;
      }
      if (run.key === 'bet' && !result) {
        return `<fieldset class="v-stakes"><legend>Choose your wager, then answer</legend>
          ${Vault.wagers.map((v,i) => `<button class="btn" aria-pressed="${v === run.wager}" data-bet="${v}">
            ${['Unsure', 'Pretty sure', 'Certain'][i]} <b>${v} pts</b></button>`).join('')}</fieldset>`;
      }
      return '';
    }

    function category(run) {
      switch (run.key) {
        case 'daily': return Vault.tiers[Vault.stake(run)];
        case 'risk': return run.help === 100 ? 'Recall' : 'Assisted';
        case 'survival': return `${Vault.multiplier(run)}× streak`;
        case 'revenge': return 'Recovery';
        case 'return': return 'Bonus';
        case 'bet': return 'Wager';
        default: return bosses[run.key] ? (Vault.stake(run) === 50 ? 'Double hit' : 'Single hit') : 'Worth';
      }
    }

    function helpOptions(run) {
      return `<div class="v-help">${[[60, 'Get a hint'], [30, 'Two choices'], [10, 'All choices']]
        .filter(([value]) => value < run.help).map(([value, action]) =>
          `<button class="btn" data-help="${value}">${action} <span>${value} pts</span></button>`).join('')}</div>`;
    }

    function question(run, draft = '') {
      const card = Vault.current(run);
      const risk = run.key === 'risk';
      const stake = Vault.stake(run);
      const buttons = Vault.choices(run);
      const result = run.feedback && run.results.at(-1);
      const finding = run.key === 'error' && !run.found;
      const prompt = run.key === 'error' ? 'What’s wrong with this statement?' : card.question;
      const canAnswer = !result && stake > 0;
      draw(`<div class="v-round">${back}${meter(run)}
        <div class="v-topic">${esc(card.sectionName)}${canAnswer ? `<b>${category(run)} · ${stake} pts</b>` : ''}</div>
        <h1 class="qtext" id="play-question" tabindex="-1">${esc(prompt)}</h1>
        ${challenge(run, card, result)}
        ${run.key === 'tap' || finding ? '' : buttons.length ? `<div class="choices">${buttons.map((pick, n) => {
          const mark = result ? pick === card.answer ? 'correct' : pick === result.pick ? 'wrong' : '' : '';
          return `<button data-i="${pick}" class="choice ${mark}" ${canAnswer ? '' : 'disabled'}>
            <kbd>${n + 1}</kbd>${esc(card.choices[pick])}</button>`;
        }).join('')}</div>` : !result ? `
          ${run.help === 60 ? `<p class="v-hint" id="play-hint"><b>Hint</b> · ${esc(RECALL[card.id][0])}</p>` : ''}
          <form class="v-answer">
            <input type="text" aria-label="Your answer" aria-describedby="play-question${run.help === 60 ? ' play-hint' : ''}"
              placeholder="Type your answer" maxlength="150" autocomplete="off" autocapitalize="off" spellcheck="false" required>
            <button class="btn primary">Submit</button>
          </form>` : ''}
        ${result ? feedback(run, result, card, draft) : risk ? helpOptions(run) : ''}
      </div>`, result ? '.explain' : 'h1');
      if (result) {
        q('#next').scrollIntoView({ block: 'nearest' });
        on('#next', () => {
          if (newDay()) return;
          Vault.next(run);
          save();
          if (status(run).complete) results(run);
          else question(run);
        });
        return;
      }
      const submit = input => {
        if (newDay()) return;
        Vault.answer(game, run, input);
        awards();
        save();
        question(run, typeof input === 'string' ? input : '');
      };
      view.querySelectorAll('.choice').forEach(b => b.addEventListener('click', () => submit(Number(b.dataset.i))));
      view.querySelectorAll('[data-fragment]').forEach(b => b.addEventListener('click', () => {
        if (newDay()) return;
        if (Number(b.dataset.fragment) === Workshop.errors[card.id][0]) run.found = true;
        else run.clue = true;
        save();
        question(run);
      }));
      view.querySelectorAll('[data-bet]').forEach(b => b.addEventListener('click', () => {
        if (newDay()) return;
        run.wager = Number(b.dataset.bet);
        save();
        question(run);
        q('.choice').focus({ preventScroll: true });
      }));
      const input = q('.v-answer input');
      if (input) {
        input.value = draft;
        if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
        q('.v-answer').addEventListener('submit', e => {
          e.preventDefault();
          if (input.value.trim()) submit(input.value);
          else input.focus();
        });
      }
      view.querySelectorAll('[data-help]').forEach(b => b.addEventListener('click', () => {
        if (newDay()) return;
        run.help = Number(b.dataset.help);
        save();
        question(run, input?.value);
      }));
    }

    function explanation(card) {
      const manual = cfg.manuals[card.manual];
      const cite = manual ? ` <a class="cite" href="${esc(manual.url)}#page=${manual.pages[card.page]}"
        target="_blank" rel="noopener">${esc(manual.cite)} ${esc(card.ref)}</a>` : '';
      return `<p>${esc(card.explanation)}${cite}</p>${ReviewLab.button(card)}`;
    }

    function feedback(run, result, card, draft) {
      const { points } = result;
      const hit = bosses[run.key] ? points ? ` · ${points / 25} damage` : ' · Heart lost' : '';
      const bonus = run.bonus === 50 ? ' · Mission +50 XP' : '';
      const loss = run.key === 'bet' ? ` · −${result.stake} pts` : '';
      const paid = run.key === 'job' && points ? ` · +$${Workshop.fees[Workshop.jobs[card.id][0]]} · +1 reputation` : '';
      const compare = run.key === 'confusion' ? comparison(run, card) : '';
      return `<div class="explain ${points ? 'okbg' : 'wrongbg'}" tabindex="-1">
        <b>${points ? `Correct · +${points} pts` : 'Incorrect' + loss}${hit}${paid}${bonus}</b>
        ${!points && draft ? `<p>You entered “${esc(draft)}”.</p>` : ''}
        <p>Answer · <strong>${esc(card.choices[card.answer])}</strong></p>
        ${explanation(card)}${compare}${Training.star(card.id)}
      </div><button id="next" class="btn primary">${status(run).complete ? 'See results' : 'Next card'} ${arrow}</button>`;
    }

    function comparison(run, card) {
      const other = card.choices[run.foils[Vault.index(run)]];
      const contrast = QUESTION_BANK.find(c => c.section === card.section && c.id !== card.id
        && c.choices[c.answer].toLowerCase() === other.toLowerCase());
      return `<p>Compare with <strong>${esc(other)}</strong>.</p>${contrast ? explanation(contrast) : ''}`;
    }

    function results(run) {
      const { total, right, won } = status(run);
      const daily = run.key === 'daily';
      const weekly = run.key === 'weekly';
      const boss = !!bosses[run.key];
      const survival = run.key === 'survival';
      const repair = ['revenge','return'].includes(run.key);
      const missed = [...new Set(run.deck.filter((id,i) => run.results[i]?.points === 0 && game.retries[id]))];
      const title = daily ? (won ? 'Vault opened!' : 'Vault still locked') : weekly ? Vault.medal(right) + ' medal'
        : boss ? (won ? 'Boss defeated!' : 'Out of hearts') : survival ? 'Out of hearts'
          : run.key === 'job' ? 'Shift complete' : won ? 'Perfect round!' : 'Round complete';
      const menu = { weekly: 'Medal history', job: 'Visit shop', topic: 'Knowledge Map', bet: 'Review mix-ups',
        tap: 'Picture ID', picture: 'Picture ID', revenge: 'Recovery queue', return: 'Recovery queue' };
      const screen = { topic: 'map', bet: 'confusion', tap: 'picture', return: 'revenge' }[run.key] || run.key;
      const note = {
        daily: 'A new challenge arrives at local midnight.',
        weekly: 'Next tournament opens Monday. Your medal and score are saved.',
        survival: `Best today · ${game.todayBest} correct. All-time best · ${game.survivalBest} correct.`,
        revenge: right ? 'Come back tomorrow to recall these cards for 50 XP each.' : '',
        job: `Shop cash $${game.cash} · Reputation ${game.rep}`,
        bet: `+${Math.max(0,total)} XP banked. High-confidence misses appear in Confusion Trainer.`,
      }[run.key] || (boss && won && run.key !== 'full' && parts.every(k => game.cleared.includes(k))
        ? 'All five bosses beaten. The Vault Keeper awaits in the full exam.' : '');
      draw(`<div class="v-round">${back}
        <section class="v-hero v-result ${won ? 'won' : ''}" data-boss="${run.key}">
          <div class="v-art" aria-hidden="true">
            ${daily && won ? `<div class="v-treasure">${seal('risk')}</div>` : ''}
            ${daily ? wheel : seal(boss ? 'boss' : 'risk')}
          </div>
          <div class="v-copy">
            <div class="v-label">${name(run.key)}</div>
            <h1 tabindex="-1">${title}</h1>
            <p>${right} / ${run.results.length} correct · ${total} pts</p>
            <b>${run.record ? 'New personal best' : `Best ${game.best[run.key]} pts`} · Level ${Vault.career(game).level}</b>
          </div>
        </section>
        <div class="v-controls">
          ${daily || weekly ? '<button class="btn primary" data-copy>Copy results</button>' : repair ? ''
            : `<button class="btn primary" data-replay>${boss ? 'Rematch' : 'Play again'}</button>`}
          ${!repair && missed.length
            ? `<button class="btn" data-avenge>${pending('revenge') ? 'Resume Revenge Round' : `Revenge Round · ${Math.min(missed.length,20)}`}</button>` : ''}
          <button class="btn" data-menu>${boss ? 'Choose boss' : menu[run.key] || 'Back to The Vault'}</button>
          ${Training.starAll(run.deck.filter((_,i)=>run.results[i]?.points===0))}
          <button class="btn" data-activity="coach">Training plan →</button>
        </div>
        <p class="v-note">${note}</p>
        <div class="v-review"><h2>Round review</h2>
          ${run.results.map((r, i) => {
            const card = Vault.cardAt(run,i);
            return `<details ${r.points ? '' : 'open'}><summary>
              <b class="${r.points ? '' : 'v-wrong'}">${r.points ? '+' + r.points : 'Miss'}</b> ${esc(Vault.bank.get(card.id).question)}</summary>
              <p><strong>${esc(card.choices[card.answer])}</strong></p>${explanation(card)}${Training.star(card.id)}</details>`;
          }).join('')}
        </div>
      </div>`);
      on('[data-replay]', () => start(run.key, run.topic));
      on('[data-avenge]', () => start('revenge', undefined, missed));
      on('[data-menu]', boss ? battleMenu : menu[run.key] ? screens[screen] : hub);
      on('[data-copy]', async () => {
        const button = q('[data-copy]');
        const symbols = { 0: '🟥', 10: '⬜', 25: '🟩', 50: '🟦', 75: '🟪', 100: '🟨' };
        const pattern = run.results.map(r => symbols[r.points]).join('');
        const copy = weekly ? `NC Locksmith · Weekly Tournament · ${game.week}\n${Vault.medal(right)} · ${right}/30 correct · ${total} pts`
          : `NC Locksmith · Daily Challenge · ${game.day}\n${pattern}\n${right}/7 correct · ${total} pts · ${game.streak}-day streak`;
        try {
          await navigator.clipboard.writeText(copy);
          toast('Results copied.');
        } catch {
          const box = document.createElement('textarea');
          box.value = copy;
          box.setAttribute('aria-label', 'Results to copy');
          box.readOnly = true;
          button.parentElement.after(box);
          button.remove();
          box.select();
        }
      });
    }
    const entry = VaultTrail(hash,restore);
    if (!restore(entry)) {
      if (initial) screens[initial]();
      else hub();
    }
  },
});
