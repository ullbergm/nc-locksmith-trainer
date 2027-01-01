/* Locksmith-specific checks through the real routed view. */
TestSuite.run(() => {
  const { q, qa, t, nav } = TestSuite;
  const game = () => Store.appData('play');
  const start = key => q(`[data-start="${key}"]`).click();
  const next = () => q('#next').click();
  const back = () => q('[data-back]').click();
  const choose = (key, correct = true) => {
    const card = Vault.current(game().runs[key]);
    qa('.choice').find(b => (Number(b.dataset.i) === card.answer) === correct).click();
  };
  const studyData = () => {
    const state = JSON.parse(Store.exportJSON());
    delete state.app.play;
    return JSON.stringify(state);
  };

  Store.reset();
  const now = Date.now();
  const recent = { lastReview: now, stability: 1 };
  t('recall rewards grow as a card fades', Vault.value(recent, now) === 10
    && Vault.value(recent, now + 100 * 86400000) === 100);
  t('all Risk It cards exist, accept the bank answer and reject distractors',
    Object.keys(RECALL).every(id => {
      const card = Vault.bank.get(id);
      return card && RECALL[id][0] && card.choices.every((s, i) => Vault.matches(card, s) === (i === card.answer));
    }));
  t('recall accepts aliases, spaces, hyphens and capitalization', Vault.matches(Vault.bank.get('t1-011'), '  Key-Pins ')
    && Vault.matches(Vault.bank.get('l12-039'), '250') && !Vault.matches(Vault.bank.get('l12-039'), '-250'));
  t('each exam part has enough distinct prompts for every mode', EXAM_CONFIG.tests.every(test =>
    Vault.pool([test], 'risk').length >= 5 && Vault.pool([test], test.key).length >= Vault.maxHealth(test.key) + 2));

  const difficult = 't1-001';
  Object.assign(Store.card(difficult), { wrong: 2, ...recent });
  Store.save();
  const before = studyData();
  nav('play');
  t('Play opens the Vault with no prior game history', !!q('.v-hero') && game().xp === 0);
  start('daily');
  const daily = game().runs.daily;
  t('daily has seven distinct cards and prioritizes a recent miss', new Set(daily.deck).size === 7
    && daily.deck[0] === difficult && daily.values[0] === 100);
  choose('daily');
  t('award points once, even when returning to feedback', game().xp === 100 && !!q('.explain.okbg'));
  nav('home');
  nav('play');
  start('daily');
  t('resume restores question, points and explanation', game().xp === 100 && !!q('.explain.okbg')
    && q('.qtext').textContent === Vault.bank.get(difficult).question);
  next();
  for (let i = 1; i < 7; i++) {
    choose('daily', i < 5);
    next();
  }
  t('5 correct opens the vault, records best and earns a mission', q('.v-result.won')
    && game().best.daily === 300 && game().xp === 350 && game().streak === 1 && game().missions.includes('daily'));
  t('the review expands only misses', qa('.v-review details').length === 7 && qa('.v-review [open]').length === 2);
  back();
  start('daily');
  t('a completed daily reopens results without scoring again', q('[data-copy]') && game().xp === 350 && game().streak === 1);
  back();

  start('risk');
  const type = text => {
    q('.v-answer input').value = text;
    q('.v-answer button').click();
  };
  const answerText = () => {
    const card = Vault.current(game().runs.risk);
    return card.choices[card.answer];
  };
  t('no choices before recall', !q('.choice'));
  type('  ');
  t('whitespace cannot spend an attempt', game().runs.risk.results.length === 0);
  type(answerText().toUpperCase());
  next();
  q('.v-answer input').value = 'draft';
  q('[data-help="60"]').click();
  t('hint keeps draft and hides choices', q('.v-answer input').value === 'draft' && !!q('.v-hint') && !q('.choice'));
  back();
  start('risk');
  t('leaving cannot undo a hint', !!q('.v-hint') && !q('[data-help="60"]'));
  type(answerText());
  next();
  q('[data-help="30"]').click();
  t('two choices includes the correct answer', qa('.choice').length === 2);
  choose('risk');
  next();
  q('[data-help="10"]').click();
  t('four choices disables free recall and earlier hints', qa('.choice').length === 4 && !q('[data-help]') && !q('input'));
  choose('risk');
  next();
  type('<b id="raw">wrong</b>');
  t('untrusted typed answer is escaped', !q('#raw') && !!q('.wrongbg'));
  next();
  t('help tiers score 100/60/30/10, mission paid once', game().best.risk === 200 && game().xp === 600);
  q('[data-replay]').click();
  type(answerText());
  t('repeat recall does not duplicate mission XP', game().xp === 700);
  back();

  q('[data-bosses]').click();
  t('final boss starts locked', q('[data-start="full"]').disabled);
  start('general');
  t('boss includes missed study card', game().runs.general.deck.includes(difficult));
  for (let i = 0; i < 3; i++) { choose('general', false); next(); }
  t('three misses end the battle and keep the boss unbeaten', !!q('[data-replay]') && !game().cleared.length);
  q('[data-replay]').click();
  t('rematch prioritizes missed questions', game().runs.general.deck.slice(0, 3).every(id => Vault.weak(game(), id)));
  for (const key of [...Vault.parts, 'full']) {
    if (key !== 'general') start(key);
    for (let i = 0; i < (key === 'full' ? 7 : 5); i++) {
      choose(key);
      if (i === 2) t(key + ' third consecutive hit deals double damage',
        Vault.status(game().runs[key]).hp === Vault.maxHealth(key) - 4);
      next();
    }
    t(key + ' win recorded', !!q('.v-result.won') && game().cleared.includes(key));
    q('[data-menu]').click();
  }
  t('boss mission paid only once', game().missions.length === 3 && game().xp === 2050);
  t('play leaves scheduling, readiness inputs, study counters and settings intact', studyData() === before);

  const backup = Store.exportJSON();
  Store.reset();
  nav('play');
  t('reset clears game progress', game().xp === 0 && !game().runs.daily);
  Store.importJSON(backup);
  nav('play');
  t('backup restores scores, streak and pending rounds', game().xp === 2050 && game().streak === 1
    && game().cleared.length === 6 && game().runs.risk.feedback);
  const stale = game();
  stale.runs.risk.deck[0] = 'deleted-card';
  stale.day = stale.lastDay = '2000-01-01';
  nav('play');
  t('day rollover and obsolete backup cards leave lifetime progress intact', !game().runs.risk
    && !game().runs.daily && !game().missions.length && game().streak === 0 && game().xp === 2050);

  Store.reset();
  Store.load().settings.tests = ['auto'];
  nav('play');
  start('daily');
  back();
  start('risk');
  back();
  q('[data-bosses]').click();
  t('part selection limits fresh decks and battles', ['daily', 'risk'].every(k =>
    game().runs[k].deck.every(id => Vault.bank.get(id).section === 9))
    && qa('[data-start]:enabled').length === 1 && !!q('[data-start="auto"]'));
  Store.reset();
  nav('home');
});

