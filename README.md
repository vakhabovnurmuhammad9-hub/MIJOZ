# SeximCRM

Mijozlar bilan ishlash uchun CRM. Endi barcha ma'lumotlar **umumiy bazada** (Firebase Firestore, bepul) saqlanadi — kim qo'shsa yoki o'zgartirsa, shu havolani ochgan boshqa odamlarda ham avtomatik ko'rinadi.

## 1. O'rnatish (har bir loyiha uchun 1 marta)

1. https://console.firebase.google.com ga Gmail bilan kiring.
2. **Add project** → nom bering (masalan `sexim-crm`) → keyingi qadamlarni "Continue" bosib o'tib **Create project**.
3. Chap menyudan **Build → Firestore Database → Create database** → **Start in test mode** → **Enable**.
4. Tepada ⚙️ (Project settings) → pastga tushib **Your apps** bo'limida `</>` (Web) belgisini bosing → ilovaga nom bering → **Register app**.
5. Sizga chiqqan `firebaseConfig` qiymatlarini ko'chirib, ushbu loyihadagi **`firebase-config.js`** faylidagi `YOUR_API_KEY` va boshqa joylarga qo'ying.
6. Firestore Database → **Rules** bo'limiga o'tib, quyidagini qo'ying va **Publish** bosing:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

Shu bilan tugadi — `firebase-config.js` ni to'ldirgandan keyin sayt avtomatik umumiy bazadan ishlay boshlaydi.

## 2. GitHubga qo'yish

Barcha fayllarni (shu jumladan to'ldirilgan `firebase-config.js`ni) GitHub repozitoriyaga yuklang (masalan GitHub Pages orqali). Linkni kimga bersangiz, o'sha odam ham xuddi shu bazadan ma'lumot ko'radi/qo'shadi.

> ⚠️ `firebase-config.js` ichidagi kalitlar ochiq ko'rinadi — bu normal holat (Firebase Web kalitlari shunday ishlaydi), lekin yuqoridagi Rules orqali xohlasangiz keyinchalik login/parol qo'shib yopiq qilish ham mumkin.

## 3. Lokal (bazasiz) rejim

Agar `firebase-config.js` to'ldirilmagan bo'lsa, sayt baribir ishlayveradi — lekin faqat shu brauzerdagi `localStorage`da saqlaydi (eski xulq-atvor), boshqalarga ko'rinmaydi.

## Fayllar

- `index.html` — kirish sahifasi
- `dashboard.html` — bosh sahifa, mijozlar, ma'lumotlar, sozlamalar
- `client-detail.html` — bitta mijozning batafsil jadvali
- `data.js` — barcha hisob-kitob va bazaga ulanish logikasi
- `main.js` — UI logikasi
- `firebase-config.js` — **shu yerga o'z Firebase kalitlaringizni yozasiz**
