/* Doorstep Campaign (Dec 4 2026): spoken roleplay "battles" at doors on a campaign map.
   All words live in doorstep-data.js. index.html calls window.__atlasDoorstep(pane, store) on #doorstep. */
(function () {
  var D = function () { return window.DOORSTEP_DATA || { tiers: [], objections: [], pitch: [], slots: [], fillers: [], openers: {}, lines: {}, names: [] }; };
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var G = null, pane = null, store = null, tick = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pick(a) { return a && a.length ? a[Math.floor(Math.random() * a.length)] : ''; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function save() { return store ? store.get() : {}; }
  function tiers() { return D().tiers || []; }
  function doorId(ti, di) { return tiers()[ti].id + '-' + (di + 1); }

  // ---------- grading ----------
  function norm(t) {
    return String(t || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/'/g, '').replace(/(\d),(\d)/g, '$1$2').replace(/\$/g, ' ')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function words(t) { var n = norm(t); return n ? n.split(' ') : []; }
  function wEq(a, b) {
    if (a === b) return true;
    if (a.length >= 4 && b.length >= 4) { if (a.replace(/s$/, '') === b.replace(/s$/, '')) return true; return lev1(a, b); }
    return false;
  }
  function lev1(a, b) { // edit distance <= 1
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, e = 0;
    while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
    return e + (a.length - i) + (b.length - j) <= 1;
  }
  // earliest place a phrase shows up in ws at or after `from`; longer phrases forgive one wrong word
  function find(ws, phrase, from) {
    var p = words(phrase), n = p.length; if (!n) return null;
    var slack = n >= 3 ? 1 : 0;
    for (var i = from || 0; i + n <= ws.length; i++) {
      var miss = 0;
      for (var k = 0; k < n && miss <= slack; k++) if (!wEq(ws[i + k], p[k])) miss++;
      if (miss <= slack && wEq(ws[i], p[0])) return { s: i, e: i + n, p: phrase };
    }
    return null;
  }
  function findAny(ws, list, from) { var best = null; (list || []).forEach(function (ph) { var m = find(ws, ph, from); if (m && (!best || m.s < best.s)) best = m; }); return best; }
  function gradeSlots(text, obj, anyOrder) {
    var ws = words(text), cur = 0, out = [];
    (D().slots || []).forEach(function (sl) {
      var list = (obj.slots || {})[sl.id] || [], m = findAny(ws, list, cur);
      if (m) { out.push({ id: sl.id, name: sl.name, ok: true, said: m.p }); cur = m.e; return; }
      var early = findAny(ws, list, 0);
      if (early && anyOrder) out.push({ id: sl.id, name: sl.name, ok: true, said: early.p, late: 1 });
      else if (early) out.push({ id: sl.id, name: sl.name, ok: false, said: early.p, order: 1 });
      else out.push({ id: sl.id, name: sl.name, ok: false });
    });
    return out;
  }
  function gradePitch(text) {
    var ws = words(text), res = [];
    (D().pitch || []).forEach(function (part) {
      (part.points || []).forEach(function (pt) { var m = findAny(ws, pt.say, 0); res.push({ part: part.part, name: pt.name, ok: !!m }); });
    });
    var hit = res.filter(function (r) { return r.ok; }).length;
    return { list: res, pct: res.length ? Math.round(hit / res.length * 100) : 0 };
  }
  var LIKE_OK = { would: 1, youd: 1, id: 1, wed: 1, theyd: 1, feel: 1, feels: 1, look: 1, looks: 1, seem: 1, seems: 1, just: 1, sounds: 1, sound: 1, more: 1, things: 1, anything: 1, something: 1, dont: 1, do: 1, really: 1, you: 1, they: 1, we: 1, i: 1, people: 1 };
  function countFillers(text) {
    var ws = words(text), n = 0;
    (D().fillers || []).forEach(function (f) {
      var p = words(f); if (!p.length) return;
      for (var i = 0; i + p.length <= ws.length; i++) {
        var ok = true; for (var k = 0; k < p.length; k++) if (ws[i + k] !== p[k]) { ok = false; break; }
        if (!ok) continue;
        if (f === 'like' && i > 0 && LIKE_OK[ws[i - 1]]) continue;
        n++;
      }
    });
    return n;
  }

  // ---------- voices (Dec 4): best free voices the device has; homeowners vary, the coach has its own ----------
  var JUNK = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|kathy|ralph|fred|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
  var FEM = /female|samantha|\bava\b|allison|susan|\bzoe|victoria|karen|moira|tessa|fiona|nicky|serena|\bkate\b|martha|joelle|noelle|catherine|aria|jenny|michelle|emma|libby|sonia|natasha|ana\b|nora|kendra|joanna|salli|ivy/i;
  var MALE = /\bmale|alex\b|daniel|\btom\b|aaron|evan|nathan|oliver|arthur|gordon|rishi|\bguy\b|davis|tony|christopher|eric\b|\blee\b|james|andrew|brian|matthew|joey|justin|steffan|roger/i;
  function vScore(v) {
    var n = v.name || '', sc = 0;
    if (/^en[-_]US/i.test(v.lang)) sc += 3; else if (/^en/i.test(v.lang)) sc += 1;
    if (/premium/i.test(n)) sc += 12; else if (/enhanced/i.test(n)) sc += 8;
    if (/natural|neural|online/i.test(n)) sc += 10; if (/google/i.test(n)) sc += 5; if (/siri/i.test(n)) sc += 6;
    if (/compact/i.test(n)) sc -= 3; return sc;
  }
  function vGender(v) { var n = v.name || ''; return FEM.test(n) ? 'f' : MALE.test(n) ? 'm' : ''; }
  function voices() {
    if (!window.speechSynthesis) return [];
    var seen = {}, list = speechSynthesis.getVoices().filter(function (v) { if (!/^en/i.test(v.lang) || JUNK.test(v.name) || seen[v.name]) return false; seen[v.name] = 1; return true; });
    return list.sort(function (a, b) { return vScore(b) - vScore(a); });
  }
  if (window.speechSynthesis) { try { speechSynthesis.getVoices(); speechSynthesis.addEventListener('voiceschanged', function () { if (pane && !G && document.getElementById('dsVoices')) draw(); }); } catch (e) {} }
  function byName(n) { return voices().filter(function (v) { return v.name === n; })[0] || null; }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function homeownerVoice(name) {
    var st = save(), V = voices(); if (st.hoVoice) return { v: byName(st.hoVoice), pitch: 1, rate: 1 };
    if (!V.length) return { v: null, pitch: 1, rate: 1 };
    var g = /^mrs|^ms/i.test(name) ? 'f' : /^mr\b|^mr\./i.test(name) ? 'm' : (hash(name) % 2 ? 'f' : 'm');
    var pool = V.filter(function (v) { return vGender(v) === g; }); if (!pool.length) pool = V;
    var top = vScore(pool[0]), good = pool.filter(function (v) { return vScore(v) >= top - 3; }), h = hash(name);
    return { v: good[h % good.length], pitch: [0.92, 1, 1.06, 0.96][h % 4], rate: [0.98, 1.04, 1, 1.08][(h >> 2) % 4] };
  }
  function coachVoice() {
    var st = save(); if (st.coachVoice === 'off') return null; if (st.coachVoice) return { v: byName(st.coachVoice), pitch: 1, rate: 1.03 };
    var V = voices(), ho = G && G.voice && G.voice.v; return { v: V.filter(function (v) { return v !== ho; })[0] || V[0] || null, pitch: 1, rate: 1.03 };
  }
  function say(t, vo, then) {
    var st = save();
    if (st.mute || !window.speechSynthesis || !t || !vo) { if (then) setTimeout(then, 0); return; }
    try {
      var u = new SpeechSynthesisUtterance(String(t).replace(/\(.*?\)/g, '')); u.lang = (vo.v && vo.v.lang) || 'en-US';
      if (vo.v) u.voice = vo.v; u.pitch = vo.pitch || 1; u.rate = vo.rate || 1;
      var done = false; function fin() { if (done) return; done = true; if (then) then(); }
      u.onend = fin; u.onerror = fin; setTimeout(fin, 1500 + t.length * 95);
      speechSynthesis.speak(u);
    } catch (e) { if (then) then(); }
  }
  function speak(t, then) { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} say(t, G ? G.voice : homeownerVoice('x'), then); }
  function feedbackText() {
    var miss = [];
    (G.smokes || []).forEach(function (r) { if (r.sw) { var sm = r.steps.filter(function (x) { return !x.ok; }).map(function (x) { return x.name.replace(/ \(.*\)/, ''); }); if (sm.length) miss.push('on the switchover, you missed ' + sm.join(' and ')); return; } var m = []; if (!r.ack) m.push('the acknowledge'); if (!r.q || r.noAck) m.push('a resolve question'); if (r.back === false) m.push('getting back to the pitch'); if (m.length) miss.push('on ' + r.line.replace(/[.?!]+$/, '') + ', you missed ' + m.join(' and ')); });
    if (G.pitch && G.pitch.pct < G.t.pitchPass) miss.push('the pitch only hit ' + G.pitch.pct + ' percent of the key points');
    G.objs.forEach(function (o) { var m = o.slots.filter(function (x) { return !x.ok; }).map(function (x) { return x.name; }); if (m.length) miss.push('on ' + o.line.replace(/[.?!]+$/, '') + ', you missed ' + m.join(' and ')); });
    if (G.fillers > G.t.maxFillers / 2) miss.push('you used ' + G.fillers + ' filler words');
    if (G.pauses) miss.push('you paused too long ' + (G.pauses > 1 ? G.pauses + ' times' : 'once'));
    var head = G.phase === 'won' ? (G.stars === 3 ? 'Clean close. Three stars.' : 'Nice, you got the yes. ' + G.stars + ' stars.') : 'Door closed. ' + String(G.why || '').replace(/[“”]/g, '');
    return head + (miss.length ? ' ' + miss.slice(0, 3).join('. ').replace(/^./, function (c) { return c.toUpperCase(); }) + '.' : '');
  }
  function voicesHTML() {
    var st = save(), V = voices(), on = !st.mute;
    function opts(cur, auto, off) { return '<option value="">' + auto + '</option>' + (off ? '<option value="off"' + (cur === 'off' ? ' selected' : '') + '>Off</option>' : '') + V.map(function (v) { return '<option value="' + esc(v.name) + '"' + (cur === v.name ? ' selected' : '') + '>' + esc(v.name) + '</option>'; }).join(''); }
    var best = V[0] && vScore(V[0]) >= 9;
    return '<div class="ds-voices" id="dsVoices"><div class="ds-vrow"><b>Voices</b><button type="button" class="pick sm' + (on ? ' on' : '') + '" data-ds="mute">' + (on ? 'On' : 'Off') + '</button></div>' +
      (!window.speechSynthesis ? '<p class="hint">This browser can’t talk.</p>' : V.length ? '<label>Homeowner<select data-dsv="hoVoice">' + opts(st.hoVoice || '', 'Mix it up (best voices)') + '</select></label><button type="button" class="linkbtn" data-ds="testho">Test</button>' +
        '<label>Coach feedback<select data-dsv="coachVoice">' + opts(st.coachVoice || '', 'Auto (best voice)', 1) + '</select></label><button type="button" class="linkbtn" data-ds="testco">Test</button>' : '<p class="hint">Loading voices…</p>') +
      (best ? '' : '<p class="ds-vtip">Sounds robotic? On iPhone, open <b>Settings</b>, search <b>Voices</b>, tap <b>English</b>, and download a voice marked <b>Premium</b> or <b>Enhanced</b> (Ava, Zoe, Evan, Nathan). It’s free. Then close and reopen Atlas and pick it here.</p>') + '</div>';
  }

  // ---------- a door ----------
  function rollInterest(t) {
    if (t.slamChance && Math.random() < t.slamChance) return Math.random() < .5 ? 1 : 2;
    var lo = t.interest[0], hi = t.interest[1], r = (Math.random() + Math.random()) / 2; // middle-heavy
    return Math.max(3, Math.round(lo + r * (hi - lo)));
  }
  function objPool(ti) {
    var ids = tiers().map(function (t) { return t.id; });
    return (D().objections || []).filter(function (o) { var i = ids.indexOf(o.tier); return i >= 0 && i <= ti; });
  }
  function startDoor(ti, di) {
    var t = tiers()[ti], interest = rollInterest(t), sw = !!(t.switchover && D().switchover && Math.random() < t.switchover), all = shuffle(objPool(ti));
    // switchover doors (Dec 7, sales manual): one switchover objection comes first; other doors never get those
    var pool = all.filter(function (o) { return !o.switchover; }), swo = all.filter(function (o) { return o.switchover; });
    if (sw && swo.length) pool.unshift(swo[0]);
    var nObj = Math.max(1, (t.objections || 1) + (interest <= 4 ? 1 : 0) - (interest >= 9 ? 1 : 0));
    G = { ti: ti, di: di, t: t, name: pick(D().names) || 'Homeowner', interest: interest, start: interest, phase: 'pitch',
      voice: null, queue: pool.slice(0, nObj), spare: pool.slice(nObj), cur: null, log: [], pitch: null, objs: [], fillers: 0, pauses: 0, fails: 0, rec: null, on: false, fin: '', tmp: '', heard: 0 };
    G.sw = sw; G.voice = homeownerVoice(G.name); G.plan = planSmoke(t, interest, sw); G.smokes = []; G.pitchText = ''; G.resume = null;
    var O = D().openers || {}, line = interest <= 2 ? pick(O.slam) : interest <= 5 ? pick(O.low) : interest <= 8 ? pick(O.mid) : pick(O.high);
    ho(line);
    if (interest <= 2) { G.phase = 'slam'; draw(); speak(line); return; }
    if (G.plan.length && G.plan[0].moment === 'start') { var sm = G.plan.shift(); G.curSmoke = sm; G.phase = 'smoke'; ho(sm.line); draw(); speak(line + ' ' + sm.line); return; }
    draw(); speak(line);
  }
  // ---- smoke screens (Ryan's method): fake objections thrown at set moments in the intro ----
  var MOMENTS = ['start', 'intro', 'neighbors', 'bugs', 'introClose'];
  function planSmoke(t, interest, sw) {
    var n = t.smoke || 0, used = {}, out = [];
    if (sw) used.introClose = 1; // that moment is saved for "We already have a company."

    shuffle((D().smokeScreens || []).filter(function (x) { return !x.toughOnly || interest <= 5; })).forEach(function (x) {
      if (out.length >= n) return;
      var ms = shuffle((x.when || ['intro']).filter(function (m) { return !used[m]; })); if (!ms.length) return;
      used[ms[0]] = 1; var trig = ((D().moments || {})[ms[0]] || []).slice();
      if (ms[0] === 'intro') trig = [pick(trig)];
      out.push({ id: x.id, line: x.line, moment: ms[0], trig: trig });
    });
    if (sw) out.push({ id: 'switchover', line: pick(D().switchover.line), moment: 'introClose', trig: ((D().moments || {}).introClose || []).slice(), sw: true });
    return out.sort(function (a, b) { return MOMENTS.indexOf(a.moment) - MOMENTS.indexOf(b.moment); });
  }
  // ---- switchover (Dec 7, 2023 sales manual): validate, who comes out, better service or more value, benchmark ----
  function answerSwitch(said) {
    var ws = words(said), S = D().switchover || {}, steps = (S.steps || []).map(function (st) { var m = findAny(ws, st.say, 0); return { name: st.name, ok: !!m, said: m && m.p }; });
    var hit = steps.filter(function (x) { return x.ok; }).length, r = { sw: 1, line: G.curSmoke.line, steps: steps, back: null };
    G.smokes.push(r); G.phase = 'pitch'; G.resume = null;
    var L = D().lines || {};
    if (hit === steps.length) { G.interest = Math.min(10, G.interest + 1); var ans = pick(S.answer) || 'Okay.'; ho(ans); draw(); speak(ans); return; }
    G.fails++; G.interest -= hit >= 2 ? 1 : 2;
    if (G.interest <= 2) { lose(pick(L.walkAway), 'Didn’t handle “' + G.curSmoke.line + '” like a switchover.'); return; }
    var mid = hit >= 2 ? 'Yeah... we\'re pretty happy with them.' : 'Yeah, so we\'re good.'; ho(mid); draw(); speak(mid);
  }
  function scriptWords() { try { return words(store.script ? store.script() : ''); } catch (e) { return []; } }
  function cutPos(text) { // where in the word-for-word pitch the rep had got to
    var sw = scriptWords(), ws = words(text), best = 0; if (!sw.length) return 0;
    for (var e = ws.length; e >= 3 && e > ws.length - 25; e--) {
      var a = ws[e - 3], b = ws[e - 2], c = ws[e - 1];
      for (var i = sw.length - 3; i >= 0; i--) if (sw[i] === a && sw[i + 1] === b && sw[i + 2] === c) { best = Math.max(best, i + 3); break; }
      if (best) return best;
    }
    return best;
  }
  function backOk(text, from) { // did they pick the pitch back up near where they left off (within a few words)?
    var sw = scriptWords(), ws = words(text).slice(0, 15); if (!sw.length) return ws.length >= 3;
    for (var k = 0; k + 2 < ws.length; k++) for (var i = Math.max(0, from - 15); i + 2 < sw.length; i++) if (sw[i] === ws[k] && sw[i + 1] === ws[k + 1] && sw[i + 2] === ws[k + 2]) return true;
    return false;
  }
  function smokeHit() { // during the pitch: has the rep reached the next smoke screen's moment?
    if (!G || G.phase !== 'pitch' || !G.plan || !G.plan.length || G.cutTimer) return false;
    return planHit(words(G.fin + ' ' + G.tmp));
  }
  // first planned smoke screen (or switchover) whose moment the rep reached; ones they talked past are skipped,
  // so a missed "intro" word never cancels the switchover at the end of the intro (Dec 7)
  function planHit(ws) {
    for (var i = 0; i < G.plan.length; i++) if (findAny(ws, G.plan[i].trig, 0)) { if (i) G.plan.splice(0, i); return true; }
    return false;
  }
  function throwSmoke() {
    if (!G) return; G.cutTimer = 0; if (G.phase !== 'pitch') return;
    var said = stopRec(); if (said) { rep(said); G.fillers += countFillers(said); pitchSeg(said); }
    G.cut = cutPos(G.pitchText);
    var sm = G.plan.shift(); G.curSmoke = sm; G.phase = 'smoke'; ho(sm.line); draw(); speak(sm.line);
  }
  function pitchSeg(said) {
    G.pitchText += ' ' + said;
    if (G.resume) { G.resume.back = backOk(said, G.resume.cut); if (!G.resume.back) G.fails++; G.resume = null; }
  }
  function answerSmoke(said) {
    if (G.curSmoke && G.curSmoke.sw) { answerSwitch(said); return; }
    var ws = words(said), ack = findAny(ws, D().smokeAcknowledge, 0), qm = null, qq = null;
    (D().smokeQuestions || []).forEach(function (q) { var m = findAny(ws, q.say, ack ? ack.s : 0); if (m && (!qm || m.s < qm.s)) { qm = m; qq = q; } });
    var r = { line: G.curSmoke.line, ack: !!ack, ackSaid: ack && ack.p, q: !!(qm && ack && qm.s >= ack.s), qSaid: qq && qq.ask, back: null, cut: G.cut || 0 };
    if (qm && !ack) r.q = true, r.noAck = 1;
    G.smokes.push(r);
    var L = D().lines || {};
    if (r.ack && r.q) {
      G.interest = Math.min(10, G.interest + 1);
      var rest = ws.slice(qm.e).join(' ');
      if (rest.split(' ').length >= 5) { r.back = backOk(rest, r.cut); if (!r.back) G.fails++; G.pitchText += ' ' + rest; G.phase = 'pitch'; ho(pick(['Okay.', 'Uh huh.'])); draw(); return; }
      G.resume = r; G.phase = 'pitch'; var ans = pick(qq.answer) || 'Okay.'; ho(ans); draw(); speak(ans); return;
    }
    G.fails++; G.interest -= 2;
    if (G.interest <= 2) { lose(pick(L.walkAway), 'Didn’t acknowledge and resolve “' + G.curSmoke.line + '”.'); return; }
    G.resume = r; G.phase = 'pitch'; ho('Uh huh...'); draw(); speak('Uh huh...');
  }
  function ho(t) { G.log.push({ who: 'ho', t: t }); }
  function rep(t) { G.log.push({ who: 'rep', t: t || '(silence)' }); }
  function nextObjection(prefix) {
    G.cur = G.queue.shift(); G.phase = 'obj';
    var line = (prefix ? prefix + ' ' : '') + G.cur.line; ho(line); draw(); speak(line);
  }
  function lose(line, why) { stopRec(true); G.phase = 'lost'; G.why = why; if (line) ho(line); bumpStreak(false); draw(); speak(line, coachSays); }
  function win() {
    stopRec(true); G.phase = 'won'; var line = pick((D().lines || {}).yes) || 'Let’s do it.'; ho(line);
    var issues = G.fails + G.pauses + (G.fillers > G.t.maxFillers / 2 ? 1 : 0);
    G.stars = issues === 0 ? 3 : issues === 1 ? 2 : 1;
    var st = save(), id = doorId(G.ti, G.di); st.doors = st.doors || {};
    var prev = st.doors[id] || {}; G.first = !prev.stars;
    G.xp = G.stars * 10; st.xp = (+st.xp || 0) + G.xp;
    st.doors[id] = { stars: Math.max(G.stars, +prev.stars || 0), at: Date.now() };
    store.set(st); bumpStreak(true);
    draw(); speak(line, coachSays);
    if (store.confetti) store.confetti(G.stars === 3 ? 120 : 60);
  }
  function coachSays() { if (!G || (G.phase !== 'won' && G.phase !== 'lost')) return; var g = G; setTimeout(function () { if (G === g) say(feedbackText(), coachVoice()); }, 350); }
  function bumpStreak(won) { var st = save(); st.streak = won ? (+st.streak || 0) + 1 : 0; st.best = Math.max(+st.best || 0, st.streak); store.set(st); }

  // ---------- listening ----------
  function startRec() {
    if (!SR || !G) return;
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
    G.fin = ''; G.tmp = ''; G.on = true; G.heard = Date.now(); G.warned = 0;
    var rec = new SR(); G.rec = rec; rec.lang = 'en-US'; rec.continuous = true; rec.interimResults = true;
    rec.onresult = function (ev) {
      var tmp = ''; for (var i = ev.resultIndex; i < ev.results.length; i++) { if (ev.results[i].isFinal) G.fin += ' ' + ev.results[i][0].transcript; else tmp += ev.results[i][0].transcript; }
      G.tmp = tmp; G.heard = Date.now(); var lv = document.getElementById('dsLive'); if (lv) lv.textContent = (G.fin + ' ' + G.tmp).trim();
      if (smokeHit()) G.cutTimer = setTimeout(throwSmoke, 700);
    };
    rec.onerror = function (ev) { if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { G.on = false; G.micErr = 1; draw(); } };
    rec.onend = function () { if (G && G.on && G.rec === rec) { try { rec.start(); } catch (x) {} } };
    try { rec.start(); } catch (x) {}
    draw();
  }
  function stopRec(silent) {
    if (!G) return ''; var said = (G.fin + ' ' + G.tmp).trim(); G.on = false; if (G.cutTimer && G.phase !== 'pitch') { clearTimeout(G.cutTimer); G.cutTimer = 0; }
    try { G.rec && G.rec.stop(); } catch (e) {} G.rec = null;
    return said;
  }
  function finishTurn() {
    var said = stopRec(); rep(said);
    G.fillers += countFillers(said);
    var L = D().lines || {};
    if (G.fillers > G.t.maxFillers) { lose(pick(L.tooManyFillers) || 'Sorry, I’ve got to run.', 'Too many filler words (' + G.fillers + ', the limit is ' + G.t.maxFillers + ').'); return; }
    if (G.phase === 'smoke') { answerSmoke(said); return; }
    if (G.phase === 'pitch') {
      pitchSeg(said);
      if (G.plan && G.plan.length && planHit(words(said))) { G.cut = cutPos(G.pitchText); var sm = G.plan.shift(); G.curSmoke = sm; G.phase = 'smoke'; ho(sm.line); draw(); speak(sm.line); return; }
      G.plan = [];
      G.pitch = gradePitch(G.pitchText);
      if (G.pitch.pct >= G.t.pitchPass) { G.interest = Math.min(10, G.interest + 1); nextObjection(''); }
      else {
        G.interest -= 2;
        if (G.interest <= 2) { lose(pick(L.walkAway), 'The pitch missed too many key points (' + G.pitch.pct + '%, needed ' + G.t.pitchPass + '%).'); return; }
        nextObjection(pick(L.weakPitch));
      }
      return;
    }
    if (G.phase === 'obj') {
      var g = gradeSlots(said, G.cur, G.t.anyOrder), ok = g.every(function (s) { return s.ok; });
      G.objs.push({ line: G.cur.line, said: said, slots: g, ok: ok });
      if (ok) { G.interest = Math.min(10, G.interest + 1); if (G.queue.length) nextObjection(''); else win(); return; }
      G.fails++; G.interest -= 3;
      if (G.interest <= 2) { lose(pick(L.walkAway), 'Missed slots on “' + G.cur.line + '”.'); return; }
      // still interested: a tougher objection (one from a harder tier first), else the same one again
      var tough = G.spare.sort(function (a, b) { return tierIdx(b.tier) - tierIdx(a.tier); }).shift() || G.cur;
      G.queue.unshift(tough); nextObjection(pick(L.failedOnce));
    }
  }
  function tierIdx(id) { var T = tiers(); for (var i = 0; i < T.length; i++) if (T[i].id === id) return i; return 0; }
  function onTick() {
    if (!G || !G.on) return;
    var lim = (G.t.pauseSeconds || 6) * 1000, quiet = Date.now() - G.heard, left = Math.max(0, lim - quiet);
    var bar = document.getElementById('dsPause');
    if (bar) { bar.style.setProperty('--w', (left / lim * 100) + '%'); bar.classList.toggle('show', quiet > 1500); bar.querySelector('b').textContent = Math.ceil(left / 1000) + 's'; }
    if (left > 0) return;
    G.pauses++; G.interest -= 2;
    var L = D().lines || {};
    if (G.interest <= 2) { var said = stopRec(); rep(said); lose(pick(L.walkAway), 'Went silent too long (more than ' + G.t.pauseSeconds + ' seconds).'); return; }
    G.heard = Date.now(); var line = pick(L.pause) || 'Uh huh...'; ho(line);
    draw(); // shown, not spoken: the mic is still on
  }

  // ---------- drawing ----------
  var DOOR_IC = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="16" y="8" width="32" height="50" rx="3" fill="#2F6B4F" stroke="#1F4A36" stroke-width="2.5"/><rect x="22" y="14" width="20" height="16" rx="2" fill="#3E8A66"/><rect x="22" y="34" width="20" height="18" rx="2" fill="#3E8A66"/><circle cx="41" cy="34" r="2.6" fill="#F5C542"/><rect x="10" y="56" width="44" height="5" rx="2" fill="#8E2A3A"/></svg>';
  window.__atlasDoorIcon = DOOR_IC;
  function starStr(n) { var s = ''; for (var i = 0; i < 3; i++) s += '<i class="' + (i < n ? 'on' : '') + '">★</i>'; return s; }
  function isOpen(ti, di) {
    var T = tiers(); if (!T[ti] || !T[ti].ready) return false; if ((ti === 0 && di === 0) || window.__atlasIsOwner) return true;
    var st = save().doors || {}, pti = di > 0 ? ti : ti - 1, pdi = di > 0 ? di - 1 : T[ti - 1].doors - 1;
    return !!(st[doorId(pti, pdi)] || {}).stars;
  }
  var showV = false;
  function mapHTML() {
    var st = save(), T = tiers(), doors = st.doors || {}, h = '', stars = 0, total = 0, cur = null;
    T.forEach(function (t, ti) { for (var di = 0; di < t.doors; di++) { if (t.ready) total += 3; stars += +(doors[doorId(ti, di)] || {}).stars || 0; if (!cur && isOpen(ti, di) && !(doors[doorId(ti, di)] || {}).stars) cur = [ti, di]; } });
    h += '<div class="ds-hud"><span title="Doorstep XP"><b>' + (+st.xp || 0) + '</b> XP</span><span title="Doors won in a row">🔥 <b>' + (+st.streak || 0) + '</b> streak</span><span><b>' + stars + '</b>/' + total + ' ★</span>' +
      '<button type="button" class="ds-mute" data-ds="vpanel" aria-label="Voices">' + (st.mute ? '🔇 Voices' : '🔊 Voices') + '</button></div>' + (showV ? voicesHTML() : '');
    if (!SR) h += '<p class="coach-bad">This browser can’t listen. Open Atlas in Safari on iPhone or Chrome on Android or a computer.</p>';
    T.forEach(function (t, ti) {
      if (!t.ready) { h += '<section class="ds-tier ds-soon"><div class="ds-tier-h"><span class="ds-tname">' + esc(t.name) + '</span><small>' + t.doors + ' doors · Coming soon</small></div></section>'; return; }
      h += '<section class="ds-tier' + (t.ready ? '' : ' ds-soon') + '"><div class="ds-tier-h"><span class="ds-tname">' + esc(t.name) + '</span>' +
        (t.ready ? '<small>' + t.objections + ' objection' + (t.objections > 1 ? 's' : '') + ' · ' + t.pauseSeconds + 's pause · ' + t.maxFillers + ' fillers max' + (t.switchover ? ' · switchovers' : '') + '</small>' : '<small>Coming soon</small>') + '</div><div class="ds-path">';
      for (var di = 0; di < t.doors; di++) {
        var d = doors[doorId(ti, di)] || {}, open = isOpen(ti, di), now = cur && cur[0] === ti && cur[1] === di, x = [0, 1, 0, -1][di % 4];
        h += '<button type="button" class="ds-node' + (d.stars ? ' done' : '') + (open ? '' : ' locked') + (now ? ' now' : '') + '" style="--x:' + x + '"' + (open ? ' data-dsgo="' + ti + ',' + di + '"' : ' disabled') + ' aria-label="' + esc(t.name + ' door ' + (di + 1)) + '">' +
          (now ? '<span class="ds-start">START</span>' : '') + '<span class="ds-disc">' + DOOR_IC + '</span><span class="ds-stars">' + starStr(+d.stars || 0) + '</span></button>';
      }
      h += '</div></section>';
    });
    return h;
  }
  function meterHTML() {
    var n = Math.max(0, Math.min(10, G.interest)), c = n >= 7 ? '#2E8B4F' : n >= 4 ? '#E0A82E' : '#B23A48';
    return '<div class="ds-meter" aria-label="Interest ' + n + ' of 10"><span>Interest</span><i style="--w:' + n * 10 + '%;--c:' + c + '"></i><b>' + n + '/10</b></div>';
  }
  function battleHTML() {
    var t = G.t, h = '<div class="ds-top"><button type="button" class="linkbtn" data-ds="map">← Map</button><span>' + esc(t.name) + ' · Door ' + (G.di + 1) + '</span></div>' +
      '<div class="ds-ho"><div class="ds-house">' + DOOR_IC + '</div><div><b>' + esc(G.name) + '</b>' + meterHTML() + '</div></div>' +
      '<div class="ds-stats"><span>Fillers <b>' + G.fillers + '/' + t.maxFillers + '</b></span><span>Pauses <b>' + G.pauses + '</b></span><span>Objections <b>' + G.objs.filter(function (o) { return o.ok; }).length + '</b></span></div>' +
      '<div class="ds-log">' + G.log.map(function (l) { return '<p class="ds-' + l.who + '">' + esc(l.t) + '</p>'; }).join('') + '</div>';
    if (G.phase === 'slam') return h + '<div class="ds-end"><h3>Door slammed</h3><p>That was a 1 or 2. Nobody closes those, and it doesn’t count against you. Knock again.</p><button class="btn" data-ds="again">Knock again</button></div>';
    if (G.phase === 'won' || G.phase === 'lost') return h + resultHTML();
    var ask = G.phase === 'smoke' && G.curSmoke && G.curSmoke.sw ? 'Switchover! Validate, ask who comes out, ask better service or more value, then benchmark: how long, did they hire them, last time they came, about how much a quarter.' : G.phase === 'smoke' ? 'Smoke screen! Acknowledge, ask a resolve question, then go right back to the pitch.' : G.phase === 'pitch' ? (G.resume ? 'Pick the pitch back up right where you left off.' : G.pitchText ? 'Keep going with the pitch.' : 'Your turn: give the pitch, out loud.') : 'Answer it: Acknowledge, Resolve, Ace, Price, Business reason, Close.';
    h += '<p class="hint ds-ask">' + ask + '</p>';
    if (G.micErr) h += '<p class="coach-bad">Allow the microphone for this site, then tap the mic again.</p>';
    if (G.on) h += '<p class="ds-live" id="dsLive">' + esc((G.fin + ' ' + G.tmp).trim() || '…') + '</p><div class="ds-pause" id="dsPause"><i></i><span>Silence <b></b></span></div>';
    h += '<button type="button" class="say-mic ds-mic' + (G.on ? ' on' : '') + '" data-ds="' + (G.on ? 'done' : 'talk') + '"' + (SR ? '' : ' disabled') + '><svg viewBox="0 0 24 24" aria-hidden="true">' +
      (G.on ? '<rect x="7" y="7" width="10" height="10" rx="2"/>' : '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>') +
      '</svg><span>' + (G.on ? 'Listening… tap when you’re done' : 'Tap and talk') + '</span></button>';
    return h;
  }
  function resultHTML() {
    var won = G.phase === 'won', h = '<div class="ds-end ' + (won ? 'won' : 'lost') + '"><h3>' + (won ? 'Sold!' : 'Door closed') + '</h3>';
    if (won) h += '<div class="ds-bigstars">' + starStr(G.stars) + '</div><p class="ds-earn">+' + G.xp + ' XP' + (G.first ? ' · +' + (G.t.coins || 1) + ' coin' + ((G.t.coins || 1) > 1 ? 's' : '') : '') + '</p>';
    else h += '<p>' + esc(G.why || '') + '</p>';
    h += '<div class="ds-res">';
    (G.smokes || []).forEach(function (r) {
      if (r.sw) { h += '<h4>Switchover: “' + esc(r.line) + '”</h4><ul class="ds-chk">' + r.steps.map(function (x) { return '<li class="' + (x.ok ? 'ok' : 'no') + '">' + esc(x.name) + (x.said ? ' <small>“' + esc(x.said) + '”</small>' : '') + '</li>'; }).join('') + '</ul>'; return; }
      h += '<h4>Smoke screen: “' + esc(r.line) + '”</h4><ul class="ds-chk"><li class="' + (r.ack ? 'ok' : 'no') + '">Acknowledge' + (r.ackSaid ? ' <small>“' + esc(r.ackSaid) + '”</small>' : '') + '</li>' +
        '<li class="' + (r.q && !r.noAck ? 'ok' : 'no') + '">Resolve question' + (r.qSaid ? ' <small>' + esc(r.qSaid) + '</small>' : '') + '</li>' +
        (r.back == null ? '' : '<li class="' + (r.back ? 'ok' : 'no') + '">Back to the pitch where you left off</li>') + '</ul>';
    });
    if (G.pitch) h += '<h4>Pitch · ' + G.pitch.pct + '% of key points</h4><ul class="ds-chk">' + G.pitch.list.map(function (r) { return '<li class="' + (r.ok ? 'ok' : 'no') + '">' + esc(r.part + ': ' + r.name) + '</li>'; }).join('') + '</ul>';
    G.objs.forEach(function (o) {
      h += '<h4>“' + esc(o.line) + '”</h4><ul class="ds-chk">' + o.slots.map(function (s) { return '<li class="' + (s.ok ? 'ok' : 'no') + '">' + esc(s.name) + (s.said ? ' <small>“' + esc(s.said) + '”' + (s.order ? ' · out of order' : '') + '</small>' : '') + '</li>'; }).join('') + '</ul>';
    });
    h += '<button type="button" class="linkbtn" data-ds="replayfb">🔊 Hear the coach’s feedback</button>';
    h += '<p class="hint">Fillers: ' + G.fillers + ' of ' + G.t.maxFillers + ' allowed · Long pauses: ' + G.pauses + '</p></div>';
    var T = tiers(), nti = G.di + 1 < G.t.doors ? G.ti : G.ti + 1, ndi = G.di + 1 < G.t.doors ? G.di + 1 : 0;
    h += '<div class="ds-btns">' + (won && T[nti] && T[nti].ready ? '<button class="btn" data-dsgo="' + nti + ',' + ndi + '">Next door →</button>' : '') +
      '<button class="btn ' + (won ? 'ghost' : '') + '" data-ds="again">' + (won ? 'Replay' : 'Try again') + '</button><button class="linkbtn" data-ds="map">Back to map</button></div></div>';
    return h;
  }
  function draw() {
    if (!pane) return; var o = pane.querySelector('#dsOut'); if (!o) return;
    o.innerHTML = G ? battleHTML() : mapHTML();
    var lg = o.querySelector('.ds-log'); if (lg) lg.scrollTop = lg.scrollHeight;
  }

  // ---------- events ----------
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !document.getElementById('dsOut')) return;
    var go = e.target.closest('[data-dsgo]'), b = e.target.closest('[data-ds]');
    if (go) { var p = go.getAttribute('data-dsgo').split(','); stopRec(); startDoor(+p[0], +p[1]); window.scrollTo(0, 0); return; }
    if (!b) return; var a = b.getAttribute('data-ds');
    if (a === 'mute') { var st = save(); st.mute = !st.mute; store.set(st); if (st.mute && window.speechSynthesis) speechSynthesis.cancel(); draw(); }
    else if (a === 'vpanel') { showV = !showV; draw(); }
    else if (a === 'testho') { try { speechSynthesis.cancel(); } catch (x) {} var nm = pick(D().names) || 'Mrs. Carter'; say('Hi, can I help you? I\'m ' + nm.replace(/^The /, '') + '.', homeownerVoice(nm)); }
    else if (a === 'testco') { try { speechSynthesis.cancel(); } catch (x) {} say('Nice work. You hit every slot. Next time, slow down on the price.', coachVoice()); }
    else if (a === 'replayfb') { try { speechSynthesis.cancel(); } catch (x) {} say(feedbackText(), coachVoice()); }
    else if (a === 'map') { stopRec(); try { speechSynthesis.cancel(); } catch (x) {} G = null; draw(); }
    else if (a === 'again') { var ti = G.ti, di = G.di; startDoor(ti, di); }
    else if (a === 'talk') { G.micErr = 0; startRec(); }
    else if (a === 'done') finishTurn();
  });

  document.addEventListener('change', function (e) {
    var sel = e.target.closest && e.target.closest('[data-dsv]'); if (!sel) return;
    var st = save(); st[sel.getAttribute('data-dsv')] = sel.value; store.set(st);
  });
  window.__atlasDoorstep = function (p, s) {
    pane = p; store = s; if (G && G.on) stopRec(); G = null;
    if (!tick) tick = setInterval(onTick, 200);
    pane.innerHTML = '<div class="view ds-view"><div class="lhead"><span class="eyebrow">Doorstep Campaign</span><h1>Win the door</h1><p>Pitch out loud, handle the objection, get the yes. Beat a door to unlock the next one.</p></div><div id="dsOut"></div></div>';
    draw();
  };
  window.__atlasDoorstepLeave = function () { if (G) { stopRec(); try { speechSynthesis.cancel(); } catch (x) {} } G = null; };
  window.__atlasDoorstepCoins = function (st) {
    var n = 0, T = tiers(), d = (st && st.doors) || {};
    T.forEach(function (t, ti) { for (var di = 0; di < t.doors; di++) if ((d[doorId(ti, di)] || {}).stars) n += t.coins || 1; });
    return n;
  };
  window.__doorstepTest = { gradeSlots: gradeSlots, gradePitch: gradePitch, countFillers: countFillers };

  // styles
  var css = document.createElement('style');
  css.textContent = [
    '.ds-hud{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:4px 0 14px}',
    '.ds-hud>span{background:#fff;border:1px solid #E8DADD;border-radius:999px;padding:5px 11px;font-size:.85rem;color:#6B4E55}.ds-hud b{color:#4E141E}',
    '.ds-mute{margin-left:auto;background:#fff;border:1px solid #E8DADD;border-radius:999px;padding:5px 11px;font:inherit;font-size:.8rem;color:#6B4E55;cursor:pointer}',
    '.ds-voices{background:#fff;border:1px solid #EBDDE0;border-radius:16px;padding:12px;margin:-4px 0 14px;display:grid;gap:8px}.ds-vrow{display:flex;justify-content:space-between;align-items:center}.ds-voices label{display:grid;gap:4px;font-size:.82rem;color:#6B4E55}.ds-voices select{font:inherit;padding:8px;border-radius:10px;border:1px solid #E2D6D9;background:#FBF6F4;color:#3A1D23}.ds-voices .linkbtn{justify-self:start;margin-top:-4px}.ds-vtip{font-size:.8rem;color:#6B4E55;background:#FBF3EF;border-radius:10px;padding:8px 10px;margin:0}',
    '.ds-tier{background:linear-gradient(#FBF3EF,#fff);border:1px solid #EBDDE0;border-radius:18px;padding:12px 12px 18px;margin-bottom:14px}',
    '.ds-tier-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.ds-tname{font-family:inherit;font-weight:900;font-size:1.05rem;color:#4E141E;letter-spacing:.02em}.ds-tier-h small{color:#8A6F76}',
    '.ds-soon{filter:grayscale(1);opacity:.55}',
    '.ds-path{display:grid;justify-items:center;gap:10px;margin-top:26px}',
    '.ds-node{position:relative;transform:translateX(calc(var(--x) * 56px));background:none;border:0;padding:0;cursor:pointer;display:grid;justify-items:center;gap:2px}',
    '.ds-disc{width:66px;height:66px;border-radius:50%;display:grid;place-items:center;background:#F6E6D9;border:3px solid #4E141E;box-shadow:0 5px 0 #2B0D13}',
    '.ds-disc svg{width:72%;height:72%}.ds-node:active .ds-disc{transform:translateY(3px);box-shadow:0 2px 0 #2B0D13}',
    '.ds-node.done .ds-disc{background:#FFE9A8;border-color:#C9961E;box-shadow:0 5px 0 #8A6512}',
    '.ds-node.locked{cursor:default}.ds-node.locked .ds-disc{filter:grayscale(1);opacity:.5}',
    '.ds-node.now .ds-disc{animation:dsPulse 1.6s ease-in-out infinite}@keyframes dsPulse{50%{box-shadow:0 5px 0 #2B0D13,0 0 0 8px rgba(245,197,66,.35)}}',
    '.ds-start{position:absolute;bottom:calc(100% + 2px);background:#fff;color:#2E8B4F;font-weight:900;font-size:.7rem;letter-spacing:.08em;padding:3px 9px;border-radius:9px;border:2px solid #E2D6D9;white-space:nowrap}',
    '.ds-stars i{font-style:normal;color:#D9CBCF;font-size:.85rem}.ds-stars i.on,.ds-bigstars i.on{color:#E0A82E}',
    '.ds-top{display:flex;justify-content:space-between;align-items:center;color:#8A6F76;font-size:.85rem;margin-bottom:8px}',
    '.ds-ho{display:flex;gap:12px;align-items:center;background:#4E141E;color:#fff;border-radius:16px;padding:12px}',
    '.ds-house{width:56px;height:56px;flex:none;border-radius:50%;background:#F6E6D9;display:grid;place-items:center}.ds-house svg{width:70%}',
    '.ds-ho>div:last-child{flex:1}.ds-meter{display:flex;align-items:center;gap:8px;font-size:.78rem;margin-top:4px}',
    '.ds-meter i{flex:1;height:9px;border-radius:9px;background:rgba(255,255,255,.2);position:relative;overflow:hidden}',
    '.ds-meter i:after{content:"";position:absolute;inset:0;width:var(--w);background:var(--c);border-radius:9px;transition:width .4s}',
    '.ds-stats{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.ds-stats span{font-size:.8rem;background:#fff;border:1px solid #EBDDE0;border-radius:999px;padding:4px 10px;color:#6B4E55}',
    '.ds-log{max-height:42vh;overflow:auto;display:grid;gap:8px;padding:4px 0}',
    '.ds-log p{margin:0;padding:9px 12px;border-radius:14px;max-width:85%;line-height:1.35}',
    '.ds-ho{}.ds-log .ds-ho{background:#F6E6D9;color:#3A1D23;justify-self:start;border-bottom-left-radius:4px}',
    '.ds-log .ds-rep{background:#4E141E;color:#fff;justify-self:end;border-bottom-right-radius:4px;font-size:.9rem}',
    '.ds-ask{margin:10px 0 6px}.ds-live{background:#fff;border:1px dashed #D9C3C8;border-radius:12px;padding:10px;min-height:2.6em;color:#3A1D23}',
    '.ds-pause{display:flex;align-items:center;gap:8px;font-size:.8rem;color:#B23A48;opacity:0;transition:opacity .2s;margin:6px 0}.ds-pause.show{opacity:1}',
    '.ds-pause i{flex:1;height:6px;border-radius:6px;background:#F3DDE1;position:relative;overflow:hidden}.ds-pause i:after{content:"";position:absolute;inset:0;width:var(--w,100%);background:#B23A48}',
    '.ds-mic{margin-top:8px}',
    '.ds-end{background:#fff;border:1px solid #EBDDE0;border-radius:18px;padding:16px;margin-top:12px}.ds-end h3{margin:0 0 4px;color:#4E141E}',
    '.ds-end.won h3{color:#2E8B4F}.ds-bigstars i{font-style:normal;font-size:2rem;color:#D9CBCF}.ds-earn{font-weight:800;color:#C9961E;margin:4px 0}',
    '.ds-res h4{margin:14px 0 6px;font-size:.9rem;color:#4E141E}.ds-chk{list-style:none;padding:0;margin:0;display:grid;gap:4px}',
    '.ds-chk li{font-size:.86rem;padding-left:22px;position:relative}.ds-chk li:before{position:absolute;left:0;font-weight:900}',
    '.ds-chk li.ok:before{content:"✓";color:#2E8B4F}.ds-chk li.no:before{content:"✕";color:#B23A48}.ds-chk small{color:#8A6F76}',
    '.ds-btns{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:14px}',
    '.gm.gm-soon{filter:grayscale(1);opacity:.6;cursor:default}.gm-door .gm-ic{background:#F6E6D9}.gm-door .gm-ic>svg{width:74%;height:74%}'
  ].join('');
  document.head.appendChild(css);
})();