TestSuite.run(() => {
  const { q, qa, t, nav } = TestSuite;
  const game = () => Store.appData('play');
  const click = selector => {
    const button = q(selector);
    if (!button || button.disabled) throw new Error('Unavailable action ' + selector);
    button.click();
  };
  const open = k => click(`[data-activity="${k}"]`);
  const launch = k => click(`[data-launch="${k}"]`);
  const home = () => click('[data-back]');
  const run = k => game().runs[k];
  const play = (k, ok = true) => {
    const answer = Vault.current(run(k)).answer;
    const b = qa('.choice').find(el => (Number(el.dataset.i) === answer) === ok);
    if (!b || b.disabled) throw new Error('Missing choice in ' + k);
    b.click();
    click('#next');
  };
  Store.reset();
  nav('play');
  const tables = [Workshop.errors, Workshop.jobs, ...Object.values(Workshop.boards)];
  t('activity bank references resolve', tables.every(table => Object.keys(table).every(id => Vault.bank.has(id))));
  t('every illustration maps to a bank answer', Diagrams.ids.every(id => Vault.bank.has(id)));
  t('each matching board has distinct answers', Object.values(Workshop.boards).every(board => {
    const answers = Object.keys(board).map(id => {
      const c = Vault.bank.get(id);
      return c.choices[c.answer];
    });
    return new Set(answers).size === answers.length;
  }));

  open('survival');
  launch('survival');
  play('survival', false);
  t('survival loses a heart', Vault.status(run('survival')).lives === 2);
  for (let i = 0; i < 5; i++) play('survival');
  t('five hits double the stake', Vault.stake(run('survival')) === 20);
  for (let i = 0; i < 5; i++) play('survival');
  t('ten correct restore a heart', Vault.status(run('survival')).lives === 3);
  for (let i = 0; i < 8; i++) play('survival');
  t('every twentieth card is a mini-boss', q('.v-meter').textContent.includes('Mini-boss') && Vault.stake(run('survival')) === 80);
  play('survival', false);
  t('mini-boss miss costs two hearts and resets multiplier', Vault.status(run('survival')).lives === 1
    && Vault.multiplier(run('survival')) === 1);
  play('survival', false);
  t('survival records daily and lifetime best', game().todayBest === 18 && game().survivalBest === 18 && !!q('.v-result'));
  t('first finished game earns copper', game().keys.includes(0));
  home();

  open('pairs');
  click('[data-board="Key blanks"]');
  const board = game().pairs;
  const pair = (a,b) => {
    click(`[data-side="left"][data-id="${a}"]`);
    click(`[data-side="right"][data-id="${b}"]`);
  };
  pair(board.left[0],board.left[1]);
  pair(board.left[0],board.left[0]);
  home();
  open('pairs');
  click('[data-resume]');
  t('matching resumes with mistakes, clock and solved cards', board.mistakes === 1
    && qa('.v-pair:disabled').length === 2 && !!q('[data-time]'));
  board.left.slice(1).forEach(id => pair(id,id));
  t('cleared board records best time and XP', board.points >= 100 && game().times[board.board] > 0 && !!q('[data-boards]'));
  home();

  open('error');
  for (let i = 0; i < 5; i++) {
    const id = Vault.current(run('error')).id;
    const bad = Workshop.errors[id][0];
    if (!i) {
      click(`[data-fragment="${(bad + 1) % 3}"]`);
      t('spotting an innocent phrase reduces reward', !q('.choice') && Vault.stake(run('error')) === 20);
    }
    click(`[data-fragment="${bad}"]`);
    play('error');
  }
  t('finding and fixing five statements scores both stages', Vault.status(run('error')).total === 180);
  home();

  const shift = () => {
    launch('job');
    for (let i = 0; i < 3; i++) play('job');
    click('[data-menu]');
  };
  open('job');
  t('shop gates purchases', q('[data-buy]').disabled);
  shift();
  click('[data-buy]');
  t('first upgrade spends shop cash and keeps reputation', game().shop === 1 && game().cash === 50 && game().rep === 3);
  shift();
  shift();
  click('[data-buy]');
  shift();
  t('specialist contracts unlock at the top tier', run('job').deck.every(id => Workshop.jobs[id][0] === 2)
    && game().cash === 1300 && game().rep === 12);
  home();

  for (const k of ['picture', 'tap']) {
    open('picture');
    launch(k);
    for (let i = 0; i < 5; i++) {
      t(k + ' shows four targets or choices and a drawing', qa('.choice').length === 4 && !!q('.diagram svg')
        && (k !== 'tap' || qa('.target').length === 4));
      play(k);
    }
    t(k + ' can finish a picture round', Vault.status(run(k)).right === 5);
    home();
  }

  open('weekly');
  launch('weekly');
  const week = run('weekly');
  t('weekly covers all five parts in equal numbers', new Set(week.deck).size === 30 && Vault.parts.every(key =>
    week.deck.filter(id => EXAM_CONFIG.tests.find(x => x.key === key).sections.includes(Vault.bank.get(id).section)).length === 6));
  for (let i = 0; i < 30; i++) play('weekly', i < 21);
  const xp = game().xp;
  t('weekly medal and share result', q('h1').textContent.includes('Gold') && !!q('[data-copy]'));
  click('[data-menu]');
  t('weekly history has the score chart', q('.v-chart progress').value === 21);
  launch('weekly');
  t('weekly results can be reopened but never scored twice', game().history.length === 1 && game().xp === xp && !q('.choice'));
  home();

  open('bet');
  launch('bet');
  const missed = Vault.current(run('bet')).id;
  t('bet requires a wager', qa('.choice:disabled').length === 4);
  click('[data-bet="100"]');
  play('bet', false);
  for (let i = 0; i < 4; i++) {
    click('[data-bet="10"]');
    play('bet');
  }
  t('negative round is isolated and confident miss flagged', Vault.status(run('bet')).total === -60 && game().xp === xp
    && game().confident.some(m => m.id === missed && m.pick === run('bet').results[0].pick));
  click('[data-avenge]');
  t('results recover this round’s misses before unrelated cards', run('revenge').deck.length === 1 && run('revenge').deck[0] === missed);
  play('revenge');
  t('revenge recovers half the wager and schedules tomorrow', game().xp === xp + 50
    && game().returns[missed] > Store.todayKey() && !game().retries[missed]);
  home();
  open('confusion');
  launch('confusion');
  t('comparison uses the exact distractor and correct choice', Vault.current(run('confusion')).id === missed
    && qa('.choice').length === 2 && run('confusion').foils[0] === run('bet').results[0].pick);
  play('confusion');
  home();

  open('map');
  t('knowledge map shows all topics and playing does not create study progress', qa('[data-topic]').length === 13
    && qa('.v-topics b').every(x => x.textContent === '0%') && !Store.load().log.length && !Object.keys(Store.load().cards).length);
  click('[data-topic="9"]');
  t('map launches only the selected topic', run('topic').deck.every(id => Vault.bank.get(id).section === 9));
  play('topic');
  home();
  open('map');
  click('[data-topic="2"]');
  nav('play');
  open('map');
  click('[data-topic="9"]');
  t('visiting a different topic preserves each unfinished sprint', run('topic').results.length === 1 && !!game().sprints[2]);
  home();
  Store.load().cards['t1-001'] = { lastReview: Date.now(), stability: 3 };
  open('map');
  t('knowledge map reads actual recall', q('[data-topic="1"] b').textContent === '2%');
  home();

  game().right = 100;
  game().perfectDays = 7;
  game().cleared = [...Vault.parts, 'full'];
  Store.load().exams = [true, true, false, true, true].map(passed => ({ passed }));
  Vault.unlock(game());
  t('a failed mock breaks the master key streak', !game().keys.includes(5));
  Store.load().exams.push({passed:true});
  nav('play');
  open('keys');
  t('all six keys render after achievements', qa('.v-collection .owned').length === 6);
  t('rank thresholds match the career path', Workshop.ranks.every(([n,title]) => Vault.career({xp:(n-1)*500}).rank === title));
  const backup = Store.exportJSON();
  Store.reset();
  Store.importJSON(backup);
  nav('play');
  t('activity progress survives a backup', game().keys.length === 6 && game().shop === 2 && game().history[0].right === 21
    && game().survivalBest === 18 && game().errors[missed].some(Boolean) && game().times['Key blanks'] > 0);
  Store.reset();
  nav('home');
});

