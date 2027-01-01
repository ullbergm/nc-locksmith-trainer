/* Game finder, quick practice examples and per-player Today layout. */
const Directory=(()=>{
  // Each demo is a small, unscored decision. Keep the example outside
  // the live round so it never starts a timer or consumes an attempt.
  const demos={
    campaign:['Finish two jobs and beat a boss at each stop.','Both jobs are done. How do you earn the district stamp?','Defeat its boss','Spend shop cash'],
    daily:['Complete seven cards for the mission. Five hits open the vault.','How many cards finish the daily mission?','Seven','Five'],
    bosses:['Each hit deals damage. A streak of three hits doubles it.','How much damage does the third straight hit deal?','2 HP','1 HP'],
    risk:['Type an answer from memory. Hints reduce its value.','Which earns the recall mission?','Correct before help','Correct after a hint'],
    dump:['Name as many terms as possible from one category.','Which term would you enter for key anatomy?','Shoulder','Spindle'],
    mystery:['Reveal clues one at a time. Extra clues lower the reward.','I am the part of a key that you grip.','Bow','Tip'],
    final:['Climb 15 steps with three lifelines.','Which lifeline leaves two options?','50/50','Skip'],
    clock:['Answer before the timer runs down. Hits add five seconds.','You score with 12 seconds left. What does the clock show?','17 seconds','7 seconds'],
    cases:['Follow each service call. Your answers determine the next ticket.','Which key operates a whole group of locks?','Master key','Change key'],
    duel:['Share a challenge link to compare results.','What does the other player get?','The same ten cards','A random deck'],
    survival:['Keep answering until you lose three hearts.','How many hearts remain after your first miss?','Two','One'],
    pairs:['Match each term to a definition.','Find the match for “tip”.','Leading end of the key','Head of the key'],
    weekly:['You get one scored tournament each week.','How many cards are in a tournament?','30','7'],
    job:['Complete service calls to grow the shop.','Which reward can you spend on your shop?','Shop cash','Streak freezes'],
    picture:['Identify a part by its location.','What would you tap for the bow?','The wide grip','The leading end'],
    error:['Spot the incorrect detail and fix it.','“The bow is the leading end.” Replace bow with…','Tip','Shoulder'],
    escape:['Collect three clues by solving two cards per room. Follow the exit instructions to order them.','Clock 3, mail 8, records 4. Enter clock, mail, records.','384','834'],
    swipe:['Swipe right for true and left for false, or use the buttons.','The bow is the grip of a key.','True →','← False'],
    reverse:['Start with an answer and find the question it fits.','Answer · Keyway','Which slot admits a key?','Which part do you grip?'],
    double:['Bank your pot after a hit, or risk it on the next card.','You have 40 points and want to keep them.','Bank 40','Double to 80'],
    rush:['Defeat five bosses with five shared hearts. Each needs three hits.','You lost one heart before the second boss. How many remain?','Four','Five'],
    last:['Outlast three simulated rivals. Misses cost lives.','When the rivals get stronger, how do you protect a life?','Answer correctly','Answer quickly'],
    odd:['Find the exception, then choose what links the others.','Bow, tip, blade, spring. Which is the odd one out?','Spring','Blade'],
    blitz:['Drag a term to its category, or tap both before time runs out.','Match “satin nickel” to a category.','Hardware finishes','Key anatomy'],
    connections:['Select four terms that share one topic and check the group.','Bow, blade, shoulder. Choose a fourth key feature.','Bitting','Spring'],
    order:['Tap items in order. Tap again to undo a pick.','From the leading end to the grip, which comes first?','Tip','Bow'],
    minute:['Fit as many cards as you can into a minute.','Does the clock stop when you leave?','No','Yes'],
    why:['Choose an answer and the reason that supports it.','Why is the shoulder a stop?','It seats against the plug face','It rotates the cam'],
    teach:['Explain the answer in your own words, then compare it with the bank.','Which explanation describes a blade?','The part that enters the keyway','The grip'],
    revenge:['Recover points from previous misses.','Which cards come back here?','Missed cards','Only perfect answers'],
    confusion:['Review misses from high confidence bets.','Which wager flags a confident miss?','100','10'],
    bet:['Choose a wager before answering. Higher stakes increase risk.','Which wager risks the fewest points?','10','100'],
    blind:['Write a guess, reveal the choices and select your answer.','What comes before the choices?','Your own recall attempt','A hint'],
    weak:['Work through ten cards chosen for their difficulty for you.','Which needs more practice?','A repeated miss','A familiar answer'],
    session:['Pick a duration, subject and exercise. Finish early if you need to.','Which session mixes different exercises?','Mixed practice','Swipe Right'],
    confirm:['Verify very fast correct answers with another recall attempt.','What happens to your original points?','You keep them','They are deducted'],
    custom:['Add personal cards and flip each to check yourself.','Where do personal cards appear?','My flashcards','The official mock exam'],
    map:['Choose one of the 13 topics and start a focused sprint.','How do you practice just key anatomy?','Choose its topic','Start a tournament'],
    autopsy:['Inspect your most recent mock exam by topic.','What goes into exam recovery?','Missed and unanswered cards','All perfect answers'],
    skills:['Correct answers unlock drills in each subject.','How many hits unlock the first drill?','10','75'],
  };
  const titles={...Training.modes,campaign:'Campaign Mode',bosses:'Boss Battles',job:'Locksmith Simulator',
    custom:'My flashcards',map:'Knowledge Map',autopsy:'Exam Autopsy',skills:'Skill tree'};
  const keys=Object.keys(demos);
  const panels={campaign:'Campaign',daily:'Daily Challenge',shortcuts:'Plan, chest and settings',
    modes:'Boss Battles and Risk It',favorites:'Favorite games',recent:'Recently played'};
  const keyFor=k=>Object.hasOwn(Vault.bosses,k)?'bosses':({tap:'picture',return:'revenge',topic:'map',
    rescue:'autopsy',skill:'skills',revisit:'campaign'})[k]||k;
  function prepare(g) {
    for (const field of ['favorites','recent','hiddenPanels']) {
      const all=field==='hiddenPanels'?Object.keys(panels):keys;
      g[field]=[...new Set(Array.isArray(g[field])?g[field]:[])].filter(k=>all.includes(k));
    }
  }
  function played(g,kind,k) {
    if (!['run','board','arena','challenge','puzzle','custom'].includes(kind)) return;
    const key=kind==='board'?'pairs':kind==='custom'?'custom':keyFor(k);
    if (keys.includes(key)) g.recent=[key,...g.recent.filter(x=>x!==key)].slice(0,8);
  }
  function toggleFocus(on) {
    document.body.classList.toggle('vault-focus',on);
    const btn=document.querySelector('[data-fullscreen]');
    if (btn) {
      btn.textContent=on?'Exit focus':'Focus';
      btn.setAttribute('aria-pressed',String(on));
    }
    if (!on && document.fullscreenElement===document.documentElement) document.exitFullscreen().catch(()=>{});
  }
  document.addEventListener('fullscreenchange',()=>{if (!document.fullscreenElement) toggleFocus(false);});
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && !document.querySelector('dialog[open]')) toggleFocus(false);
  });
  function leave() {if (document.body.classList.contains('vault-focus')) toggleFocus(false);}
  function screens({game:g,page,view,q,on,save,start,battleMenu,newDay,openMenu}) {
    let query='',filter='all';
    function open(k) {
      if (newDay()) return;
      if (k==='bosses') return battleMenu();
      if (k==='daily'||k==='risk') return start(k);
      openMenu(k);
    }
    function demo(k) {
      const [intro,ask,yes,no]=demos[k];
      const box=document.createElement('dialog');
      box.className='v-demo';
      box.setAttribute('aria-label','How to play '+titles[k]);
      box.innerHTML=`<button class="v-rank" data-close>Close ×</button><h2>${titles[k]}</h2><p>${intro}</p>
        <small>Try it · No points at stake</small><h3>${ask}</h3><div class="v-controls">
        ${Vault.shuffled([yes,no]).map(x=>`<button class="btn" data-demo-pick>${x}</button>`).join('')}</div>
        <p role="status"></p><button class="btn primary" data-demo-open hidden>Play →</button>`;
      q('.vault').append(box);
      box.onclose=()=>box.remove();
      box.onkeydown=e=>e.stopPropagation();
      box.querySelector('[data-close]').onclick=()=>box.close();
      const go=box.querySelector('[data-demo-open]');
      for (const b of box.querySelectorAll('[data-demo-pick]')) b.onclick=()=>{
        const hit=b.textContent===yes;
        box.querySelector('[role=status]').textContent=hit?'Correct! You’re ready to play.':'Try again. '+intro;
        go.hidden=!hit;
        if(hit) go.focus();
      };
      go.onclick=()=>{box.close();open(k);};
      box.showModal();
    }
    function surprise() {
      const eligible=keys.filter(k=>!['weekly','daily','duel','custom','confirm','autopsy','map','skills','confusion','revenge','session','campaign'].includes(k) && k!==g.recent[0]);
      open(Vault.shuffled(eligible)[0]);
    }
    function finder() {
      page('Find a game',`<div class="finder-tools">
        <input type="search" data-find placeholder="Search games" aria-label="Search games">
        <select aria-label="Filter games" data-filter><option value="all">All games</option>
        <option value="favorites">Favorites</option><option value="recent">Recently played</option>
        <option value="timed">Timed</option><option value="puzzles">Puzzles</option>
        <option value="recall">Recall</option></select></div>
        <div class="v-shortcuts"><button data-surprise>Surprise me</button><button data-activity="customize">Customize Today</button></div>
        <div class="finder-list"></div>`);
      const list=q('.finder-list');
      q('[data-find]').value=query;
      q('[data-filter]').value=filter;
      function update() {
        query=q('[data-find]').value;
        filter=q('[data-filter]').value;
        const search=query.trim().toLowerCase();
        const source={all:keys,favorites:g.favorites,recent:g.recent,
          timed:['blitz','clock','dump','escape','minute','session','pairs'],
          puzzles:['odd','order','blitz','connections','pairs','mystery','escape'],
          recall:['risk','blind','reverse','why','weak','confirm','teach','dump']}[filter];
        const show=source.filter(k=>(titles[k]+' '+demos[k][0]).toLowerCase().includes(search));
        list.innerHTML=show.map(k=>`<div>
          <button class="v-rank" data-open="${k}">${titles[k]}</button>
          <button class="v-rank" data-help="${k}" aria-label="How to play ${titles[k]}">How to play</button>
          <button class="v-rank" data-favorite="${k}" aria-label="Favorite ${titles[k]}" aria-pressed="${g.favorites.includes(k)}">${g.favorites.includes(k)?'★':'☆'}</button></div>`).join('') ||
            '<p>No matches. Try All games or change your search.</p>';
      }
      list.onclick=e=>{
        const {favorite,help,open:key}=e.target.dataset;
        if (favorite) {
          g.favorites=g.favorites.includes(favorite)?g.favorites.filter(x=>x!==favorite):[favorite,...g.favorites];
          save();update();
          (q(`[data-favorite="${favorite}"]`)||q('[data-find]')).focus();
        } else if (help) demo(help);
        else if (key) open(key);
      };
      q('[data-find]').oninput=update;
      q('[data-filter]').onchange=update;
      update();
    }
    function customize() {
      page('Customize Today',`<p>Choose which shortcuts to show for this player. All games remain available in Find a game.</p>
        ${Object.entries(panels).map(([k,title])=>`<label class="v-row">${title}<input type="checkbox" data-section="${k}" ${g.hiddenPanels.includes(k)?'':'checked'}></label>`).join('')}
        <button class="btn primary" data-done>Done →</button>`);
      view.querySelectorAll('[data-section]').forEach(b=>b.onchange=()=>{
        g.hiddenPanels=Array.from(view.querySelectorAll('[data-section]:not(:checked)'),c=>c.dataset.section);
        save();
      });
      on('[data-done]',()=>q('[data-back]').click());
    }
    function wireDirectory(entry) {
      const hub=q('.v-tabs');
      const toolbar=document.createElement('div');
      toolbar.className='directory-nav';
      const k=entry?.kind==='bosses'?'bosses':keyFor(entry?.key);
      toolbar.innerHTML=`${hub?'<button class="v-rank" data-finder>Find a game</button><button class="v-rank" data-surprise>Surprise me</button>':
        keys.includes(k) && ['menu','bosses'].includes(entry.kind)?'<button class="v-rank" data-help-menu>How to play</button>':''}
        <button class="v-rank" data-fullscreen>Focus</button>`;
      if (hub) {
        hub.after(toolbar);
        const panel=q('#v-today');
        for (const [key,selector] of Object.entries({campaign:'.district-banner',daily:'.v-hero',shortcuts:'.v-shortcuts',modes:'.v-modes'})) {
          panel.querySelector(selector).hidden=g.hiddenPanels.includes(key);
        }
        for (const field of ['favorites','recent']) {
          if (!g[field].length || g.hiddenPanels.includes(field)) continue;
          panel.insertAdjacentHTML('beforeend',`<details class="quick-games" ${field==='favorites'?'open':''}><summary>${panels[field]}</summary>
            <div class="v-controls">${g[field].map(x=>`<button class="btn" data-open="${x}">${titles[x]}</button>`).join('')}</div></details>`);
        }
        panel.insertAdjacentHTML('beforeend','<button class="v-rank edit-today" data-edit-today>Customize Today</button>');
        panel.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>open(b.dataset.open));
        on('[data-edit-today]',()=>openMenu('customize'));
        on('[data-finder]',()=>openMenu('finder'));
      } else {
        const back=q('[data-back]');
        if (back) {back.before(toolbar);toolbar.prepend(back);}
        else q('.vault').prepend(toolbar);
        on('[data-help-menu]',()=>demo(k));
      }
      on('[data-surprise]',surprise);
      const active=()=>document.body.classList.contains('vault-focus');
      const focus=q('[data-fullscreen]');
      if (active()) {focus.textContent='Exit focus';focus.setAttribute('aria-pressed','true');}
      focus.onclick=()=>{
        if (active()) return leave();
        toggleFocus(true);
        document.documentElement.requestFullscreen?.().catch(()=>{ /* CSS focus mode stays available. */ });
      };
    }
    return {wireDirectory,finder,customize};
  }
  return {prepare,played,screens,leave};
})();
