/* global Store, Vault, Training, FieldBook, EXAM_CONFIG */
import { test, expect } from '@playwright/test';

const tab = (page,name) => page.getByRole('tab', { name, exact:true });
const pane = page => page.getByRole('tabpanel');
const activity = (page,key) => page.locator(`[data-activity="${key}"]:visible`).first();
const score = page => page.evaluate(()=>JSON.parse(localStorage.getItem('nc-locksmith-trainer-v1')).app.play.xp);

test('Back retraces rounds, menus, tabs and the main route', async ({page}) => {
  await page.goto('/#home');
  await page.locator('nav [data-view=play]').click();
  await tab(page,'Arcade').click();
  await activity(page,'mystery').click();
  await page.locator('[data-begin]').click();
  await page.locator('[data-clue]').click();
  await page.locator('[data-reveal]').click();
  await page.locator('#next').click();
  await page.goBack();
  await expect(page.locator('[data-resume]')).toBeVisible();
  await page.goBack();
  await expect(pane(page)).toHaveAttribute('id','v-arcade');
  await page.goBack();
  await expect(pane(page)).toHaveAttribute('id','v-today');
  await page.goBack();
  await expect(page.locator('.home')).toBeVisible();
  await page.goForward();
  await expect(pane(page)).toHaveAttribute('id','v-today');
  await page.goForward();
  await expect(pane(page)).toHaveAttribute('id','v-arcade');
  await page.goForward();
  await expect(page.locator('[data-resume]')).toBeVisible();
  await page.goForward();
  await expect(page.locator('.v-strip')).toContainText('Card 2');
  await page.reload();
  await expect(page.locator('.v-strip')).toContainText('Card 2');
});

test('browser history cannot duplicate an award, even across a main navigation',async({page})=>{
  await page.goto('/#play');
  await tab(page,'Arcade').click();
  await activity(page,'dump').click();
  await page.locator('[data-begin]').click();
  await page.locator('.v-answer input').fill('plug');
  await page.locator('.v-answer button').click();
  await page.locator('[data-end]').click();
  expect(await score(page)).toBe(10);
  await page.goBack();
  await expect(page.locator('[data-begin]')).toBeVisible();
  await page.goForward();
  await expect(page.locator('[data-bulk]')).toBeVisible();
  await page.locator('nav [data-view=stats]').click();
  await expect(page.locator('.stats')).toBeVisible();
  await page.goBack();
  await expect(page.locator('[data-bulk]')).toBeVisible();
  await page.reload();
  await expect(page.locator('[data-bulk]')).toBeVisible();
  expect(await score(page)).toBe(10);
});

test('boss selection and feedback survive Back and Forward',async({page})=>{
  await page.goto('/#play');
  await page.locator('[data-bosses]').click();
  await page.locator('[data-start=safe]').click();
  await page.locator('.choice').first().click();
  const xp=await score(page);
  await page.goBack();
  await expect(page.locator('[data-start=safe]')).toContainText('Resume');
  await page.goForward();
  await expect(page.locator('.explain')).toBeVisible();
  expect(await score(page)).toBe(xp);
  await page.goBack();
  await page.goBack();
  await expect(pane(page)).toHaveAttribute('id','v-today');
});

test('coach and nested study tools on a narrow screen',async({page})=>{
  await page.setViewportSize({width:375,height:800});
  await page.goto('/');
  await page.locator('a[href="#coach"]').click();
  await page.locator('[data-task=review]').first().click();
  await page.locator('.choice').first().click();
  await page.goBack();
  await expect(page.locator('[data-task=review]').first()).toBeVisible();
  await page.goBack();
  await expect(page.locator('.home')).toBeVisible();
  await page.locator('.play-shortcut').click();
  await tab(page,'Tools').click();
  await activity(page,'custom').click();
  await activity(page,'print').click();
  await page.goBack();
  await expect(page.locator('[data-card]')).toBeVisible();
  await page.goBack();
  await expect(pane(page)).toHaveAttribute('id','v-tools');
  await tab(page,'Missions').click();
  await page.locator('[data-mission=daily]').click();
  await page.goBack();
  await expect(pane(page)).toHaveAttribute('id','v-missions');
});

