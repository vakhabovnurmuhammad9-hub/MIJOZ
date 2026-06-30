// ============================================================
//  SeximCRM — Markaziy ma'lumotlar fayli (data.js)
//  v3.0 — Umumiy baza (Firebase Firestore) + qo'lda Jami/Zakat
// ============================================================

const DEFAULT_DATA = {
  clients:    [],
  orders:     [],
  income:     0,
  profiles:   [],
  consts:     [],
  colors:     [],
  podokolnik: [],   // faqat { id, price } — 1 ta narx
  dvMexanizm: [],   // 2 talik ochiladigan oyna: { id, name, price }
};

// ---------- CLOUD SYNC STATE ----------
const DOC_REF = (typeof db !== 'undefined' && db) ? db.collection('seximcrm').doc('main') : null;

let DATA_CACHE  = null;   // RAM'dagi joriy holat (sinxron o'qish uchun)
let DATA_READY  = false;  // birinchi marta bazadan ma'lumot kelganmi
let saveTimer   = null;
let unsubscribe = null;

function emptyData() { return JSON.parse(JSON.stringify(DEFAULT_DATA)); }

// ---------- CLOUD INIT ----------
// Sahifa yuklanganda chaqiriladi. onReady() — ma'lumot birinchi marta kelganda ishlaydi.
// Har safar masofadan (boshqa odam) o'zgartirilganda window.onCloudDataChanged() chaqiriladi (agar mavjud bo'lsa).
function initCloudSync(onReady) {
  if (!DOC_REF) {
    // Firebase sozlanmagan — lokal (faqat shu brauzer) rejimda davom etamiz
    const raw = localStorage.getItem('crm_data_fallback');
    DATA_CACHE = raw ? JSON.parse(raw) : emptyData();
    DATA_READY = true;
    onReady && onReady();
    return;
  }

  unsubscribe = DOC_REF.onSnapshot(snap => {
    if (snap.exists) {
      DATA_CACHE = snap.data() || emptyData();
    } else {
      DATA_CACHE = emptyData();
      DOC_REF.set(DATA_CACHE).catch(e => console.error('Boshlang\'ich saqlash xatosi:', e));
    }
    const wasReady = DATA_READY;
    DATA_READY = true;
    if (!wasReady) {
      onReady && onReady();
    } else if (typeof window.onCloudDataChanged === 'function') {
      window.onCloudDataChanged();
    }
  }, err => {
    console.error('[SeximCRM] Bazaga ulanishda xatolik:', err);
    if (!DATA_READY) {
      DATA_CACHE = emptyData();
      DATA_READY = true;
      onReady && onReady();
    }
  });
}

// ---------- STORAGE HELPERS (sinxron interfeys — eski kod o'zgarmaydi) ----------
function loadData() {
  if (!DATA_CACHE) DATA_CACHE = emptyData();
  return DATA_CACHE;
}

function saveData(d) {
  DATA_CACHE = d;
  if (!DOC_REF) {
    // Lokal zaxira (Firebase sozlanmagan hollar uchun)
    localStorage.setItem('crm_data_fallback', JSON.stringify(d));
    return;
  }
  // Tez-tez yozishni kamaytirish uchun debounce
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    DOC_REF.set(d).catch(e => console.error('[SeximCRM] Saqlashda xatolik:', e));
  }, 250);
}

function getData() {
  const d = loadData();
  if (!Array.isArray(d.clients))    d.clients    = [];
  if (!Array.isArray(d.orders))     d.orders     = [];
  if (typeof d.income !== 'number') d.income     = 0;
  if (!Array.isArray(d.profiles))   d.profiles   = [];
  if (!Array.isArray(d.consts))     d.consts     = [];
  if (!Array.isArray(d.colors))     d.colors     = [];
  if (!Array.isArray(d.podokolnik)) d.podokolnik = [];
  if (!Array.isArray(d.dvMexanizm)) d.dvMexanizm = [];

  // Eski mijozlarda yangi fieldlar bo'lmasa — qo'shib qo'y
  d.clients.forEach(cl => {
    if (!cl.telegram) cl.telegram = '';
    if (!cl.zakazOlindi) cl.zakazOlindi = 'olinmadi';  // 'olindi' | 'olinmadi'
    if (!cl.zakazHolati) cl.zakazHolati = 'kutilmoqda'; // 'tayyor' | 'qilinvotdi' | 'kutilmoqda'
    if (typeof cl.manualTotal === 'undefined') cl.manualTotal = null; // null = avtomatik hisoblanadi, son = qo'lda yozilgan
    if (typeof cl.zakat === 'undefined') cl.zakat = 0; // qo'lda kiritiladigan zakat/avans
    (cl.rows || []).forEach(row => {
      if (typeof row.window2Qty === 'undefined') row.window2Qty = '';   // 2 talik soni (faqat display)
      if (typeof row.podokolnikM2 === 'undefined') row.podokolnikM2 = ''; // m²
    });
  });

  return d;
}

