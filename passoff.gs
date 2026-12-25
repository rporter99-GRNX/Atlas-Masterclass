// Atlas Masterclass: lesson pass-offs. Sends a rep's recording to Deepgram and returns the words.
// The Deepgram key is NOT in this file and must never be. It lives in this script's private settings:
//   Project Settings (gear) > Script Properties > Add: DEEPGRAM_API_KEY
// Setup: paste this into a new Google Apps Script project, add the property, then Deploy > New deployment > Web app
// (Execute as: Me, Who has access: Anyone). Put the web app URL in passoff-data.js.
// Only signed-in Atlas Masterclass accounts can use it. Recordings are not saved anywhere here.

var FIREBASE_API_KEY = 'AIzaSyAtEGlbYXVSOW361EfajlML5tsw_Bxl9XQ'; // public web key, same as the site
var MAX_AUDIO = 8 * 1024 * 1024;  // bytes. 4 minutes is about 1.5 to 4 MB
var REP_PER_HOUR = 30;            // tries per rep, so nobody can burn the credit
var TEAM_PER_HOUR = 300;

// Open the web app URL in a browser to check setup. Says only whether a key is saved, never the key.
function doGet() { return out({ ok: true, keySaved: !!key() }); }

// Run this once from the editor: it asks for permission and tests the key without printing it.
function testSetup() {
  if (!key()) throw new Error('No key yet. Add DEEPGRAM_API_KEY in Project Settings > Script Properties.');
  var r = UrlFetchApp.fetch('https://api.deepgram.com/v1/projects', { headers: { Authorization: 'Token ' + key() }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('Deepgram said no to that key (' + r.getResponseCode() + '). Copy it again.');
  Logger.log('Deepgram key works.');
}

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents), user = signedInUser(req.idToken);
    if (!/^audio\/(webm|mp4|ogg)$/.test(req.type || '')) throw new Error('That recording type is not supported.');
    if (!req.audio || req.audio.length > MAX_AUDIO * 4 / 3 + 4) throw new Error('That recording is too long.');
    limit('u' + user.localId, REP_PER_HOUR); limit('team', TEAM_PER_HOUR);
    return out({ text: transcribe(Utilities.base64Decode(req.audio), req.type) });
  } catch (err) {
    return out({ error: String(err && err.message || err) });
  }
}

function key() { return (PropertiesService.getScriptProperties().getProperty('DEEPGRAM_API_KEY') || '').trim(); }

function transcribe(bytes, type) {
  if (!key()) throw new Error('Pass-offs are not set up yet. Tell your manager.');
  // keyterm only teaches it the company name. Never send the script itself: it would hear words the rep did not say.
  var r = UrlFetchApp.fetch('https://api.deepgram.com/v1/listen?model=nova-3&language=en&keyterm=Greenix', {
    method: 'post', contentType: type, payload: bytes, headers: { Authorization: 'Token ' + key() }, muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 200) {
    console.error('Deepgram ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 300));
    throw new Error('The word checker is not answering right now. Try again in a minute.');
  }
  var ch = ((JSON.parse(r.getContentText()).results || {}).channels || [])[0], alt = ch && ch.alternatives && ch.alternatives[0];
  return alt ? alt.transcript || '' : '';
}

function limit(who, max) {
  var c = CacheService.getScriptCache(), k = who + '-' + Math.floor(Date.now() / 3600000), n = +(c.get(k) || 0) + 1;
  if (n > max) throw new Error('That’s a lot of tries. Take a break, study the words and come back in an hour.');
  c.put(k, String(n), 3600);
}

// Ask Firebase who this is. Fails unless the rep is signed in to the site.
function signedInUser(idToken) {
  if (!idToken) throw new Error('Please sign in again.');
  var r = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FIREBASE_API_KEY, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify({ idToken: idToken }), muteHttpExceptions: true
  });
  var users = (JSON.parse(r.getContentText()) || {}).users;
  if (!users || !users.length) throw new Error('Please sign in again.');
  return users[0];
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
