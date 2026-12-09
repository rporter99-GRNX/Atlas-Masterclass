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

/* -------------------------------------------------------------------
   SHARED PHRASES  (Dec 7, from the 2023 sales manual)
   The new objections below reuse these lists so you only edit them once.
   ------------------------------------------------------------------- */
var DS_ACK = ['for sure', 'of course', 'i hear you', 'totally', 'i understand', 'i know how you feel', 'i know what you mean', 'makes perfect sense', 'makes sense', 'that\'s the best part', 'that\'s exactly why i\'m here', 'i\'m the same way', 'i wondered the same thing', 'i wouldn\'t either', 'great question', 'good question', 'no worries'];
var DS_PRICE = ['a month', 'per month', 'bucks', 'dollars', 'a day', '249', '100'];
var DS_REASON = ['trucks are here', 'already in the neighborhood', 'neighbors', 'on your street', 'while i\'m here', 'group rate', 'on my route', 'route'];
var DS_CLOSE = ['what was your name', 'your name', 'last name', 'phone number', 'or 4', 'or four', 'or 3', 'or three', 'better for you', 'sound fair', 'fair enough', 'sound good', 'under your name', 'fill this out', 'get you set up', 'let\'s get you', 'let\'s get this done'];
function dsObj(id, tier, line, resolve, ace, extra) {
  var o = { id: id, tier: tier, line: line, slots: { acknowledge: DS_ACK, resolve: resolve, ace: ace, price: DS_PRICE, reason: DS_REASON, close: DS_CLOSE } };
  for (var k in (extra || {})) o[k] = extra[k];
  return o;
}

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
     smoke        how many smoke screens the homeowner throws in the intro
     objections   how many objections each homeowner raises
     interest     the range of homeowner interest, 1 to 10
     slamChance   how often a 1 or 2 answers (0.05 = 1 in 20 doors)
     pauseSeconds how long the rep can go silent before the homeowner
                  loses interest
     maxFillers   most "um / uh / like" allowed in one door
     pitchPass    % of the pitch key points the rep must hit
     anyOrder     true = slots can be in any order (easier)
     switchover   how often a door already has a pest company
                  (0.6 = about 3 doors in 5). See section 4c.
     ready        false = shows "Coming soon" on the map
     ------------------------------------------------------------------- */
  tiers: [
    { id: 'peaceful', name: 'Peaceful', doors: 5, smoke: 1, objections: 1, interest: [6, 10], slamChance: 0,    pauseSeconds: 8, maxFillers: 10, pitchPass: 40, anyOrder: true,  coins: 1, ready: true },
    { id: 'easy',     name: 'Easy',     doors: 5, smoke: 2, objections: 2, interest: [4, 9],  slamChance: 0.05, pauseSeconds: 6, maxFillers: 6,  pitchPass: 55, anyOrder: false, coins: 2, ready: true },
    { id: 'medium',   name: 'Medium',   doors: 5, smoke: 2, objections: 2, interest: [3, 8],  slamChance: 0.07, pauseSeconds: 5, maxFillers: 4,  pitchPass: 65, anyOrder: false, coins: 3, switchover: 0.6, ready: true },
    { id: 'hard',     name: 'Hard',     doors: 5, smoke: 3, objections: 3, interest: [3, 7],  slamChance: 0.08, pauseSeconds: 4, maxFillers: 3,  pitchPass: 75, anyOrder: false, coins: 4, ready: false },
    { id: 'expert',   name: 'Expert',   doors: 5, smoke: 3, objections: 4, interest: [2, 6],  slamChance: 0.10, pauseSeconds: 3, maxFillers: 2,  pitchPass: 85, anyOrder: false, coins: 5, ready: false }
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
     4b. SMOKE SCREENS  (Ryan's method, Dec 4)
     Smoke screens are fake objections. They only come up during the
     intro, never once the service starts. The rep does two things:
       1. Acknowledge  (one of the phrases below)
       2. Resolve      (one of the questions below, or close to it)
     ...then goes right back to where they left off in the pitch,
     within a few words.

     when = the moment in the intro the homeowner says it:
       start       right when the door opens
       intro       anytime during the intro
       neighbors   right after "I take care of the Jacksons, Johnsons..."
       bugs        right after the rep brings up bugs
       introClose  right at the end of the intro
     toughOnly: true = only harder homeowners (interest 5 or lower) say it
     ------------------------------------------------------------------- */
  smokeScreens: [
    { id: 'not-interested', line: 'I\'m not interested.',      when: ['start', 'intro'] },
    { id: 'too-busy',       line: 'I\'m too busy right now.',  when: ['start', 'intro'] },
    { id: 'card',           line: 'Do you have a card?',       when: ['start', 'intro'] },
    { id: 'lawn',           line: 'I don\'t need lawn care.',  when: ['neighbors'] },
    { id: 'no-soliciting',  line: 'No soliciting.',            when: ['start'], toughOnly: true },
    { id: 'no-bugs',        line: 'I don\'t have any bugs.',   when: ['bugs'] },
    { id: 'diy',            line: 'I do it myself.',           when: ['introClose'] },
    /* Dec 7, from the 2023 sales manual */
    { id: 'fifth-guy',      line: 'You\'re like the 5th bug guy today.', when: ['start'] },
    { id: 'spouse',         line: 'My wife takes care of that stuff.',  when: ['intro'] },
    { id: 'budget',         line: 'It\'s not really in the budget.',    when: ['intro', 'introClose'] }
  ],

  /* Step 1: acknowledge with any of these */
  smokeAcknowledge: ['for sure', 'i\'m with you', 'i\'m with ya', 'i understand', 'definitely', 'totally', '100%', 'a hundred percent', 'makes sense', 'that\'s exactly why i\'m here', 'of course', 'great',
    /* Dec 7, from the 2023 sales manual */
    'sure', 'that\'s how everyone feels', 'i know how you feel', 'no problem', 'i would expect so', 'i wouldn\'t doubt it', 'that\'s the best part', 'no worries'],

  /* Step 2: resolve with one of these questions (any phrase in "say"
     counts, so close variations work). "answer" is what the homeowner
     says back before the rep returns to the pitch. */
  smokeQuestions: [
    { ask: 'Are you the homeowner?',                      say: ['the homeowner', 'own the home', 'own this home', 'own the house'],       answer: ['Yeah, that\'s me.', 'Yep.'] },
    { ask: 'Did anyone mention I\'d be stopping by?',      say: ['mention', 'stopping by', 'stop by', 'tell you i'],                     answer: ['No, nobody said anything.', 'Uh, no.'] },
    { ask: 'What was your name?',                         say: ['your name', 'name again'],                                             answer: ['Dave.', 'It\'s Jen.', 'Mike.'] },
    { ask: 'How long have you been in the home?',          say: ['how long', 'been in the home', 'been here', 'lived here'],             answer: ['About five years.', 'Couple years now.'] },
    { ask: 'When\'s the last time you had the home treated?', say: ['last time', 'had the home treated', 'had it treated', 'been treated', 'last treated'], answer: ['Uh, it\'s been a while.', 'Never, really.'] },
    { ask: 'Do you have a company or not yet?',            say: ['have a company', 'a company', 'got a company', 'not yet'],             answer: ['Not right now.', 'No, not yet.'] },
    /* Dec 7, from the 2023 sales manual */
    { ask: 'Have your neighbors told you what we\'re doing for them?', say: ['neighbors told you', 'neighbors mention', 'what we\'re doing for'],  answer: ['No, I haven\'t heard.', 'Not really.'] },
    { ask: 'Do you know the Browns down the street?',      say: ['do you know the', 'you know the', 'down the street'],                 answer: ['Yeah, sort of.', 'I think so.'] },
    { ask: 'Have you seen our trucks around?',             say: ['seen our trucks', 'seen the trucks', 'service vehicles', 'trucks around'], answer: ['Maybe, yeah.', 'I think I saw one.'] },
    { ask: 'Have you heard about the group rate?',         say: ['heard about the group', 'group rate', 'group service', 'group discount'], answer: ['No, what is it?', 'No.'] },
    { ask: 'When did you guys move in?',                   say: ['move in', 'moved in', 'move into'],                                   answer: ['About three years ago.', 'Last spring.'] }
  ],

  /* -------------------------------------------------------------------
     4c. SWITCHOVER DOORS  (Medium and up, from the 2023 sales manual)
     The homeowner already has a pest company. At the end of the intro
     they say "line". The rep must do every step below (any order),
     then go right back into the service and compare.
     answer = what the homeowner says back once the rep nails it.
     ------------------------------------------------------------------- */
  switchover: {
    line: ['We already have a company.', 'We\'ve already got a bug guy.', 'We already use someone.'],
    steps: [
      { id: 'validate', name: 'Validate',              say: ['crazy not to', 'that\'s exactly why i\'m here', 'that\'s awesome', 'good for you', 'great company', 'i\'d expect so'] },
      { id: 'who',      name: 'Who comes out',         say: ['who comes out', 'who do you use', 'who do you have', 'who is it', 'who\'s your company', 'what company'] },
      { id: 'choice',   name: 'Better service or more value', say: ['better service', 'more value', 'service or value', 'service or the deal', 'service or price'] },
      { id: 'bench',    name: 'Benchmark (how long, hired them, last time, cost)', say: ['how long have you had', 'did you hire', 'last time they came', 'last time they were', 'a quarter', 'each quarter', 'per quarter', '140', '150'] }
    ],
    answer: ['Terminix. A few years now. Better service, I guess. They came out about a month ago, and yeah, around 150 a quarter.', 'We use Orkin. Probably more value. They were here a few weeks back, about 140 a quarter.']
  },

  /* Words that tell the app the rep has reached each moment */
  moments: {
    intro:      ['greenix', 'green x', 'homeowner', 'trucks'],
    neighbors:  ['15 other', 'fifteen other', 'other neighbors', 'about 15', 'neighbors'],
    bugs:       ['ants', 'spiders', 'mosquitoes', 'mosquitos', 'bugs'],
    introClose: ['home treated', 'had it treated', 'last time', 'group rate']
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
      { name: 'Eaves and peaks',     say: ['spider webs', 'spiderwebs', 'wasp', 'overhangs', 'peaks', 'eaves'] },
      { name: 'Granular barrier',    say: ['granular', 'barrier', 'the base', 'colonies', 'source'] },
      { name: 'Kids or pets',        say: ['kids or pets', 'kid', 'pet', 'eco friendly'] },
      { name: 'The yard',            say: ['blade of grass', 'grass', 'shrubs', 'curb', 'property line', 'yard'] },
      { name: 'Ticks and fleas',     say: ['ticks', 'fleas', 'mosquitoes', 'mosquitos'] }
    ] },
    { part: 'Frequency', points: [
      { name: 'Used a service',      say: ['used a service', 'service in the past', 'in the past'] },
      { name: 'Monthly when warm',   say: ['every month', 'monthly', 'warm months'] },
      { name: 'Quarterly when cold', say: ['quarterly', 'quarter', 'cold months'] },
      { name: 'Guarantee',           say: ['guarantee', 'call me back', 'for free', 'in between visits'] }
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
    },

    /* ---------------------------------------------------------------
       Dec 7: from the 2023 sales manual (pages 45 to 61) and Ryan's
       Dec 4 list. Format: dsObj(id, tier, what they say,
         [resolve phrases], [ace phrases])
       Acknowledge, Price, Business reason and Close use the shared
       lists at the top of this file.
       --------------------------------------------------------------- */
    dsObj('not-work',   'easy',   'What if it doesn\'t work?',
      ['guarantee', 'come back for free', 'come back free', 'between visits', 'absolutely free', 'free re service'],
      ['garage', 'back deck', 'for free', 'throw in', 'knock off', 'take off']),
    dsObj('rain',       'easy',   'What happens when it rains?',
      ['rain', 'water resistant', 'waterproof', 'still work', 'full benefits', 'don\'t have to re treat'],
      ['back deck', 'garage', 'for free', 'throw in', 'knock off', 'take off']),
    dsObj('never-heard','easy',   'I\'ve never even heard of you guys.',
      ['smaller company', 'small company', 'means more', 'take care of you', 'neighbors went with', 'website', 'ratings', 'reviews'],
      ['30 off', 'knock off', 'take off', 'for free', 'throw in']),
    dsObj('spiders',    'easy',   'I kind of like spiders. They eat the other bugs.',
      ['get rid of all', 'mosquito', 'webs', 'eaves', 'won\'t have to worry'],
      ['eaves', 'peaks', 'for free', 'throw in', 'knock off']),
    dsObj('no-contract','medium', 'I don\'t like contracts.',
      ['best part', 'obligated to you', 'come back for free', 'absolutely free', 'guarantee', 'money back'],
      ['for free', 'throw in', 'knock off', 'take off', 'garage']),
    dsObj('one-time',   'medium', 'Can you just do a one-time treatment?',
      ['not magic', 'a process', '90 days', 'ninety days', 'quarterly', 'every quarter', 'one time fix'],
      ['initial', 'knock off', 'take off', 'for free', 'throw in']),
    dsObj('spouse',     'medium', 'I need to talk to my husband first.',
      ['support you', 'on board', 'trust each other', 'talk about everything', 'happy that you\'re happy', 'take care of it'],
      ['initial', 'knock off', 'take off', 'for free', 'throw in']),
    dsObj('think',      'medium', 'I just want to think about it.',
      ['1 to 10', 'one to ten', 'scale', 'make it a 10', 'what you want', 'afford it', 'one of two reasons', 'concern'],
      ['initial', 'knock off', 'take off', 'for free', 'throw in']),
    dsObj('research',   'medium', 'I want to do some research on you guys first.',
      ['same way', 'people i trust', 'in person', 'building a name', 'website', 'ratings', 'reviews'],
      ['30 off', 'knock off', 'take off', 'for free', 'throw in']),
    dsObj('plants',     'medium', 'Will it hurt my plants? I have a garden.',
      ['plant based', 'chrysanthemum', 'won\'t treat the plants', 'perimeter', 'around the garden', 'won\'t hurt'],
      ['perimeter', 'garden', 'for free', 'throw in', 'knock off']),
    dsObj('tomorrow',   'medium', 'Can you come back tomorrow?',
      ['only here today', 'trucks are here today', 'today', 'group rate ends', 'on my route'],
      ['initial', 'knock off', 'take off', 'for free', 'throw in']),
    dsObj('literature', 'medium', 'Just leave me some literature.',
      ['stack of', '100 cards', 'make a decision', 'get back to it', 'real quick', 'show you'],
      ['knock off', 'take off', 'for free', 'throw in', 'fill a spot', 'favor']),

    /* Switchover doors only (homeowner already has a company) */
    dsObj('sw-just-came','medium','Our company just came out last week.',
      ['same for the', 'better deal', 'extra perks', 'don\'t feel like', 'pay double', 'recently treated'],
      ['69', 'first service', 'knock off', 'take off', 'initial'], { switchover: true }),
    dsObj('sw-our-guy', 'medium', 'We really like our guy though.',
      ['loved their', 'at the end of the day', 'service is what matters', 'deal is what matters', 'treat you right'],
      ['24/7', '24 7', 'customer service', 'garage', 'back deck', 'for free', 'throw in'], { switchover: true }),
    dsObj('sw-contract','medium', 'We\'re in a contract with them.',
      ['no fee', 'just call them', 'cancel', 'that easy', 'no contract', 'no cancellation'],
      ['knock off', 'take off', 'initial', 'for free', 'throw in'], { switchover: true }),

    /* Ready for Hard (not open yet) */
    dsObj('diy-real',   'hard',   'No, really, I do it myself. I\'ve got the spray in the garage.',
      ['what products', 'what are you treating', 'constant battle', 'move the ants around', 'flush them', 'professional products', 'same price', 'your time'],
      ['garage', 'for free', 'throw in', 'knock off', 'take off']),
    dsObj('no-bugs-real','hard',  'Honestly, we just don\'t have bugs.',
      ['preventive', 'insurance', 'in case', 'prevent', 'cheaper to prevent'],
      ['initial', 'knock off', 'take off', 'for free', 'throw in']),
    dsObj('budget-real','hard',   'It\'s just over our budget.',
      ['a day', 'buck a day', 'over budget', 'other bills', 'peace of mind', 'groceries', 'still work it out'],
      ['knock off', 'take off', 'initial', 'for free', 'throw in'])

  ],

  /* Homeowner names, picked at random */
  names: ['Mrs. Carter', 'Mr. Jensen', 'The Nguyens', 'Mr. Alvarez', 'Mrs. Patel', 'The Hansens', 'Mr. Brooks', 'Mrs. Kim', 'The Larsens', 'Mr. Okafor', 'Mrs. Rivera', 'Mr. Dawson']
};