// Mijozning avtomatik (qatorlar yig'indisi) summasi
function autoClientTotal(cl) {
  return (cl.rows || []).reduce((s, r) => s + (r.itog || 0), 0);
}

// Mijozning ko'rsatiladigan jami summasi — qo'lda kiritilgan bo'lsa o'shani, bo'lmasa avtomatik
function clientTotal(cl) {
  return (cl.manualTotal !== null && typeof cl.manualTotal !== 'undefined') ? cl.manualTotal : autoClientTotal(cl);
}

// Yangi mijoz ID
function nextClientId() {
  const d = getData();
  if (!d.clients.length) return 1;
  return Math.max(...d.clients.map(c => c.id)) + 1;
}

// Mijoz qo'shish
function addClient(name, phone, address, telegram) {
  const d = getData();
  const newClient = {
    id: nextClientId(),
    name, phone, address,
    telegram: telegram || '',
    zakazOlindi: 'olinmadi',
    zakazHolati: 'kutilmoqda',
    manualTotal: null,
    zakat: 0,
    rows: Array.from({length: 30}, (_, i) => ({
      rowIndex: i + 1,
      profile:       '',
      konst:         '',
      color:         '',
      window2:       '',    // 2 talik oyna id/nomi
      podokolnik:    '',    // podokolnik id
      podokolnikM2:  '',    // m² qiymati
      dvMexanizm:    '',
      itog:          0,
    }))
  };
  d.clients.push(newClient);
  saveData(d);
  return newClient;
}

// Mijoz ma'lumotlarini yangilash (holat, telefon, telegram, jami, zakat va h.)
function updateClientInfo(clientId, field, value) {
  const d = getData();
  const client = d.clients.find(c => c.id === clientId);
  if (!client) return;
  client[field] = value;
  saveData(d);
}

// Mijoz jadvalini yangilash (bitta qator, bitta maydon)
function updateClientRow(clientId, rowIndex, field, value) {
  const d = getData();
  const client = d.clients.find(c => c.id === clientId);
  if (!client) return;
  const row = client.rows.find(r => r.rowIndex === rowIndex);
  if (!row) return;
  row[field] = value;
  row.itog   = calcRowItog(row, d);
  recalcIncome(d);
  saveData(d);
}

function calcRowItog(row, d) {
  let sum = 0;

  // Profil
  const profItem = findByIdOrName(d.profiles, row.profile);
  if (profItem) sum += (profItem.price || 0);

  // Konst
  const constItem = findByIdOrName(d.consts, row.konst);
  if (constItem) sum += (constItem.price || 0);

  // Rang
  const colorItem = findByIdOrName(d.colors, row.color);
  if (colorItem) sum += (colorItem.price || 0);

  // 2 talik oyna (window2) — dvMexanizm katalogidan narx
  const w2Item = findByIdOrName(d.dvMexanizm, row.window2);
  if (w2Item) sum += (w2Item.price || 0);

  // Podokolnik — narxi × m² (alohida podokolnik katalogi)
  if (d.podokolnik && d.podokolnik.length > 0) {
    const podoPrice = d.podokolnik[0].price || 0;
    const m2 = parseFloat(row.podokolnikM2) || 0;
    sum += podoPrice * m2;
  }

  // DV Mexanizm — window2 DAN ALOHIDA maydon, lekin bir xil katalog
  // Agar window2 va dvMexanizm bir xil qiymat bo'lsa — ikki marta hisoblashni oldini olish
  const dvItem = findByIdOrName(d.dvMexanizm, row.dvMexanizm);
  if (dvItem && row.dvMexanizm !== row.window2) sum += (dvItem.price || 0);

  return sum;
}

function findByIdOrName(arr, val) {
  if (!val || !val.trim || !val.trim()) return null;
  const v = String(val).trim();
  return (arr || []).find(x => x.id === v) ||
         (arr || []).find(x => x.name && x.name.toLowerCase() === v.toLowerCase()) ||
         null;
}

function recalcIncome(d) {
  let total = 0;
  d.orders = [];
  d.clients.forEach(cl => {
    (cl.rows || []).forEach(row => {
      total += (row.itog || 0);
      if (row.itog > 0) d.orders.push({ clientId: cl.id, rowIndex: row.rowIndex, amount: row.itog });
    });
  });
  d.income = total;
}

// Katalogga element qo'shish / o'chirish
function addCatalogItem(catalog, item) {
  const d = getData();
  if (!Array.isArray(d[catalog])) d[catalog] = [];
  d[catalog].push(item);
  saveData(d);
}
function deleteCatalogItem(catalog, id) {
  const d = getData();
  d[catalog] = d[catalog].filter(x => x.id !== id);
  saveData(d);
}

function formatPrice(n) {
  if (!n && n !== 0) return '—';
  if (n === 0) return '$0';
  // Dollar, 2 xona kasr
  return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
