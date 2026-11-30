// Firebase web app settings. These values are safe to publish; access is controlled by the Firestore rules.
window.ATLAS_FIREBASE = {
  apiKey: "AIzaSyAtEGlbYXVSOW361EfajlML5tsw_Bxl9XQ",
  authDomain: "atlas-masterclass.firebaseapp.com",
  projectId: "atlas-masterclass",
  storageBucket: "atlas-masterclass.firebasestorage.app",
  messagingSenderId: "510490513191",
  appId: "1:510490513191:web:81b92144d2e86446646302"
};
// Leaders are set in the Firestore rules (Firebase console), not here, so their emails stay private.
// Video uploads go to Reinhardt's Google Drive through a free Google Apps Script web app.
// Paste the web app URL between the quotes. Leave it empty to only allow pasted links.
window.ATLAS_DRIVE_UPLOAD = "https://script.google.com/macros/s/AKfycbwRPXBbWfIt3VsEScG6N3dmzyaAcE8F9cGV3OcrvySMOq-fYKwi7xh4rXsvzS3kgEbA/exec";
