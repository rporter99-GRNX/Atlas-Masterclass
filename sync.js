// Atlas Masterclass: sign-in and live progress sync (Firebase Auth + Firestore).
(function () {
  var A = window.__atlas, gate = document.getElementById('gate'), msg = document.getElementById('gateMsg');
  var cfg = window.ATLAS_FIREBASE;
  function note(t) { window.__atlasSyncNote = t; var n = document.getElementById('syncNote'); if (n) n.textContent = t; }
  if (!cfg || !window.firebase) { note('Preview mode: progress saves in this browser only.'); return; }

  firebase.initializeApp(cfg);
  var auth = firebase.auth(), db = firebase.firestore();
  var coaches = (window.ATLAS_COACHES || []).map(function (e) { return String(e).toLowerCase(); });
  var me = null, ref = null, timer = null, lastSent = '', unsubCoach = null;

  document.getElementById('signIn').addEventListener('click', function () {
    var p = new firebase.auth.GoogleAuthProvider();
    auth.signInWithPopup(p).catch(function (e) {
      if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) return auth.signInWithRedirect(p);
      msg.textContent = 'Sign-in didn’t finish. Tap the button to try again.';
    });
  });
  document.getElementById('signOut').addEventListener('click', function () { auth.signOut(); });

  function push() {
    if (!ref) return;
    var st = A.get(), body = { name: me.displayName || me.email || 'Rep', email: me.email || '', done: st.done, fields: st.fields, summary: A.summary(), updatedAt: Date.now() };
    var key = JSON.stringify([body.done, body.fields]);
    if (key === lastSent) return;
    note('Saving…');
    ref.set(body).then(function () { lastSent = key; note('Progress saved to your account.'); })
      .catch(function () { note('Couldn’t save. Check your connection; it will retry on your next tap.'); });
  }
  window.__atlasChanged = function () { clearTimeout(timer); timer = setTimeout(push, 800); };

  window.__atlasCoach = function () {
    if (unsubCoach) unsubCoach();
    unsubCoach = db.collection('progress').onSnapshot(function (snap) {
      window.__atlasRenderCoach(snap.docs.map(function (d) { return d.data(); }));
    }, function () { var o = document.getElementById('coachOut'); if (o) o.innerHTML = '<p class="coach-bad">You don’t have access to the team view.</p>'; });
  };

  auth.onAuthStateChanged(function (u) {
    me = u;
    document.getElementById('whoChip').hidden = !u;
    if (!u) { ref = null; gate.hidden = false; return; }
    gate.hidden = true;
    document.getElementById('whoName').textContent = u.displayName || u.email || '';
    window.__atlasIsCoach = coaches.indexOf(String(u.email || '').toLowerCase()) >= 0;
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
