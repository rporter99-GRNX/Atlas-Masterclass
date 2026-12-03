// Atlas Masterclass: a free morning email to each leader.
// What it sends: videos waiting for a review, reps on red (no progress in 3+ days), and today's weekly trainings.
//
// One-time setup (about 5 minutes, all free):
//  1. Go to script.google.com while signed in to the Google account that owns the Firebase project. New project.
//  2. Paste this whole file in place of the starter code.
//  3. Project Settings (gear) > check "Show appsscript.json". Open appsscript.json and paste leader-digest.appsscript.json.
//  4. Fill in each leader's email below (they stay private here, never in the public site).
//  5. Pick "sendTest" in the function menu and press Run. Allow the permissions. You get one email right away.
//  6. Pick "setUp" and press Run. From then on it sends every morning at about 7 AM.
var PROJECT = 'atlas-masterclass';
var SITE = 'https://rporter99-grnx.github.io/Atlas-Masterclass/';
var LEADER_EMAILS = {
  Reinhardt: '',
  Qaiden: '',
  Simon: ''
};
var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function setUp() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('sendDigest').timeBased().everyDays(1).atHour(7).create();
}
function sendTest() { sendDigest(true); }

function sendDigest(test) {
  var progress = list_('progress'), reviews = {}, managers = {};
  list_('reviews').forEach(function (r) { reviews[r._id] = r; });
  list_('managers').forEach(function (m) { managers[m._id] = m; });
  var now = Date.now(), today = DAYS[new Date().getDay()];
  Object.keys(LEADER_EMAILS).forEach(function (leader) {
    var to = LEADER_EMAILS[leader]; if (!to) return;
    var reps = progress.filter(function (r) { var f = r.fields || {}; return f['goal-leader'] === leader && !managers[r._id]; });
    var vids = [], red = [], todays = [];
    reps.forEach(function (r) {
      var f = r.fields || {}, name = r.name || 'Rep';
      Object.keys(f).forEach(function (k) {
        if (k.indexOf('vid-') !== 0 || !f[k]) return;
        var task = k.slice(4), at = +f['vidat-' + task] || 0, rv = reviews[r._id + '_' + task];
        if (!(rv && (+rv.vidAt || 0) >= at && (rv.checked || rv.needs))) vids.push(name);
      });
      var last = +f['progress-at'] || +r.updatedAt || 0;
      if (now - last > 72 * 3600e3) red.push(name + (last ? ' (' + Math.round((now - last) / 864e5) + ' days)' : ' (no progress yet)'));
      String(f['meet-list'] || '').split(';').forEach(function (x) { var p = x.split('@'); if (p[0] === today && p[1]) todays.push(p[1] + ' · ' + name); });
    });
    if (!test && !vids.length && !red.length && !todays.length) return; // nothing to say, no email
    var html = '<div style="font-family:Arial,sans-serif;color:#2B0D13;max-width:520px">' +
      '<h2 style="color:#4E141E;margin:0 0 4px">Good morning, ' + (leader === 'Reinhardt' ? 'Ryan' : leader) + '</h2><p style="color:#8A5A66;margin:0 0 16px">Here’s what your team needs today.</p>' +
      section_('Videos to review', vids.length ? vids.length + ' waiting: ' + uniq_(vids).join(', ') : 'All caught up.') +
      section_('Reps on red', red.length ? red.join('<br>') : 'Nobody. Nice.') +
      section_('Today’s trainings', todays.length ? todays.sort().join('<br>') : 'None today.') +
      '<p style="margin-top:20px"><a href="' + SITE + '" style="background:#4E141E;color:#fff;padding:12px 18px;border-radius:6px;text-decoration:none;font-weight:bold">Open Atlas</a></p></div>';
    MailApp.sendEmail({ to: to, subject: 'Atlas: ' + vids.length + ' video' + (vids.length === 1 ? '' : 's') + ' to review, ' + red.length + ' on red', htmlBody: html, name: 'Atlas Masterclass' });
  });
}

function section_(title, body) { return '<h3 style="margin:16px 0 4px;font-size:15px">' + title + '</h3><p style="margin:0;line-height:1.5">' + body + '</p>'; }
function uniq_(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

// Read a whole Firestore collection with the script owner's own Google sign-in (no keys to manage).
function list_(col) {
  var out = [], token = '', url;
  do {
    url = 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents/' + col + '?pageSize=300' + (token ? '&pageToken=' + encodeURIComponent(token) : '');
    var res = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) throw new Error('Firestore ' + col + ': ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 200));
    var j = JSON.parse(res.getContentText());
    (j.documents || []).forEach(function (d) { var o = val_({ mapValue: { fields: d.fields || {} } }); o._id = d.name.split('/').pop(); out.push(o); });
    token = j.nextPageToken || '';
  } while (token);
  return out;
}
function val_(v) {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return +v.integerValue;
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return Date.parse(v.timestampValue);
  if ('mapValue' in v) { var o = {}, f = v.mapValue.fields || {}; Object.keys(f).forEach(function (k) { o[k] = val_(f[k]); }); return o; }
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(val_);
  return null;
}
