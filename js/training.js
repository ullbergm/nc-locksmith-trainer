/* Shared between the Home plan, the coach and Play. Scheduled reviews are
   read from the engine. Only explicit star and date controls write to it. */
const Training = (() => {
  const modes = {
    ...Vault.names, pairs:'Match the Pairs', dump:'Brain Dump', mystery:'Mystery Lock',
    final:'Final Answer', clock:'Against the Clock', cases:'Case Files', why:'Why is it correct?',
    minute:'One-minute review', teach:'Teach It Back', duel:'Friend Challenge',
    review:'Coach review', focus:'Focused practice',
    campaign:'Locksmith campaign',revisit:'District revisit',escape:'Escape Room',swipe:'Swipe Right',
    reverse:'Reverse Flashcards',double:'Double or Nothing',rush:'Boss Rush',last:'Last Man Standing',
    blind:'Blind Recall',weak:'Weakest Link',session:'Session builder',confirm:'Lucky Guess Check',
    rescue:'Exam recovery',skill:'Skill drill',odd:'The Odd One Out',connections:'Locksmith Connections',
    order:'Order It',blitz:'Category Blitz',
  };
  const count = x => Number.isSafeInteger(x) && x >= 0 ? x : 0;
  const text = (x,n=500) => typeof x === 'string' ? x.slice(0,n) : '';
  const records = obj => Object.entries(obj || {}).filter(([id]) => Vault.bank.has(id));
  const selected = () => Vault.pool(Vault.available(EXAM_CONFIG),'daily');
  const nowKey = () => Store.todayKey();
  const prefs = game => {
    const p = game?.prefs;
    return {
      sound:p?.sound === true, haptic:p?.haptic === true, reduced:p?.reduced === true,
      hand:['left','right'].includes(p?.hand) ? p.hand : 'both',
      scale:[100,115,130].includes(p?.scale) ? p.scale : 100,
      reminder:typeof p?.reminder === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(p.reminder) ? p.reminder : '',
    };
  };
  function apply(game) {
    const p = prefs(game);
    const root = document.documentElement;
    root.dataset.motion = p.reduced ? 'reduced' : 'auto';
    root.dataset.grip = p.hand;
    root.style.fontSize = p.scale + '%';
  }

  function exam() {
    const date = Store.load().settings.examDate;
    const days = /^\d{4}-\d\d-\d\d$/.test(date) ? (Date.parse(date) - Date.parse(nowKey())) / 86400000 : NaN;
    const unseen = selected().filter(c => !Store.load().cards[c.id]?.lastReview).length;
    return { date: Number.isFinite(days) ? date : '', days: days >= 0 ? days : null,
      unseen, pace: days > 0 ? Math.ceil(unseen/days) : 0 };
  }
  function misses(game,id) {
    return count(game.journal?.[id]?.count) + count(Store.load().cards[id]?.wrong);
  }
  function priority(game, cards = selected()) {
    const { days } = exam();
    const when = Date.now() + Math.min(days ?? 7,30)*86400000;
    const profile = Store.load().cards;
    const risk = id => {
      const c = profile[id];
      const memory = c?.lastReview ? 1 - Readiness.recall(c,when) : .35;
      return memory + Number(Vault.weak(game,id)) + Math.min(5,misses(game,id)) * .15;
    };
    return cards.map(c => ({id:c.id, weight:risk(c.id)})).sort((a,b) => b.weight - a.weight);
  }
  const tasks = ['review','boss','dump','focus','daily'];
  function plan(game) {
    const state = Store.load();
    const signature = [game.day,...state.settings.tests,state.settings.examDate].join('/');
    const old = game.plan;
    const good = deck => Array.isArray(deck) && deck.length && deck.length <= 12 && deck.every(id => Vault.bank.has(id));
    if (old?.signature !== signature || !good(old.review) || !good(old.focus) || !Vault.parts.includes(old.boss)
        || !Number.isInteger(old.category) || !FieldBook.lists[old.category]) {
      const cards = selected();
      const { days } = exam();
      const shift = (Math.floor(Date.parse(game.day)/86400000)*13) % cards.length;
      const ranked = priority(game,cards.slice(shift).concat(cards.slice(0,shift)));
      const parts = Vault.available(EXAM_CONFIG).filter(t => t.key !== 'full');
      const risk = part => ranked.filter(x => part.sections.includes(Vault.bank.get(x.id).section));
      // Round away floating-point noise so that equal risk keeps exam order.
      const mean = rows => Math.round(1e6 * rows.reduce((s,r) => s + r.weight,0) / rows.length);
      const boss = parts.sort((a,b) => mean(risk(b))-mean(risk(a)))[0].key;
      const end = new Date().setHours(23,59,59,999);
      const due = ranked.filter(({id}) => {
        const c = state.cards[id];
        return c?.lastReview && c.state !== 'new' && c.due <= end;
      });
      const limit = days !== null && days <= 14 ? 12 : 8;
      const review = (due.length ? due : ranked).slice(0,limit).map(x => x.id);
      const repeats = ranked.filter(x => misses(game,x.id) >= 2);
      const focus = (repeats.length ? repeats : ranked.filter(x => !review.includes(x.id))).slice(0,5).map(x => x.id);
      const general = [0,1,2,6][Math.abs(Math.floor(Date.parse(game.day)/86400000)) % 4];
      const category = ({auto:3,safe:4,access:5,law:7})[boss] ?? general;
      game.plan = { signature, boss, category, review, focus, due: !!due.length, repeats: !!repeats.length,
        done: old?.day === game.day ? old.done : [], day:game.day };
      if (game.sessions) {
        delete game.sessions.review;
        delete game.sessions.focus;
      }
    }
    const p = game.plan;
    p.done = tasks.filter(k => Array.isArray(p.done) && p.done.includes(k));
    if (game.missions.includes('daily')) complete(game,'daily');
    if (p.review.every(id => state.cards[id]?.lastReview && Store.todayKey(state.cards[id].lastReview) === game.day)) complete(game,'review');
    return p;
  }
  function complete(game,task) {
    const p = game.plan;
    if (!p || !tasks.includes(task) || p.done.includes(task)) return;
    p.done.push(task);
    if (p.done.length === tasks.length && game.paidPlan !== game.day) {
      game.paidPlan = game.day;
      game.xp += 250;
    }
  }
  function checklist(game) {
    const p = game.plan;
    const labels = [`Review ${p.review.length} ${p.due ? 'due cards' : 'priority cards'}`,
      `Defeat ${Vault.bosses[p.boss]}`, `Brain Dump · ${FieldBook.lists[p.category][0]}`,
      `Practice ${p.focus.length} ${p.repeats ? 'repeat miss' + (p.focus.length === 1 ? '' : 'es') : 'focus cards'}`,
      'Finish the Daily Challenge'];
    return tasks.map((key,i) => ({ key, title:labels[i], done:p.done.includes(key) }));
  }
  function prepare(game) {
    game.prefs = prefs(game);
    game.prestige = count(game.prestige);
    game.pastXP = count(game.pastXP*2)/2;
    game.custom = Array.isArray(game.custom) ? game.custom.filter(c =>
      text(c?.front).trim() && text(c.back).trim()).slice(0,500).map(c => ({
      front:text(c.front),back:text(c.back,1000),
    })) : [];
    game.journal = Object.fromEntries(records(game.journal).map(([id,row]) =>
      [id,{ count:count(row?.count), last:text(row?.last,180), note:text(row?.note), at:count(row?.at) }]));
    if (!game.ledger) {
      for (const [id, counts] of records(game.errors)) {
        const wrong = counts.reduce((n,x) => n+x,0);
        if (wrong) game.journal[id] = {count:wrong,last:'',note:'',at:0};
      }
      for (const id of new Set([...game.missed,...Object.keys(game.retries)])) {
        game.journal[id] ||= {count:1,last:'',note:'',at:0};
      }
    }
    game.ledger = Object.fromEntries(Object.keys(modes).map(k => {
      const row = game.ledger?.[k];
      const tries = count(row?.tries);
      return [k,{ tries, hits:Math.min(tries,count(row?.hits)), rounds:count(row?.rounds),
        best:count(row?.best*2)/2 }];
    }));
    game.sessions = Object.fromEntries(Object.entries(game.sessions || {}).filter(([k,r]) =>
      Object.hasOwn(modes,k) && r && typeof r === 'object' && !Array.isArray(r)));
    game.decor = Shop.clean(game.decor);
    Campaign.prepare(game);
    Growth.prepare(game);
    Directory.prepare(game);
    plan(game);
  }

  let audio;
  function signal(game,correct) {
    const p = game.prefs;
    // Brief mechanical click, with no score or melody.
    try {
      if (p.haptic) navigator.vibrate?.(correct ? 24 : [32,36,32]);
      if (!p.sound || !self.AudioContext) return;
      audio ||= new AudioContext();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * (correct ? .07 : .14)), audio.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i=0; i<samples.length; i++) samples[i] = (Math.random()-.5)*.7*Math.exp(-6*i/samples.length);
      const src = audio.createBufferSource(), filter = audio.createBiquadFilter();
      src.buffer = buffer;
      filter.type = 'bandpass';
      filter.frequency.value = correct ? 3200 : 460;
      src.connect(filter).connect(audio.destination);
      src.start();
    } catch { /* Optional device feedback must never interrupt scoring. */ }
  }
  function track(game,key,id,hit,answer,quiet=false) {
    Growth.note(game,key,id,hit,answer,quiet);
    const row = game.ledger[key];
    row.tries++;
    if (hit) row.hits++;
    else {
      const previous = game.journal[id];
      game.journal[id] = { count:(previous?.count || 0)+1, last:text(answer,180),
        note:previous?.note || '', at:Date.now() };
    }
    if (!quiet) signal(game,hit);
  }
  function finish(game,key,score) {
    Growth.finish(game,key);
    const row = game.ledger[key];
    row.rounds++;
    row.best = Math.max(score,row.best);
    game.finished = true;
    if (['daily','review','focus'].includes(key)) complete(game,key);
  }
  const minutes = game => Math.ceil((game.plan.review.length + game.plan.focus.length + 13) * .4 + 1);
  const answer = id => {
    const c = Vault.bank.get(id);
    return c.choices[c.answer];
  };
  const star = id => `<button class="btn v-star" data-star="${id}" aria-pressed="${Store.isStarred(id)}">${Store.isStarred(id) ? '★ Starred' : '☆ Star for Study'}</button>`;
  const starAll = ids => ids.length ? `<button class="btn" data-bulk="${ids.join(',')}">Star missed cards</button>` : '';
  function wireStars(view,save,toast) {
    view.querySelectorAll('[data-star],[data-bulk]').forEach(b => b.addEventListener('click',() => {
      if (b.dataset.bulk) {
        for (const id of b.dataset.bulk.split(',')) if (Vault.bank.has(id) && !Store.isStarred(id)) Store.toggleStar(id);
        b.textContent = '★ Misses starred';
        b.disabled = true;
      } else Store.toggleStar(b.dataset.star);
      save();
      view.querySelectorAll('[data-star]').forEach(el => {
        const active = Store.isStarred(el.dataset.star);
        el.setAttribute('aria-pressed',String(active));
        el.textContent = active ? '★ Starred' : '☆ Star for Study';
      });
      toast(b.dataset.star && !Store.isStarred(b.dataset.star) ? 'Star removed.' : 'Saved to Starred on Home.');
    }));
  }
  return { modes,prepare,apply,exam,selected,priority,misses,checklist,complete,minutes,
    answer,star,starAll,wireStars,track,finish,signal };
})();
