/* Original practice diagrams on a 400 × 190 drawing surface. The same
   coordinates drive the callouts and the keyboard-accessible tap targets. */
const Diagrams = (() => {
  const brass = 'url(#brass)';
  const steel = 'url(#steel)';
  const key = `<path fill="${brass}" fill-rule="evenodd"
    d="M124 74H150V62H167V81H180L195 96 213 77 235 98 251 81 266 94 286 74 303 91 322 73 354 73 382 101 362 121 167 121V134H150V122H124A59 59 0 1 1 124 74Z
    M51 97a15 15 0 1 0 30 0 15 15 0 1 0-30 0"/>
    <path d="M172 110H359" stroke="#915f2d" stroke-width="6"/>
    <path d="M172 113H359" stroke="#fff1b7"/>`;
  const cylinder = `<rect x="45" y="8" width="310" height="98" rx="9" fill="${steel}"/>
    <rect x="45" y="107" width="310" height="70" rx="7" fill="${brass}"/>
    <rect x="58" y="156" width="286" height="11" rx="5" fill="#142f3b"/>
    ${[92,164,236,308].map((x, i) => `<g transform="translate(${x} 0)">
      <rect x="-14" y="16" width="28" height="140" fill="#172a31"/>
      <path d="M0 17l-10 5 20 6-20 6 20 6-20 6 20 6-10 5" fill="none" stroke="#d3e1e3"/>
      <rect x="-12" y="57" width="24" height="49" rx="3" fill="#ce7e59"/>
      <path d="M-12 108H12V${134 + 4*i}l-12 8-12-8Z" fill="#90d6da"/>
      </g>`).join('')}
    <path d="M24 107H376" stroke="#fff" stroke-width="3" stroke-dasharray="6 4"/>`;
  const spots = {
    key: { 't1-001': [102, 100], 't1-002': [158, 69], 't1-005': [235, 97], 't1-003': [365, 101] },
    cylinder: { 't1-009': [56, 134], 't1-010': [200, 107], 't1-011': [308, 128], 't1-012': [164, 76] },
  };
  const labels = { key: ['Bow', 'Shoulder', 'Bitting', 'Tip'], cylinder: ['Plug', 'Shear line', 'Bottom pins', 'Driver pins'] };
  const drawings = {};
  for (const [kind, positions] of Object.entries(spots)) {
    Object.entries(positions).forEach(([id, [x,y]], i) => {
      drawings[id] = {
        prompt: 'What part does the arrow point to?',
        kind, i, x, y,
        art: kind === 'key' ? key : cylinder,
      };
    });
  }

  // Plan view with the observer on the secure side at the bottom.
  for (const [id, left, reverse] of [['t7-002', true, false], ['t7-003', false, false], ['t7-004', true, true]]) {
    drawings[id] = {
      prompt: 'Seen from the marked secure side, what is the handing of this door?',
      art: `<path d="M25 87H127M273 87H375" stroke="#98b2b8" stroke-width="16"/>
        <g transform="translate(${left ? 127 : 273} 87) scale(${left ? 1 : -1} ${reverse ? -1 : 1})">
          <path d="M0 0H146Q140-53 129-67" stroke="#f9d789" fill="none" stroke-dasharray="5 5"/>
          <path d="M0 0L129-67" stroke="#fed06b" stroke-width="11"/>
          <circle r="8" fill="#db924e"/></g>
        <text x="200" y="182" text-anchor="middle" font-size="14" fill="white" stroke="none">▲  SECURE SIDE</text>`,
    };
  }
  for (const [id, stamp] of [['t2-004', 'KW1'], ['t2-010', 'WR5'], ['t2-011', 'Y1'], ['t2-013', 'AR1'], ['t2-012', 'M1']]) {
    drawings[id] = {
      prompt: 'Which brand matches the stamp on this key blank?',
      art: `<path d="M23 55L50 28H136L159 59V72H179V79H358L380 105L357 124H179V134H159V145L134 166H51L23 138Z" fill="${brass}"/>
        <rect x="65" y="45" width="51" height="13" rx="6" fill="#15333e"/>
        <path d="M185 108H357" stroke="#9a6d32" stroke-width="9"/>
        <text x="91" y="120" text-anchor="middle" fill="#593612" stroke="none" font-size="34" font-weight="bold">${stamp}</text>`,
    };
  }
  for (const [id, color, finish] of [
    ['t8-004', '#e4a22e', 'US3'], ['t8-018', '#24262a', 'US19'],
    ['t8-008', '#b37e53', 'US10'], ['t8-012', '#c7bca3', 'US15'], ['t8-001', '#adbcc9', 'US26D'],
  ]) {
    drawings[id] = {
      prompt: 'Which hardware finish matches this sample and its code?',
      art: `<rect x="52" y="17" width="296" height="153" rx="12" fill="${color}"/>
        <rect x="52" y="17" width="296" height="153" rx="12" fill="url(#shine)"/>
        <circle cx="84" cy="49" r="11" fill="#15333e"/>
        <rect x="197" y="106" width="135" height="46" rx="6" fill="#fff9e9"/>
        <text x="264" y="138" text-anchor="middle" fill="#362914" stroke="none" font-size="26" font-weight="bold">${finish}</text>`,
    };
  }
  const barrel = `<path d="M102 48H240Q283 95 240 142H102" fill="${brass}"/>
    <ellipse cx="102" cy="95" rx="38" ry="56" fill="${brass}"/>
    <ellipse cx="102" cy="95" rx="22" ry="31" fill="${steel}"/>
    <path d="M98 76h10v16h-6v9h5v16H95v-19h4Z" fill="#12262c"/>`;
  for (const [id, detail] of [
    ['t1-017', `<path d="M231 74H284V35H306V117H231Z" fill="${steel}"/>${Array.from({length:12},(_,i) =>
      `<path d="M${143+i*8} 48q23 40 0 94" stroke="#553d26" fill="none" stroke-width="4"/>`).join('')}`],
    ['t1-018', `<path d="M243 84H365V106H243Z" fill="${steel}"/>
      <path d="M263 62H336M263 131H336" stroke="#e9c980" stroke-width="8"/>
      <path d="M338 50V75M338 117V144" stroke="#b8c6c5" stroke-width="7"/>`],
    ['t1-019', `<path d="M245 78H296V165H268V115H245Z" fill="${steel}"/><circle cx="281" cy="96" r="9" fill="${brass}"/>`],
  ]) drawings[id] = { prompt: 'What type of cylinder or lock is shown?', art: barrel + detail };

  const tapIDs = Object.keys(drawings).filter(id => drawings[id].kind);
  function card(id, tap) {
    const d = drawings[id];
    if (!tap) return { question: d.prompt };
    const choices = labels[d.kind];
    return { question: `Select the ${choices[d.i].toLowerCase()} on the diagram.`, choices, answer: d.i };
  }

  function render(id, tap, result, order) {
    const d = drawings[id];
    const pointer = d.kind && !tap ? `<g transform="translate(${d.x} ${d.y})">
      <path d="M-5-57H5V-27H16L0-3-16-27H-5Z" fill="#ffeb95" stroke="#071b24" stroke-width="3"/></g>` : '';
    // Rotate number assignments, keeping DOM order in step with shortcuts.
    const targets = tap ? order.map((i,n) => {
      const [x,y] = Object.values(spots[d.kind])[i];
      const mark = !result ? '' : i === d.i ? 'correct' : i === result.pick ? 'wrong' : '';
      return `<button class="choice target ${mark}" data-i="${i}" style="left:${x/4}%;top:${y/1.9}%"
        ${result ? 'disabled' : ''} aria-label="Location ${n+1}">${n+1}</button>`;
    }).join('') : '';
    return `<div class="diagram"><svg role="img" aria-label="Locksmith practice illustration" viewBox="0 0 400 190">
      <defs>
        <linearGradient id="brass" x2=".4" y2="1"><stop stop-color="#ffedb5"/><stop offset=".6" stop-color="#f8bf56"/><stop offset="1" stop-color="#96541e"/></linearGradient>
        <linearGradient id="steel" x2=".3" y2="1"><stop stop-color="#c0d4ce"/><stop offset=".7" stop-color="#71939f"/><stop offset="1" stop-color="#365563"/></linearGradient>
        <linearGradient id="shine" x2="1" y2=".4"><stop stop-opacity=".2"/><stop offset=".35" stop-color="white" stop-opacity=".4"/><stop offset=".8" stop-opacity=".2"/><stop offset="1" stop-color="white" stop-opacity=".2"/></linearGradient>
      </defs><g stroke="#10232a" stroke-width="2" stroke-linejoin="round">${d.art}${pointer}</g></svg>${targets}</div>`;
  }
  return { ids: Object.keys(drawings), tapIDs, card, render };
})();
