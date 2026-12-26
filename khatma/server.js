/**
 * خادم «ختمة وصدقة» — يُلصق كاملًا في مشروع Google Apps Script وينشر كتطبيق ويب.
 * أول من يسجّل في الموقع يصبح المشرف، لذلك سجّل أنت أولًا.
 */
var FIRST = [1,22,42,62,82,102,121,142,162,182,201,222,242,262,282,302,322,342,362,382,402,422,442,462,482,502,522,542,562,582];
var LAST = [21,41,62,81,101,121,141,161,181,201,221,241,261,281,301,321,341,361,381,401,421,441,461,481,502,521,541,561,581,604];
var FREE = 0, READING = 1, DONE = 2;
var MAX_ACTIVE = 3, MAX_USERS = 700, MAX_PEOPLE = 150;

function doGet() { return reply_({ ok: true, app: 'khatma' }); }

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents) || {}; } catch (x) { return reply_({ error: 'طلب غير صالح' }); }
  var cache = CacheService.getScriptCache();
  if (req.do === 'state') {
    var hit = cache.get('state');
    if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return reply_({ error: 'الموقع مزدحم، حاول بعد لحظات' });
  try {
    var db = openDb_(), out;
    try { out = handle_(db, req, Date.now()); }
    catch (x) { if (!x.user) throw x; out = { error: x.message, code: x.code }; }
    if (db.commit()) cache.remove('state');
    // عند الخطأ أيضًا نعيد الحالة الحالية حتى تتحدّث شاشة القارئ
    out.state = publicState_(db);
    var plain = JSON.stringify({ state: out.state });
    if (plain.length < 45000) cache.put('state', plain, 300);
    return reply_(out);
  } catch (x) {
    return reply_({ error: 'تعذّر الحفظ، حاول مرة أخرى' });
  } finally { lock.releaseLock(); }
}

function reply_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function fail_(msg, code) { var e = new Error(msg); e.user = true; e.code = code; throw e; }

/** كل قارئ وكل متوفى سجل مستقل؛ يُكتب المتغيّر منها فقط. */
function openDb_() {
  var store = PropertiesService.getScriptProperties(), raw = store.getProperties(), rows = {}, k;
  for (k in raw) rows[k] = JSON.parse(raw[k]);
  return {
    rows: rows,
    list: function (p) { return Object.keys(rows).filter(function (k) { return k.indexOf(p) === 0; }).map(function (k) { return rows[k]; }); },
    commit: function () {
      var set = {}, n = 0, k;
      for (k in rows) { var s = JSON.stringify(rows[k]); if (s !== raw[k]) { set[k] = s; n++; } }
      if (n) store.setProperties(set);
      for (k in raw) if (!(k in rows)) { store.deleteProperty(k); n++; }
      return n > 0;
    }
  };
}

function hash_(s) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8));
}
function rand_() { return Utilities.getUuid().replace(/-/g, ''); }
function text_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
function digits_(v) {
  return String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 0x6f0; }).trim();
}
/** «أحمد» و«احمد» اسم واحد عند الدخول. */
function nameKey_(n) {
  return n.replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
}
function pin_(v) { var p = digits_(v); if (!/^\d{4,6}$/.test(p)) fail_('الرقم السري من ٤ إلى ٦ أرقام'); return p; }
function setPin_(u, p) { u.s = rand_().slice(0, 12); u.h = hash_(u.s + ':' + p); u.f = 0; u.l = 0; }

function people_(db) { return db.list('c:').sort(function (a, b) { return a.o - b.o; }); }
function active_(db) { return people_(db).filter(function (c) { return c.st === 'active'; })[0] || null; }
function startNext_(db, now) {
  if (active_(db)) return;
  var c = people_(db).filter(function (c) { return c.st === 'queue'; })[0];
  if (!c) return;
  c.st = 'active'; c.b = now; c.j = [];
  for (var i = 0; i < 30; i++) c.j.push([FREE, '', 0, '', 0, []]); // حالة، قارئ، صفحة، آية، وقت، المشاركون
}

