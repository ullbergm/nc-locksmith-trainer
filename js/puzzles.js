/* Practice relationships between terms. Persist bank IDs so the review,
   stars and journal all use the same cards as the rest of the trainer. */
function Puzzles({game:g,page,on,q,view,newDay,visit,save,awards,explanation}) {
  const {shuffled,bank}=Vault;
  const lists=FieldBook.lists;
  const terms=new Map(lists.flatMap(([,,rows],group)=>rows.map(([id,,name])=>[id,{name,group}])));
  const name=id=>terms.get(id).name;
  const category=id=>terms.get(id).group;
  const label=n=>lists[n][0];
  const sample=(n,size)=>shuffled(lists[n][2]).slice(0,size).map(row=>row[0]);
  const sequences=[
    ['Trace a shoulder-stop key from its leading end to your hand.','The shoulder sits where the blade meets the bow.',['t1-003','t2-016','t1-002','t1-001']],
    ['Follow a pin stack from the inserted key up to the top of the cylinder.','The bottom pin touches the key and the spring presses down on the driver.',['t2-016','t1-011','t1-012','t1-013']],
    ['Sort these hardware finishes by US code, lowest number first.','US3, US10, US15 and US19.',['t8-004','t8-008','t8-012','t8-018']],
    ['Trace rotation in a mechanical combination lock, starting outside the door.','The spindle carries dial rotation to the drive cam, which picks up the wheels.',['t10-039','t10-003','t10-004','t10-005']],
  ];
  const rules={
    odd:'Pick the term that belongs elsewhere. Then identify what the other three have in common. Five sets, 20 XP per full answer.',
    blitz:'Drag a term onto its category, or tap a term and then its category. Sort 12 terms in 60 seconds. Each match earns 10 XP.',
    connections:'Find four groups of four related terms. Select four tiles, then check your group. Four misses end the round. Earn 40 XP per group.',
    order:'Select terms in the requested order, then check your sequence. Four challenges, 20 XP each.',
  };
  const title=k=>Training.modes[k];
  const groups=()=>shuffled(lists.map((_,i)=>i)).slice(0,4);
  function build(k) {
    const sets=[];
    if (k==='order') {
      for (const index of shuffled(sequences.map((_,i)=>i))) {
        const target=sequences[index][2];
        const ids=shuffled(target);
        if (ids.join()===target.join()) ids.reverse();
        sets.push({ids,index});
      }
    } else if (k==='odd') {
      for (let i=0;i<5;i++) {
        const tags=groups();
        const [odd]=sample(tags[1],1);
        sets.push({ids:shuffled([...sample(tags[0],3),odd]),odd,tags:shuffled(tags)});
      }
    } else {
      const tags=groups();
      sets.push({ids:shuffled(tags.flatMap(n=>sample(n,k==='blitz'?3:4))),tags});
    }
    return {key:k,sets,pos:0,hit:0,miss:0,picks:[],done:[],end:k==='blitz'?Date.now()+60000:0};
  }
  function valid(k) {
    const r=g.trials[k];
    if (!Object.hasOwn(rules,k) || r?.key!==k || !Array.isArray(r.sets) || !r.sets[r.pos]) return;
    const ids=xs=>Array.isArray(xs) && xs.every(x=>terms.has(x));
    if (!r.sets.every(s=>ids(s?.ids) && (k==='order'?Number.isInteger(s.index) && sequences[s.index]:
      Array.isArray(s.tags) && s.tags.every(n=>Number.isInteger(n) && lists[n]) && (k!=='odd'||s.ids.includes(s.odd))))) return;
    if (ids(r.picks) && ids(r.done) && [r.hit,r.miss,r.end,r.pos].every(Number.isSafeInteger)) return r;
  }
  const summary=({ids,tags})=>tags.map(n=>`<p><b>${label(n)}</b> · ${ids.filter(id=>category(id)===n).map(name).join(' · ')}</p>`).join('');
  function finish(r) {
    if (r.finished || newDay()) return;
    r.finished=true;
    r.points=r.hit*({blitz:10,connections:40,odd:20,order:20})[r.key];
    g.xp+=r.points;
    Training.finish(g,r.key,r.points);
    awards(); save(); results(r);
  }
  function results(r) {
    const size={blitz:12,connections:4,order:4,odd:5}[r.key];
    page(title(r.key),`<div class="v-strip"><b>${r.hit} / ${size} solved</b><span>+${r.points} XP</span></div>
      <h2>${r.hit===size?'Perfect round':r.key==='blitz'&&r.done.length<12?'Time’s up':'Round complete'}</h2>
      <button class="btn primary" data-activity="${r.key}">Play again →</button>
      ${['connections','blitz'].includes(r.key)?summary(r.sets[0]):''}`);
  }
  function menu(k) {
    const r=valid(k);
    page(title(k),`<p>${rules[k]}</p><button class="btn primary" data-puzzle>${r&&!r.finished?'Resume':'Start'} →</button>`);
    on('[data-puzzle]',()=>{if (!newDay()) render(r&&!r.finished?r:(g.trials[k]=build(k)));});
  }
  function late(r) {
    if (newDay() || r.finished) return true;
    if (r.end && Date.now()>=r.end) { finish(r); return true; }
    return false;
  }
  function render(r) {
    const k=r.key, set=r.sets[r.pos];
    const {ids,tags,odd,index}=set;
    visit('puzzle',k);
    if (r.finished) return results(r);
    if (late(r)) return;
    save();
    const groupsMode=k==='connections', speed=k==='blitz', order=k==='order';
    const header=`<div class="v-strip"><b>${r.hit} solved</b><span>${groupsMode?(4-r.miss)+' tries left':speed?'<span data-left></span>':'Set '+(r.pos+1)+' / '+r.sets.length}</span></div>`;
    const other=odd && category(ids.find(id=>id!==odd));
    if (r.feedback) {
      const [prompt,why,target]=order?sequences[index]:[];
      const id=order?target.find((x,i)=>x!==r.picks[i])||target[0]:odd;
      page(title(k),`${header}<h2>${r.correct?'Correct':'Review this set'}</h2>
        ${order?`<p>${prompt}</p><p>${target.map(name).join(' → ')}</p><p>${why}</p>`:
          `<p><b>${name(odd)}</b> belongs to ${label(category(odd))}. The other three belong to ${label(other)}.</p>`}
        ${explanation(bank.get(id))}${Training.star(id)}
        <button class="btn primary" id="next">${r.pos+1===r.sets.length?'Results':'Next set'} →</button>`);
      on('#next',()=>{
        if (late(r)) return;
        if (r.pos+1===r.sets.length) return finish(r);
        r.feedback=false;r.pos++;r.picks=[];render(r);
      });
      return;
    }
    const prompt=order?sequences[index][0]:speed?'Match each term to a category.':groupsMode?'Select a group of four.':'Which one belongs elsewhere?';
    page(title(k),`${header}<h2>${prompt}</h2>
      ${groupsMode?tags.filter(n=>r.done.some(id=>category(id)===n)).map(n=>`<div class="group-found"><b>${label(n)}</b> · ${r.done.filter(id=>category(id)===n).map(name).join(', ')}</div>`).join(''):''}
      <div class="puzzle-grid ${ids.length===4?'small':''}">${ids.filter(id=>!r.done.includes(id)).map(id=>`<button data-term="${id}" draggable="${speed}" aria-pressed="${r.picks.includes(id)}">${name(id)}</button>`).join('')}</div>
      <p role="status" data-message></p>
      ${order||groupsMode?`<div class="v-controls"><button class="btn primary" data-check>Check ${order?'order':'group'}</button><button class="btn" data-clear>Clear</button></div>`:
        `<div data-categories>${speed?'':'<h3>What links the other three?</h3>'}<div class="puzzle-grid small">${tags.map(n=>`<button data-tag="${n}">${label(n)}</button>`).join('')}</div></div>`}`);
    const msg=q('[data-message]');
    if (speed && r.done.length) msg.textContent=r.correct?'Matched!':name(r.done.at(-1))+' belongs to '+label(category(r.done.at(-1)))+'.';
    if (groupsMode && r.retry) msg.textContent='Mixed group. Swap a term and try again.';
    function sync() {
      for (const b of view.querySelectorAll('[data-term]')) {
        const i=r.picks.indexOf(b.dataset.term);
        b.setAttribute('aria-pressed',String(i>=0));
        if (order) b.textContent=(i<0?'':(i+1)+'. ')+name(b.dataset.term);
      }
      if (order) msg.textContent=r.picks.map(name).join(' → ');
      if (q('[data-check]')) q('[data-check]').disabled=r.picks.length!==4;
      if (odd) q('[data-categories]').hidden=!r.picks.length;
      save();
    }
    function mark(hit,id,response) {
      if (hit) {r.hit++;g.right++;} else r.miss++;
      Training.track(g,k,id,hit,response);
      r.correct=hit;
    }
    for (const b of view.querySelectorAll('[data-term]')) {
      const id=b.dataset.term;
      b.onclick=()=>{
        if (late(r)) return;
        if (r.picks.includes(id)) r.picks=r.picks.filter(x=>x!==id);
        else if (order||groupsMode) {
          if (r.picks.length===4) { msg.textContent='Deselect a tile first.';return; }
          r.picks.push(id);
        } else r.picks=[id];
        msg.textContent='';sync();
      };
      if (speed) b.ondragstart=e=>{e.dataTransfer.setData('text/plain',id);r.picks=[id];sync();};
    }
    on('[data-clear]',()=>{r.picks=[];sync();});
    on('[data-check]',()=>{
      if (late(r)||r.picks.length!==4) return;
      const answer=r.picks.map(name).join(' → ');
      if (order) {
        const target=sequences[index][2], wrong=target.find((x,i)=>x!==r.picks[i]);
        mark(!wrong,wrong||target[0],answer);
        r.feedback=true;
      } else {
        const hit=globalThis.TrainerGames.groupPick(tags.map(n=>ids.filter(id=>category(id)===n)),r.picks)>=0;
        mark(hit,r.picks[0],answer);
        if (hit) { r.done.push(...r.picks);r.picks=[]; }
        r.retry=!hit;
        if (r.hit===4 || r.miss===4) return finish(r);
      }
      render(r);
    });
    for (const b of view.querySelectorAll('[data-tag]')) {
      const n=Number(b.dataset.tag);
      b.onclick=()=>{
        if (late(r)) return;
        const id=r.picks[0];
        if (!id) {msg.textContent='Choose a term first.';return;}
        if (speed) {
          mark(category(id)===n,id,label(n));
          r.done.push(id);r.picks=[];
          if (r.done.length===ids.length) return finish(r);
        } else {
          mark(id===odd && n===other,odd,name(id)+' · '+label(n));
          r.feedback=true;
        }
        render(r);
      };
      if (speed) {
        b.ondragover=e=>e.preventDefault();
        b.ondrop=e=>{e.preventDefault();if(e.dataTransfer.getData('text/plain')===r.picks[0]) b.click();};
      }
    }
    sync();
    if (speed) {
      const clock=q('[data-left]');
      const tick=()=>{
        if (!clock.isConnected || late(r)) return;
        clock.textContent=Math.ceil((r.end-Date.now())/1000)+'s left';
        setTimeout(tick,200);
      };
      tick();
    }
  }
  function restorePuzzle(k) {
    const r=valid(k);
    if (!r) return false;
    render(r);return true;
  }
  return {restorePuzzle,...Object.fromEntries(Object.keys(rules).map(k=>[k,()=>menu(k)]))};
}