test('daily chest shows both paths and lets you start each mission',async({page})=>{
  await page.goto('/#play');
  await activity(page,'chest').click();
  await expect(page.locator('.chest-paths')).toContainText('0/3 missions');
  await expect(page.locator('.chest-paths')).toContainText('0/5 plan tasks');
  await expect(page.locator('[data-mission]')).toHaveCount(3);
  await expect(page.locator('[data-open-chest]')).toBeDisabled();
  for (const [mission,selector] of [['boss','[data-boss]'],['daily','.choice'],['recall','.v-answer input']]) {
    await page.locator('[data-mission='+mission+']').click();
    await expect(page.locator(selector).first()).toBeVisible();
    await page.goBack();
  }
  await page.locator('.chest-paths button').click();
  await expect(page.locator('.v-task')).toHaveCount(5);
  await page.goBack();
  await page.evaluate(()=>{
    const g=Store.appData('play');
    for(const key of ['review','boss','dump','focus','daily']) Training.complete(g,key);
    Store.save();
  });
  await page.reload();
  await expect(page.locator('.chest-paths')).toContainText('5/5 plan tasks');
  await page.locator('[data-open-chest]').click();
  await page.evaluate(()=>{
    const g=Store.appData('play');
    for(const key of ['daily','boss','recall']) Vault.earnMission(g,key);
    Store.save();
  });
  await page.reload();
  await expect(page.locator('.chest-paths')).toContainText('3/3 missions');
  await expect(page.locator('[data-open-chest]')).toHaveCount(0);
  expect(await page.evaluate(()=>Store.appData('play').decor.owned.length)).toBe(1);
});

test('campaign awards eight stamps and a revisitable district without double payment', async({page})=>{
  await page.goto('/#play');
  await page.locator('.district-banner').click();
  await expect(page.locator('.district-map button:disabled')).toHaveCount(7);
  await page.locator('.district-map [data-district="0"]').click();
  const route=await page.evaluate(()=>{
    const g=Store.appData('play');
    const q=s=>document.querySelector(s);
    for(let i=0;i<24;i++){
      q('[data-job-step="'+i+'"]').click();
      const r=g.trials.campaign;
      for(let a=0;a<9&&!r.finished;a++){
        const c=Vault.bank.get(r.deck[r.answers.length]);
        if(q('[data-blind]')) {q('textarea').value='attempt';q('[data-blind] button').click();}
        const pick=r.format==='swipe'?Number(r.claim===c.answer):r.format==='reverse'?0:c.answer;
        q('[data-try="'+pick+'"]').click();
        q('#next')?.click();
      }
      if(i<23) q('[data-district-next]').click();
    }
    return [g.campaign.step,g.cash,g.rep,g.missions,g.ledger.campaign.rounds];
  });
  expect(route).toEqual([24,2000,16,['boss'],24]);
  const awarded=await score(page);
  await page.reload();
  await expect(page.locator('h1')).toHaveText('Job complete');
  expect(await score(page)).toBe(awarded);
  await page.evaluate(()=>{
    Store.appData('play').campaign.visited[0]-=8*86400000;
    Store.save();
  });
  await activity(page,'campaign').click();
  await page.locator('.district-map [data-district="0"]').click();
  await page.locator('[data-revisit]').click();
  await expect(page.locator('[data-try]')).toHaveCount(4);
});

test('play a practice example, favorite, filter, personalize Today and exit focus',async({page})=>{
  await page.setViewportSize({width:375,height:760});
  await page.goto('/#play');
  await page.locator('[data-finder]').click();
  await page.locator('[data-filter]').selectOption('puzzles');
  await page.locator('[data-find]').fill('odd');
  await page.locator('[data-favorite=odd]').click();
  await page.locator('[data-filter]').selectOption('favorites');
  await page.locator('[data-help=odd]').click();
  await page.getByRole('button',{name:'Spring',exact:true}).click();
  await page.locator('[data-demo-open]').click();
  await page.locator('[data-puzzle]').click();
  await page.locator('[data-term]').first().click();
  await page.reload();
  await expect(page.locator('[data-term][aria-pressed=true]')).toHaveCount(1);
  await page.locator('[data-back]').click();
  await expect(page.locator('[data-open=odd]')).toHaveCount(2);
  await page.locator('[data-edit-today]').click();
  await page.locator('[data-section=modes]').uncheck();
  await page.locator('[data-done]').click();
  await page.reload();
  await expect(page.locator('.v-modes')).toBeHidden();
  await page.locator('[data-fullscreen]').click();
  await expect(page.locator('nav')).toBeHidden();
  await page.locator('[data-fullscreen]').click();
  await expect(page.locator('nav')).toBeVisible();
  await page.locator('[data-surprise]').click();
  await expect(page.locator('.v-tabs')).toHaveCount(0);
});

