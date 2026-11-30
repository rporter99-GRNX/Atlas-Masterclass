// Atlas Masterclass: sign-in (email/password or Google) and live progress sync (Firebase Auth + Firestore).
(function () {
  var A = window.__atlas, gate = document.getElementById('gate'), msg = document.getElementById('gateMsg');
  var cfg = window.ATLAS_FIREBASE;
  function note(t) { window.__atlasSyncNote = t; var n = document.getElementById('syncNote'); if (n) n.textContent = t; }
  if (!cfg || !window.firebase) { note('Preview mode: progress saves in this browser only.'); return; }

  firebase.initializeApp(cfg);
  var auth = firebase.auth(), db = firebase.firestore();
  var me = null, ref = null, timer = null, lastSent = '', unsubCoach = null, unsubMeet = null, unsubMgr = null;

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
    if (!ref) return;
    var st = A.get(), body = { name: me.displayName || pendingName || me.email || 'Rep', email: me.email || '', done: st.done, fields: st.fields, summary: A.summary(), updatedAt: Date.now() };
    var key = JSON.stringify([body.done, body.fields]);
    if (key === lastSent && !force) return;
    note('Saving…');
    ref.set(body).then(function () { lastSent = key; note('Progress saved to your account.'); })
      .catch(function () { note('Couldn’t save. Check your connection; it will retry on your next tap.'); });
  }
  // Video uploads (Firebase Storage). Turned on by ATLAS_UPLOADS in firebase-config.js.
  if (window.ATLAS_UPLOADS && firebase.storage) {
    window.__atlasUpload = function (file, taskId, onProgress) {
      if (!me) return Promise.reject(new Error('signed out'));
      var ext = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'mp4';
      var ref = firebase.storage().ref('videos/' + me.uid + '/' + taskId + '-' + Date.now() + '.' + ext);
      var task = ref.put(file, { contentType: file.type || 'video/mp4' });
      return new Promise(function (resolve, reject) {
        task.on('state_changed', function (snap) { if (snap.totalBytes) onProgress(snap.bytesTransferred / snap.totalBytes * 100); }, reject,
          function () { task.snapshot.ref.getDownloadURL().then(resolve, reject); });
      });
    };
  }
  window.__atlasChanged = function () { clearTimeout(timer); timer = setTimeout(push, 800); };

  window.__atlasCoach = function () {
    if (unsubCoach) unsubCoach();
    var rowsNow = [];
    unsubCoach = db.collection('progress').onSnapshot(function (snap) {
      rowsNow = snap.docs.map(function (d) { return Object.assign({ uid: d.id }, d.data()); });
      window.__atlasRenderCoach(rowsNow);
    }, function () { var o = document.getElementById('coachOut'); if (o) o.innerHTML = '<p class="coach-bad">You don’t have access to the team view.</p>'; });
    // who has coach access (managers) and whether I'm an owner who can change it
    if (unsubMgr) unsubMgr();
    unsubMgr = db.collection('managers').onSnapshot(function (snap) {
      var m = {}; snap.forEach(function (d) { m[d.id] = d.data(); });
      window.__atlasManagers = m; window.__atlasRenderCoach(rowsNow);
    }, function () {});
    db.collection('ownercheck').doc('me').get().then(function () {
      window.__atlasIsOwner = true;
      // mark myself as an owner so my row shows it
      db.collection('managers').doc(me.uid).set({ owner: true, name: me.displayName || me.email || '', at: Date.now() }, { merge: true }).catch(function () {});
      window.__atlasRenderCoach(rowsNow);
    }).catch(function () { window.__atlasIsOwner = false; });
    // leaders' meeting tracking (outcomes, confirmation texts, reschedules)
    if (unsubMeet) unsubMeet();
    unsubMeet = db.collection('meetings').onSnapshot(function (snap) {
      var m = {}; snap.forEach(function (d) { m[d.id] = d.data(); });
      window.__atlasMeet = m; window.__atlasRenderCoach(rowsNow);
    }, function () {});
  };
  // Coach access: owners (the 3 emails in the rules) can turn it on or off for anyone.
  window.__atlasSetManager = function (uid, on, info) {
    var ref = db.collection('managers').doc(uid);
    return on ? ref.set({ name: (info && info.name) || '', by: (me && me.email) || '', at: Date.now() }) : ref.delete();
  };
  window.__atlasMeetSave = function (id, patch) {
    return db.collection('meetings').doc(id).set(Object.assign({}, patch, { by: (me && me.email) || '', updatedAt: Date.now() }), { merge: true });
  };

  auth.onAuthStateChanged(function (u) {
    me = u;
    document.getElementById('whoChip').hidden = !u;
    if (!u) { ref = null; gate.hidden = false; return; }
    gate.hidden = true;
    document.getElementById('whoName').textContent = u.displayName || pendingName || u.email || '';
    window.__atlasName = String(u.displayName || pendingName || '').trim().split(/\s+/)[0] || '';
    // Leader check: the database rules decide. Only leaders are allowed to read the whole team list,
    // so leader emails never have to appear in this public code.
    window.__atlasIsCoach = false;
    // If they confirmed their email since signing in, refresh so the database sees it (leaders must be verified).
    (u.emailVerified ? Promise.resolve() : u.reload().then(function () { return auth.currentUser && auth.currentUser.emailVerified ? auth.currentUser.getIdToken(true) : null; }).catch(function () {}))
      .then(function () { return db.collection('progress').limit(1).get(); })
      .then(function () { window.__atlasIsCoach = true; A.route(); }).catch(function () {});
    ref = db.collection('progress').doc(u.uid);
    note('Loading your progress…');
    ref.get().then(function (d) {
      if (d.exists) { var v = d.data(); A.set({ done: v.done, fields: v.fields }); lastSent = JSON.stringify([v.done || {}, v.fields || {}]); note('Progress saved to your account.'); }
      else { A.route(); push(); }  // first sign-in: upload whatever this browser already had
    }).catch(function () { note('Couldn’t load your progress. Check your connection.'); A.route(); });
    // live updates from another device
    ref.onSnapshot(function (d) {
      if (!d.exists || d.metadata.hasPendingWrites) return;
      var v = d.data(), key = JSON.stringify([v.done || {}, v.fields || {}]);
      if (key !== lastSent) { lastSent = key; A.set({ done: v.done, fields: v.fields }); }
    });
  });
})();
