// SeximCRM — Firebase sozlamalari

const firebaseConfig = {
  apiKey: "AIzaSyAsfX3TITwc8YdsS1xmNiIuIHATGFceHWg",
  authDomain: "sexim-crm.firebaseapp.com",
  projectId: "sexim-crm",
  storageBucket: "sexim-crm.firebasestorage.app",
  messagingSenderId: "381980748594",
  appId: "1:381980748594:web:db61020abf2fdd681c052b"
};

let db = null;
if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_API_KEY") {
  firebase.initializeApp(firebaseConfig);
  db = firebase.firestore();
} else {
  console.warn('[SeximCRM] firebase-config.js to\'ldirilmagan — lokal rejimda ishlayapti.');
}
