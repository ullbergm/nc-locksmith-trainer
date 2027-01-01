/* Activity prompts reference stable bank IDs. The answers, explanations and
   citations still come from the bank. Prices and jobs are fictional. */
const Workshop = {
  // Each board has one unambiguous match per row. The right column is the
  // correct choice from the referenced question.
  boards: {
    'Key anatomy': {
      't1-001': 'Grip', 't1-002': 'Insertion stop', 't1-003': 'Leading end',
      't1-005': 'Pattern of cuts', 't1-014': 'Opening in plug', 't1-024': 'Uncut key',
    },
    'Key blanks': {
      't2-004': 'KW1', 't2-010': 'WR5', 't2-011': 'Y1', 't2-013': 'AR1', 't2-012': 'M1',
    },
    'Hardware finishes': {
      't8-001': 'US26D', 't8-004': 'US3', 't8-008': 'US10', 't8-012': 'US15', 't8-018': 'US19',
    },
    'Lock parts': {
      't1-009': 'Rotating core', 't1-010': 'Plug / shell boundary', 't1-011': 'Touch the key',
      't1-015': 'Raised housing', 't1-040': 'Padlock loop', 't1-041': 'Hinged strap',
    },
    'Licensing': {
      'l12-038': 'Exam fee cap', 'l12-039': 'Reinstatement cap', 'l12-041': 'Issuance cap',
      'l12-040': 'Apprentice transfer cap', 'r13-027': 'Replacement certificate',
    },
    'Safe terminology': {
      't10-003': 'Dial shaft', 't10-005': 'Three-number wheel pack', 't10-010': 'Ordinary commercial rating',
      't10-012': 'Group 1 resistance', 't10-032': 'Media fire rating',
    },
  },

  // Tap the false fragment (zero-based index), then replace it.
  errors: {
    't1-001': [0, 'The tip', 'is the broad portion', 'you grip to turn a key.'],
    't1-002': [1, 'On most cylinder keys,', 'the bow', 'stops the key at its insertion depth.'],
    't1-009': [2, 'The rotating part', 'that contains the keyway', 'is the shell.'],
    't1-010': [1, 'The boundary called', 'the ward line', 'separates the plug from the shell.'],
    't1-011': [0, 'Driver pins', 'rest directly on the blade', 'of an inserted key.'],
    't1-017': [0, 'A rim cylinder', 'has a threaded body', 'that screws into the lock case.'],
    't1-018': [2, 'A cylinder mounted through a door', 'with a plate and screws on the inside', 'is a mortise cylinder.'],
    't1-023': [1, 'An interchangeable core uses', 'a master key', 'for core removal.'],
    't2-004': [2, 'The KW1 blank', 'fits a standard residential keyway from', 'Weiser.'],
    't8-004': [0, 'Flat black', 'is the appearance of', 'the US3 finish.'],
    't8-012': [1, 'US15 gives a lockset', 'a satin brass', 'appearance.'],
    't9-019': [1, 'GM VATS used', '10', 'standard resistance values.'],
    't10-003': [0, 'The fence', 'passes through the safe door', 'to connect the dial and drive cam.'],
    't10-005': [2, 'A three-number combination', 'on a mechanical safe lock normally uses', 'four wheels.'],
    'l12-009': [0, 'Seven people', 'serve on the North Carolina', 'Locksmith Licensing Board.'],
    'r13-006': [2, 'On the NC licensing exam,', 'the minimum passing score is', '65 percent.'],
  },

  // Each tier adds service calls with a higher payout and more context.
  jobs: {
    't1-026': [0, 'Five front doors', 'A homeowner wants one key for five doors and no master system. Finish the work order. All five locks should be keyed…'],
    't2-004': [0, 'Counter pickup', 'A walk-in brings a KW1 blank. Which brand of residential lock should you put on the ticket?'],
    't1-019': [0, 'Mailbox repair', 'A customer needs a replacement for a small mailbox lock. Its flat blade rotates behind the door. Which lock do you order?'],
    't1-022': [0, 'Apartment manager', 'Residents must keep their own keys, but the manager needs one key that operates the entire group. What should the manager receive?'],
    't8-004': [0, 'Matching trim', 'A decorator orders US3 to match a historic entry. Which finish should you bring?'],
    't1-017': [0, 'Replacement cylinder', 'A shop owner describes a threaded cylinder that screws into the lock case. What goes in your parts bin?'],
    't7-004': [1, 'Storefront survey', 'From the secure side you see the hinges on the left. You pull the door toward you. Which handing should go on the order?'],
    't7-012': [1, 'Custom millwork', 'A carpenter is preparing a door for a mortise lock. Where should the case sit?'],
    't9-023': [1, 'Remote callback', 'A freshly cloned remote-head key starts the car. Its buttons do nothing. What was missed?'],
    't9-005': [1, 'Valet service', 'A driver wants a valet key that works the doors and ignition. Only the owner’s key should operate the glove box. Which arrangement fits?'],
    't6-006': [1, 'Campus turnover', 'The facilities manager hands you an interchangeable-core control key. Which task is this key designed for?'],
    't11-016': [1, 'Office alarm', 'A client asks what a door position switch can tell the control panel. What should you promise?'],
    't10-032': [2, 'Archive contract', 'An archive needs a fire-rated safe for magnetic data. Which class should you specify?'],
    't11-025': [2, 'Lost credentials', 'A large office frequently loses keys. Which advantage of networked access addresses its replacement costs?'],
    't10-003': [2, 'Safe parts order', 'A safe technician requests the shaft between the dial and the drive cam. Which part do you supply?'],
    't11-002': [2, 'Power failure drill', 'A client has fail-secure entry hardware with mechanical egress. What should happen during a power outage?'],
    't11-020': [2, 'Reader proposal', 'A research facility is adding fingerprint readers. Which authentication factor does that add?'],
  },
  upgrades: [
    ['Service van', 250, 3, 'Take mobile calls and earn $175 per job.'],
    ['Commercial bench', 700, 8, 'Unlock specialist contracts worth $300 each.'],
  ],
  fees: [100, 175, 300],
  ranks: [
    [1, 'Shop Helper'], [5, 'Apprentice'], [10, 'Key Cutter'], [20, 'Lock Technician'],
    [30, 'Journeyman'], [50, 'Master Locksmith'], [75, 'Vault Specialist'], [100, 'Grandmaster'],
  ],
  keys: [
    ['Copper', 'Common', 'Finish a game', '#cb7542'],
    ['Silver', 'Uncommon', 'Get 100 answers right in Play', '#9eafc1'],
    ['Gold', 'Rare', 'Get 7/7 in Daily Challenge', '#e9ae32'],
    ['Diamond', 'Epic', 'Get 7/7 seven days in a row', '#49b9d0'],
    ['Obsidian', 'Legendary', 'Defeat every boss, including the Vault Keeper', '#8166ae'],
    ['Master Key', 'Mythic', 'Pass three consecutive mock exams', '#44a689'],
  ],
};