function publicState_(db) {
  var who = function (id) { var u = db.rows['u:' + id]; return u ? u.n : 'قارئ'; };
  var a = active_(db), all = people_(db), brief = function (c) { return { id: c.id, n: c.n, g: c.g }; };
  return {
    active: a && { id: a.id, n: a.n, g: a.g, b: a.b, j: a.j.map(function (x) {
      return { s: x[0], u: x[1], n: x[1] ? who(x[1]) : '', p: x[2], a: x[3], t: x[4], c: x[5].map(who) };
    }) },
    queue: all.filter(function (c) { return c.st === 'queue'; }).map(brief),
    done: all.filter(function (c) { return c.st === 'done'; }).sort(function (x, y) { return y.e - x.e; }).slice(0, 60).map(function (c) {
      var b = brief(c); b.b = c.b; b.e = c.e; b.r = c.r.map(who); return b;
    })
  };
}

function handle_(db, q, now) {
  if (q.do === 'state') return {};
  if (q.do === 'enter') return enter_(db, q, now);

  var u = db.rows['u:' + q.uid], th = q.token && hash_(String(q.token));
  if (!u || !th || u.t.indexOf(th) < 0 || u.x) fail_('سجّل دخولك من جديد', 'auth');
  var me = function () { return { uid: u.id, name: u.n, admin: !!u.a, count: u.c }; };

  if (q.do === 'me') return { me: me() };
  if (q.do === 'out') { u.t = u.t.filter(function (t) { return t !== th; }); return {}; }
  if (['take', 'save', 'done', 'leave', 'free'].indexOf(q.do) >= 0) return juz_(db, q, now, u, me);

  if (!u.a) fail_('هذه الخطوة للمشرف فقط');
  var c = db.rows['c:' + q.id], t = db.rows['u:' + q.user];
  switch (q.do) {
    case 'add': case 'rename':
      var n = text_(q.name, 60), g = ['m', 'f', 'n'].indexOf(q.g) < 0 ? 'm' : q.g;
      if (n.length < 2) fail_('اكتب الاسم');
      if (q.do === 'rename') { if (!c) fail_('الاسم غير موجود'); c.n = n; c.g = g; return {}; }
      var all = people_(db);
      if (all.length >= MAX_PEOPLE) fail_('القائمة ممتلئة');
      var id = rand_().slice(0, 8);
      db.rows['c:' + id] = { id: id, n: n, g: g, st: 'queue', o: all.length ? all[all.length - 1].o + 1 : 1 };
      startNext_(db, now);
      return {};
    case 'remove':
      if (!c || c.st !== 'queue') fail_('يُحذف من قائمة الانتظار فقط');
      delete db.rows['c:' + q.id];
      return {};
    case 'up':
      var qu = people_(db).filter(function (x) { return x.st === 'queue'; }), i = qu.indexOf(c);
      if (i > 0) { var o = c.o; c.o = qu[i - 1].o; qu[i - 1].o = o; }
      return {};
    case 'users':
      return { users: db.list('u:').map(function (x) { return { id: x.id, n: x.n, a: !!x.a, x: !!x.x, c: x.c }; }) };
    case 'pin':
      if (!t) fail_('القارئ غير موجود');
      setPin_(t, pin_(q.pin)); t.t = t.id === u.id ? [th] : [];
      return {};
    case 'admin':
      if (!t) fail_('القارئ غير موجود');
      if (t.id === u.id) fail_('لا يمكنك إلغاء إشرافك بنفسك');
      t.a = t.a ? 0 : 1;
      return {};
    case 'block':
      if (!t) fail_('القارئ غير موجود');
      if (t.id === u.id) fail_('لا يمكنك إيقاف حسابك');
      t.x = t.x ? 0 : 1; t.t = [];
      var a = active_(db);
      if (t.x && a) a.j.forEach(function (x) { if (x[0] === READING && x[1] === t.id) release_(x, now); });
      return {};
  }
  fail_('طلب غير معروف');
}

