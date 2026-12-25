/* =====================================================================
   LESSON PASS-OFFS  -  YOUR EDITABLE DATA FILE
   ---------------------------------------------------------------------
   To pass a lesson, the rep says that lesson's words from memory.
   Deepgram types out what they said and the app compares it word for word.

   How to edit a lesson's words:
   - Each line goes in quotes with a comma after it: 'like this',
   - If a line has an apostrophe use double quotes: "don't"
   - (parentheses) = shown to the rep but NOT counted, like cues or an
     opener that changes every time
   - ____ (four underscores) = a blank the rep fills in, NOT counted
   - Capital letters and punctuation do not matter
   - pitch: ['Intro'] pulls the words straight from the pitch in the app,
     so changing the pitch changes the pass-off too
   - lines: [] means there are no words yet. That lesson shows no pass-off.
   - After you edit, bump the ?v= number for passoff-data.js and the
     atlas-build date in index.html so devices pick up the change.
   ===================================================================== */

/* The web app URL from passoff.gs. Empty = pass-offs are off everywhere. */
window.ATLAS_PASSOFF_URL = '';

window.PASSOFF_DATA = {
  pass: 80,         // % of the words a rep needs to pass
  maxSeconds: 240,  // recording stops by itself after this long

  lessons: {
    /* 1 Intro */
    'training-1': { name: 'the intro', pitch: ['Intro'] },

    /* 2 Smoke screens: the six questions from the slides, in order */
    'training-3': { name: 'the six smoke screen questions, in order', lines: [
      'Are you the homeowner?',
      "Did anyone mention I'd be stopping by?",
      'What was your name?',
      'How long have you been in the home?',
      "When's the last time you had the home treated?",
      'Do you have a company or not yet?'
    ] },

    /* 3 Service */
    'training-4': { name: 'the service', pitch: ['Service'] },

    /* 4 Pricing and frequency */
    'training-5': { name: 'frequency and pricing', pitch: ['Frequency', 'Pricing'] },

    /* 5 Closing */
    'training-6': { name: 'the close', pitch: ['Close'] },

    /* 6 Garage */
    'training-7': { name: 'the garage RAC', lines: [
      '(Acknowledge, resolve and transition first. Those words change with the objection, so they are not counted.)',
      'You see those spiders and webs up in the corners and around the garage tracks and sensors?',
      "What I'll do for you is sweep down all those spiderwebs and make sure the tracks and sensors are clear.",
      "Then I'll treat the problem areas and corners with a preventative dust to help keep those spiders from coming back.",
      "I'll also treat the base of the garage and create a protective barrier around the main garage door.",
      "That way, you're not constantly dealing with spiderwebs, and we're helping prevent bugs from getting into the house through the garage.",
      "Normally, the garage would cost a little extra since it's one of our premium services.",
      "But since I'm already taking care of the ____ (neighbor's name) garage later, my trucks will have all the attachments with them, so I can throw that in for you at no additional cost.",
      'Would you mind leaving the garage open for my technician when he comes by?'
    ] },

    /* 7 Deck or patio */
    'training-8': { name: 'the deck and patio RAC', lines: [
      '(Acknowledge, resolve and transition first. Those words change with the objection, so they are not counted.)',
      "Everyone's been getting spiders along the railings or wasps under the deck.",
      "We'll treat the whole patio and granulate around it.",
      "We'll treat your deck for spiders and wasps.",
      'This will take care of all the bugs that like to hide and will help protect the patio from pest damage, keeping it looking really nice.',
      "Normally, the patio would be a little extra, since it's a premium service.",
      "I'm not doing this for everyone, so all I ask is that you just leave us a Google review afterwards.",
      'It really helps us out.',
      'Would you be able to do that for me?'
    ] },

    /* 8 Price drop: the slides only have notes ("4 spots left", "skip the inside"), not the exact words */
    'training-9': { name: 'the price drop RAC', lines: [] },

    /* 9 Contract length */
    'training-10': { name: 'the contract length RAC', lines: [
      '(Acknowledge, resolve and transition first. Those words change with the objection, so they are not counted.)',
      "We're going to do a great job today, but the bugs are going to come back eventually.",
      'Normally, we take care of people for 24 months.',
      "Since you're new to Greenix (we have the)",
      '18-month starter pack.',
      'That will take care of you from this summer to the next.',
      'Would you want to do the 18-month instead?'
    ] },

    /* 10 Monthly price drop */
    'training-11': { name: 'the monthly price drop RAC', lines: [
      '(Acknowledge, resolve and transition first. Those words change with the objection, so they are not counted.)',
      "Tell you what, just to make it a no-brainer, since my trucks are just around the corner, I'll take literally 10 dollars off of every treatment, and I'd do it for just ____ (price)",
      "I really don't want you stressing over pest control, so",
      "I'll just hook you up with literally the best deal.",
      'Sound good?'
    ] },

    /* 11 Switch over: the slides are empty */
    'training-12': { name: 'the switch over', lines: [] },

    /* 12 Upsell */
    'training-upselling': { name: 'the upsell', lines: [
      'What do you do for work?',
      'Oh, before I forget, almost everybody at some point or another upgrades to our rodent plan.',
      "Normally, if you were to include the rodents later on in the fall or winter when you start seeing them more often, it's pretty expensive.",
      'But if I could bundle it in with your current plan today, rather than charging you $199 (point to slick) to install four bait stations around the house, which are tier-one tamper-proof and safe for kids and pets, I\'ll include them for free.',
      'And rather than billing you an extra $50 every month going forward, I can cut that in half for just an extra $25.',
      'Would you want to include it with the rest of the neighbors?'
    ] },

    /* 13 Package drop, 14 Catering, 15 Contract flow: no words yet */
    'training-package-drop': { name: 'the package drop', lines: [] },
    'training-catering': { name: 'catering', lines: [] },
    'training-contract-flow': { name: 'the contract flow', lines: [] }
  }
};
