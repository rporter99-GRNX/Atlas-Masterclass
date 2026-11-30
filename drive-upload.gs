// Atlas Masterclass: video uploads into your Google Drive (free).
// Paste this whole file into a new Google Apps Script project, then Deploy > New deployment > Web app
// (Execute as: Me, Who has access: Anyone). Copy the web app URL into firebase-config.js.
// Only signed-in Atlas Masterclass accounts can upload; videos land in the "Atlas Masterclass videos" folder.

var FOLDER_NAME = 'Atlas Masterclass videos';
var FIREBASE_API_KEY = 'AIzaSyAtEGlbYXVSOW361EfajlML5tsw_Bxl9XQ'; // public web key, same as the site
var SITE = 'https://rporter99-grnx.github.io';

function doGet() { return out({ ok: true, folder: folder().getUrl() }); }

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    var user = signedInUser(req.idToken);
    if (req.action === 'start') return out(start(req, user));
    if (req.action === 'finish') return out(finish(req));
    return out({ error: 'Unknown action' });
  } catch (err) {
    return out({ error: String(err && err.message || err) });
  }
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

function folder() {
  var it = DriveApp.getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}

// Opens a Drive upload for one video and returns the address the device sends it to.
function start(req, user) {
  var size = Number(req.size);
  if (!(size > 0) || size > 1024 * 1024 * 1024) throw new Error('Videos must be under 1 GB.');
  if (!/^video\//.test(req.type || '')) throw new Error('Only videos can be uploaded.');
  var name = String(req.name || 'Video').replace(/[\\/]/g, '-').slice(0, 180);
  var r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable', {
    method: 'post',
    contentType: 'application/json; charset=UTF-8',
    headers: {
      Authorization: 'Bearer ' + ScriptApp.getOAuthToken(),
      Origin: SITE,
      'X-Upload-Content-Type': req.type,
      'X-Upload-Content-Length': String(size)
    },
    payload: JSON.stringify({ name: name, parents: [folder().getId()], description: 'Uploaded by ' + (user.email || user.localId) }),
    muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 200) throw new Error('Drive could not start the upload (' + r.getResponseCode() + ').');
  var h = r.getHeaders();
  return { url: h.Location || h.location };
}

// After the upload: make sure the file is in the Atlas folder, then let anyone with the link watch it.
function finish(req) {
  var file = DriveApp.getFileById(String(req.id));
  var id = folder().getId(), ok = false, ps = file.getParents();
  while (ps.hasNext()) if (ps.next().getId() === id) ok = true;
  if (!ok) throw new Error('That file is not an Atlas video.');
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { link: 'https://drive.google.com/file/d/' + file.getId() + '/view?usp=sharing' };
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
