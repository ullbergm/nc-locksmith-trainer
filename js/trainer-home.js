/* The engine owns the top-level routes and replaces the children of #view
   on navigation. Add app-specific links only to newly rendered panels. */
(() => {
  const view=document.querySelector('#view');
  function panels() {
    if (!view.querySelector('.vault')) Directory.leave();
    ReviewLab.inspect(view);
    const game=Store.load().app.play;
    Training.apply(game);
    const home=view.querySelector('.homemain');
    const settings=view.querySelector('.settings');
    if (settings && !settings.querySelector('[href="#options"]')) {
      const link=document.createElement('a');
      link.href='#options';
      link.textContent='Play settings, profiles and reminders';
      settings.querySelector('h2').after(link);
    }
    if (!home || home.querySelector('[href="#coach"]')) return;
    const actions=home.querySelector('.actions');
    if (!game && home.querySelector('.welcome')) {
      const link=document.createElement('a');
      link.href='#coach'; link.className='v-first';
      link.textContent='Training plan →';
      home.querySelector('.welcome h2').appendChild(link);
      return;
    }
    const g=Store.appData('play');
    Vault.prepare(g);
    Store.save();
    const tasks=Training.checklist(g);
    const next=tasks.find(x=>!x.done);
    const panel=document.createElement('section');
    panel.className='v-home-plan panel';
    const hour=new Date().getHours();
    panel.innerHTML=`<small></small>
      <h2>Today’s training plan · ${Training.minutes(g)} min</h2>
      <progress value="${g.plan.done.length}" max="5" aria-label="Plan progress"></progress>
      <details><summary>${g.plan.done.length} / 5 · ${next?next.title:'Plan complete'}</summary>
        <ul>${tasks.map(t=>`<li>${t.done?'✓':'○'} ${t.title}</li>`).join('')}</ul></details>
      <div class="v-line"><a href="#coach">${next?g.plan.done.length?'Continue training':'Start training':'View rewards'} →</a>
        <small>${next?'250 XP + daily chest':'250 XP earned'}</small></div>`;
    panel.querySelector('small').textContent=`Good ${hour<12?'morning':hour<18?'afternoon':'evening'}, ${Players.name()}`;
    actions.after(panel);
  }
  function reminder() {
    const g=Store.load().app.play;
    if (!g?.prefs?.reminder || document.hidden || document.querySelector('#v-reminder')) return;
    const day=Store.todayKey();
    const now=new Date().toTimeString().slice(0,5);
    if (g.reminded===day || g.paidPlan===day || !/^([01]\d|2[0-3]):[0-5]\d$/.test(g.prefs.reminder) || now<g.prefs.reminder) return;
    // Avoid persisting the engine's tentative grade while a card is open.
    if (!view.querySelector('.home,.settings,.vault')) return;
    g.reminded=day; Store.save();
    const notice=document.createElement('div');
    notice.className='toast'; notice.id='v-reminder'; notice.setAttribute('role','status');
    notice.innerHTML='<a href="#coach">Time for today’s training →</a><button>Dismiss</button>';
    notice.onclick=()=>notice.remove();
    document.body.appendChild(notice);
  }
  new MutationObserver(()=>{ panels(); reminder(); }).observe(view,{childList:true});
  window.addEventListener('focus',reminder);
  setInterval(reminder,30000);
})();