test('four term games record completed rounds and review a missed sequence',async({page})=>{
  await page.goto('/#play');
  await tab(page,'Arcade').click();
  const results=await page.evaluate(()=>{
    const g=Store.appData('play');
    const click=s=>document.querySelector(s).click();
    const group=id=>FieldBook.lists.findIndex(([, ,rows])=>rows.some(([x])=>x===id));
    const term=id=>click('[data-term="'+id+'"]');
    const tag=id=>click('[data-tag="'+group(id)+'"]');
    const out=[];
    for(const key of ['odd','connections','blitz','order']){
      click('[data-activity="'+key+'"]');click('[data-puzzle]');
      const r=g.trials[key];
      for(const s of r.sets){
        if(key==='odd'){
          term(s.odd);tag(s.ids.find(id=>id!==s.odd));click('#next');
        } else if(key==='connections') {
          for(const n of s.tags){
            s.ids.filter(id=>group(id)===n).forEach(term);
            click('[data-check]');
          }
        } else if(key==='blitz'){
          for(const id of s.ids){term(id);tag(id);}
        } else {
          s.ids.forEach(term);click('[data-check]');click('#next');
        }
      }
      out.push([g.ledger[key].rounds,r.points]);
      click('[data-back]');
    }
    return out;
  });
  expect(results).toEqual([[1,100],[1,160],[1,120],[1,0]]);
  await tab(page,'Practice').click();
  await activity(page,'report').click();
  await expect(page.locator('[data-date-cell]')).toHaveCount(112);
  await expect(page.locator('.v-activity [role=status]')).toContainText('25 Play');
  await activity(page,'history').click();
  await page.locator('[data-filter-history]').selectOption('miss');
  await expect(page.locator('.v-activity details')).toHaveCount(4);
});

test('mock exam recovers the final answer and only retries misses',async({page})=>{
  await page.goto('/#exam');
  await page.locator('.examopt[data-key=access]').click();
  await page.evaluate(()=>{
    for(let i=0;i<5;i++){
      const s=JSON.parse(sessionStorage.getItem(EXAM_CONFIG.sessionKey));
      const c=Vault.bank.get(s.queue[s.pos]);
      const answer=i===4?(c.answer+1)%4:c.answer;
      document.querySelector('.choice[data-i="'+answer+'"]').click();
    }
  });
  await page.locator('[href="#autopsy"]').click();
  await expect(page.locator('[data-rescue]')).toContainText('1 card');
  await expect(page.locator('summary')).toContainText('4 / 5 correct');
  await page.locator('summary').click();
  await page.locator('[data-contrast]').click();
  await expect(page.locator('.choice-notes h4')).toHaveCount(3);
  await page.locator('[data-rescue]').click();
  await page.locator('[data-try]').first().click();
  await expect(page.locator('h1')).toHaveText('Round complete');
  await activity(page,'autopsy').click();
  await expect(page.locator('.v-activity')).toContainText('Last recovery');
  expect(await page.evaluate(()=>Store.load().exams.length)).toBe(1);
});