TestSuite.run(() => {
  const { q, qa, t, nav }=TestSuite;
  const game=()=>Store.appData('play');
  const click=s=>{
    if (!q(s) || q(s).disabled) throw new Error('Unavailable button '+s);
    q(s).click();
  };
  const open=k=>click(`[data-activity="${k}"]`);
  const back=()=>click('[data-back]');
  const begin=k=>{open(k);click('[data-begin]');};
  const run=k=>game().sessions[k];
  const current=k=>run(k).deck[run(k).results.length];
  const pick=(k,correct=true)=>{
    const answer=Vault.bank.get(current(k)).answer;
    click(`[data-pick="${correct ? answer : (answer+1)%4}"]`);
    if (q('#next')) click('#next');
  };
  const enter=val=>{q('.v-answer input').value=val; click('.v-answer button');};
  Store.reset();
  nav('play');
  const visible = () => qa('[role=tabpanel]:not([hidden])');
  t('directory opens only Today with a single tab stop', visible().length===1 && visible()[0].id==='v-today'
    && qa('[role=tab][tabindex="0"]').length===1);
  for (const button of qa('[role=tab]')) {
    button.click();
    t(button.id+' exposes just its own panel',button.getAttribute('aria-selected')==='true'
      && visible().length===1 && visible()[0].id===button.getAttribute('aria-controls'));
  }
  q('#tab-missions').dispatchEvent(new KeyboardEvent('keydown',{key:'Home'}));
  q('#tab-today').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));
  t('Home and arrow keys move focus and activate a tab',document.activeElement===q('#tab-arcade') && visible()[0].id==='v-arcade');
  open('dump');back();
  t('the directory restores the active tab and tile on return',visible()[0].id==='v-arcade'
    && document.activeElement===q('[data-activity="dump"]'));
  nav('home'); nav('play');
  t('Play remembers the selected tab across navigation',visible()[0].id==='v-arcade');
  click('#tab-today');
  t('new profiles have a complete five-step plan',Training.checklist(game()).length===5 && game().plan.boss==='general'
    && game().plan.review.length===8 && game().plan.focus.length===5);
  t('all field book lists and cases point to existing cards',FieldBook.lists.every(([,,rows])=>
    rows.every(([id])=>Vault.bank.has(id)) && new Set(rows.map(x=>x[0])).size===rows.length)
    && FieldBook.cases.every(([,,steps])=>steps.every(([id,,alt])=>Vault.bank.has(id) && (!alt || Vault.bank.has(alt)))));
  t('every riddle has four clues and a recognized answer',Object.entries(FieldBook.riddles).every(([id,clues])=>
    clues.length===4 && Vault.matches(Vault.bank.get(id),Training.answer(id))));
  begin('dump');
  enter('key pin'); enter('bottom pins'); enter('nonsense');
  t('Brain Dump rejects unknown and duplicate aliases',run('dump').found.length===1);
  enter('Bible');
  click('[data-end]');
  t('Brain Dump scores once and explains every missed term',game().xp===45 &&
    qa('details[open]').length===FieldBook.lists[0][2].length-2);
  click('[data-bulk]');
  t('star bridge leaves study schedule intact',Store.load().starred.length===FieldBook.lists[0][2].length-2 && !Store.load().log.length);
  back();
  open('dump'); click('[data-resume]');
  t('reopening a timed result does not award twice',game().xp===45 && game().ledger.dump.rounds===1);
  back();

  begin('mystery');
  for (let i=0;i<4;i++){
    for (let j=0;j<i;j++) click('[data-clue]');
    enter(Training.answer(current('mystery')));
    click('#next');
  }
  click('[data-reveal]');
  t('mystery has four price levels and a free reveal',run('mystery').results.map(x=>x.points).join() ==='100,75,50,25,0');
  back();
  begin('final');
  click('[data-aid="0"]');
  t('half removes two wrong options and cannot be reused',qa('[data-pick]').length===2 && q('[data-aid="0"]').disabled);
  pick('final');
  click('[data-aid="1"]');
  t('consult manual shows the reference',!!q('.v-hint'));
  const replaced=current('final');
  click('[data-aid="2"]');
  t('replacement is new and lifelines stay spent',current('final')!==replaced && qa('[data-aid]:disabled').length===3);
  for(let i=1;i<10;i++) pick('final');
  pick('final',false);
  t('game show locks in the tenth step on a later miss',run('final').finished && q('h2').textContent.includes('32,000'));
  back();
  begin('cases');
  pick('cases',false);
  t('a bad diagnosis branches to a complication',current('cases')===FieldBook.cases[0][2][1][2]);
  for(let i=0;i<3;i++) pick('cases');
  t('case rating and pay follow decisions',q('h2').textContent.includes('4/5') && game().cash===300 && game().rep===3);
  back();
  open('market'); click('[data-fit="rack"]');
  t('shop charges once and installs the rack',game().cash===150 && !q('[data-fit="rack"]') && q('.v-scene').getAttribute('aria-label').includes('Blank rack'));
  back();
  begin('clock');
  const end=run('clock').end;
  pick('clock');
  t('correct adds five seconds',run('clock').end===end+5000);
  pick('clock',false);
  t('miss costs ten seconds',run('clock').end===end-5000);
  run('clock').end=Date.now()-1;
  pick('clock');
  t('deadline rejects late taps',run('clock').finished && run('clock').results.length===2);
  back();
  begin('minute');
  t('one-minute review has its own timer',run('minute').end-run('minute').started===60000);
  pick('minute');
  run('minute').end=Date.now()-1;
  back();open('minute');click('[data-resume]');
  t('expired one-minute review closes on resume',run('minute').finished && game().ledger.minute.hits===1);
  back();
  begin('why');
  pick('why');
  click('[data-pick="1"]');
  t('right guess with wrong reason earns no points',run('why').results[0].points===0);
  click('#next');
  pick('why');
  click('[data-pick="0"]');
  t('correct answer and reason earn 50 points',run('why').results[1].points===50);
  back();
  begin('teach');
  q('textarea').value='<b id="attack">example</b>';
  click('[data-teach] button');
  t('self-assessment escapes draft and reveals the answer',!q('#attack') && !!q('[data-again]'));
  click('[data-again]');
  t('self-assessment miss is journaled',game().journal[run('teach').results[0].id].count>0);
  back();
  open('duel');
  q('[data-set]').value='9'; click('[data-begin]');
  for(let i=0;i<10;i++) pick('duel',i<8);
  t('friend challenge encodes topic, score and duration without personal data',
    /^v1-9-\d+-8-\d+$/.test(new URL(q('[data-link]').value).searchParams.get('duel'))
    && run('duel').deck.every(id=>Vault.bank.get(id).section===9) && new Set(run('duel').deck).size===10);
  back();
  open('journal');
  const row=q('[data-entry]');
  const note=row.querySelector('textarea');
  note.value='review this';note.dispatchEvent(new Event('input'));
  t('notes save to the corresponding card',game().journal[row.dataset.entry].note==='review this');
  back();
  open('glossary');
  q('input').value='key pins';q('input').dispatchEvent(new Event('input'));
  t('glossary searches aliases',qa('details:not([hidden])').some(x=>x.textContent.includes('Bottom pins')));
  back();
  open('dashboard');
  t('stats cover all new rounds',qa('tbody tr').length>=9);
  back();
  open('custom');
  q('[data-import]').value='front,back\n"bow, head",grip\n"<i id=bad>",safe';
  click('[data-read]');
  t('custom CSV import handles quoted commas and escapes markup',game().custom.length===2 && game().custom[0].front==='bow, head' && !q('#bad'));
  click('[data-flip]');click('[data-show]');click('[data-again]');click('[data-show]');click('[data-ok]');
  t('custom practice can retry missed cards',!!q('[data-retry]'));
  back();open('print');
  t('print preview pairs fronts with backs',qa('.v-paper article').length===2 && !q('#bad'));
  back();open('options');
  q('[data-hand]').value='left';q('[data-hand]').dispatchEvent(new Event('change'));
  click('[data-pref="reduced"]');
  q('[data-reminder]').value='18:30'; click('[data-set-time]');
  t('preferences save and reminders export as recurring events',game().prefs.reduced && game().prefs.reminder==='18:30' && Toolbox.calendar('18:30').includes('RRULE:FREQ=DAILY'));
  back();
  click('[data-start="daily"]');
  t('one-handed dock mirrors choices',qa('.v-dock button').length===4);
  back();
  const backup=Store.exportJSON();
  Store.reset();Store.importJSON(backup);nav('play');
  t('notes, deck, shop and rounds survive import',game().journal[row.dataset.entry].note==='review this'
    && game().custom.length===2 && game().decor.owned.includes('rack') && run('duel').finished);
  game().xp=49500; game().keys=[0]; open('prestige');
  t('prestige needs an explicit opt-in',q('[data-prestige]').disabled);
  click('[data-confirm]');click('[data-prestige]');
  t('prestige preserves history, lifetime XP and items',game().xp===0 && game().pastXP===49500 && game().prestige===1 &&
    game().keys.includes(0) && game().ledger.duel.rounds===1 && game().decor.owned.includes('rack'));
  Store.reset();
  const id='t10-003';
  Object.assign(Store.card(id),{wrong:3,lastReview:Date.now()-86400000,state:'review',due:Date.now(),stability:3});
  nav('play');
  t('coach picks weak area, due review and repeated misses',game().plan.boss==='safe' && game().plan.category===4 &&
    game().plan.review[0]===id && game().plan.focus[0]===id);
  open('decay');
  t('forecast shows today plus 30 days',qa('[data-day]').length===31 && q('[data-forecast] h2').textContent.includes('1 below'));
  back();open('countdown');
  const future=new Date(); future.setDate(future.getDate()+4);
  q('[type=date]').value=Store.todayKey(future.getTime());click('[data-date] button');
  t('countdown changes the existing exam date and recommends a pace',Training.exam().days===4 && Training.exam().pace===138);
  back();
  open('coach');click('[data-task="review"]');pick('review');
  open('coach');click('[data-task="focus"]');pick('focus');
  open('coach');click('[data-task="dump"]');enter('Spindle');click('[data-end]');
  open('coach');click('[data-task="boss"]');
  const right=k=>{
    click(`.choice[data-i="${Vault.current(game().runs[k]).answer}"]`);
    click('#next');
  };
  for (let i=0;i<5;i++)right('safe');
  open('coach');click('[data-task="daily"]');
  const before=game().xp;
  const sum=game().runs.daily.values.reduce((n,x)=>n+x,0);
  for (let i=0;i<7;i++)right('daily');
  t('full daily plan pays 250 XP alongside mission XP exactly once',game().plan.done.length===5 && game().xp===before+sum+300);
  open('coach');open('chest');click('[data-open-chest]');
  Shop.open(game());nav('play');
  t('one chest per day, no duplicate plan prize',game().decor.owned.length===1 && game().xp===before+sum+300);
  t('study history left untouched',Store.load().cards[id].wrong===3 && !Store.load().log.length);
  Store.reset(); nav('home');
});
