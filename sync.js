// Atlas Masterclass: sign-in (email/password or Google) and live progress sync (Firebase Auth + Firestore).
(function () {
  var A = window.__atlas, gate = document.getElementById('gate'), msg = document.getElementById('gateMsg');
  var cfg = window.ATLAS_FIREBASE;
  function note(t) { window.__atlasSyncNote = t; var n = document.getElementById('syncNote'); if (n) n.textContent = t; }
  if (!cfg || !window.firebase) { note('Preview mode: progress saves in this browser only.'); return; }

  firebase.initializeApp(cfg);
  var auth = firebase.auth(), db = firebase.firestore();
  var me = null, ref = null, timer = null, lastSent = '', unsubCoach = null, unsubMeet = null, unsubMgr = null, unsubNews = null, unsubTabs = [], unsubRev = null, unsubAw = null, removedMe = false;

  // Email + password sign-in (with create account and reset), plus Google as an option.
  var $ = function (id) { return document.getElementById(id); };
  var creating = false;
  function setMode(c) {
    creating = c; $('gName').hidden = !c;
    $('gSubmit').textContent = c ? 'Create account' : 'Sign in';
    $('gToggle').textContent = c ? 'Have an account? Sign in' : 'New here? Create an account';
    $('gPass').autocomplete = c ? 'new-password' : 'current-password';
    msg.textContent = '';
  }
  function friendly(e) {
    var c = (e && e.code) || '';
    if (c === 'auth/invalid-email') return 'That email doesn’t look right.';
    if (c === 'auth/missing-password' || c === 'auth/weak-password') return 'Use a password with at least 6 characters.';
    if (c === 'auth/email-already-in-use') return 'That email already has an account. Tap “Sign in” instead.';
    if (c === 'auth/user-not-found' || c === 'auth/wrong-password' || c === 'auth/invalid-credential' || c === 'auth/invalid-login-credentials') return 'Email or password is wrong. New here? Tap “Create an account”.';
    if (c === 'auth/too-many-requests') return 'Too many tries. Wait a minute and try again.';
    if (c === 'auth/network-request-failed') return 'No connection. Check your internet and try again.';
    return 'Sign-in didn’t work. Try again.';
  }
  $('gToggle').addEventListener('click', function () { setMode(!creating); });
  $('emailForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var email = $('gEmail').value.trim(), pass = $('gPass').value, name = $('gName').value.trim();
    if (creating && !name) { msg.textContent = 'Add your name so your coach knows who you are.'; return; }
    $('gSubmit').disabled = true; msg.textContent = '';
    var p = creating
      ? auth.createUserWithEmailAndPassword(email, pass).then(function (c) {
          pendingName = name;
          return c.user.updateProfile({ displayName: name }).then(function () { c.user.sendEmailVerification().catch(function () {}); if (ref) push(true); });
        })
      : auth.signInWithEmailAndPassword(email, pass);
    p.catch(function (e) { msg.textContent = friendly(e); }).then(function () { $('gSubmit').disabled = false; });
  });
  $('gForgot').addEventListener('click', function () {
    var email = $('gEmail').value.trim();
    if (!email) { msg.textContent = 'Type your email above, then tap “Forgot password?” again.'; return; }
    auth.sendPasswordResetEmail(email).then(function () { msg.textContent = 'Check your email for a link to reset your password.'; })
      .catch(function (e) { msg.textContent = friendly(e); });
  });
  var pendingName = '';
  $('signIn').addEventListener('click', function () {
    var p = new firebase.auth.GoogleAuthProvider();
    auth.signInWithPopup(p).catch(function (e) {
      if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) return auth.signInWithRedirect(p);
      msg.textContent = 'Google sign-in didn’t finish. Try again, or use your email above.';
    });
  });
  document.getElementById('signOut').addEventListener('click', function () { auth.signOut(); });

  function push(force) {
    if (removedMe) return;
    if (!ref) return;
    var st = A.get(), body = { name: me.displayName || pendingName || me.email || 'Rep', email: me.email || '', done: st.done, fields: st.fields, summary: A.summary(), updatedAt: Date.now() };
    var key = JSON.stringify([body.done, body.fields]);
    if (key === lastSent && !force) return;
    note('Saving…');
    ref.set(body).then(function () { lastSent = key; note('Progress saved to your account.'); writeBoard(); })
      .catch(function () { note('Couldn’t save. Check your connection; it will retry on your next tap.'); });
  }
  // Video uploads straight from the device into the owner's Google Drive (free).
  // A small Google Apps Script (see drive-upload.gs) checks the rep is signed in and opens an upload;
  // the video then goes from the device straight to Drive in pieces, and comes back as a Drive link.
  if (window.ATLAS_DRIVE_UPLOAD) {
    var CHUNK = 8 * 1024 * 1024; // must be a multiple of 256 KB
    var callScript = function (body) {
      return me.getIdToken().then(function (tok) {
        body.idToken = tok;
        return fetch(window.ATLAS_DRIVE_UPLOAD, { method: 'POST', body: JSON.stringify(body) }); // text/plain: no CORS preflight
      }).then(function (r) { return r.json(); }).then(function (j) { if (j.error) throw new Error(j.error); return j; });
    };
    var putChunk = function (url, file, start, onPart) {
      var end = Math.min(start + CHUNK, file.size);
      return new Promise(function (resolve, reject) {
        var x = new XMLHttpRequest();
        x.open('PUT', url);
        x.setRequestHeader('Content-Range', 'bytes ' + start + '-' + (end - 1) + '/' + file.size);
        x.upload.onprogress = function (e) { onPart(start + e.loaded); };
        x.onload = function () {
          if (x.status === 308) resolve({ next: end });
          else if (x.status === 200 || x.status === 201) { try { resolve({ file: JSON.parse(x.responseText) }); } catch (er) { reject(er); } }
          else reject(new Error('Drive upload ' + x.status));
        };
        x.onerror = function () { reject(new Error('network')); };
        x.send(file.slice(start, end));
      });
    };
    window.__atlasUpload = function (file, taskId, onProgress) {
      if (!me) return Promise.reject(new Error('signed out'));
      var task = (window.__atlasVideoTasks || []).filter(function (v) { return v.id === taskId; })[0];
      var ext = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'mp4';
      var who = me.displayName || pendingName || me.email || 'Rep';
      var name = who + ' - ' + (task ? task.lesson + ' - ' + task.label : taskId) + ' - ' + new Date().toLocaleDateString() + '.' + ext;
      return callScript({ action: 'start', name: name, type: file.type || 'video/mp4', size: file.size }).then(function (s) {
        var step = function (start) {
          return putChunk(s.url, file, start, function (sent) { onProgress(Math.min(99, sent / file.size * 100)); })
            .then(function (r) { return r.file ? r.file : step(r.next); });
        };
        return step(0);
      }).then(function (f) { return callScript({ action: 'finish', id: f.id }); })
        .then(function (j) { onProgress(100); return j.link; });
    };
  }
  // Lesson pass-offs: the recording goes to passoff.gs, which holds the Deepgram key and sends back the words.
  if (window.ATLAS_PASSOFF_URL) window.__atlasTranscribe = function (blob) {
    if (!me) return Promise.reject({ friendly: 'Sign in first, then try again.' });
    return Promise.all([me.getIdToken(), new Promise(function (ok, no) {
      var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.onerror = no; r.readAsDataURL(blob);
    })]).then(function (x) {
      return fetch(window.ATLAS_PASSOFF_URL, { method: 'POST', body: JSON.stringify({ idToken: x[0], type: blob.type, audio: x[1] }) }); // text/plain: no CORS preflight
    }).then(function (r) { return r.json(); }).then(function (j) { if (j.error) throw { friendly: j.error }; return j.text; });
  };
  window.__atlasChanged = function () { clearTimeout(timer); timer = setTimeout(push, 800); };

  window.__atlasCoach = function () {
    if (unsubCoach) unsubCoach();
    var rowsNow = coachRows = [];
    function rc() { var R = window.__atlasRemoved || {}; window.__atlasRenderCoach(rowsNow.filter(function (r) { return !R[r.uid]; })); }
    window.__atlasRemovedChanged = rc;
    unsubCoach = db.collection('progress').onSnapshot(function (snap) {
      rowsNow = coachRows = snap.docs.map(function (d) { return Object.assign({ uid: d.id }, d.data()); });
      rc(); syncCoaches(); syncPqPub();
    }, function () { var o = document.getElementById('coachOut'); if (o) o.innerHTML = '<p class="coach-bad">You don’t have access to the team view.</p>'; });
    // who has coach access (managers) and whether I'm an owner who can change it
    if (unsubMgr) unsubMgr();
    unsubMgr = db.collection('managers').onSnapshot(function (snap) {
      var m = {}; snap.forEach(function (d) { m[d.id] = d.data(); });
      window.__atlasManagers = m; rc(); syncCoaches();
    }, function () {});
    db.collection('ownercheck').doc('me').get().then(function () {
      var wasOwner = window.__atlasIsOwner === true;
      window.__atlasIsOwner = true;
      // mark myself as an owner so my row shows it
      db.collection('managers').doc(me.uid).set({ owner: true, name: me.displayName || me.email || '', at: Date.now() }, { merge: true }).catch(function () {});
      rc(); syncCoaches();
      // Re-draw ONCE, the first time we learn this person is an owner. (Dec 5 fix: doing it every time looped,
      // because drawing coach Home calls __atlasCoach again, which re-ran this check and re-drew forever.)
      if (!wasOwner) { try { window.dispatchEvent(new HashChangeEvent('hashchange')); } catch (e) {} }
    }).catch(function () { window.__atlasIsOwner = false; });
    // leaders' meeting tracking (outcomes, confirmation texts, reschedules)
    if (unsubMeet) unsubMeet();
    if (unsubRev) unsubRev();
    if (unsubAw) unsubAw();
    unsubAw = db.collection('awards').onSnapshot(function (snap) {
      var m = {}; snap.forEach(function (d) { m[d.id] = d.data(); });
      window.__atlasAwards = m; rc(); syncAwPub(); if (window.__atlasTabsChanged) window.__atlasTabsChanged();
    }, function () {});
    unsubRev = db.collection('reviews').onSnapshot(function (snap) {
      var m = {}; snap.forEach(function (d) { m[d.id] = d.data(); });
      window.__atlasReviews = m; rc();
    }, function () {});
    unsubMeet = db.collection('meetings').onSnapshot(function (snap) {
      var m = {}; snap.forEach(function (d) { m[d.id] = d.data(); });
      window.__atlasMeet = m; rc();
    }, function () {});
  };
  // Coach access: owners (the 3 emails in the rules) can turn it on or off for anyone.
  // Public list of who has coach access (names only, no emails) so reps can pick a roleplay partner.
  // Only owners can write it (rules), so an owner's browser keeps it in step with /managers.
  var coachRows = [];
  function syncCoaches() {
    var m = window.__atlasManagers, c = window.__atlasCoaches;
    if (!window.__atlasIsOwner || !m || !c) return;
    var book = {}, matched = {};
    coachRows.forEach(function (r) { try { var b = JSON.parse(((r.fields || {})['coach-phones']) || '{}'); Object.keys(b).forEach(function (k) { if (b[k] && !book[k]) book[k] = String(b[k]).replace(/[^\d+]/g, '').slice(0, 16); }); } catch (e) {} });
    Object.keys(m).forEach(function (id) {
      // each coach's own mobile number (from their account) goes on the public list so reps can text them to book a roleplay
      var row = coachRows.filter(function (r) { return r.uid === id; })[0], ph = String(((row || {}).fields || {}).phone || '').replace(/[^\d+]/g, '').slice(0, 16);
      var nm = m[id].name || '', cur = c.filter(function (x) { return x.uid === id; })[0];
      // else the number an owner pasted on Team (kept in the owner's private progress, matched by first name)
      var fn = (nm.trim().split(/\s+/)[0] || '').toLowerCase(); matched[fn === 'reinhardt' ? 'ryan' : fn] = 1;
      if (!ph) ph = book[fn] || (fn === 'reinhardt' ? book.ryan : '') || '';
      if (!ph && cur) ph = cur.phone || '';
      if (!cur || cur.name !== nm || !!cur.owner !== !!m[id].owner || (cur.phone || '') !== ph) db.collection('coaches').doc(id).set({ name: nm, owner: !!m[id].owner, phone: ph }).catch(function () {});
    });
    // names on the pasted list with no Coach access yet still go in reps' Book roleplay dropdown (doc id p_<first name>)
    Object.keys(book).forEach(function (k) {
      if (matched[k] || !/^[a-z][a-z.'-]{0,30}$/.test(k)) return;
      var id = 'p_' + k, nm = k.charAt(0).toUpperCase() + k.slice(1), cur = c.filter(function (x) { return x.uid === id; })[0];
      if (!cur || cur.name !== nm || cur.phone !== book[k]) db.collection('coaches').doc(id).set({ name: nm, owner: false, phone: book[k], listed: true }).catch(function () {});
    });
    c.forEach(function (x) {
      var keep = x.uid.indexOf('p_') === 0 ? book[x.uid.slice(2)] && !matched[x.uid.slice(2)] : m[x.uid];
      if (!keep) db.collection('coaches').doc(x.uid).delete().catch(function () {});
    });
  }
  // Coach-checked badges (books, prizes, recruit rewards, streak) for the leaderboard. Reps can't read other reps' /awards,
  // so a coach's device copies just the badge ids + streak to /hours/aw_<uid> (leaders write, everyone reads; no rules change).
  // Before Dec 9 these only reached the board when that rep opened the app again.
  var awPubSent = {};
  function syncAwPub() {
    var A = window.__atlasAwards, H = window.__atlasHours, R = window.__atlasRemoved || {};
    if (!A || !H || !window.__atlasAwCharms) return;
    Object.keys(A).forEach(function (uid) {
      if (R[uid] || !/^[A-Za-z0-9]{10,64}$/.test(uid)) return;
      var w = window.__atlasAwCharms(A[uid]), cur = H.filter(function (x) { return x.id === 'aw_' + uid; })[0], key = w.ids.join(',') + '|' + w.st;
      if (cur && (cur.ids || []).join(',') + '|' + (+cur.st || 0) === key) return;
      if (!cur && !w.ids.length) return;
      if (awPubSent[uid] === key) return; awPubSent[uid] = key;
      db.collection('hours').doc('aw_' + uid).set({ kind: 'aw', ids: w.ids, st: w.st, at: Date.now() }).catch(function () { delete awPubSent[uid]; });
    });
  }
  // Masterquest % + stars for the leaderboard (Dec 9, person: "do it right now"). /board is written only by each rep's own device,
  // so after the % changed to Masterquest-only, old numbers stayed until the rep reopened the app. A coach's device works out
  // every rep's % from /progress and copies it to /hours/pq_<uid> (leaders write, everyone reads; no rules change).
  var pqPubSent = {};
  // Runs on every coach device in Coach AND Student view (coach screens may never open), so the board stays current.
  var pqRows = null;
  function startPqFeed() {
    unsubTabs.push(db.collection('progress').onSnapshot(function (snap) {
      pqRows = snap.docs.map(function (d) { return Object.assign({ uid: d.id }, d.data()); }); syncPqPub();
    }, function () {}));
  }
  function syncPqPub() {
    var H = window.__atlasHours, R = window.__atlasRemoved || {}, M = window.__atlasManagers || {};
    var rows = pqRows && pqRows.length ? pqRows : coachRows;
    if (!H || !rows || !rows.length || !window.__atlasSum) return;
    rows.forEach(function (r) {
      var uid = r.uid; if (R[uid] || M[uid] || !/^[A-Za-z0-9]{10,64}$/.test(uid)) return;
      var sm = window.__atlasSum({ done: r.done || {}, fields: r.fields || {} }), pct = Math.max(0, Math.min(100, Math.round(sm.pct || 0))), stars = Math.max(0, Math.min(5, sm.stars || 0)), key = pct + '|' + stars;
      var cur = H.filter(function (x) { return x.id === 'pq_' + uid; })[0];
      if (cur && (+cur.pct || 0) + '|' + (+cur.stars || 0) === key) return;
      if (pqPubSent[uid] === key) return; pqPubSent[uid] = key;
      db.collection('hours').doc('pq_' + uid).set({ kind: 'pq', pct: pct, stars: stars, at: Date.now() }).catch(function () { delete pqPubSent[uid]; });
    });
  }
  // Recruit rewards: a coach checks off each reward a rep really earned; the rep reads their own and unlocks the charm.
  window.__atlasAwardSave = function (uid, patch) {
    return db.collection('awards').doc(uid).set(Object.assign({}, patch, { by: (me && me.email) || '', at: Date.now() }), { merge: true });
  };
  window.__atlasSetManager = function (uid, on, info) {
    var ref = db.collection('managers').doc(uid);
    return on ? ref.set({ name: (info && info.name) || '', by: (me && me.email) || '', at: Date.now() }) : ref.delete();
  };
  // Announcements: everyone signed in reads them; leaders post, pin and delete (the rules enforce it).
  window.__atlasNewsPost = function (a) {
    var doc = { title: a.title || '', body: a.body || '', img: a.img || '', pinned: !!a.pinned, by: (me && (me.displayName || me.email)) || '', byUid: me ? me.uid : '', at: Date.now() };
    if (a.kind) doc.kind = a.kind; if (a.key) doc.key = a.key; // automatic shout-outs
    return db.collection('announcements').add(doc);
  };
  window.__atlasNewsUpdate = function (id, patch) { return db.collection('announcements').doc(id).update(patch); };
  window.__atlasNewsDelete = function (id) { return db.collection('announcements').doc(id).delete(); };
  // "Watch how they did it": a leader pins one approved video as the example for a step. Kept in /announcements
  // (everyone reads it, leaders write it, so no new rules are needed) with kind 'example'; the news list skips these.
  window.__atlasExampleSet = function (task, x) {
    var ref = db.collection('announcements').doc('ex-' + String(task).replace(/[^A-Za-z0-9_-]/g, ''));
    return x ? ref.set({ kind: 'example', task: task, uid: x.uid || '', name: x.name || '', url: x.url || '', title: '', body: '', by: (me && (me.displayName || me.email)) || '', at: Date.now() }) : ref.delete();
  };
  // Swag (leaders add, everyone sees)
  window.__atlasSwagAdd = function (it) { return db.collection('swag').add({ name: it.name, how: it.how || '', img: it.img || '', cat: it.cat || 'other', at: Date.now(), by: (me && me.email) || '' }); };
  window.__atlasSwagDelete = function (id) { return db.collection('swag').doc(id).delete(); };
  // Book a meeting: leaders open times; a rep can only book an open time for themselves, or cancel their own
  window.__atlasSlotsAdd = function (arr) {
    var b = db.batch();
    arr.forEach(function (x) { b.set(db.collection('slots').doc((x.leader + '_' + x.date + '_' + x.time).replace(/[^A-Za-z0-9_-]/g, '')), { leader: x.leader, date: x.date, time: x.time, bookedBy: '', bookedName: '', bookedAt: 0, by: (me && me.email) || '' }); });
    return b.commit();
  };
  window.__atlasSlotDelete = function (id) { return db.collection('slots').doc(id).delete(); };
  // Leaders: weekly hours (open every week) and blocking a single time.
  window.__atlasHoursSave = function (leader, blocks) { return db.collection('hours').doc(leader).set({ leader: leader, blocks: blocks, by: (me && me.email) || '', at: Date.now() }); };
  window.__atlasSlotBlock = function (sl, on) {
    var ref = db.collection('slots').doc(sl.id);
    return on ? ref.set({ leader: sl.leader, date: sl.date, time: sl.time, bookedBy: '', bookedName: '', bookedAt: 0, closed: true, by: (me && me.email) || '' }) : ref.delete();
  };
  window.__atlasSlotBook = function (sl, on) {
    // sl = { id, leader, date, time }. Weekly times have no doc until someone books, so a transaction makes sure nobody double-books.
    var ref = db.collection('slots').doc(sl.id);
    if (!on) return ref.update({ bookedBy: '', bookedName: '', bookedAt: 0 });
    var v = { bookedBy: me.uid, bookedName: me.displayName || pendingName || me.email || 'Rep', bookedAt: Date.now() };
    return db.runTransaction(function (tx) {
      return tx.get(ref).then(function (d) {
        if (d.exists) { var x = d.data(); if (x.bookedBy || x.closed) throw new Error('taken'); tx.update(ref, v); }
        else tx.set(ref, Object.assign({ leader: sl.leader, date: sl.date, time: sl.time, by: '' }, v));
      });
    });
  };
  // Leaderboard: each rep publishes only their name, team, progress % and stars
  function writeBoard() {
    if (!me || window.__atlasIsCoach || window.__atlasRealCoach || removedMe) return;
    var st = A.get(), sum = A.summary();
    db.collection('board').doc(me.uid).set({ name: me.displayName || pendingName || me.email || 'Rep', leader: (st.fields || {})['goal-leader'] || '', pct: Math.max(0, Math.min(100, Math.round(sum.pct || 0))), stars: Math.max(0, Math.min(5, sum.stars || 0)), charms: (A.charms ? A.charms() : []).slice(0, 40), ok: window.__atlasOkCount ? Math.max(0, Math.min(99, window.__atlasOkCount())) : 0, streak: +((window.__atlasMyAwards || {}).st) || 0, photo: boardPhoto(st), av: window.__atlasAvWear ? window.__atlasAvWear() : null, updatedAt: Date.now() }).catch(function () {});
  }
  // Profile picture on the leaderboard: their own upload (a ~10 KB square stored right in the doc), else their Google photo.
  function boardPhoto(st) { /* own upload: a 400px JPEG, about 30 KB */ var p = (st.fields || {}).photo || ''; if (/^data:image\/jpeg;base64,/.test(p) && p.length < 120000) return p; return (me && /^https:\/\//.test(me.photoURL || '') ? me.photoURL : ''); }
  var boardT; function boardSoon() { clearTimeout(boardT); boardT = setTimeout(writeBoard, 1200); }
  window.__atlasBoardSoon = boardSoon;
  // Full-size profile photo, one doc per person, read only when someone zooms in.
  window.__atlasPhotoSave = function (img) { return db.collection('photos').doc(me.uid).set({ img: img, at: Date.now() }); };
  window.__atlasPhotoGet = function (uid) { return db.collection('photos').doc(uid).get().then(function (d) { var x = d.exists ? d.data().img : ''; return /^data:image\/jpeg;base64,/.test(x || '') ? x : ''; }); };
  // Video reviews: any leader (owner or manager) checks a video off and leaves feedback; the rep reads their own.
  window.__atlasReviewSave = function (repUid, taskId, patch) {
    return db.collection('reviews').doc(repUid + '_' + taskId).set(Object.assign({ repUid: repUid, taskId: taskId }, patch, { by: (me && me.email) || '', byName: (me && (me.displayName || '').split(' ')[0]) || '', at: Date.now() }), { merge: true });
  };
  // Remove a rep (owners only; rules enforce it). The sign-in itself can't be deleted from the site on the free plan,
  // so /removed/{uid} keeps that account off every list and stops it writing again.
  window.__atlasRemoveRep = function (uid, name) {
    var b = db.batch();
    b.set(db.collection('removed').doc(uid), { name: name || '', by: (me && me.email) || '', at: Date.now() });
    b.delete(db.collection('progress').doc(uid));
    b.delete(db.collection('board').doc(uid));
    b.delete(db.collection('awards').doc(uid));
    b.delete(db.collection('hours').doc('aw_' + uid));
    b.delete(db.collection('hours').doc('pq_' + uid));
    return b.commit().then(function () {
      var more = [db.collection('reviews').where('repUid', '==', uid).get(), db.collection('meetings').where('repUid', '==', uid).get(), db.collection('slots').where('bookedBy', '==', uid).get()];
      return Promise.all(more.map(function (q) { return q.catch(function () { return { docs: [] }; }); })).then(function (res) {
        var b2 = db.batch(), n = 0;
        res[0].docs.concat(res[1].docs).forEach(function (d) { b2.delete(d.ref); n++; });
        res[2].docs.forEach(function (d) { b2.update(d.ref, { bookedBy: '', bookedName: '', bookedAt: 0 }); n++; });
        db.collection('photos').doc(uid).delete().catch(function () {});
        return n ? b2.commit().catch(function () {}) : null;
      });
    });
  };
  window.__atlasMeetSave = function (id, patch) {
    return db.collection('meetings').doc(id).set(Object.assign({}, patch, { by: (me && me.email) || '', updatedAt: Date.now() }), { merge: true });
  };

  auth.onAuthStateChanged(function (u) {
    me = u; removedMe = false; var rn = document.getElementById('removedNote'); if (rn) rn.remove();
    document.getElementById('whoChip').hidden = !u;
    document.body.classList.remove('auth-wait'); document.body.classList.toggle('signed-out', !u);
    if (!u) { ref = null; gate.hidden = false; if (unsubNews) { unsubNews(); unsubNews = null; } unsubTabs.forEach(function (f) { f(); }); unsubTabs = []; return; }
    gate.hidden = true;
    document.getElementById('whoName').textContent = u.displayName || pendingName || u.email || '';
    window.__atlasName = String(u.displayName || pendingName || '').trim().split(/\s+/)[0] || '';
    // Leader check: the database rules decide. Only leaders are allowed to read the whole team list,
    // so leader emails never have to appear in this public code.
    window.__atlasIsCoach = false; window.__atlasRealCoach = false; window.__atlasCoachChecked = false; window.__atlasStateLoaded = false;
    // If they confirmed their email since signing in, refresh so the database sees it (leaders must be verified).
    (u.emailVerified ? Promise.resolve() : u.reload().then(function () { return auth.currentUser && auth.currentUser.emailVerified ? auth.currentUser.getIdToken(true) : null; }).catch(function () {}))
      .then(function () { return db.collection('progress').limit(1).get(); })
      .then(function () { window.__atlasCoachChecked = true; window.__atlasRealCoach = true; var sv = false; try { sv = localStorage.getItem('atlas-student') === '1'; } catch (e) {} window.__atlasIsCoach = !sv; db.collection('board').doc(u.uid).delete().catch(function () {}); startPqFeed(); A.route(); }).catch(function () { window.__atlasCoachChecked = true; A.route(); setTimeout(writeBoard, 1500); });
    window.__atlasUid = u.uid;
    window.__atlasPhotoURL = /^https:\/\//.test(u.photoURL || '') ? u.photoURL : '';
    unsubTabs.forEach(function (f) { f(); }); unsubTabs = [];
    window.__atlasSwag = null; window.__atlasSlots = null; window.__atlasBoard = null; window.__atlasHours = null;
    var live = function (q, key) {
      unsubTabs.push(q.onSnapshot(function (snap) {
        window[key] = snap.docs.map(function (d) { return Object.assign({ id: d.id, uid: d.id }, d.data()); });
        if (key === '__atlasBoard') { var R = window.__atlasRemoved || {}; window[key] = window[key].filter(function (x) { return !R[x.uid]; }); }
        if (window.__atlasTabsChanged) window.__atlasTabsChanged();
      }, function () { window[key] = []; if (window.__atlasTabsChanged) window.__atlasTabsChanged(); }));
    };
    var y = new Date(); y.setDate(y.getDate() - 1);
    live(db.collection('swag'), '__atlasSwag');
    live(db.collection('hours'), '__atlasHours');
    unsubTabs.push(db.collection('hours').onSnapshot(function () { setTimeout(syncAwPub, 0); setTimeout(syncPqPub, 0); }, function () {}));
    unsubTabs.push(db.collection('awards').doc(u.uid).onSnapshot(function (d) {
      window.__atlasMyAwards = d.exists ? d.data() : {}; if (window.__atlasAwardsChanged) window.__atlasAwardsChanged(); boardSoon();
    }, function () {}));
    unsubTabs.push(db.collection('coaches').onSnapshot(function (snap) {
      window.__atlasCoaches = snap.docs.map(function (d) { return Object.assign({ uid: d.id }, d.data()); });
      syncCoaches(); if (window.__atlasTabsChanged) window.__atlasTabsChanged();
    }, function () { window.__atlasCoaches = null; }));
    unsubTabs.push(db.collection('reviews').where('repUid', '==', u.uid).onSnapshot(function (snap) {
      var m = {}; snap.forEach(function (d) { var x = d.data(); m[x.taskId] = x; });
      window.__atlasMyReviews = m; if (window.__atlasReviewsChanged) window.__atlasReviewsChanged(); boardSoon();
    }, function () {}));
    live(db.collection('slots').where('date', '>=', y.getFullYear() + '-' + ('0' + (y.getMonth() + 1)).slice(-2) + '-' + ('0' + y.getDate()).slice(-2)), '__atlasSlots');
    live(db.collection('board'), '__atlasBoard');
    unsubTabs.push(db.collection('removed').onSnapshot(function (snap) {
      var R = {}; snap.forEach(function (d) { R[d.id] = 1; }); window.__atlasRemoved = R;
      if (R[u.uid]) { removedMe = true; note('This account was removed by a leader. Sign out and sign in with your other account.'); var g = document.getElementById('removedNote'); if (!g) { g = document.createElement('div'); g.id = 'removedNote'; g.className = 'removed-note'; g.textContent = 'This account was removed by a leader. Tap the profile icon, sign out, and sign in with the account you use for Atlas.'; document.body.prepend(g); } }
      if (window.__atlasRemovedChanged) window.__atlasRemovedChanged();
      if (window.__atlasTabsChanged) window.__atlasTabsChanged();
    }, function () { window.__atlasRemoved = {}; }));
    if (unsubNews) unsubNews();
    window.__atlasNews = null;
    unsubNews = db.collection('announcements').orderBy('at', 'desc').limit(20).onSnapshot(function (snap) {
      window.__atlasNews = snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
      if (window.__atlasNewsChanged) window.__atlasNewsChanged();
    }, function () { window.__atlasNews = []; if (window.__atlasNewsChanged) window.__atlasNewsChanged(); });
    unsubTabs.push(db.collection('announcements').where('kind', '==', 'example').onSnapshot(function (snap) {
      var m = {}; snap.forEach(function (d) { var x = d.data(); if (x.task) m[x.task] = x; });
      window.__atlasExamples = m; if (window.__atlasExamplesChanged) window.__atlasExamplesChanged();
    }, function () {}));
    ref = db.collection('progress').doc(u.uid);
    note('Loading your progress…');
    ref.get().then(function (d) {
      if (d.exists) { var v = d.data(); A.set({ done: v.done, fields: v.fields }); lastSent = JSON.stringify([v.done || {}, v.fields || {}]); note('Progress saved to your account.'); }
      else { window.__atlasStateLoaded = true; A.route(); push(); }  // first sign-in: upload whatever this browser already had
    }).catch(function () { note('Couldn’t load your progress. Check your connection.'); A.route(); });
    // live updates from another device
    ref.onSnapshot(function (d) {
      if (!d.exists || d.metadata.hasPendingWrites) return;
      var v = d.data(), key = JSON.stringify([v.done || {}, v.fields || {}]);
      if (key !== lastSent) { lastSent = key; A.set({ done: v.done, fields: v.fields }); }
    });
  });
})();
