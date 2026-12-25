/* Lesson pass-offs: record the rep, get the words back from Deepgram (through passoff.gs), score them word for word.
   The words live in passoff-data.js. index.html hands over a small store: { get, done, pitch }. */
(function (root) {
  var D = root.PASSOFF_DATA || { lessons: {} }, PASS = D.pass || 80, MAX = D.maxSeconds || 240;

  // ---- scoring (no screen stuff, so it can be tested on its own) ----
  var NUM = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  var SWAP = { gonna: 'going to', wanna: 'want to', gotta: 'got to', cannot: 'can not', ya: 'you', yeah: 'yes', yep: 'yes', ok: 'okay', cuz: 'because', mosquitos: 'mosquitoes', bucks: 'dollars', buck: 'dollars', dollar: 'dollars' };
  var IS = /^(it|that|what|when|where|who|how|there|here|he|she|everyone|everybody)'s$/;
  // "I'm" and "I am" count the same, so does "$349" and "three forty nine dollars"
  function words(text) {
    var t = String(text || '').toLowerCase().replace(/[’‘`]/g, "'")
      .replace(/\$\s?(\d[\d,]*)/g, '$1 dollars ').replace(/(\d),(?=\d{3})/g, '$1').replace(/%/g, ' percent ')
      .replace(/\bgreen(?:\s?(?:x|ix|ex|ics|ecks)|ix|ex)\b/g, 'greenix').replace(/\bspider webs?\b/g, function (m) { return m.replace(' ', ''); })
      .replace(/[^a-z0-9' ]+/g, ' ');
    var out = [];
    t.split(/\s+/).forEach(function (w) {
      w = w.replace(/^'+|'+$/g, ''); if (!w) return;
      if (w === "won't") w = 'will not'; else if (w === "can't") w = 'can not'; else if (w === "let's") w = 'let us';
      else if (IS.test(w)) w = w.replace("'s", ' is');
      else w = w.replace(/n't$/, ' not').replace(/'m$/, ' am').replace(/'re$/, ' are').replace(/'ll$/, ' will').replace(/'ve$/, ' have').replace(/'d$/, ' would').replace(/'/g, '');
      w.split(' ').forEach(function (x) { (SWAP[x] || x).split(' ').forEach(function (y) { if (y) out.push(y); }); });
    });
    return numbers(out);
  }
  // number words become digits: "one hundred" 100, "three forty nine" 349, "twenty four" 24
  function numbers(ws) {
    var out = [], cur = null, last = 0; // last = size of the piece added last: 1 ones, 10 tens, 100 hundreds
    function flush() { if (cur !== null) out.push(String(cur)); cur = null; last = 0; }
    ws.forEach(function (w, i) {
      if (w === 'hundred') { if (cur !== null && cur < 10) cur *= 100; else { flush(); cur = 100; } last = 100; return; }
      if (w === 'and' && last === 100 && NUM[ws[i + 1]] !== undefined) return;
      var n = Object.prototype.hasOwnProperty.call(NUM, w) ? NUM[w] : undefined;
      if (n === undefined) { flush(); out.push(w); return; }
      if (cur === null) cur = n;
      else if (last === 100) cur += n;
      else if (last === 10 && n > 0 && n < 10) cur += n;
      else if (last === 1 && cur > 0 && cur < 10 && n >= 10) cur = cur * 100 + n;
      else { flush(); cur = n; }
      last = n >= 20 ? 10 : n >= 10 ? 0 : 1;
    });
    flush(); return out;
  }
  function same(a, b) { return a === b || (a.length > 3 && b.length > 3 && (a + 's' === b || b + 's' === a)); }
  // a script line becomes pieces: { raw, w: [words], skip } (skip = cues and blanks, shown but not counted)
  function pieces(line) {
    var out = [];
    String(line).split(/(\([^)]*\))/).forEach(function (part) {
      if (!part.trim()) return;
      if (part[0] === '(') { out.push({ raw: part, w: [], skip: 1 }); return; }
      part.trim().split(/\s+/).forEach(function (raw) { var w = /_{3,}/.test(raw) ? [] : words(raw); out.push({ raw: raw, w: w, skip: !w.length }); });
    });
    return out;
  }
  function score(lines, heardText) {
    var ls = lines.map(pieces), A = [], B = words(heardText);
    ls.forEach(function (l) { l.forEach(function (p) { p.hit = 0; p.w.forEach(function (w) { A.push({ w: w, p: p }); }); }); });
    // longest run of script words found in order in what was heard
    var n = A.length, m = B.length, T = [], i, j;
    for (i = 0; i <= n; i++) T.push(new Array(m + 1).fill(0));
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) T[i][j] = same(A[i].w, B[j]) ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    i = j = 0;
    while (i < n && j < m) { if (same(A[i].w, B[j])) { A[i].p.hit++; i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++; }
    // small talk, names and the homeowner's answers are fine; rambling until the words turn up is not
    var fair = Math.max(n, (m - 40) / 1.5), pct = n ? Math.floor(T[0][0] / fair * 100) : 0;
    return { pct: pct, pass: n > 0 && pct >= PASS, said: T[0][0], of: n, heard: m, lines: ls };
  }

  // ---- which lessons have one ----
  function lesson(id) { return D.lessons[id] || null; }
  function on(id) { var x = lesson(id); return !!(root.ATLAS_PASSOFF_URL && x && (x.pitch || (x.lines || []).length)); }
  function linesOf(id) {
    var x = lesson(id); if (!x.pitch) return x.lines;
    return store.pitch().filter(function (p) { return x.pitch.indexOf(p.part) >= 0; }).map(function (p) { return p.t; });
  }

  root.__atlasPassoff = { on: on, words: words, score: score, pass: PASS, name: function (id) { return lesson(id).name; }, html: html, use: function (s) { store = s; } };
  if (!root.document) return;

  // ---- screen ----
  var store = null, st = { id: '', mode: '' }; // mode: '' | ask | rec | wait | res | err
  var rec = null, stream = null, chunks = [], t0 = 0, tick = 0, run = 0, study = {};
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function clock() { var s = Math.floor((Date.now() - t0) / 1000); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  var MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>', SQ = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/></svg>';
  function marked(r) {
    return r.lines.map(function (l) { return '<p>' + l.map(function (p) { return '<span class="' + (p.skip ? 'sw-b' : p.hit * 2 >= p.w.length ? 'sw-ok' : 'sw-miss') + '">' + esc(p.raw) + '</span>'; }).join(' ') + '</p>'; }).join('');
  }
  function html(id) {
    var mine = st.id === id, mode = mine ? st.mode : '', best = +store.get('po-' + id) || 0, live = mode === 'rec' || mode === 'wait' || mode === 'ask', h = '<div class="po" data-po="' + esc(id) + '">';
    if (best) h += '<p class="po-best' + (best >= PASS ? ' ok' : '') + '">' + (best >= PASS ? '✓ Passed off with ' : 'Your best so far: ') + best + '%</p>';
    // the words are hidden while recording: it has to come from memory
    if (!live && mode !== 'res') h += '<button type="button" class="linkbtn" data-po-study aria-expanded="' + !!study[id] + '">' + (study[id] ? 'Hide the words' : 'Study the words') + '</button>' +
      (study[id] ? '<div class="say-txt po-words">' + linesOf(id).map(function (l) { return '<p>' + pieces(l).map(function (p) { return p.skip ? '<span class="sw-b">' + esc(p.raw) + '</span>' : esc(p.raw); }).join(' ') + '</p>'; }).join('') + '</div>' : '');
    if (mode === 'rec') h += '<button type="button" class="say-mic on" data-po-stop>' + SQ + '<span>Recording <b class="po-clock">' + clock() + '</b> · tap when you’re done</span></button>';
    else if (mode === 'ask') h += '<p class="po-note" role="status">Tap Allow so the app can hear you…</p>';
    else if (mode === 'wait') h += '<p class="po-note" role="status">Checking your words…</p>';
    else {
      if (mode === 'res') h += '<div class="say-res" role="status"><div class="qz-score"><b>' + st.res.pct + '%</b><span>' + (st.res.pass ? 'Passed. That’s memorized.' : 'You need ' + PASS + '%. Fix the red words and go again.') + '</span></div><div class="say-txt">' + marked(st.res) + '</div><p class="hint">Green = said it. Red = missed or changed. Gray doesn’t count.</p></div>';
      if (mode === 'err') h += '<p class="coach-bad" role="alert">' + esc(st.err) + '</p>';
      h += '<button type="button" class="say-mic" data-po-go>' + MIC + '<span>' + (mode === 'res' || best ? 'Go again' : 'Start the pass-off') + '</span></button>';
    }
    return h + '</div>';
  }
  function draw() { var b = document.querySelector('.po[data-po="' + st.id + '"]'); if (b) b.outerHTML = html(st.id); }
  function set(mode, err) { st.mode = mode; st.err = err || ''; draw(); }
  function off() { clearInterval(tick); if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
  function cancel() { run++; if (rec && rec.state !== 'inactive') { try { rec.stop(); } catch (e) {} } rec = null; off(); }
  function start(id) {
    cancel(); var me = run; st = { id: id, mode: '' }; study[id] = false;
    if (!navigator.mediaDevices || !root.MediaRecorder) return set('err', 'This browser can’t record. Open the site in Safari on iPhone or Chrome on Android or a computer.');
    if (!root.__atlasTranscribe) return set('err', 'Sign in first, then try again.');
    set('ask');
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
      if (me !== run) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      stream = s; chunks = [];
      var type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].filter(function (t) { return MediaRecorder.isTypeSupported(t); })[0];
      var opt = { audioBitsPerSecond: 48000 }; if (type) opt.mimeType = type;
      var r = rec = new MediaRecorder(s, opt);
      r.ondataavailable = function (e) { if (me === run && e.data && e.data.size) chunks.push(e.data); };
      r.onstop = function () { if (me === run) check(id, me, new Blob(chunks, { type: (r.mimeType || type || 'audio/webm').split(';')[0] })); };
      r.start(); t0 = Date.now(); set('rec');
      tick = setInterval(function () { var c = document.querySelector('.po-clock'); if (c) c.textContent = clock(); if (Date.now() - t0 > MAX * 1000) stop(); }, 500);
    }).catch(function (e) {
      if (me !== run) return; off();
      set('err', e && e.name === 'NotAllowedError' ? 'Allow the microphone for this site, then try again.' : 'Couldn’t start the microphone. Try again.');
    });
  }
  function stop() { if (rec && rec.state !== 'inactive') rec.stop(); }
  function check(id, me, blob) {
    off(); set('wait');
    root.__atlasTranscribe(blob).then(function (text) {
      if (me !== run) return;
      if (!String(text || '').trim()) return set('err', 'Didn’t catch any words. Get closer to the mic and try again.');
      st.res = score(linesOf(id), text); st.mode = 'res';
      store.done(id, st.res); draw();
    }).catch(function (e) { if (me === run) set('err', (e && e.friendly) || 'Couldn’t check that one. Check your connection and try again.'); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-po-go], [data-po-stop], [data-po-study]'); if (!b) return;
    var box = b.closest('.po'), id = box.dataset.po;
    if (b.hasAttribute('data-po-go')) start(id);
    else if (b.hasAttribute('data-po-stop')) stop();
    else { study[id] = !study[id]; box.outerHTML = html(id); }
  });
  root.addEventListener('hashchange', function () { cancel(); st = { id: '', mode: '' }; });
})(typeof window !== 'undefined' ? window : globalThis);
