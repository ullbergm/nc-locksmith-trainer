/* Rules for the Locksmith Play tab. Study cards are read-only here. Even a
   game miss lives in the game's own practice pool, never the FSRS queue. */
const Vault = (() => {
  const bank = new Map(QUESTION_BANK.map(q => [q.id, q]));
  const bosses = {
    general: 'The Keymaster', auto: 'The Wheelman', safe: 'The Safecracker',
    access: 'The Gatekeeper', law: 'The Commissioner', full: 'The Vault Keeper',
  };
  const parts = Object.keys(bosses).filter(k => k !== 'full');
  const missions = { daily: 'Finish all 7 Daily Challenge cards', boss: 'Defeat one boss', recall: 'Risk It · Type one correct answer without hints or choices' };
  function earnMission(game,key) {
    if (!Object.hasOwn(missions,key) || game.missions.includes(key)) return 0;
    game.missions.push(key);
    game.xp+=50;
    return 50;
  }
  function checklist(game) {
    return `<div class="v-tasks"><h2>Daily missions <small>${game.missions.length} / 3</small></h2>
      <ul>${Object.entries(missions).map(([key,label])=>{
        const done=game.missions.includes(key);
        return `<li class="${done?'earned':''}"><span role="img" aria-label="${done?'Complete':'Open'}">${done?'✓':''}</span>
          ${done?label:`<button class="v-rank" data-mission="${key}">${label} →</button>`}<b>+50 XP</b></li>`;
      }).join('')}</ul></div>`;
  }
  const tiers = { 10: 'Familiar', 25: 'Tricky', 50: 'Challenging', 75: 'Expert', 100: 'Legendary' };
  const names = {
    daily: 'Daily Challenge', risk: 'Risk It', survival: 'Survival', weekly: 'Weekly Tournament',
    picture: 'Picture ID', tap: 'Tap the Part', error: 'Spot the Error', job: 'Service Call',
    bet: 'Confidence Bet', revenge: 'Revenge Round', return: 'Next-Day Recall',
    confusion: 'Confusion Trainer', topic: 'Topic Sprint', ...bosses,
  };
  const modes = Object.keys(names);
  const numberOrHalf = n => typeof n === 'number' && Number.isSafeInteger(n * 2) && n >= 0 ? n : 0;
  const wagers = [10, 30, 100];
  const repairModes = ['revenge', 'return'];
  const number = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
  const list = arr => Array.isArray(arr) ? arr : [];

  function shuffled(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // A daily deck and its stakes are fixed on first play, including on reload.
  // Unseen cards start in the middle. Recent misses trump a freshly reset
  // memory estimate, which would otherwise make a difficult card worth 10.
  function value(card, now) {
    if (card?.wrong && card.streak < Store.MISS_CLEARED) return card.wrong > 1 ? 100 : 75;
    if (!card?.lastReview || !(card.stability > 0)) return 50;
    const days = Math.max(0, now - card.lastReview) / 86400000;
    const p = FSRS.retrievability(days, card.stability);
    return p < 0.6 ? 100 : p < 0.8 ? 75 : p < 0.9 ? 50 : p < 0.96 ? 25 : 10;
  }

  function normalized(s) {
    return s.trim().toLowerCase().replace(/^(the|an?)\s+/, '')
      .replace(/^\$(?=\d)/, '').replace(/^(\d+)\.00$/, '$1')
      .replace(/^(\d),(\d{3})\b/, '$1$2').replace(/([a-z])-([a-z])/g, '$1$2').replace(/\s+/g, '');
  }

  function matches(q, input) {
    const [, ...aliases] = RECALL[q.id];
    const answer = normalized(input);
    return !!answer && [q.choices[q.answer], ...aliases].some(a => normalized(a) === answer);
  }

  const maxHealth = key => key === 'full' ? 12 : 8;
  const length = key => bosses[key] ? maxHealth(key) + 2 : key === 'daily' ? 7
    : key === 'weekly' ? 30 : key === 'job' ? 3 : 5;

  function survivalLives(run) {
    let lives = 3, correct = 0;
    run.results.forEach((r, i) => {
      if (!r.points) lives -= (i + 1) % 20 ? 1 : 2;
      else if (++correct % 10 === 0) lives = Math.min(3, lives + 1);
    });
    return Math.max(0, lives);
  }

  function status(run) {
    const right = run.results.filter(r => r.points).length;
    const survival = run.key === 'survival';
    const lives = survival ? survivalLives(run) : 3 - (run.results.length - right);
    const total = run.results.reduce((sum, r) => sum + (run.key === 'bet' && !r.points ? -r.stake : r.points), 0);
    const hp = Math.max(0, maxHealth(run.key) - total / 25);
    const boss = !!bosses[run.key];
    const complete = survival ? lives === 0 : run.results.length === run.deck.length || (boss && (hp === 0 || lives <= 0));
    const won = complete && (boss ? hp === 0 : run.key === 'daily' ? right >= 5 : right === run.results.length);
    return { right, lives, total, hp, complete, won };
  }

  // Backups can be edited or from an earlier bank. Drop only the affected
  // round if it can no longer be rendered or scored.
  function valid(run, key) {
    return run?.key === key && Array.isArray(run.deck) && run.deck.length > 0
      && (['confusion', 'survival', ...repairModes].includes(key) || run.deck.length === length(key))
      && run.deck.every(id => bank.has(id) && (key !== 'risk' || RECALL[id]))
      && (key !== 'picture' || run.deck.every(id => Diagrams.ids.includes(id)))
      && (key !== 'tap' || run.deck.every(id => Diagrams.tapIDs.includes(id)))
      && (key !== 'error' || run.deck.every(id => Workshop.errors[id]))
      && (key !== 'job' || run.deck.every(id => Workshop.jobs[id]))
      && (key !== 'topic' || run.deck.every(id => bank.get(id).section === run.topic))
      && (key !== 'confusion' || (Array.isArray(run.foils) && run.deck.every((id,i) =>
        [0,1,2,3].includes(run.foils[i]) && run.foils[i] !== bank.get(id).answer)))
      && (!repairModes.includes(key) || (Array.isArray(run.values) && run.deck.every((_,i) =>
        numberOrHalf(run.values[i]) > 0 && run.values[i] <= 100)))
      && (key !== 'daily' || (Array.isArray(run.values) && run.values.length === run.deck.length
        && run.values.every(v => typeof v === 'number' && tiers[v])))
      && Array.isArray(run.results) && run.results.length <= run.deck.length
      && run.results.every(r => r && numberOrHalf(r.points) === r.points && r.points <= 200
        && (key !== 'bet' || wagers.includes(r.stake))
        && (r.pick === null || [0, 1, 2, 3].includes(r.pick)))
      && (key !== 'survival' || run.results.length < run.deck.length || survivalLives(run) === 0)
      && typeof run.feedback === 'boolean' && (!run.feedback || run.results.length > 0)
      && [100, 60, 30, 10].includes(run.help)
      && Array.isArray(run.order) && run.order.length === 4 && [0, 1, 2, 3].every(i => run.order.includes(i));
  }

  function offsetDate(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return Store.todayKey(date.getTime());
  }

  const weekKey = () => offsetDate(-((new Date().getDay() + 6) % 7));
  const medal = right => right >= 27 ? 'Platinum' : right >= 21 ? 'Gold' : right >= 15 ? 'Silver' : 'Bronze';
  function career(game) {
    const level = Math.min(100, 1 + Math.floor(game.xp / 500));
    const rank = Workshop.ranks.filter(([min]) => min <= level).at(-1)[1];
    return { level, rank, next: Workshop.ranks.find(([min]) => min > level) };
  }

  function unlock(game) {
    let passes = 0, best = 0;
    for (const exam of Store.load().exams) {
      passes = exam?.passed === true ? passes + 1 : 0;
      best = Math.max(passes, best);
    }
    const goals = [game.finished, game.right >= 100, game.perfectDays > 0,
      game.perfectDays >= 7, game.cleared.includes('full'), best >= 3];
    const earned = [];
    goals.forEach((met, i) => {
      if (met && !game.keys.includes(i)) {
        game.keys.push(i);
        earned.push(Workshop.keys[i][0]);
      }
    });
    return earned;
  }

  // Limit imported dictionaries to known questions and numeric counters.
  const entries = dict => Object.entries(dict || {}).filter(([id]) => bank.has(id));
  function prepare(game) {
    const today = Store.todayKey();
    game.xp = numberOrHalf(game.xp);
    Growth.streak(game,today);
    game.cleared = Object.keys(bosses).filter(k => list(game.cleared).includes(k));
    game.missed = list(game.missed).filter(id => bank.has(id));
    game.best = Object.fromEntries(modes.map(k => [k, numberOrHalf(game.best?.[k])]));
    game.runs = Object.fromEntries(modes.filter(k => valid(game.runs?.[k], k)).map(k => [k, game.runs[k]]));
    game.sprints = Object.fromEntries(Object.entries(game.sprints || {}).filter(([topic,run]) =>
      valid(run, 'topic') && String(run.topic) === topic && !status(run).complete));
    game.missions = Object.keys(missions).filter(k => list(game.missions).includes(k));
    game.keys = Workshop.keys.map((_,i) => i).filter(i => list(game.keys).includes(i));
    // A pre-keyring backup retains individual answers for the latest round
    // of each game. Credit those once without inferring a total from XP.
    game.right = game.right === undefined
      ? Object.values(game.runs).reduce((n,run) => n + status(run).right, 0) : number(game.right);
    game.finished = game.finished === true || Object.values(game.runs).some(r => status(r).complete);
    game.perfectDays = number(game.perfectDays);
    if (!game.perfectDays && game.runs.daily && status(game.runs.daily).right === 7) {
      game.perfectDays = 1;
      game.lastPerfect = game.day;
    }
    game.rep = number(game.rep);
    game.cash = number(game.cash);
    game.shop = Math.min(Workshop.upgrades.length, number(game.shop));
    game.errors = Object.fromEntries(entries(game.errors).map(([id,counts]) =>
      [id, [0,1,2,3].map(i => number(counts?.[i]))]));
    game.confident = list(game.confident).filter(m => bank.has(m?.id) &&
      [0,1,2,3].includes(m.pick) && game.errors[m.id]?.[m.pick]);
    game.retries = Object.fromEntries(entries(game.retries).filter(([,v]) => numberOrHalf(v) > 0 && v <= 100));
    game.returns = Object.fromEntries(entries(game.returns).filter(([,d]) => [today, offsetDate(1)].includes(d)));
    game.history = list(game.history).filter(h => typeof h?.week === 'string' && /^\d{4}-\d\d-\d\d$/.test(h.week)
      && Number.isInteger(h.right) && h.right >= 0 && h.right <= 30).slice(-52);
    if (game.week !== weekKey()) {
      game.week = weekKey();
      delete game.runs.weekly;
    }
    game.todayBest = number(game.todayBest);
    game.survivalBest = number(game.survivalBest);
    if (game.day !== today) {
      game.day = today;
      game.missions = [];
      delete game.runs.daily;
      game.todayBest = 0;
      delete game.runs.return;
    }
    preparePairs(game);
    unlock(game);
    Training.prepare(game);
  }

  // Each exam part has its own boss. A part-only selection still gets all
  // three modes. The final battle covers the entire licensing exam.
  function available(cfg) {
    const selected = Store.load().settings.tests;
    const tests = cfg.tests.filter(t => !selected.length || selected.includes(t.key));
    const sections = new Set(tests.flatMap(t => t.sections));
    return cfg.tests.filter(t => t.sections.every(s => sections.has(s)));
  }

  function pool(tests, key) {
    const sections = new Set(tests.filter(t => !bosses[key] || t.key === key).flatMap(t => t.sections));
    return QUESTION_BANK.filter(q => sections.has(q.section) && (key !== 'risk' || RECALL[q.id]));
  }

  function weak(game, id) {
    const c = Store.load().cards[id];
    return game.missed.includes(id) || (c?.wrong > 0 && c.streak < Store.MISS_CLEARED);
  }

  function boardIds(board) {
    return Object.keys(Workshop.boards[board]);
  }

  function preparePairs(game) {
    game.times = Object.fromEntries(Object.keys(Workshop.boards).map(k => [k, number(game.times?.[k])]));
    const p = game.pairs;
    if (!p) return;
    const ids = Object.hasOwn(Workshop.boards, p.board) ? boardIds(p.board) : [];
    const permutation = arr => Array.isArray(arr) && arr.length === ids.length && ids.every(id => arr.includes(id));
    if (!ids.length || !permutation(p.left) || !permutation(p.right) || !number(p.start)
        || !Array.isArray(p.matched) || p.matched.some(id => !ids.includes(id))
        || (p.matched.length === ids.length) !== !!number(p.time)
        || new Set(p.matched).size !== p.matched.length) delete game.pairs;
    else {
      p.mistakes = number(p.mistakes);
      p.time = number(p.time);
      p.points = number(p.points);
    }
  }

  function beginPairs(game, board) {
    const ids = boardIds(board);
    game.pairs = { board, left: shuffled(ids), right: shuffled(ids),
      matched: [], mistakes: 0, start: Date.now(), time: 0 };
  }

  function pair(game, left, right) {
    const p = game.pairs;
    if (p.time || !p.left.includes(left) || !p.right.includes(right)
        || p.matched.includes(left) || p.matched.includes(right)) return;
    Training.track(game,'pairs',left,left === right,Training.answer(right));
    if (left !== right) {
      p.mistakes++;
      game.retries[left] = 10;
      return;
    }
    p.matched.push(left);
    game.right++;
    if (p.matched.length === p.left.length) {
      p.time = Math.max(1, Date.now() - p.start);
      p.points = 20 * p.matched.length + Math.max(0, 60 - Math.floor(p.time / 1000) - 5 * p.mistakes);
      game.times[p.board] = Math.min(game.times[p.board] || Infinity, p.time);
      game.xp += p.points;
      Training.finish(game,'pairs',p.points);
    }
  }

  function buy(game) {
    const upgrade = Workshop.upgrades[game.shop];
    if (!upgrade || game.cash < upgrade[1] || game.rep < upgrade[2]) return;
    game.cash -= upgrade[1];
    game.shop++;
  }

  // Six per exam part. Rotate a fixed bank order by calendar week, so
  // everyone on this bank sees the same thirty cards in their local week.
  function weekly() {
    const week = Math.floor(Date.parse(weekKey()) / 604800000);
    const groups = parts.map(key => {
      const ids = pool(EXAM_CONFIG.tests, key).map(q => q.id);
      return Array.from({length: 6}, (_, i) => ids[(week * 6 + i) % ids.length]);
    });
    return groups[0].flatMap((_, i) => groups.map(group => group[i]));
  }

  function confusions(game) {
    return entries(game.errors).flatMap(([id, counts]) => counts.map((count, pick) =>
      ({ id, pick, count, confident: game.confident.some(m => m.id === id && m.pick === pick) })))
      .filter(x => x.count > 0 && x.pick !== bank.get(x.id).answer)
      .sort((a,b) => Number(b.confident) - Number(a.confident) || b.count - a.count);
  }

  // When a distractor is also a correct term elsewhere, practice the
  // reverse distinction too (for example rim vs mortise cylinders).
  function comparisons(game) {
    const cards = confusions(game);
    if (!cards.length) return [{ id: 't1-017', pick: 0 }, { id: 't1-018', pick: 0 }];
    const pairs = [];
    for (const { id, pick } of cards) {
      const card = bank.get(id);
      if (pairs.some(p => p.id === id && p.pick === pick)) continue;
      pairs.push({ id, pick });
      const other = QUESTION_BANK.find(c => c.section === card.section && c.choices[c.answer] === card.choices[pick]
        && c.choices.includes(card.choices[card.answer]));
      if (other) pairs.push({ id: other.id, pick: other.choices.indexOf(card.choices[card.answer]) });
      if (pairs.length >= 5) break;
    }
    return pairs.slice(0,5);
  }

  // Escalate from familiar cards to the user's most difficult. With no
  // history, longer choices are a proxy for reading difficulty. Mix each
  // band and promote the toughest remaining card to every twentieth slot.
  function survivalDeck(game, tests, offset) {
    const now = Date.now();
    const difficulty = q => value(Store.load().cards[q.id], now)
      + (weak(game, q.id) ? 30 : 0) + Math.min(20, q.choices.join('').length / 15) + Math.random() * 12;
    const bands = pool(tests, 'survival').map(q => ({ id: q.id, rank: difficulty(q) }))
      .sort((a,b) => a.rank - b.rank);
    const deck = [];
    const stride = Math.max(1, Math.floor(bands.length / 40));
    while (bands.length) {
      const n = offset + deck.length + 1;
      const at = n % 20 === 0 ? bands.length - 1 : Math.floor(Math.random() * Math.min(stride * 5, bands.length));
      deck.push(bands.splice(at, 1)[0].id);
      if (n % 5 === 0 && bands.length > 2 * stride) bands.splice(0, stride);
    }
    return deck;
  }

  const pending = (game, key) => !!game.runs[key] && !status(game.runs[key]).complete;
  const due = game => Object.keys(game.returns).filter(id => game.returns[id] === game.day);
  function begin(game, key, tests, { topic, missed } = {}) {
    const previous = game.runs[key];
    if (previous && (key === 'daily' || key === 'weekly' || pending(game, key))
        && (key !== 'topic' || previous.topic === topic)) return previous;
    const run = { key, results: [], help: 100, order: shuffled([0, 1, 2, 3]), feedback: false };
    if (key === 'weekly') run.deck = weekly();
    else if (key === 'survival') run.deck = survivalDeck(game, tests, 0);
    else if (key === 'topic') {
      if (pending(game, key)) game.sprints[previous.topic] = previous;
      if (game.sprints[topic]) {
        game.runs.topic = game.sprints[topic];
        delete game.sprints[topic];
        return game.runs.topic;
      }
      run.topic = topic;
      run.deck = shuffled(QUESTION_BANK.filter(q => q.section === topic))
        .sort((a,b) => Number(weak(game, b.id)) - Number(weak(game, a.id))).slice(0,5).map(q => q.id);
    } else if (key === 'confusion') {
      const pairs = comparisons(game);
      run.deck = pairs.map(c => c.id);
      run.foils = pairs.map(c => c.pick);
    } else if (repairModes.includes(key)) {
      const retry = key === 'revenge';
      const pool = retry ? (missed || Object.keys(game.retries)) : due(game);
      run.deck = shuffled(pool).slice(0, 20);
      if (!run.deck.length) return null;
      run.values = run.deck.map(id => retry ? game.retries[id] : 50);
      for (const id of run.deck) delete (retry ? game.retries : game.returns)[id];
    } else if (key === 'job') {
      run.deck = shuffled(Object.keys(Workshop.jobs).filter(id => Workshop.jobs[id][0] === game.shop)).slice(0,3);
    } else if (key === 'error') run.deck = shuffled(Object.keys(Workshop.errors)).slice(0,5);
    else if (key === 'picture') run.deck = shuffled(Diagrams.ids).slice(0,5);
    else if (key === 'tap') run.deck = shuffled(Diagrams.tapIDs).slice(0,5);
    else {
      run.deck = draw(game, key, tests);
      if (key === 'daily') {
        const now = Date.now();
        run.values = run.deck.map(id => Math.max(game.missed.includes(id) ? 75 : 0, value(Store.load().cards[id], now)));
      }
    }
    game.runs[key] = run;
    return run;
  }

  function draw(game, key, tests) {
    const now = Date.now();
    const cards = Store.load().cards;
    const all = shuffled(pool(tests, key)).map(q => q.id);
    const size = length(key);
    // Keep variety in the daily draw. Bosses put every available miss first.
    const points = id => Math.max(game.missed.includes(id) ? 75 : 0, value(cards[id], now));
    const focus = all.filter(id => weak(game, id) || (key === 'daily' && points(id) >= 75))
      .sort((a, b) => points(b) - points(a))
      .slice(0, bosses[key] ? size : key === 'daily' ? 3 : 1);
    return [...focus, ...all.filter(id => !focus.includes(id))].slice(0, size);
  }

  const index = run => run.results.length - Number(run.feedback);
  function cardAt(run, i) {
    const card = bank.get(run.deck[i]);
    if (run.key === 'tap' || run.key === 'picture') return { ...card, ...Diagrams.card(card.id, run.key === 'tap') };
    if (run.key === 'job') return { ...card, question: Workshop.jobs[card.id][2] };
    return card;
  }
  const current = run => cardAt(run, index(run));
  function choices(run) {
    if (run.key === 'confusion') return run.order.filter(i => i === current(run).answer || i === run.foils[index(run)]);
    if (run.key !== 'risk' || run.help === 10) return run.order;
    if (run.help !== 30) return [];
    // Reveal the shuffled pair containing the answer. Always using the
    // first distractor would put the right answer second 75% of the time.
    return run.order.indexOf(current(run).answer) < 2 ? run.order.slice(0, 2) : run.order.slice(2);
  }

  function multiplier(run) {
    let streak = 0;
    for (let i = run.results.length - 1; i >= 0 && run.results[i].points; i--) streak++;
    return Math.min(10, 1 + Math.floor(streak / 5));
  }
  function stake(run) {
    if (run.key === 'daily' || repairModes.includes(run.key)) return run.values[index(run)];
    if (run.key === 'risk') return run.help;
    if (run.key === 'survival') return multiplier(run) * ((index(run) + 1) % 20 === 0 ? 20 : 10);
    if (run.key === 'error') return run.clue ? 20 : 40;
    if (run.key === 'bet') return wagers.includes(run.wager) ? run.wager : 0;
    if (run.key === 'weekly') return 10;
    if (!bosses[run.key]) return 25;
    return run.results.at(-1)?.points && run.results.at(-2)?.points ? 50 : 25;
  }

  function answer(game, run, input) {
    if (run.feedback || status(run).complete || !stake(run)) return;
    const q = current(run);
    const typed = typeof input === 'string';
    if (typed ? run.key !== 'risk' || run.help < 60 || !input.trim() : !choices(run).includes(input)) return;
    const correct = typed ? matches(q, input) : input === q.answer;
    Training.track(game,run.key,q.id,correct,typed ? input : q.choices[input]);
    const price = stake(run);
    const points = correct ? price : 0;
    const result = { points, pick: typed ? null : input, stake: price };
    run.results.push(result);
    run.feedback = true;
    game.missed = game.missed.filter(id => id !== q.id);
    if (correct) {
      game.right++;
      if (run.key === 'revenge') game.returns[q.id] = offsetDate(1);
      if (run.key === 'job') {
        game.rep++;
        game.cash += Workshop.fees[Workshop.jobs[q.id][0]];
      }
    } else {
      game.missed.push(q.id);
      if (!repairModes.includes(run.key)) game.retries[q.id] = price / 2;
      if (run.key === 'bet' && price === 100 && !game.confident.some(m => m.id === q.id && m.pick === input)) {
        game.confident.push({ id: q.id, pick: input });
      }
      // Tap locations and free-text answers are not bank distractors.
      if (!typed && run.key !== 'tap') {
        const counts = game.errors[q.id] ||= [0,0,0,0];
        counts[input]++;
      }
    }
    if (run.key !== 'bet') game.xp += points;

    const { complete, won, total, right } = status(run);
    if (run.key === 'survival') {
      game.todayBest = Math.max(game.todayBest, right);
      game.survivalBest = Math.max(game.survivalBest, right);
      if (!complete && run.results.length === run.deck.length) {
        run.deck.push(...survivalDeck(game, available(EXAM_CONFIG), run.deck.length));
      }
    }
    if (complete) {
      Training.finish(game,run.key,total);
      if (won && run.key === game.plan.boss) Training.complete(game,'boss');
      if (run.key === 'bet') game.xp += Math.max(0, total);
      if (run.key === 'weekly') game.history.push({ week: game.week, right });
      run.record = total > game.best[run.key];
      game.best[run.key] = Math.max(game.best[run.key], total);
      if (run.key === 'daily' && game.lastDay !== game.day) {
        game.streak++;
        game.lastDay = game.day;
        if (right === 7) {
          game.perfectDays = game.lastPerfect === offsetDate(-1) ? game.perfectDays + 1 : 1;
          game.lastPerfect = game.day;
        }
      }
      if (bosses[run.key] && won && !game.cleared.includes(run.key)) game.cleared.push(run.key);
    }

    const mission = run.key === 'risk' && points === 100 ? 'recall'
      : run.key === 'daily' && complete ? 'daily' : bosses[run.key] && won ? 'boss' : null;
    run.bonus = earnMission(game,mission);
  }

  function next(run) {
    if (!run.feedback) return;
    run.feedback = false;
    delete run.wager;
    delete run.clue;
    delete run.found;
    run.help = 100;
    run.order = shuffled([0, 1, 2, 3]);
  }

  return { bank, bosses, parts, missions, tiers, maxHealth, status, value, matches, prepare,
    available, pool, weak, begin, index, current, choices, stake, answer, next,
    cardAt, names, pending, confusions, due, multiplier, wagers, career, unlock, medal,
    buy, beginPairs, pair, shuffled, normalized, earnMission, checklist };
})();