function enter_(db, q, now) {
  var name = text_(q.name, 30), p = pin_(q.pin), key = nameKey_(name);
  if (name.length < 2) fail_('اكتب اسمك');
  var users = db.list('u:'), u = users.filter(function (x) { return nameKey_(x.n) === key; })[0];
  if (!u) {
    if (!q.create) return { fresh: true };
    if (users.length >= MAX_USERS) fail_('اكتمل عدد القرّاء، تواصل مع المشرف');
    var first = !users.some(function (x) { return x.a; });
    u = { id: rand_().slice(0, 8), n: name, t: [], c: 0, a: first ? 1 : 0, x: 0 };
    setPin_(u, p);
    db.rows['u:' + u.id] = u;
  } else {
    if (q.create) fail_('هذا الاسم مسجّل من قبل، أضف اسم الأب للتمييز');
    if (u.l > now) fail_('محاولات كثيرة، انتظر ' + Math.ceil((u.l - now) / 60000) + ' دقيقة');
    if (hash_(u.s + ':' + p) !== u.h) {
      u.f++;
      if (u.f >= 5) { u.f = 0; u.l = now + 10 * 60000; }
      fail_('الرقم السري غير صحيح لهذا الاسم');
    }
    if (u.x) fail_('هذا الحساب موقوف، تواصل مع المشرف');
    u.f = 0;
  }
  var token = rand_() + rand_();
  u.t = u.t.concat(hash_(token)).slice(-4);
  return { token: token, me: { uid: u.id, name: u.n, admin: !!u.a, count: u.c } };
}

/** الجزء المتروك يحتفظ بموضع التوقف ليكمله غيره. */
function release_(x, now) { x[0] = FREE; x[1] = ''; x[4] = now; }

function juz_(db, q, now, u, me) {
  var c = active_(db), i = Number(q.j) - 1;
  if (!c || c.id !== q.id) fail_('أُغلقت هذه الختمة، وانتقلنا إلى التي بعدها', 'moved');
  var x = c.j[i];
  if (!x) fail_('رقم الجزء غير صحيح');

  if (q.do === 'take') {
    if (x[0] === READING && x[1] === u.id) return {};
    if (x[0] !== FREE) fail_('سبقك قارئ آخر إلى هذا الجزء، اختر غيره');
    var mine = c.j.filter(function (y) { return y[0] === READING && y[1] === u.id; }).length;
    if (mine >= MAX_ACTIVE) fail_('معك ' + MAX_ACTIVE + ' أجزاء، أتمّ أحدها أولًا');
    x[0] = READING; x[1] = u.id; x[4] = now;
    if (!x[2]) x[2] = FIRST[i];
    return {};
  }
  if (q.do === 'free') {
    if (!u.a) fail_('هذه الخطوة للمشرف فقط');
    if (x[0] === DONE) {
      var r = db.rows['u:' + x[1]];
      if (r && r.c) r.c--;
      x[2] = FIRST[i]; x[3] = ''; x[5] = [];
    }
    release_(x, now);
    return {};
  }
  if (x[0] !== READING || x[1] !== u.id) fail_('هذا الجزء ليس معك الآن', 'lost');
  if (q.do === 'save' || q.do === 'leave') {
    var p = Math.round(Number(q.p));
    if (p) {
      if (p < FIRST[i] || p > LAST[i]) fail_('الصفحة خارج هذا الجزء');
      var moved = p !== x[2] || !!q.a;
      x[2] = p; x[3] = /^\d{1,3}:\d{1,3}$/.test(q.a) ? q.a : ''; x[4] = now;
      if (moved && x[5].indexOf(u.id) < 0 && x[5].length < 20) x[5].push(u.id);
    }
    if (q.do === 'leave') release_(x, now);
    return {};
  }
  // done
  x[0] = DONE; x[2] = LAST[i]; x[3] = ''; x[4] = now;
  if (x[5].indexOf(u.id) < 0) x[5].push(u.id);
  u.c++;
  if (!c.j.every(function (y) { return y[0] === DONE; })) return { me: me() };
  // اكتملت الأجزاء الثلاثون: أغلق الختمة وانتقل إلى الاسم التالي
  c.st = 'done'; c.e = now; c.r = [];
  c.j.forEach(function (y) { y[5].forEach(function (id) { if (c.r.indexOf(id) < 0) c.r.push(id); }); });
  delete c.j;
  startNext_(db, now);
  return { me: me(), closed: c.id };
}
