/* Shop purchases are paid only from simulated work orders. All graphics are
   assembled from the current player's inventory on every visit. */
const Shop = (() => {
  const goods = [
    ['rack','Blank rack',150], ['cabinet','Rolling tool cabinet',350], ['cutter','Key cutter',550],
    ['reader','Access control station',850], ['annex','Expanded storefront',1500],
  ];
  const prizes = [
    ['key','Sunburst key'], ['badge','Guild star'], ['door','Copper vault door'],
    ['theme','Midnight plum palette'], ['plant','Counter cactus'], ['clock','Brass shop clock'],
  ];
  const known = [...goods,...prizes].map(x => x[0]);
  function clean(d) {
    const owned = known.filter(k => Array.isArray(d?.owned) && d.owned.includes(k));
    return { owned, hidden:owned.filter(k => Array.isArray(d?.hidden) && d.hidden.includes(k)),
      opened:typeof d?.opened === 'string' ? d.opened : '', last:prizes.find(x => x[0] === d?.last)?.[0] || '' };
  }
  const active = (g,k) => g.decor.owned.includes(k) && !g.decor.hidden.includes(k);
  const ready = g => g.missions.length === 3 || g.paidPlan === g.day;
  const claimed = g => g.decor.opened === g.day;
  function open(g) {
    if (claimed(g) || !ready(g)) return;
    const pool = prizes.filter(([k]) => !g.decor.owned.includes(k));
    const k = Vault.shuffled(pool)[0]?.[0];
    if (k) g.decor.owned.push(k);
    else g.cash += 150;
    g.decor.last = k || '';
    g.decor.opened = g.day;
  }
  function purchase(g,k) {
    const item = goods.find(x => x[0] === k);
    if (!item || g.decor.owned.includes(k) || g.cash < item[2]) return;
    g.cash -= item[2];
    g.decor.owned.push(k);
  }
  const chestLabel = g => claimed(g) ? 'Chest opened' : ready(g) ? 'Open mystery chest' : 'Daily Mystery Chest';
  const theme = g => ['theme','door','key'].filter(k => active(g,k)).map(k => 'v-'+k).join(' ');
  const badge = g => (g.prestige ? `✦${g.prestige} ` : '') + (active(g,'badge') ? '★ ' : '');
  function scene(g) {
    const has = k => active(g,k);
    const annex = has('annex');
    const key = '<circle cy="-6" r="4" fill="none" stroke="#ffce67" stroke-width="3"/><path stroke="#ffce67" stroke-width="3" d="M0-2V12m0-2h4m-4-4h3"/>';
    const inventory = [...goods,...prizes].filter(([k]) => has(k)).map(x=>x[1]);
    if (g.shop) inventory.push('Service van');
    if (g.shop > 1) inventory.push('Commercial bench');
    return `<svg class="v-scene" viewBox="0 0 640 298" role="img" aria-label="Key shop. ${inventory.join(', ')}">
      <defs>
        <linearGradient id="evening" x2="0" y2="1"><stop stop-color="#193945"/><stop offset="1" stop-color="#d88264"/></linearGradient>
        <pattern id="awning" width="32" height="28" patternUnits="userSpaceOnUse"><rect width="32" height="28" fill="#ffda93"/><rect width="16" height="28" fill="#c8603e"/></pattern>
        <pattern id="wall" width="20" height="12" patternUnits="userSpaceOnUse"><path d="M0 0H20M10 0V6M0 6H20M0 6V12" stroke="#7e412c" fill="none"/></pattern>
      </defs>
      <rect width="640" height="298" fill="url(#evening)"/>
      <circle cx="565" cy="55" r="28" fill="#ffe4a5"/>
      <path fill="#1e424c" d="M0 154h93v-14h320v-41h63v41h87v-10h57v18h20v120H0"/>
      <path fill="#112e37" d="M0 247H640V298H0Z"/><path stroke="#557379" d="M0 256H640M32 281h72m63 0h72m63 0h72m63 0h72m63 0h50"/>
      ${annex ? `<path d="M422 50h141v198H422Z" fill="#cb8257"/><path fill="#243f42" d="M447 84h98v143h-98Z"/><path fill="#9bd2c9" d="M455 92h82v102h-82Z"/><path d="M496 92v104m-42-58h84" stroke="#214951" stroke-width="6"/><path d="M437 66h133v24H437Z" fill="url(#awning)"/>` : ''}
      <path fill="#bb734a" d="M42 30h402v218H42Z"/><path fill="url(#wall)" opacity=".5" d="M42 30h402v218H42Z"/>
      <path fill="#102b35" d="M28 20h430v15H28zM58 41H428v44H58Z M57 99H343V236H57Z M352 100H429V248H352Z"/>
      <text x="242" y="70" font-family="Georgia,serif" text-anchor="middle" font-weight="bold" letter-spacing="5" font-size="22" fill="#ffda85">${g.prestige ? 'MASTER KEYS' : 'KEY SHOP'}</text>
      <g transform="translate(115 63) rotate(-50) scale(1.4)">${key}</g><g transform="translate(370 63) rotate(50) scale(1.4)">${key}</g>
      <path fill="#e1af73" d="M65 101H335V224H65Z"/><path fill="#775037" d="M65 210H335V225H65Z"/>
      <path fill="#32636a" d="M361 102H420V247H361Z"/><path fill="#85b9b7" d="M367 112H414V192H367Z"/>
      <path fill="#fae1a5" d="M372 143h37v25h-37Z"/><text x="390" y="159" fill="#18343e" font-size="10" font-weight="bold" text-anchor="middle">OPEN</text>
      <circle cx="408" cy="203" r="4" fill="#ffce67"/>
      <path fill="url(#awning)" d="M39 82H447L460 111H26Z"/><path d="M26 111H460" stroke="#8d412b" stroke-width="4"/>
      <path fill="#633f31" d="M74 180H258V222H74Z"/><path fill="#ffcf84" d="M80 187h172v29H80Z"/>
      ${g.shop===2 ? '<path fill="#275263" d="M75 184h182v38H75Z"/><path stroke="#80bbc3" stroke-width="4" d="M83 191H250M83 200H250M83 209H250"/>' : ''}
      ${has('rack') ? `<rect x="78" y="119" width="105" height="34" rx="3" fill="#21414a"/>${Array.from({length:7},(_,i)=>`<g transform="translate(${89+i*14} 135)">${key}</g>`).join('')}` : ''}
      ${has('cutter') ? '<path fill="#1c424d" d="M136 179v-9h17v-16h36v25Z"/><circle cx="154" cy="161" r="9" fill="#50818a" stroke="#fff1b3" stroke-width="2"/><path d="M177 166l13-16" stroke="#c04e2a" stroke-width="5"/>' : ''}
      ${has('cabinet') ? '<path fill="#ae492e" d="M271 163h52v54h-52Z"/><path stroke="#ffe0aa" stroke-width="3" d="M278 172h38m-38 10h38m-38 10h38m-38 10h38"/><circle cx="278" cy="220" r="4"/><circle cx="316" cy="220" r="4"/>' : ''}
      ${has('reader') ? '<path fill="#18323d" d="M201 142h52v32h-52Z"/><path fill="#6cb6b4" d="M205 146h44v24h-44Z"/><path stroke="#18323d" stroke-width="5" d="M227 174v7"/><path stroke="#fff2bd" d="M210 153h23m-23 5h29m-29 5h18"/>' : ''}
      ${has('clock') ? '<circle cx="300" cy="137" r="18" fill="#fff5c7" stroke="#a4692c" stroke-width="4"/><path fill="none" stroke="#12323c" stroke-width="3" d="M300 124v13l8 5"/>' : ''}
      ${has('plant') ? '<path fill="none" stroke="#236a56" stroke-width="6" stroke-linecap="round" d="M96 171v-13m0 9h-6v-5m6 2h6v-5"/><path fill="#b3513c" d="M87 169h18l-3 11H90Z"/>' : ''}
      ${g.shop ? `<g transform="translate(440 167)">
        <path d="M0 75V9Q0 0 10 0H106L144 39H162Q176 39 176 54V75Z" fill="#f6dfa5" stroke="#14303b" stroke-width="3"/>
        <path d="M104 8v30h32L106 8" fill="#32636a"/><path stroke="#cb603e" stroke-width="9" d="M0 55H174"/>
        <g transform="translate(49 27)"><circle r="20" fill="#14303b"/>${key}</g>
        ${[33,138].map(x=>`<circle cx="${x}" cy="75" r="18" fill="#0a202b"/><circle cx="${x}" cy="75" r="8" fill="#91acac"/>`).join('')}
      </g>` : ''}
    </svg>`;
  }
  function screens({game:g, page, on, view, save, newDay, keyArt, shop}) {
    function market() {
      page('My locksmith shop',`${scene(g)}
        <div class="v-strip"><b>$${g.cash.toLocaleString()}</b><span>Tier ${g.shop+1} · ${g.rep} reputation</span></div>
        <p>Earn shop cash on shifts and Case Files. Buy your service van and commercial bench in the simulator. The fittings below personalize your storefront.</p>
        <button class="btn primary" data-shift>Simulator & shifts →</button>
        ${goods.map(([k,label,cost])=>`<div class="v-row"><strong>${label}</strong>${g.decor.owned.includes(k) ? 'Installed' :
          `<button class="btn" data-fit="${k}" ${cost > g.cash ? 'disabled' : ''}>Buy · $${cost}</button>`}</div>`).join('')}`);
      on('[data-shift]',shop);
      view.querySelectorAll('[data-fit]').forEach(b=>b.onclick=()=>{
        purchase(g,b.dataset.fit); save(); market();
      });
    }
    function chest() {
      const last = prizes.find(([k])=> k === g.decor.last)?.[1] || '$150 shop cash';
      page('Daily Mystery Chest',`<div class="v-chest ${claimed(g) ? 'opened' : ''}" aria-hidden="true"><i></i></div>
        <div class="v-strip"><b>${claimed(g) ? 'You found ' + last : ready(g) ? 'Ready to open' : 'Locked'}</b></div>
        <p>Finish all three missions or all five training plan tasks for one chest today.</p>
        <div class="chest-paths"><b>${g.missions.length}/3 missions</b><span>or</span>
          <button class="v-rank" data-activity="coach">${g.plan.done.length}/5 plan tasks →</button></div>
        ${claimed(g) ? '<p>Come back tomorrow for another chest.</p>' : `<button class="btn primary" data-open-chest ${ready(g) ? '' : 'disabled'}>Open chest</button>`}
        ${Vault.checklist(g)}
        <p class="v-note">The Daily Challenge counts even if you miss cards. Boss Battles, Boss Rush and campaign bosses all count. Missions reset at local midnight.</p>
        <h2>Collection</h2>
        <p>Collect every design, then earn $150 in shop cash per chest. No real money.</p>
        ${prizes.map(([k,title])=>`<div class="v-row"><strong>${title}</strong>
          ${g.decor.owned.includes(k) ? `<button class="btn" data-equip="${k}" aria-pressed="${active(g,k)}">${active(g,k) ? 'Equipped · Remove' : 'Equip'}</button>` : 'Locked'}</div>`).join('')}
        <p>Key designs appear on your keyring, badges beside your rank, and decorations in your shop.</p>`);
      on('[data-open-chest]',()=>{ if (!newDay()) { open(g); Training.signal(g,true); save(); chest(); } });
      view.querySelectorAll('[data-equip]').forEach(b=>b.onclick=()=>{
        const k=b.dataset.equip;
        g.decor.hidden = active(g,k) ? [...g.decor.hidden,k] : g.decor.hidden.filter(x=>x!==k);
        save(); chest();
      });
    }
    function prestige() {
      const ready = Vault.career(g).level === 100;
      page('Prestige',`<div class="v-strip"><b>Prestige ${g.prestige}</b><span>${(g.pastXP+g.xp).toLocaleString()} lifetime XP</span></div>
        <p>At level 100, move this run’s XP to your lifetime total and restart at level 1. Keep achievements, progress, history and purchases. Earn a numbered star, a platinum key and the Master Keys shop sign.</p>
        <div class="v-collection"><article class="owned">${keyArt(4,'#b6d3e3')}Platinum · ${g.prestige ? 'Earned' : 'Prestige 1'}</article></div>
        <p><label><input type="checkbox" data-confirm ${ready ? '' : 'disabled'}> Restart my level and bank ${g.xp} XP</label></p>
        <button class="btn primary" data-prestige disabled>${ready ? 'Enter prestige' : 'Unlock at level 100'}</button>`);
      on('[data-confirm]',()=>{ view.querySelector('[data-prestige]').disabled = !view.querySelector('[data-confirm]').checked; });
      on('[data-prestige]',()=>{
        if (!ready || !view.querySelector('[data-confirm]').checked) return;
        g.prestige++; g.pastXP += g.xp; g.xp = 0; save(); prestige();
      });
    }
    return {market,chest,prestige};
  }
  return {clean,open,purchase,active,badge,scene,theme,chestLabel,screens};
})();
