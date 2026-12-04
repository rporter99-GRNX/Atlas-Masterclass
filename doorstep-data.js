/* =====================================================================
   DOORSTEP CAMPAIGN  -  YOUR EDITABLE DATA FILE
   ---------------------------------------------------------------------
   Edit the words in this file. You never need to touch the code.

   Rules for editing:
   - Every line of text goes inside quotes: 'like this'
   - Put a comma after each item in a list: ['one', 'two', 'three']
   - If a phrase has an apostrophe, type it straight: 'don\'t'  OR use
     double quotes: "don't"
   - Capital letters and punctuation do not matter. 'For sure!' and
     'for sure' grade the same.
   - Short phrases (2 to 4 words) work best. The grader looks for each
     phrase anywhere in what the rep says.
   - After you edit, also bump the atlas-build date at the top of
     index.html so devices pick up the change.
   ===================================================================== */

window.DOORSTEP_DATA = {

  /* -------------------------------------------------------------------
     1. THE SIX SLOTS
     Every objection answer must fill these, in this order.
     (Names only. The accepted phrases live on each objection below.)
     ------------------------------------------------------------------- */
  slots: [
    { id: 'acknowledge', name: 'Acknowledge' },
    { id: 'resolve',     name: 'Resolve' },
    { id: 'ace',         name: 'Ace' },
    { id: 'price',       name: 'Price' },
    { id: 'reason',      name: 'Business reason' },
    { id: 'close',       name: 'Close' }
  ],

  /* -------------------------------------------------------------------
     2. DIFFICULTY TIERS  (in order on the map)
     doors        how many doors in this tier
     objections   how many objections each homeowner raises
     interest     the range of homeowner interest, 1 to 10
     slamChance   how often a 1 or 2 answers (0.05 = 1 in 20 doors)
     pauseSeconds how long the rep can go silent before the homeowner
                  loses interest
     maxFillers   most "um / uh / like" allowed in one door
     pitchPass    % of the pitch key points the rep must hit
     anyOrder     true = slots can be in any order (easier)
     ready        false = shows "Coming soon" on the map
     ------------------------------------------------------------------- */
  tiers: [
    { id: 'peaceful', name: 'Peaceful', doors: 5, objections: 1, interest: [6, 10], slamChance: 0,    pauseSeconds: 8, maxFillers: 10, pitchPass: 40, anyOrder: true,  coins: 1, ready: true },
    { id: 'easy',     name: 'Easy',     doors: 5, objections: 2, interest: [4, 9],  slamChance: 0.05, pauseSeconds: 6, maxFillers: 6,  pitchPass: 55, anyOrder: false, coins: 2, ready: true },
    { id: 'medium',   name: 'Medium',   doors: 5, objections: 2, interest: [3, 8],  slamChance: 0.07, pauseSeconds: 5, maxFillers: 4,  pitchPass: 65, anyOrder: false, coins: 3, ready: false },
    { id: 'hard',     name: 'Hard',     doors: 5, objections: 3, interest: [3, 7],  slamChance: 0.08, pauseSeconds: 4, maxFillers: 3,  pitchPass: 75, anyOrder: false, coins: 4, ready: false },
    { id: 'expert',   name: 'Expert',   doors: 5, objections: 4, interest: [2, 6],  slamChance: 0.10, pauseSeconds: 3, maxFillers: 2,  pitchPass: 85, anyOrder: false, coins: 5, ready: false }
  ],

  /* -------------------------------------------------------------------
     3. FILLER WORDS  (counted every time the rep talks)
     ------------------------------------------------------------------- */
  fillers: ['um', 'uh', 'uhh', 'umm', 'erm', 'like', 'you know', 'kind of', 'sort of', 'basically', 'i mean'],

  /* -------------------------------------------------------------------
     4. HOW THE HOMEOWNER ANSWERS THE DOOR
     Picked by their interest level.
     ------------------------------------------------------------------- */
  openers: {
    slam: ['No thanks.', 'Not today.'],                                  // 1 to 2
    low:  ['Yeah? What is it?', 'Can I help you?', 'Uh, hi. What\'s this about?'],  // 3 to 5
    mid:  ['Hey there.', 'Hi, how\'s it going?', 'Hey, what\'s up?'],     // 6 to 8
    high: ['Oh hey! Are you the bug guy?', 'Hi! Perfect timing, actually.'] // 9 to 10
  },

  /* What the homeowner says when things go wrong or right */
  lines: {
    pause:      ['Sorry, I kind of have to get going.', '(checks their device) ...Sorry, what was that?', 'Uh huh...'],
    weakPitch:  ['I don\'t know, I\'m not really sure what you\'re offering.', 'Hmm. I\'m not really following.'],
    failedOnce: ['I don\'t know, I\'m still not sold.', 'Yeah, that didn\'t really answer my question.'],
    walkAway:   ['I\'m going to pass. Have a good one.', 'I think we\'re good for now, thanks.'],
    tooManyFillers: ['Sorry, I\'ve got to run.'],
    yes:        ['Alright, let\'s do it.', 'Okay, you got me. Let\'s get it set up.', 'Yeah, that works. Sign me up.']
  },

  /* -------------------------------------------------------------------
     5. THE PITCH  (graded by key points, not word for word)
     The full word-for-word pitch lives in the app under Read pitch.
     Here, list the key points the rep must hit, with a few ways to
     say each one. Hitting any one phrase counts the key point.
     ------------------------------------------------------------------- */
  pitch: [
    { part: 'Intro', points: [
      { name: 'Greeting',            say: ['how\'s it going', 'how are you', 'how you doing'] },
      { name: 'Confirm homeowner',   say: ['are you the homeowner', 'you the homeowner', 'own the home'] },
      { name: 'With Greenix',        say: ['greenix', 'green x', 'green icks'] },
      { name: 'Neighbors',           say: ['neighbors', 'neighbours', 'next door'] },
      { name: 'Common pests',        say: ['ants', 'spiders', 'mosquitoes', 'mosquitos'] },
      { name: 'Group rate',          say: ['group rate', 'trucks are here', 'trucks here'] },
      { name: 'Last treatment',      say: ['last time', 'home treated', 'had it treated'] }
    ] },
    { part: 'Service', points: [
      { name: 'The yard',            say: ['yard', 'blade of grass', 'curb', 'property line'] },
      { name: 'Foundation granular', say: ['granular', 'foundation', 'base of the home', 'bait'] },
      { name: 'Eaves and peaks',     say: ['spider webs', 'spiderwebs', 'wasp', 'eaves', 'peaks', 'overhangs'] },
      { name: 'Kid and pet friendly', say: ['kid', 'pet', 'eco friendly'] }
    ] },
    { part: 'Frequency', points: [
      { name: 'Monthly yard',        say: ['monthly', 'every month'] },
      { name: 'Quarterly home',      say: ['quarter', 'seasonally'] },
      { name: 'Warranty',            say: ['warranty', 'warrantied', 'free re service', 'call me'] }
    ] },
    { part: 'Pricing', points: [
      { name: 'Free acreage',        say: ['for free', 'bundling', 'acreage'] },
      { name: 'Square footage',      say: ['square footage', 'square feet', 'how big'] },
      { name: 'Monthly price',       say: ['a month', 'per month', 'bucks a month'] },
      { name: 'Initial drop',        say: ['349', '249', 'initial', 'off'] }
    ] },
    { part: 'Close', points: [
      { name: 'Last name',           say: ['last name'] },
      { name: 'Phone number',        say: ['phone number', 'your number'] },
      { name: 'Email',               say: ['email'] },
      { name: 'Card',                say: ['credit card', 'card', 'grab it'] }
    ] }
  ],

  /* -------------------------------------------------------------------
     6. OBJECTIONS
     tier     the easiest tier this objection shows up in
              (it also shows up in every harder tier)
     line     what the homeowner says
     slots    accepted phrases for each of the six slots
     ---------------------------------------------------------------
     SAMPLE ANSWERS BELOW ARE PLACEHOLDERS. Replace them with yours.
     To add an objection, copy one whole { ... } block, paste it
     below the last one, add a comma between blocks, and edit.
     ------------------------------------------------------------------- */
  objections: [

    {
      id: 'too-expensive',
      tier: 'peaceful',
      line: 'This is too expensive.',
      slots: {
        acknowledge: ['for sure', 'of course', 'i hear you', 'totally get it', 'i get that', 'that makes sense', 'fair enough'],
        resolve:     ['flat rate', 'everything included', 'for everything', 'less than', 'a day', 'way cheaper than', 'covers the whole'],
        ace:         ['for free', 'throw in', 'no extra cost', 'take off', 'knock off', 'waive', 'garage'],
        price:       ['a month', 'per month', 'bucks', 'dollars', '249', '100'],
        reason:      ['trucks are here', 'already in the neighborhood', 'neighbors', 'on your street', 'while i\'m here', 'group rate'],
        close:       ['last name', 'phone number', 'let\'s get you', 'get you set up', 'sound good', 'fair enough']
      }
    },

    {
      id: 'no-winter',
      tier: 'peaceful',
      line: 'I don\'t need winter treatments.',
      slots: {
        acknowledge: ['for sure', 'of course', 'i hear you', 'totally', 'good question', 'makes sense'],
        resolve:     ['overwinter', 'come inside', 'looking for warmth', 'spring', 'before they', 'get ahead', 'rodents', 'mice'],
        ace:         ['for free', 'throw in', 'no extra cost', 'skip', 'take off', 'knock off'],
        price:       ['a month', 'per month', 'bucks', 'dollars', '249', '100'],
        reason:      ['trucks are here', 'already in the neighborhood', 'neighbors', 'on your street', 'while i\'m here', 'group rate'],
        close:       ['last name', 'phone number', 'let\'s get you', 'get you set up', 'sound good']
      }
    },

    {
      id: 'contract',
      tier: 'easy',
      line: 'Is this a contract?',
      slots: {
        acknowledge: ['for sure', 'of course', 'great question', 'good question', 'i hear you', 'totally'],
        resolve:     ['agreement', 'service agreement', 'locks in', 'lock in', 'guarantee', 'warranty', 'protects you'],
        ace:         ['for free', 'throw in', 'no extra cost', 'take off', 'knock off', 'shorter'],
        price:       ['a month', 'per month', 'bucks', 'dollars', '249', '100'],
        reason:      ['trucks are here', 'already in the neighborhood', 'neighbors', 'on your street', 'while i\'m here', 'group rate'],
        close:       ['last name', 'phone number', 'let\'s get you', 'get you set up', 'sound good']
      }
    }

  ],

  /* Homeowner names, picked at random */
  names: ['Mrs. Carter', 'Mr. Jensen', 'The Nguyens', 'Mr. Alvarez', 'Mrs. Patel', 'The Hansens', 'Mr. Brooks', 'Mrs. Kim', 'The Larsens', 'Mr. Okafor', 'Mrs. Rivera', 'Mr. Dawson']
};
