// النسخة التجريبية: تشغّل server.js نفسه داخل المتصفح، ببيانات مثال محفوظة على هذا الجهاز فقط.
let demoMem = {};
try { demoMem = JSON.parse(localStorage.khatmaDemo || '{}'); } catch {}
const keepDemo = () => { try { localStorage.khatmaDemo = JSON.stringify(demoMem); } catch {} };
const PropertiesService = { getScriptProperties: () => ({
  getProperties: () => ({ ...demoMem }),
  setProperties: o => { Object.assign(demoMem, o); keepDemo(); },
  deleteProperty: k => { delete demoMem[k]; keepDemo(); }
}) };
const CacheService = { getScriptCache: () => ({ get: () => null, put() {}, remove() {} }) };
const LockService = { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) };
const ContentService = { MimeType: {}, createTextOutput: t => ({ text: t, setMimeType() { return this; } }) };
const Utilities = {
  DigestAlgorithm: {}, Charset: {},
  getUuid: () => 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)),
  computeDigest: (a, s) => s, // للتجربة المحلية فقط، التشفير الحقيقي في خادم Google
  base64Encode: s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); }
};
function demoCall(req) { return JSON.parse(doPost({ postData: { contents: JSON.stringify(req) } }).text); }
function seedDemo() {
  for (const k in demoMem) if (k === 'c:quran' || /"pv":1/.test(demoMem[k])) delete demoMem[k]; // ختمات من نسخة تجريبية سابقة
  if (Object.keys(demoMem).length) return;
  const names = ['أبو سالم', 'أم خالد', 'مريم', 'عبدالرحمن', 'نورة', 'يوسف'];
  const T = names.map(n => demoCall({ do: 'enter', name: n, pin: '7391', create: true }));
  const as = (i, o) => demoCall({ uid: T[i].me.uid, token: T[i].token, ...o });
  as(0, { do: 'add', name: 'محمد بن سالم', g: 'm', days: 6, goal: 5000, sq: [['سبحان الله', 10], ['الحمد لله', 10], ['أستغفر الله', 10], ['اللهم اغفر له وارحمه', 10]] });
  as(0, { do: 'add', name: 'فاطمة بنت علي', g: 'f', k: 60, days: 10, now: '1' });
  as(0, { do: 'add', name: 'سعيد بن راشد', g: 'm' });
  const id = as(0, { do: 'me' }).state.actives[0].id;
  [1, 2, 3, 4, 7, 8, 12, 18, 29, 30].forEach((j, k) => { as(k % 6, { do: 'take', id, j }); as(k % 6, { do: 'done', id, j }); });
  [[1, 5, 92, '4:91'], [2, 9, 170, ''], [4, 15, 284, '17:27'], [5, 26, 505, '']].forEach(([u, j, p, a]) => { as(u, { do: 'take', id, j }); as(u, { do: 'save', id, j, p, a }); });
  [[1, 'z', 940], [2, 'z', 312], [4, '36', 3], [0, '67', 8], [5, '112', 41]].forEach(([u, k, n]) => as(u, { do: 'tally', id, k, n }));
  as(2, { do: 'suggest', name: 'عائشة بنت حمد', g: 'f' });
  as(5, { do: 'hide', hide: true });
  as(3, { do: 'take', id, j: 20 }); as(3, { do: 'leave', id, j: 20, p: 388, a: '28:28' });
  // لا مشرف بعد التهيئة: أول من يجرّب الموقع يصبح المشرف
  for (const k in demoMem) {
    const r = JSON.parse(demoMem[k]);
    if (k.startsWith('u:')) r.a = 0;
    if (r.j) { r.b -= 3 * 864e5; r.j.forEach((x, i) => { if (x[4]) x[4] -= (i * 5 % 37 + 1) * 36e5; }); }
    demoMem[k] = JSON.stringify(r);
  }
  keepDemo();
}
