// Atlas Masterclass: a calendar feed of booked meetings that Apple Calendar can subscribe to (free).
// Setup (one time): new Google Apps Script project > paste this file > Project Settings > tick
// "Show appsscript.json" > paste the manifest from calendar-feed.appsscript.json > Deploy > New deployment >
// Web app (Execute as: Me, Who has access: Anyone). The feed reads Firestore as you (the Firebase owner),
// so no keys or passwords are stored here. Only people with the full link (including the key) can read it.

var PROJECT = 'atlas-masterclass';
var TZ = 'America/Denver';
var KEY = 'CHANGE_ME'; // any random word; the subscribe link must include ?key=<this>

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

function start(date, time) { // "2026-12-03", "9:30 AM" in Utah time
  var t = String(time).replace(/^(\d+)\s*(AM|PM)$/i, '$1:00 $2');
  return Utilities.parseDate(date + ' ' + t, TZ, 'yyyy-MM-dd h:mm a');
}
function stamp(d) { return Utilities.formatDate(d, 'UTC', "yyyyMMdd'T'HHmmss'Z'"); }
function clean(s) { return String(s || '').replace(/[\\;,]/g, function (c) { return '\\' + c; }).replace(/\n/g, '\\n'); }

function feed(who) {
  var from = Utilities.formatDate(new Date(Date.now() - 30 * 864e5), TZ, 'yyyy-MM-dd');
  var list = slots(from).filter(function (x) { return x.bookedBy && (!who || x.leader === who); });
  var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Atlas Masterclass//Bookings//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Atlas meetings' + (who ? ' (' + who + ')' : ''), 'X-WR-TIMEZONE:' + TZ, 'REFRESH-INTERVAL;VALUE=DURATION:PT15M', 'X-PUBLISHED-TTL:PT15M'];
  list.forEach(function (x) {
    var a = start(x.date, x.time), b = new Date(a.getTime() + 30 * 6e4);
    var title = 'Atlas: ' + (x.bookedName || 'Rep') + (who ? '' : ' with ' + x.leader);
    L.push('BEGIN:VEVENT', 'UID:' + x.id + '@atlas-masterclass', 'DTSTAMP:' + stamp(new Date()), 'DTSTART:' + stamp(a), 'DTEND:' + stamp(b),
      'SUMMARY:' + clean(title), 'DESCRIPTION:' + clean('Booked on the Atlas Masterclass with ' + x.leader + '.'),
      'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:' + clean(title), 'END:VALARM', 'END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.join('\r\n');
}

// Run this once from the editor (select "test", press Run) to approve access and see the feed in the log.
function test() { Logger.log(feed('')); }
