/* Personal cards never become exam questions. Import is all-or-nothing so
   a malformed row cannot silently lose part of a deck. */
const Toolbox = (() => {
  function parse(raw) {
    const content=raw.replace(/^\uFEFF/,'').trim();
    let rows;
    if (content.startsWith('[')) {
      rows=JSON.parse(content).map(row=>Array.isArray(row)?row:[row.front,row.back]);
    } else {
      rows=content.split(/\r?\n/).filter(s=>s.trim()).map(line=>{
        if (line.includes('\t')) return line.split('\t');
        const pair=line.match(/^\s*("(?:[^"]|"")*"|[^",]*),\s*("(?:[^"]|"")*"|[^",]*)\s*$/);
        return pair ? pair.slice(1).map(s=>s.trim().replace(/^"|"$/g,'').replace(/""/g,'"')) : [];
      });
      if (rows[0]?.join(',').toLowerCase()==='front,back') rows.shift();
    }
    if (!rows.length || rows.length>500) throw new Error('Provide 1 to 500 cards.');
    return rows.map(([front,back,...extra],i)=>{
      if (extra.length || typeof front!=='string' || typeof back!=='string' ||
        !front.trim() || !back.trim() || front.length>500 || back.length>1000) {
        throw new Error(`Check row ${i+1}. Use two nonempty fields, up to 500 and 1,000 characters.`);
      }
      return {front:front.trim(),back:back.trim()};
    });
  }
  function download(name,raw,type) {
    const url=URL.createObjectURL(new Blob([raw],{type}));
    const a=document.createElement('a');
    a.href=url; a.download=name; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  function calendar(t) {
    const day=new Date();
    const [hour,minute]=t.split(':').map(Number);
    day.setHours(hour,minute,0,0);
    if (day.getTime()<Date.now()) day.setDate(day.getDate()+1);
    const start=Store.todayKey(day.getTime()).replaceAll('-','')+'T'+t.replace(':','')+'00';
    return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//NC Locksmith Trainer//EN','BEGIN:VEVENT',
      'UID:daily-'+Players.active+'@locksmith-trainer','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),
      'DTSTART:'+start,'DURATION:PT12M','RRULE:FREQ=DAILY','SUMMARY:Locksmith training',
      'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:Start your locksmith training',
      'END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
  }

  function screens({game:g,page,q,view,on,save,esc,toast,explanation,visit}) {
    function glossary() {
      const terms=new Map();
      for (const [, ,list] of FieldBook.lists) {
        for (const [id,,term,...aliases] of list) terms.set(term.toLowerCase(),{id,term,aliases});
      }
      for (const [id,[,...aliases]] of Object.entries(RECALL)) {
        const term=Training.answer(id).replace(/^(the|an?) /i,'');
        if (/^[a-z]/i.test(term) && !/^(five|three|alike|something you are)$/i.test(term)
          && !id.startsWith('l12-') && !terms.has(term.toLowerCase())) terms.set(term.toLowerCase(),{id,term,aliases});
      }
      const rows=[...terms.values()].sort((a,b)=>a.term.localeCompare(b.term));
      page('Locksmith glossary',`<label>Search terms or definitions<input type="search" placeholder="Try bow, drivers or satin"></label><p role="status"></p>
        ${rows.map(row=>`<details><summary>${esc(row.term)}</summary>${explanation(Vault.bank.get(row.id))}${Training.star(row.id)}</details>`).join('')}`);
      const entries=[...view.querySelectorAll('details')];
      const filter=()=>{
        const value=q('input').value.trim().toLowerCase();
        entries.forEach((el,i)=>{ el.hidden=!(el.textContent+' '+rows[i].aliases.join(' ')).toLowerCase().includes(value); });
        q('[role=status]').textContent=entries.filter(el=>!el.hidden).length+' terms';
      };
      q('input').oninput=filter; filter();
    }
    function profiles() {
      const {profiles:directory}=Players.read();
      page('Player profiles',`<p>Each player has a separate study schedule, mock exams, Vault, notes and settings in this browser. Switching reloads the app. Backups and resets affect the active player. Anyone on this device can switch profiles.</p>
        ${Object.entries(directory).map(([k,name])=>`<div class="v-row"><strong>${esc(name)}</strong>${k===Players.active?'Active':`<button class="btn" data-player="${k}">Switch</button>`}</div>`).join('')}
        <form class="v-controls" data-rename><label>Current player<input required maxlength="30" value="${esc(Players.name())}"></label><button class="btn">Rename</button></form>
        <form class="v-controls" data-create><label>New player<input required maxlength="30" placeholder="Name"></label><button class="btn primary">Create & switch</button></form>
        <p role="alert"></p>`);
      function choose(id,label) {
        try { Players.choose(id,label); if (id===Players.active) profiles(); }
        catch(e) { q('[role=alert]').textContent=e.message; }
      }
      for (const b of view.querySelectorAll('[data-player]')) b.onclick=()=>choose(b.dataset.player);
      for (const f of view.querySelectorAll('form')) f.onsubmit=e=>{
        e.preventDefault(); choose(f.hasAttribute('data-rename')?Players.active:null,f.querySelector('input').value);
      };
    }
    function options() {
      const p=g.prefs;
      const choice=(val,label,current)=>`<option value="${val}" ${val===current?'selected':''}>${label}</option>`;
      page('Play settings',`<button class="btn" data-activity="profiles">${esc(Players.name())} · Switch player</button>
        <h2>Comfort</h2>
        <label class="v-row">Adaptive difficulty<input type="checkbox" data-adaptive ${g.adaptive?'checked':''}></label>
        <p class="v-note">Mixed drills adjust to your last 12 Play answers. Turn this off for random draws.</p>
        <label>Text size<select data-scale>${[100,115,130].map(n=>choice(n,n+'%',p.scale)).join('')}</select></label>
        <label>One-handed play<select data-hand>${[['both','Standard'],['left','Left hand'],['right','Right hand']].map(([k,v])=>choice(k,v,p.hand)).join('')}</select></label>
        <p class="v-note">One-handed play adds answer buttons at the bottom on the side you choose. Match the number to a choice.</p>
        ${[['reduced','Reduce motion'],['sound','Sound effects'],['haptic','Haptic feedback']].map(([k,label])=>{
          const unsupported=(k==='haptic' && !navigator.vibrate) || (k==='sound' && !self.AudioContext);
          return `<label class="v-row">${label}${unsupported?' · unavailable here':''}<input type="checkbox" data-pref="${k}" ${p[k]?'checked':''} ${unsupported?'disabled':''}></label>`;
        }).join('')}
        <h2>Daily reminder</h2>
        <p>Get a prompt while this trainer is open or when you return after your chosen time. For alerts while closed, add the calendar file to your calendar. Manage calendar reminders there.</p>
        <label>Local time<input type="time" data-reminder value="${p.reminder}"></label>
        <div class="v-controls"><button class="btn primary" data-set-time>Save reminder</button>
          <button class="btn" data-ics ${p.reminder?'':'disabled'}>Download calendar file</button>
          <button class="btn" data-off ${p.reminder?'':'disabled'}>Turn off</button></div>
        <p role="status">${p.reminder?'Daily at '+p.reminder:'Reminders off'}</p>`);
      const update=()=>{ save(); Training.apply(g); };
      q('[data-adaptive]').onchange=e=>{g.adaptive=e.target.checked;save();};
      q('[data-scale]').onchange=e=>{p.scale=Number(e.target.value); update();};
      q('[data-hand]').onchange=e=>{p.hand=e.target.value; update();};
      view.querySelectorAll('[data-pref]').forEach(b=>b.onchange=()=>{
        p[b.dataset.pref]=b.checked; update();
        if (b.checked && b.dataset.pref!=='reduced') Training.signal(g,true);
      });
      on('[data-set-time]',()=>{
        if (!q('[data-reminder]').value) { q('[role=status]').textContent='Choose a time first.'; return; }
        p.reminder=q('[data-reminder]').value; update(); options(); toast('Daily reminder saved.');
      });
      on('[data-off]',()=>{ p.reminder=''; update(); options(); toast('In-app reminder off.'); });
      on('[data-ics]',()=>download('locksmith-daily.ics',calendar(p.reminder),'text/calendar'));
    }
    function custom(edit=-1) {
      const deck=g.custom;
      const card=deck[edit];
      page('My flashcards',`<p>${deck.length} / 500 cards · Private to this player and included in progress backups. Personal cards stay separate from exams.</p>
        ${deck.length?`<div class="v-controls"><button class="btn primary" data-flip>Practice my cards</button><button class="btn" data-export>Export cards</button></div>`:''}
        <h2>${card?'Edit':'Create'} a card</h2>
        <form data-card>
          <label>Front<textarea rows="2" required maxlength="500">${esc(card?.front || '')}</textarea></label>
          <label>Back<textarea rows="3" required maxlength="1000">${esc(card?.back || '')}</textarea></label>
          <button class="btn primary" ${!card && deck.length>=500?'disabled':''}>${card?'Save changes':'Add card'}</button>
          ${card?'<button type="button" class="btn" data-cancel>Cancel</button>':''}
        </form>
        <details><summary>Import cards</summary>
        <p>Use one front and back per line, separated by a tab or comma. Quote CSV fields containing commas. You can also use an exported JSON deck.</p>
        <label>From a file<input type="file" accept=".txt,.csv,.tsv,.json"></label>
        <label>Or paste rows<textarea rows="4" data-import placeholder="Bow,The head of the key"></textarea></label>
        <button class="btn" data-read>Add imported cards</button></details><p role="alert"></p>
        <div class="v-controls"><button class="btn" data-activity="print">Print cards</button><button class="btn" data-activity="listen">Audio review</button></div>
        ${deck.map((c,i)=>`<details><summary>${esc(c.front)}</summary><p>${esc(c.back)}</p><button class="btn" data-edit="${i}">Edit</button>
          <button class="btn danger" data-delete="${i}">Delete</button></details>`).join('')}`);
      const alert=msg=>{ q('[role=alert]').textContent=msg; };
      q('[data-card]').onsubmit=e=>{
        e.preventDefault();
        const [front,back]=[...e.target.querySelectorAll('textarea')].map(el=>el.value.trim());
        if (!front || !back) return alert('Fill both sides of the card.');
        if (card) deck[edit]={front,back}; else deck.push({front,back});
        delete g.flip;
        save(); custom();
      };
      on('[data-cancel]',()=>custom());
      on('[data-read]',async()=>{
        const button=q('[data-read]');
        const file=q('[type=file]').files[0];
        button.disabled=true;
        try {
          if (file?.size>2000000) throw new Error('Choose a file under 2 MB.');
          const cards=parse(file?await file.text():q('[data-import]').value);
          if (!button.isConnected) return;
          if (deck.length+cards.length>500) throw new Error('The import would exceed 500 cards.');
          deck.push(...cards); save(); custom(); toast(cards.length+' cards added.');
        } catch(e) { if (button.isConnected) { alert(e.message); button.disabled=false; } }
      });
      for (const b of view.querySelectorAll('[data-edit]')) b.onclick=()=>custom(Number(b.dataset.edit));
      for (const b of view.querySelectorAll('[data-delete]')) b.onclick=()=>{
        if (!confirm('Delete this personal card?')) return;
        deck.splice(Number(b.dataset.delete),1); delete g.flip; save(); custom();
      };
      on('[data-export]',()=>download('my-cards.json',JSON.stringify(deck,null,2),'application/json'));
      on('[data-flip]',()=>flip(Vault.shuffled(deck.map((_,i)=>i))));
    }
    function resumeCustom() {
      const r=g.flip;
      const valid=a=>Array.isArray(a) && a.length<=500 && a.every(i=>Number.isInteger(i) && g.custom[i]);
      if (!r || !valid(r.deck) || !valid(r.retry) || !Number.isInteger(r.i) || r.i<0 || r.i>r.deck.length) return false;
      flip(r.deck,r.i,r.shown,r.retry);
      return true;
    }
    function flip(deck,i=0,shown=false,retry=[]) {
      visit('custom');
      g.flip={deck,i,shown,retry}; save();
      if (i===deck.length) {
        page('Review complete',`<div class="v-strip"><b>${deck.length-retry.length} / ${deck.length} known</b></div>
          <div class="v-controls">${retry.length?'<button class="btn primary" data-retry>Try missed cards</button>':''}<button class="btn" data-activity="custom">My flashcards</button></div>`);
        on('[data-retry]',()=>flip(retry)); return;
      }
      const card=g.custom[deck[i]];
      page('My flashcards',`<div class="v-strip">Card ${i+1} / ${deck.length}</div>
        <h2>${esc(card.front)}</h2>${shown?`<p class="v-hint">${esc(card.back)}</p><button class="btn primary" data-ok>Got it</button><button class="btn" data-again>Again</button>`:'<button class="btn primary" data-show>Show answer</button>'}`);
      on('[data-show]',()=>flip(deck,i,true,retry));
      on('[data-ok]',()=>flip(deck,i+1,false,retry));
      on('[data-again]',()=>flip(deck,i+1,false,[...retry,deck[i]]));
    }
    function sources() {
      const cards=Training.selected();
      const bankRows=cs=>cs.map(c=>({front:c.question,back:Training.answer(c.id)}));
      const rows=[
        ['My flashcards',g.custom],['Starred',bankRows(QUESTION_BANK.filter(c=>Store.isStarred(c.id)))],
        ['Mistake Journal',bankRows(QUESTION_BANK.filter(c=>Training.misses(g,c.id)))],
        ['Selected exam parts',bankRows(cards)],
        ...[...new Set(cards.map(c=>c.section))].map(n=>{
          const topic=cards.filter(c=>c.section===n);
          return [topic[0].sectionName,bankRows(topic)];
        }),
      ];
      return rows.filter(x=>x[1].length);
    }
    function deckPicker(decks) {
      return `<label>Deck<select data-source>${decks.map(([name,deck],i)=>`<option value="${i}">${esc(name)} · ${deck.length}</option>`).join('')}</select></label>`;
    }
    function print() {
      const decks=sources();
      page('Print flashcards',`<p>Cut around each row and fold along the dotted center. Your print dialog can also save a PDF.</p>
        ${deckPicker(decks)}
        <div class="v-controls"><label>Start at<input type="number" min="1" data-first value="1"></label>
        <label>Cards<input type="number" min="1" data-count value="12"></label>
        <button class="btn primary" data-print>Print</button></div><p role="status"></p><div class="v-paper"></div>`);
      function preview() {
        const deck=decks[Number(q('[data-source]').value)][1];
        const first=q('[data-first]'), count=q('[data-count]');
        first.max=deck.length; count.max=deck.length;
        const start=Math.min(deck.length,Math.max(1,Math.floor(first.value)||1))-1;
        const rows=deck.slice(start,start+Math.max(1,Math.floor(count.value)||1));
        q('[role=status]').textContent=`Cards ${start+1}–${start+rows.length} of ${deck.length}`;
        q('.v-paper').innerHTML=rows.map(c=>`<article><div>${esc(c.front)}</div><div>${esc(c.back)}</div></article>`).join('');
      }
      q('[data-source]').onchange=()=>{q('[data-first]').value=1; preview();};
      q('[data-first]').oninput=q('[data-count]').oninput=preview;
      on('[data-print]',()=>window.print()); preview();
    }
    function listen() {
      const decks=sources();
      const synth=self.speechSynthesis;
      const supported=synth && self.SpeechSynthesisUtterance;
      page('Audio review',`<p>Listen to a question, think during the pause, then hear its answer. The deck advances automatically. Speech uses your device’s voices and may need a connection.</p>
        ${deckPicker(decks)}<label>Thinking time<select data-gap>${[3,5,10,15].map(n=>`<option>${n}</option>`).join('')}</select> seconds</label>
        <div class="v-controls"><button class="btn primary" data-speak ${supported?'':'disabled'}>Start listening</button><button class="btn" data-stop disabled>Stop</button><button class="btn" data-skip disabled>Skip</button></div>
        <p role="status">${supported?'Ready':'Speech synthesis is unavailable in this browser.'}</p>`);
      if (!supported) return;
      const status=q('[role=status]');
      let index=0, token=0, timeout;
      const deck=()=>decks[Number(q('[data-source]').value)][1];
      const stop=()=>{
        token++; clearTimeout(timeout); synth.cancel();
        if (!status.isConnected) return;
        q('[data-stop]').disabled=q('[data-skip]').disabled=true;
        q('[data-speak]').disabled=q('[data-source]').disabled=false;
      };
      const observer=new MutationObserver(()=>{
        if (!status.isConnected) {observer.disconnect(); stop();}
      });
      observer.observe(view,{childList:true});
      function play() {
        const key=++token;
        const card=deck()[index];
        if (!card) {stop(); status.textContent='Audio review complete.'; index=0; return;}
        q('[data-stop]').disabled=q('[data-skip]').disabled=false;
        q('[data-speak]').disabled=q('[data-source]').disabled=true;
        function say(side,next,pause) {
          if (key!==token || !status.isConnected) return;
          const voice=new SpeechSynthesisUtterance(card[side]);
          voice.lang='en-US';
          status.textContent=`${index+1}/${deck().length} · ${card[side]}`;
          voice.onerror=()=>{
            if (key!==token) return;
            stop(); status.textContent='No usable voice. Check your device speech settings.';
          };
          voice.onend=()=>{ if (key===token) timeout=setTimeout(next,pause); };
          synth.speak(voice);
        }
        say('front',()=>say('back',()=>{index++; play();},1200),Number(q('[data-gap]').value)*1000);
      }
      q('[data-source]').onchange=()=>{index=0;};
      on('[data-speak]',play);
      on('[data-stop]',()=>{stop();status.textContent='Stopped. Start to repeat this card.';});
      on('[data-skip]',()=>{stop();index++;play();});
    }
    return {glossary,profiles,options,custom,print,listen,resumeCustom};
  }
  return {screens,parse,calendar};
})();
