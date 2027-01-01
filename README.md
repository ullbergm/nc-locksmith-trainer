# NC Locksmith Trainer

[![CI](https://github.com/ullbergm/nc-locksmith-trainer/actions/workflows/ci.yml/badge.svg)](https://github.com/ullbergm/nc-locksmith-trainer/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/release/ullbergm/nc-locksmith-trainer)](https://github.com/ullbergm/nc-locksmith-trainer/releases)
[![License: MIT](https://img.shields.io/github/license/ullbergm/nc-locksmith-trainer)](LICENSE)
[![Live site](https://img.shields.io/website?url=https%3A%2F%2Flocksmith.ullberg.io&label=locksmith.ullberg.io)](https://locksmith.ullberg.io)

[![Questions](https://img.shields.io/badge/questions-550-blue)](data/questions.js)
[![Dependencies](https://img.shields.io/badge/dependencies-none-blue)](package.json)
[![PWA](https://img.shields.io/badge/PWA-offline%20ready-blue)](manifest.webmanifest)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-blue)](CONTRIBUTING.md)
[![Conventional Commits](https://img.shields.io/badge/conventional%20commits-1.0.0-blue)](https://www.conventionalcommits.org/en/v1.0.0/)

Practice questions with spaced repetition for the North Carolina Locksmith
Licensing Exam. The bank has 550 multiple-choice questions following the
Board's published exam outline — General Locksmithing, Automotive, Safe and
Vault, Access Control, and Rules/Ethics/Laws. The law questions were written
from the two documents the Board tells applicants to read: the
[Locksmith Licensing Act](https://www.ncleg.gov/EnactedLegislation/Statutes/PDF/ByChapter/Chapter_74F.pdf)
(G.S. Chapter 74F) and the Board's
[rules and Code of Ethics](http://reports.oah.state.nc.us/ncac/title%2021%20-%20occupational%20licensing%20boards%20and%20commissions/chapter%2029%20-%20locksmith%20licensing%20board/chapter%2029%20rules.pdf)
(21 NCAC Chapter 29), and each cites and links the section it came from. The
technical questions are standard trade knowledge, written at the level the
Board says the exam is pitched: someone with roughly one year in the trade.

Live at [locksmith.ullberg.io](https://locksmith.ullberg.io), or run it
yourself. There is no build step, no dependencies, and no server. Just open
`index.html` in a browser. All progress is stored locally in the browser and
never sent anywhere. Settings has export and import for backups or for moving
between devices.

## Play in The Vault

Open **Play** in the main navigation or on the phone home screen. You can
also use **More → Play** or open `index.html#play` directly. The Vault
groups activities under Today, Arcade, Practice, Career, Tools and Missions.
Use Left, Right, Home and End when a tab has focus. Browser Back and Forward
move between tabs, activity menus and rounds. Each round is one history
entry. Returning to it shows the latest saved progress for that mode.

Use **Find a game** to search, filter, favorite a game or try its unscored
example. **Surprise me** picks a game. **Customize Today** controls the
shortcuts, favorites and recent games for this player. **Focus** hides the
main navigation and uses fullscreen where available.

### Locksmith campaign

Start at the Apprentice Workshop on Today or open **Career → Campaign Mode**.
Each of eight districts has two five-card jobs and a boss. Get three answers
right in each job. Defeat the boss before the third miss for a district stamp,
$250 in shop cash and two reputation points. The city route covers all
subjects regardless of Study filters. A district can offer a short refresher
when recall drops or a week passes without a Study record. Refreshers leave
earned stamps intact. The last certification challenge is a game.

### Today and Missions

Start with **Training plan** on Home or **Today’s plan** in Play. Personal
Coach chooses a daily review, a boss, a Brain Dump category, a focused drill
and the Daily Challenge. It uses Study recall, previous misses, selected
exam parts and the exam date. Complete the plan for 250 XP once a day.
There are two ways to earn **one Daily Mystery Chest**. Finish all five
plan tasks, or do the three daily missions below. Open **Missions** or
**Daily Mystery Chest** to see your progress and start an unfinished mission.

1. Finish all seven Daily Challenge cards, regardless of score.
2. Defeat a boss in Boss Battles, Boss Rush or the campaign.
3. Type one correct Risk It answer before using a hint or revealing choices.

Each mission pays 50 XP once per day. The plan and missions can overlap.
Cosmetics include a key, badge, door finish, color scheme and shop decorations.
After collecting them all, chests award shop cash. All currency is fictional.

The following modes use the exam parts selected in Settings.

- **Daily Challenge** gives you seven cards. Get five right to open the
  vault. Cards are worth 10–100 points based on past misses and estimated
  recall. The first attempt sets the deck and scores for that day. Copy
  your result to share it without revealing any answers.
- **Boss Battles** puts missed cards first. Beat one boss for each of the
  five exam parts to unlock the Vault Keeper in the full exam. You have
  three hearts. Three consecutive hits start a double-damage streak.
- **Risk It** asks for five short answers. Type a term or number for 100
  points, take a hint for 60, or reveal two choices for 30 or four for 10.
  Spelling counts. [The recall list](data/recall.js) pairs each eligible
  question with a hint and accepted alternatives to the bank answer.
- **Survival** starts with three hearts. Chain five hits to increase the
  multiplier, up to 10×. Every tenth correct answer restores a heart.
  Every twentieth card is a double-stakes mini-boss. Compare today's run
  with your all-time record.
- **Confidence Bet** lets you wager 10, 30 or 100 points on each of five
  questions. Correct answers add the stake and misses subtract it. A
  positive final balance becomes XP. A loss leaves earlier XP intact.
- **Final Answer** offers a 15-question prize ladder. Consult the card’s
  reference, narrow to two choices or replace a question once per game.
  Question 5 and question 10 lock in guaranteed virtual winnings.
- **Against the Clock** starts at two minutes. Gain five seconds per hit
  and lose ten per miss. **One-minute review** uses a fixed minute.
- **Teach It Back** asks for an explanation before revealing the reference.
  Compare your explanation with the card and grade yourself.

### Arcade

- **Swipe Right** checks a proposed answer with a swipe or a button.
  **Reverse Flashcards** gives you the answer and asks for the question.
- **Double or Nothing** lets you bank your points after each hit or risk
  the pot on the next question. **Last Man Standing** pits you against
  three simulated players who improve over the round.
- **Escape Room** gives you three minutes to earn three clues and put them
  in order. **Boss Rush** gives you five hearts across all five subjects.
- **The Odd One Out** asks which term belongs elsewhere and why.
  **Locksmith Connections** groups 16 terms into four topics. **Order It**
  tests logical sequences. **Category Blitz** lets you drag or tap 12 terms
  into categories in a minute. All four use the locksmith field book.

- **Brain Dump** gives you 60 seconds to name as many terms as you can.
  The review lists the answers you missed. **Mystery Lock** offers up to
  four clues per term, worth 100, 75, 50 or 25 points. **Why is it correct?**
  requires both the answer and the reason. See [the field book](data/field-book.js).
- **Case Files** branches based on each decision. Earn reputation, shop
  cash and a customer rating over four steps. Visit **Career → My locksmith
  shop** to furnish your storefront. Simulator upgrades appear there too.
- **Friend Challenges** creates a link with the topic, seed, score and elapsed
  time. Friends with the same bank and access to the site get the same ten
  cards. The higher score wins, then the faster time. Results are self-reported.
  Timers keep running while away from the round.
- **Weekly Tournament** draws six questions from each exam part. Everyone
  on the same bank plays the same 30 cards, with one attempt per local
  week starting Monday. Finish for bronze, get 15 for silver, 21 for gold
  or 27 for platinum. Copy a score to compare with friends or use the
  history chart to track recent medals on this device.
- **Match the Pairs** has six timed boards. Match labels to answers in
  either order. The clock keeps running if you leave. Each missed match
  deducts five points from the time bonus.
- **Spot the Error** asks you to find a false detail, then choose the
  correction. Finding it on the first try doubles the reward.
- **Picture ID** uses original [diagrams](js/diagrams.js) of keys, cylinders,
  hardware finishes, door handing, lock types and stamped blanks. In
  **Tap the Part**, touch a target or use its number key.
- **Locksmith Simulator** gives you three service calls per shift.
  Spend fictional shop cash on a service van and commercial bench as your
  reputation grows to unlock more complex jobs.

### Personal practice and rewards

- **Session builder** combines a subject, exercise and 5, 10 or 15 minutes.
  **Blind Recall** asks for written recall before a scored choice.
  **Weakest Link** selects ten priority cards. Mixed drills adapt to recent
  Play performance unless you turn off adaptive difficulty in Play settings.
- **Answer history** keeps the latest 1,000 Play responses. **Lucky Guess
  Check** offers a second attempt on fast correct answers without taking
  points away. **Compare the other choices** uses the bank’s term definitions
  and explanation, grouping choices that share the same evidence.
- **Exam Autopsy** saves the latest mock paper from this version onward.
  Review topic scores and retry missed or unanswered questions. If the
  browser blocks session storage, only visible misses can be recovered.
- **Weekly report card** compares the last two seven-day periods and includes
  a 16-week activity heatmap. **Achievement Wall** shows personal records,
  four medal tiers and successful Study recalls after 7, 30, 60 and 90 days.
- **Skill tree** unlocks drills at 10, 30 and 75 correct Play answers per
  subject. Earn a monthly seal at 50 correct answers. **Daily Spin** is
  available once after the full plan or the displayed Study goal. Every
  third Daily Challenge earns a freeze that automatically covers a missed day.
- **Revenge Round** lets you earn back half the points at stake on missed
  cards. It preserves the original game score. Return the following day
  for another 50 XP per successful recall.
- **Confusion Trainer** compares actual wrong choices in Play with the
  correct answers. Repeated mix-ups and 100-point misses get priority.
  The first visit offers a sample if there's no choice history.
- **Knowledge Map** shows average estimated recall from Study for all
  13 topics. Unseen cards count as zero. Select a topic to play a
  five-card sprint.
- **My Keyring** tracks six collectible keys and eight game ranks across
  100 levels. Earn a level every 500 XP. Game ranks grant no professional
  credentials. At level 100, optional **Prestige** restarts your level
  and banks your XP while retaining earlier achievements and purchases.
- **Memory Decay Map** projects the next 30 days from studied cards assuming
  no more reviews. **Exam Countdown** shares the exam date in Settings.
  **Mistake Journal** combines Study and game misses with personal notes.
  Use **Star for Study** on feedback or star a round’s misses together.
  Open **Starred** on Home to revisit those cards.
- **Game stats** tracks accuracy and rounds from this update forward.
  The searchable **Glossary** links terms to their bank explanations.

### Personal cards, settings and profiles

**Tools → My flashcards** supports personal practice and imports up to
500 cards per profile. Use front and back columns in TSV or CSV with
one card per line, or a JSON array of `{"front":"…","back":"…"}` objects.
Personal cards stay separate from mock exams. Print foldable cards or start
an audio review of a topic, starred cards, missed cards or personal cards.
Audio uses the browser’s speech voices and may need a connection.

Choose **Play settings** for text size, reduced motion, one-handed controls,
sound effects, haptics where supported and a daily in-app reminder.
Import the optional calendar file for alerts while the app is closed.
Use **Player profiles** for separate progress on a shared device. The first
player keeps the original storage key. Switching profiles reloads the app.
Backups and resets affect the active player. Names and the profile directory
stay local to the browser. Anyone using that browser can switch profiles.

Finish the daily round on consecutive days to build a streak. Missions
and the daily challenge reset at local midnight. Game progress, including
unfinished rounds, travels with your normal backup. Playing leaves study
reviews, the Misses queue and exam readiness unchanged.

Run `npm run test:vault -- --project=chromium --project=firefox` for
browser history tests. The main browser suite also exercises game rules,
tab focus, progress backups, rewards, scoring and personal cards.

## The exam

North Carolina licenses locksmiths under G.S. Chapter 74F. The exam is one
150-question paper multiple-choice sitting, passed at 70% (21 NCAC 29 .0203),
balanced 75 questions of General Locksmithing, 20 Automotive, 15 Safe and
Vault, 5 Access Control, and 35 Rules, Ethics, and Laws. Applications go in
first ($300, with an SBI/FBI fingerprint check); the exam fee is $200 per
attempt, and sittings run through the year at community colleges around the
state. The license renews every three years on 16 hours of continuing
education. The Board also issues a no-exam apprentice designation, good for at
most three years under a licensed locksmith's supervision.

The Board sells its official study guide for $45 and says everything in it
can be on the test; it carries the keyway and hardware diagrams a text bank
cannot. This trainer is a complement to it, not a substitute — see
[nclocksmithboard.org](https://nclocksmithboard.org/) for the guide, the
application, and exam dates.

## Development

```
npm ci
npm run lint
npm test
npm run test:browser
```

`npm test` validates the question bank (schema, unique ids, citation
resolution, answer-length balance) and runs the FSRS scheduler and readiness
projection suites. `npm run test:browser` drives the full app end to end in a
headless browser.

The engine — the study/exam/stats UI, FSRS scheduler, readiness projection,
storage, service worker, and structural CSS — is shared across the ullbergm
exam trainers and synced verbatim from
[trainer-engine](https://github.com/ullbergm/trainer-engine); files listed in
`MANIFEST` are owned there, and CI rejects edits to them here. This repo owns
the question bank and exam config in `data/`, the brass theme in
`css/app.css`, the page shell, icons, and these docs. The Play tab is a
Locksmith module with its own [rules](js/vault.js), [question player](js/play.js),
[activity screens](js/activities.js), [workshop content](data/workshop.js),
[styles](css/play.css) and [browser checks](tests/app-suite.js).

## Writing questions

[docs/question-authoring.md](docs/question-authoring.md) is the recipe the
bank was written with — the schema, the citation rules for the statute and
Board rules, and the distractor and coverage rules the validator enforces.

## License

[MIT](LICENSE). The statute and administrative code are public documents of
the State of North Carolina.
