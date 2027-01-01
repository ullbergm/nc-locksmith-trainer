/* Compact history for Play. Keep lifetime records and calendar totals
   separately so trimming old answers doesn't take away achievements. */
const Growth=(()=>{
  const rules=globalThis.TrainerGames;
  const count=x=>Number.isSafeInteger(x) && x>0?x:0;
  const array=x=>Array.isArray(x)?x:[];
  const dayKey=d=>/^\d{4}-\d\d-\d\d$/.test(d);
  const offset=(d,i)=>{
    const date=new Date(d+'T12:00:00');
    date.setDate(date.getDate()+i);
    return Store.todayKey(date.getTime());
  };
  const season=g=>g.day.slice(0,7);
  const part=id=>Vault.parts.find(k=>EXAM_CONFIG.tests.find(t=>t.key===k).sections.includes(Vault.bank.get(id)?.section));
  const badges=['Frost','Garnet','Clover','Rain','Bloom','Solstice','Beacon','Sunset','Harvest','Ember','Copper','Star'];
  const prizes=[['50 XP','xp',50],['$125','cash',125],['100 XP','xp',100],['1 freeze','freezes',1],['$250','cash',250],['150 XP','xp',150]];
  const goals=[10,30,75];
  let shown=0;
  const present=(prior=0)=>{ shown=performance.now()-count(prior); };
  const elapsed=()=>Math.max(1,Math.round(performance.now()-shown));
  function prepare(g) {
    g.trials=Object.fromEntries(Object.entries(g.trials||{}).filter(([k,r])=>Object.hasOwn(Training.modes,k) && r && typeof r==='object'));
    g.events=array(g.events).filter(a=>Vault.bank.has(a?.id) && Object.hasOwn(Training.modes,a.key) && count(a.ts)
      && typeof a.hit==='boolean' && typeof a.response==='string').slice(-1000)
      .map(a=>({...a,ms:count(a.ms),response:a.response.slice(0,180)}));
    g.confirm=array(g.confirm).filter(id=>Vault.bank.has(id));
    g.days=Object.fromEntries(Object.entries(g.days||{}).filter(([d])=>dayKey(d)).slice(-400)
      .map(([d,r])=>[d,{tries:count(r?.tries),hits:count(r?.hits),rounds:count(r?.rounds)}]));
    g.skills=Object.fromEntries(Vault.parts.map(k=>[k,count(g.skills?.[k])]));
    for (const k of ['chain','bestChain','quickest','busiest','bestDays','freezes','dailyWins']) g[k]=count(g[k]);
    g.bestDays=Math.max(g.streak,g.bestDays);
    g.seals=array(g.seals).filter(m=>typeof m==='string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m));
    g.retained=Object.fromEntries(Object.entries(g.retained||{}).filter(([id,n])=>Vault.bank.has(id) && [7,30,60,90].includes(n)));
    for (const [id,n] of Object.entries(rules.milestones(Store.load().log))) {
      if (Vault.bank.has(id)) g.retained[id]=Math.max(n,g.retained[id]||0);
    }
    if (g.month!==season(g)) { g.month=season(g); g.monthHits=0; }
    g.monthHits=count(g.monthHits);
    g.adaptive=g.adaptive!==false;
  }
  function day(g) {return g.days[g.day] ||= {tries:0,hits:0,rounds:0};}
  function note(g,key,id,hit,response,quiet) {
    const ms=quiet?0:elapsed();
    const flag=hit && !quiet && !['pairs','teach','connections','order','odd','blitz','confirm'].includes(key)
      && rules.fast(ms,g.events);
    if (flag && !g.confirm.includes(id)) g.confirm.push(id);
    if (hit && (key==='confirm' || (ms && !flag))) g.confirm=g.confirm.filter(x=>x!==id);
    g.events.push({id,key,hit,ts:Date.now(),ms,response:String(response||'').slice(0,180),flag});
    if (g.events.length>1000) g.events.shift();
    const daily=day(g);
    daily.tries++;
    if (!hit) g.chain=0;
    else {
      daily.hits++;
      g.bestChain=Math.max(g.bestChain,++g.chain);
      g.busiest=Math.max(g.busiest,daily.hits);
      if (ms && ms>=150 && (!g.quickest || ms<g.quickest)) g.quickest=ms;
      g.skills[part(id)]++;
      g.monthHits++;
      if (g.monthHits>=50 && !g.seals.includes(g.month)) g.seals.push(g.month);
    }
    present();
  }
  function streak(g,today) {
    const previous=g.protectedThrough && dayKey(g.protectedThrough) && g.protectedThrough>g.lastDay ? g.protectedThrough : g.lastDay;
    const update=rules.streak(previous,today,count(g.streak),count(g.freezes));
    g.streak=update.count; g.freezes=update.freezes;
    if (update.used) g.protectedThrough=offset(today,-1);
  }
  function finish(g,k) {
    day(g).rounds++;
    if (k==='daily') {
      g.bestDays=Math.max(g.bestDays,g.streak+1);
      if (++g.dailyWins%3===0) g.freezes++;
    }
  }
  function adapt(g,pool) {
    const cards=Vault.shuffled(pool);
    if (!g.adaptive) return cards.map(c=>c.id);
    const priority=Training.priority(g,cards);
    const risk=new Map(priority.map(r=>[r.id,r.weight]));
    return rules.adaptive(cards.map(c=>({id:c.id,weight:risk.get(c.id)+Math.min(.45,c.choices.join('').length/700)})),rules.level(g.events));
  }
  function goal(g) {
    const s=Store.load(), limit=Math.max(1,s.settings.newPerDay);
    const n=Number(s.daily[g.day]?.reviews)||0;
    return {n,limit,ready:g.paidPlan===g.day || n>=limit};
  }
  function spin(g) {
    if (g.spinDay===g.day || !goal(g).ready) return;
    const i=Math.floor(Math.random()*prizes.length);
    const [,key,amount]=prizes[i];
    g[key]+=amount; g.spinDay=g.day; g.prize=i;
  }
  function screens({game:g,page,q,view,on,save,newDay,esc,explanation,launch:contextLaunch}) {
    const link=(key,label)=>`<button class="btn" data-activity="${key}">${label}</button>`;
    function records() {
      const mark=Object.entries(g.retained);
      const list=[
        ['Correct answers',g.right,[10,100,500,1000]],['Consecutive hits',g.bestChain,[5,10,25,50]],
        ['Daily streak',g.bestDays,[3,7,14,30]],['Campaign stamps',Math.floor(g.campaign.step/3),[1,3,5,8]],
        ['Long-term recalls',mark.length,[1,10,30,75]],['Shop reputation',g.rep,[3,10,30,100]],
      ];
      page('Achievement Wall',`<div class="v-strip"><b>${g.freezes} streak freezes</b><span>Best streak · ${g.bestDays} days</span></div>
        <p>Every third completed Daily Challenge earns one freeze. Each protects one skipped day automatically. Freezes preserve your streak, but consecutive perfect scores still require daily play.</p>
        <h2>Personal records</h2><div class="v-topics">${[['Fastest correct',g.quickest?(g.quickest/1000).toFixed(2)+' s':'—'],['Longest perfect run',g.bestChain],['Most correct in a day',g.busiest],['Best Survival',g.survivalBest]].map(([label,n])=>`<div class="v-upgrade">${label}<br><strong>${n}</strong></div>`).join('')}</div>
        <h2>Achievement tiers</h2>
        ${list.map(([label,n,levels])=>`<div class="v-upgrade"><b>${label} · ${n}</b><div class="medal-row">${levels.map((goal,i)=>`<span class="${n>=goal?'earned':''}">${n>=goal?'✓ ':''}${['Bronze','Silver','Gold','Platinum'][i]}<br>${goal}</span>`).join('')}</div></div>`).join('')}
        <h2>Memory milestones</h2><p>Longest gaps between Study reviews followed by a successful recall. Each card appears at its highest milestone.</p>
        ${[7,30,60,90].map(n=>{
          const cards=mark.filter(([,d])=>d===n);
          return `<details><summary>${n} days · ${cards.length} cards</summary>${cards.map(([id])=>`<p>${esc(Vault.bank.get(id).question)} ${Training.star(id)}</p>`).join('')||'<p>No cards yet.</p>'}</details>`;
        }).join('')}`);
    }
    function skills() {
      page('Skill tree',`<p>Each correct Play answer adds one point to its subject. Reach 10, 30 and 75 to unlock new practice drills in that branch. Campaign jobs count too.</p>
        <div class="skill-tree">${Vault.parts.map((key,i)=>{
          const t=EXAM_CONFIG.tests.find(t=>t.key===key), n=g.skills[key];
          return `<section><h2>${Campaign.emblem([0,3,5,4,6][i])} ${esc(t.name)}</h2>
            <p>${n} points · ${goals.filter(v=>n>=v).length}/3 unlocked</p>
            <div class="medal-row">${goals.map((limit,j)=>`<button class="btn" data-branch="${key}" data-rank="${j}" ${n<limit?'disabled':''}>
              ${['Speed','Recall','Mastery'][j]}<br>${n>=limit?'Play →':limit+' pts'}</button>`).join('')}</div></section>`;
        }).join('')}</div>`);
      view.querySelectorAll('[data-branch]').forEach(b=>b.onclick=()=> {
        if (!newDay()) launchSkill(b.dataset.branch,Number(b.dataset.rank));
      });
    }
    function launchSkill(part,rank) {
      if (g.skills[part]>=goals[rank]) contextLaunch('skill',{part,rank});
    }
    function seasonPage() {
      const current=Number(g.month.slice(5))-1;
      const label=badges[current];
      const reward=goal(g);
      const spun=g.spinDay===g.day;
      page('Monthly event & daily spin',`<div class="v-strip"><b>${label} challenge</b><span>${g.month}</span></div>
        <p>Answer 50 Play cards correctly this month to collect the exclusive ${label} seal. Every game counts.</p>
        <div class="event-seal ${g.monthHits>=50?'earned':''}">${Campaign.emblem(current%8)}<b>${label}</b><small>${Math.min(50,g.monthHits)} / 50</small></div>
        <details><summary>Event collection · ${g.seals.length}</summary>${g.seals.map(s=>`<p>✦ ${badges[Number(s.slice(5))-1]} · ${s}</p>`).join('')||'<p>Your first seal will appear here.</p>'}</details>
        <h2>Daily Spin</h2><p>Finish the five-task training plan or complete ${reward.limit} scheduled reviews today. One free spin a day. Rewards are virtual.</p>
        <div class="spin-ring"><span>▼</span><div class="wheel-face" style="--spin:${spun?1080-(Number(g.prize)||0)*60:0}deg">
          ${prizes.map(([name],i)=>`<b style="--a:${i*60}deg">${name}</b>`).join('')}</div></div>
        <p role="status">${spun?'You earned '+(prizes[g.prize]?.[0]||'a prize')+' today.':reward.ready?'Your spin is ready.':reward.n+' / '+reward.limit+' reviews · '+g.plan.done.length+' / 5 tasks'}</p>
        <button class="btn primary" data-spin ${spun||!reward.ready?'disabled':''}>Spin the wheel</button> ${link('coach','Training plan')}`);
      on('[data-spin]',()=>{
        if (newDay()) return;
        spin(g); save();
        q('[data-spin]').disabled=true;
        q('.wheel-face').style.setProperty('--spin',(1080-g.prize*60)+'deg');
        q('[role=status]').textContent='You earned '+prizes[g.prize][0]+' today.';
      });
    }
    function report() {
      const stats=d=>{
        const study=Store.load().daily[d], play=g.days[d];
        const reviews=count(study?.reviews), tries=count(play?.tries);
        return {day:d,reviews,tries,hits:count(study?.correct)+count(play?.hits),total:tries+reviews};
      };
      const days=Array.from({length:112},(_,i)=>stats(offset(g.day,i-111)));
      const summary=rows=>{
        const total=key=>rows.reduce((n,d)=>n+d[key],0);
        return [total('reviews'),total('tries'),total('total')?Math.round(total('hits')*100/total('total'))+'%':'—',rows.filter(d=>d.total).length];
      };
      const a=summary(days.slice(-7)),b=summary(days.slice(-14,-7));
      page('Weekly report card',`<p>Scheduled Study reviews and Play answers in the last seven days compared with the seven before. Play history starts with this update.</p>
        <table class="v-results"><thead><tr><th>Activity</th><th>Last 7 days</th><th>Prior 7</th></tr></thead><tbody>
        ${['Study reviews','Game answers','Combined accuracy','Active days'].map((s,i)=>`<tr><th>${s}</th><td>${a[i]}</td><td>${b[i]}</td></tr>`).join('')}</tbody></table>
        <h2>Study heatmap</h2><p>16 weeks ending today. Darker squares mean more attempts. Select a day for a breakdown.</p>
        <div class="calendar-grid">${days.map((d,i)=>`<button data-date-cell="${i}" aria-label="${d.day}, ${d.total} attempts" style="--density:${d.total?Math.min(100,30+2*d.total):0}%"></button>`).join('')}</div>
        <p role="status"></p><div class="v-controls">${link('history','Answer history')}${link('records','Achievement Wall')}</div>`);
      const cells=[...view.querySelectorAll('[data-date-cell]')];
      cells.forEach((el,i)=>el.onclick=()=>{
        const d=days[i];
        cells.forEach(c=>c.setAttribute('aria-pressed',String(el===c)));
        q('[role=status]').textContent=`${d.day} · ${d.reviews} Study · ${d.tries} Play · ${d.hits} correct`;
      });
      cells.at(-1).click();
    }
    function history(index=0,filter='all') {
      const rows=g.events.slice().reverse().filter(x=>filter==='all'||(filter==='miss'?!x.hit:x.flag));
      const pageSize=20;
      page('Answer history',`<p>The last 1,000 Play answers. Times measure time on the prompt. A fast correct choice may be worth confirming. It always keeps its points.</p>
        <div class="v-controls">${link('confirm','Check fast answers · '+g.confirm.length)}${link('autopsy','Exam Autopsy')}</div>
        <label>Show<select data-filter-history>${[['all','All answers'],['miss','Misses'],['fast','Fast correct answers']].map(([k,title])=>`<option value="${k}" ${filter===k?'selected':''}>${title}</option>`).join('')}</select></label>
        ${rows.slice(index,index+pageSize).map(x=>{
          const card=Vault.bank.get(x.id);
          return `<details><summary>${x.hit?'✓':'Miss'} · ${Training.modes[x.key]} · ${x.ms?(x.ms/1000).toFixed(2)+' s':'Group result'} · ${esc(card.question)}</summary>
          <p>${esc(new Date(x.ts).toLocaleString())}${x.flag?' · Fast answer':''}</p><p>Your response · ${esc(x.response||'Skipped')}</p>
          <b>${esc(Training.answer(x.id))}</b>${explanation(card)}${Training.star(x.id)}</details>`;
        }).join('')||'<p>No matching answers yet.</p>'}
        <div class="v-controls"><button class="btn" data-newer ${index?'':'disabled'}>Newer</button>
        <button class="btn" data-older ${index+pageSize<rows.length?'':'disabled'}>Older</button></div>`);
      on('[data-newer]',()=>history(index-pageSize,filter));
      on('[data-older]',()=>history(index+pageSize,filter));
      q('[data-filter-history]').onchange=e=>history(0,e.target.value);
    }
    return {skills,records,report,history,season:seasonPage};
  }
  return {prepare,note,present,elapsed,adapt,finish,streak,spin,goal,screens};
})();