test('rush, escape, last player, double and timed drills finish and bank once',async({page})=>{
  await page.goto('/#play');
  const runs=await page.evaluate(()=>{
    const g=Store.appData('play');
    const q=s=>document.querySelector(s);
    const click=s=>q(s).click();
    const rounds=[];
    for(const key of ['rush','escape','last','double','session','weak','confirm']){
      click('[data-activity="'+key+'"]');
      if (key==='session') q('[data-length]').value='15';
      click('[data-round]');
      const r=g.trials[key];
      for(let n=0;n<22 && !r.finished;n++){
        if (q('[aria-label="Exit code"]')) {
          const [mail,desk,clock]=r.codes;
          q('input').value=''+clock+mail+desk;
          click('form button');
          break;
        }
        if(q('[data-blind]')){q('textarea').value='my answer';click('[data-blind] button');}
        const format=r.format==='mixed'?['quiz','reverse','swipe','blind'][n%4]:r.format;
        const c=Vault.bank.get(key==='rush'?r.deck[Math.floor(n/3)*7+n%3]:r.deck[n]);
        const pick=format==='swipe'?Number(r.claim===c.answer):format==='reverse'?0:c.answer;
        click('[data-try="'+pick+'"]');
        if (key==='double' && n===1) click('[data-bank]');
        else q('#next')?.click();
        if (key==='session' && n===3) click('[data-end-session]');
      }
      rounds.push([r.finished,r.points,r.answers.length,g.ledger[key].rounds]);
      click('[data-back]');
    }
    return rounds;
  });
  expect(runs[0]).toEqual([true,375,15,1]);
  expect(runs[1]).toEqual([true,150,6,1]);
  expect(runs[2][0]).toBe(true);
  expect(runs[3]).toEqual([true,20,2,1]);
  expect(runs[4]).toEqual([true,100,4,1]);
  expect(runs[5]).toEqual([true,250,10,1]);
  expect(runs[6]).toEqual([true,250,10,1]);
  await activity(page,'chest').click();
  await expect(page.locator('.chest-paths')).toContainText('1/3 missions');
  await page.goBack();
  await tab(page,'Career').click();
  await activity(page,'skills').click();
  await expect(page.locator('[data-branch]:enabled').first()).toBeVisible();
});

test('seasonal reward, spin and streak protection persist across reloads',async({page})=>{
  await page.clock.install({time:new Date('2027-01-04T16:00:00Z')});
  await page.goto('/#play');
  await page.evaluate(()=>{
    const g=Store.appData('play');
    g.streak=3;g.freezes=1;g.lastDay='2027-01-02';
    g.monthHits=49;
    Store.load().daily[g.day]={reviews:15,correct:11,new:0};
    Store.save();
  });
  await page.reload();
  await page.reload();
  expect(await page.evaluate(()=>[Store.appData('play').streak,Store.appData('play').freezes])).toEqual([3,0]);
  await page.locator('[data-start=daily]').click();
  await page.evaluate(()=>{
    const c=Vault.current(Store.appData('play').runs.daily);
    document.querySelector('[data-i="'+c.answer+'"]').click();
  });
  await page.locator('[data-back]').click();
  await tab(page,'Career').click();
  await activity(page,'season').click();
  await expect(page.locator('.event-seal')).toContainText('50 / 50');
  await page.locator('[data-spin]').click();
  const prize=await page.locator('.v-activity [role=status]').textContent();
  await page.reload();
  await expect(page.locator('[data-spin]')).toBeDisabled();
  await expect(page.locator('.v-activity [role=status]')).toHaveText(prize);
  await page.clock.fastForward(86400000);
  await page.reload();
  await expect(page.locator('.v-activity [role=status]')).toContainText('0 /');
  expect(await page.evaluate(()=>Store.appData('play').seals)).toEqual(['2027-01']);
});

test('three missions unlock a chest even with a partial plan',async({page})=>{
  await page.goto('/#play');
  await tab(page,'Missions').click();
  await page.locator('[data-mission=daily]').click();
  await page.evaluate(()=>{
    for(let i=0;i<7;i++){
      const c=Vault.current(Store.appData('play').runs.daily);
      document.querySelector('.choice[data-i="'+((c.answer+1)%4)+'"]').click();
      document.querySelector('#next').click();
    }
  });
  await page.locator('[data-back]').click();
  await page.locator('[data-mission=boss]').click();
  await page.locator('[data-boss=general]').click();
  await page.evaluate(()=>{
    while (document.querySelector('.choice')) {
      const c=Vault.current(Store.appData('play').runs.general);
      document.querySelector('.choice[data-i="'+c.answer+'"]').click();
      document.querySelector('#next').click();
    }
  });
  await page.locator('[data-back]').click();
  await page.locator('[data-mission=recall]').click();
  const answer=await page.evaluate(()=>{
    const c=Vault.current(Store.appData('play').runs.risk);
    return c.choices[c.answer];
  });
  await page.locator('.v-answer input').fill(answer);
  await page.locator('.v-answer input').press('Enter');
  await page.locator('[data-back]').click();
  await activity(page,'chest').click();
  await expect(page.locator('.chest-paths')).toContainText('3/3 missions');
  await expect(page.locator('.chest-paths')).not.toContainText('5/5 plan tasks');
  await page.locator('[data-open-chest]').click();
  await page.reload();
  await expect(page.locator('[data-open-chest]')).toHaveCount(0);
  await expect(page.locator('[data-equip]')).toHaveCount(1);
});
