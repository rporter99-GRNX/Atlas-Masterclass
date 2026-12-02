// Atlas Masterclass: a calendar feed of booked meetings that Apple Calendar can subscribe to (free).
// Setup (one time): new Google Apps Script project > paste this file > Project Settings > tick
// "Show appsscript.json" > paste the manifest from calendar-feed.appsscript.json > Deploy > New deployment >
// Web app (Execute as: Me, Who has access: Anyone). The feed reads Firestore as you (the Firebase owner),
// so no keys or passwords are stored here. Only people with the full link (including the key) can read it.

var PROJECT = 'atlas-masterclass';
var TZ = 'America/Denver';
var KEY = 'CHANGE_ME'; // any random word; the subscribe link must include ?key=<this>
var TRAIN_WITH = 'manager'; // must match the site: 'manager' = each rep's own manager, or one leader's name

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.key !== KEY) return ContentService.createTextOutput('Not allowed.');
  var who = p.who || ''; // Reinhardt, Simon, Qaiden, or empty for everyone
  var ics = feed(who);
  return ContentService.createTextOutput(ics).setMimeType(ContentService.MimeType.ICAL);
}

function slots(fromDate) {
  var url = 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents:runQuery';
  var body = { structuredQuery: { from: [{ collectionId: 'slots' }], where: { fieldFilter: { field: { fieldPath: 'date' }, op: 'GREATER_THAN_OR_EQUAL', value: { stringValue: fromDate } } } } };
  var r = UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json', payload: JSON.stringify(body),
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  var rows = JSON.parse(r.getContentText()) || [];
  if (!Array.isArray(rows)) throw new Error(r.getContentText());
  return rows.filter(function (x) { return x.document; }).map(function (x) {
    var f = x.document.fields || {}, o = { id: x.document.name.split('/').pop() };
    Object.keys(f).forEach(function (k) { var v = f[k]; o[k] = v.stringValue !== undefined ? v.stringValue : v.booleanValue !== undefined ? v.booleanValue : v.integerValue !== undefined ? +v.integerValue : v.doubleValue; });
    return o;
  });
}

function val(v) {
  if (!v) return '';
  return v.stringValue !== undefined ? v.stringValue : v.booleanValue !== undefined ? v.booleanValue : v.integerValue !== undefined ? +v.integerValue : v.doubleValue !== undefined ? v.doubleValue : '';
}
// every rep's progress doc (name + fields), read as the Firebase owner
function reps() {
  var out = [], token = '';
  do {
    var url = 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents/progress?pageSize=300' + (token ? '&pageToken=' + encodeURIComponent(token) : '');
    var r = JSON.parse(UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true }).getContentText());
    if (r.error) throw new Error(JSON.stringify(r.error));
    (r.documents || []).forEach(function (d) {
      var F = d.fields || {}, ff = (F.fields && F.fields.mapValue && F.fields.mapValue.fields) || {}, f = {};
      Object.keys(ff).forEach(function (k) { f[k] = val(ff[k]); });
      out.push({ uid: d.name.split('/').pop(), name: val(F.name) || 'Rep', f: f });
    });
    token = r.nextPageToken || '';
  } while (token);
  return out;
}
function meetingsOf(f) {
  var out = [];
  String(f['meet-list'] || '').split(';').forEach(function (x) { var p = x.split('@'); if (p[0] && p[1]) out.push({ day: p[0], time: p[1] }); });
  if (!out.length && f['meet-day'] && f['meet-time'] && !f['meet-list-set']) out.push({ day: f['meet-day'], time: f['meet-time'] });
  return out;
}
// weekly trainings from 30 days ago to 60 days ahead, with moved weeks applied
function trainings(who) {
  var list = [], base = Date.now();
  reps().forEach(function (r) {
    var lead = TRAIN_WITH === 'manager' ? (r.f['goal-leader'] || '') : TRAIN_WITH;
    if (!lead || (who && lead !== who)) return;
    var mv = {}; String(r.f['tr-move'] || '').split(';').forEach(function (x) { var p = x.split('>'); if (p[0] && p[1]) mv[p[0]] = p[1]; });
    var weekly = meetingsOf(r.f); if (!weekly.length) return;
    for (var n = -30; n <= 60; n++) {
      var d = new Date(base + n * 864e5), k = Utilities.formatDate(d, TZ, 'yyyy-MM-dd'), dn = Utilities.formatDate(d, TZ, 'EEE');
      weekly.forEach(function (m) {
        if (m.day !== dn) return;
        var key = k + '@' + m.time, q = (mv[key] || key).split('@');
        list.push({ id: 'tr_' + r.uid + '_' + key.replace(/[^0-9A-Za-z]/g, ''), date: q[0], time: q[1], leader: lead, name: r.name, moved: !!mv[key] });
      });
    }
  });
  return list;
}

function start(date, time) { // "2026-12-03", "9:30 AM" in Utah time
  var t = String(time).replace(/^(\d+)\s*(AM|PM)$/i, '$1:00 $2');
  return Utilities.parseDate(date + ' ' + t, TZ, 'yyyy-MM-dd h:mm a');
}
function stamp(d) { return Utilities.formatDate(d, 'UTC', "yyyyMMdd'T'HHmmss'Z'"); }
function clean(s) { return String(s || '').replace(/[\\;,]/g, function (c) { return '\\' + c; }).replace(/\n/g, '\\n'); }

function feed(who) {
  var from = Utilities.formatDate(new Date(Date.now() - 30 * 864e5), TZ, 'yyyy-MM-dd');
  var list = slots(from).filter(function (x) { return x.bookedBy && (!who || x.leader === who); }).map(function (x) {
    return { id: x.id, date: x.date, time: x.time, leader: x.leader, title: 'Roleplay: ' + (x.bookedName || 'Rep') };
  }).concat(trainings(who).map(function (x) {
    return { id: x.id, date: x.date, time: x.time, leader: x.leader, title: 'Training: ' + x.name + (x.moved ? ' (moved)' : '') };
  }));
  var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Atlas Masterclass//Bookings//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Atlas meetings' + (who ? ' (' + who + ')' : ''), 'X-WR-TIMEZONE:' + TZ, 'REFRESH-INTERVAL;VALUE=DURATION:PT15M', 'X-PUBLISHED-TTL:PT15M'];
  list.forEach(function (x) {
    var a = start(x.date, x.time), b = new Date(a.getTime() + 30 * 6e4);
    var title = x.title + (who ? '' : ' with ' + x.leader);
    L.push('BEGIN:VEVENT', 'UID:' + x.id + '@atlas-masterclass', 'DTSTAMP:' + stamp(new Date()), 'DTSTART:' + stamp(a), 'DTEND:' + stamp(b),
      'SUMMARY:' + clean(title), 'DESCRIPTION:' + clean('From the Atlas Masterclass calendar, with ' + x.leader + '.'),
      'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:' + clean(title), 'END:VALARM', 'END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.join('\r\n');
}

// Run this once from the editor (select "test", press Run) to approve access and see the feed in the log.
function test() { Logger.log(feed('')); }
