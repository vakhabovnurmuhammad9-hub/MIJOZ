// ============================================================
//  SeximCRM — Firebase sozlamalari
//  BU YERGA O'Z FIREBASE PROJECTINGIZ KALITLARINI QO'YING
// ============================================================
//
//  Qanday olish kerak (5 daqiqa, BEPUL):
//  1) https://console.firebase.google.com ga kiring (Gmail bilan)
//  2) "Add project" -> nom bering (masalan: sexim-crm) -> Continue -> Continue -> Create project
//  3) Chap menyudan "Build" -> "Firestore Database" -> "Create database"
//     -> "Start in test mode" ni tanlang -> Next -> Enable
//  4) Chap tepada ⚙️ (Project settings) -> pastga tushib "Your apps" -> </> (Web) belgisini bosing
//     -> nom bering -> "Register app"
//  5) Sizga "firebaseConfig" degan kod chiqadi — o'sha qiymatlarni pastga ko'chiring
//
//  MUHIM: Firestore Database -> Rules bo'limida quyidagini qo'ying va "Publish" bosing:
//     rules_version = '2';
//     service cloud.firestore {
//       match /databases/{database}/documents {
//         match /{document=**} {
//           allow read, write: if true;
//         }
//       }
//     }
//  (Bu — kim ham bo'lsa shu bazaga yoza oladi degani. Bu CRM faqat sizlar
//   biladigan link/parol bilan ishlatilgani uchun bemalol, lekin xohlasangiz
//   keyinchalik Firebase Authentication qo'shib yopiq qilsa ham bo'ladi.)
// ============================================================

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// Qiymatlar to'ldirilganmi tekshiramiz
let db = null;
if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_API_KEY") {
  firebase.initializeApp(firebaseConfig);
  db = firebase.firestore();
} else {
  console.warn('[SeximCRM] Firebase sozlanmagan — firebase-config.js faylini to\'ldiring. Hozircha lokal rejimda ishlaydi.');
}
