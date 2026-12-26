/**
 * خادم «ختمة وصدقة» — يُلصق كاملًا في مشروع Google Apps Script وينشر كتطبيق ويب.
 * أول من يسجّل في الموقع يصبح المشرف، لذلك سجّل أنت أولًا.
 */
var FIRST = [1,22,42,62,82,102,121,142,162,182,201,222,242,262,282,302,322,342,362,382,402,422,442,462,482,502,522,542,562,582];
var LAST = [21,41,62,81,101,121,141,161,181,201,221,241,261,281,301,321,341,361,381,401,421,441,461,481,502,521,541,561,581,604];
// حدود الأحزاب الستين، لمن يختار تقسيم الختمة إلى أحزاب
var HFIRST = [1,11,22,32,42,51,62,72,82,92,102,112,121,132,142,151,162,173,182,192,201,212,222,231,242,252,262,272,282,292,302,312,322,332,342,352,362,371,382,392,402,413,422,431,442,451,462,472,482,491,502,513,522,531,542,553,562,572,582,591];
var HLAST = [11,21,31,41,51,62,72,81,92,101,112,121,131,141,150,161,172,181,192,201,211,221,231,241,251,261,272,281,292,301,312,321,331,341,351,361,371,381,391,401,413,421,431,441,451,461,471,481,491,502,513,521,531,541,552,561,571,581,591,604];
var SURAHS_QUICK = ['36', '67', '112'];
var PHRASES = ['سبحان الله', 'الحمد لله', 'لا إله إلا الله', 'الله أكبر', 'أستغفر الله', 'سبحان الله وبحمده', 'اللهم صلِّ على محمد', 'اللهم اغفر له وارحمه', 'اللهم اغفر لها وارحمها'];
var ROUND = [[PHRASES[0], 10], [PHRASES[1], 10], [PHRASES[2], 10], [PHRASES[3], 10], [PHRASES[4], 10]]; // دورة المسبحة المعتادة
var FREE = 0, READING = 1, DONE = 2;
var MAX_ACTIVE = 3, MAX_USERS = 700, MAX_PEOPLE = 150, MAX_TOGETHER = 10, MAX_OWN = 2, MAX_PRIVATE = 40, KEEP_DONE = 100, DAY = 86400000;

function firstPage_(c, i) { return (c.k === 60 ? HFIRST : FIRST)[i]; }
function lastPage_(c, i) { return (c.k === 60 ? HLAST : LAST)[i]; }

/** إشعارات بريدية لصاحب المشروع. اجعلها false لإيقافها. */
var NOTIFY = true, MAX_MAILS = 15; // الحد كل ٦ ساعات
var SITE = 'https://ahmed646-352.github.io/family-quiz/khatma/';
var outbox_ = [];
function mail_(subject, body) { outbox_.push([subject, body]); }
/** تعذّر البريد لا يعطل طلب القارئ. */
function sendMails_(cache) {
  if (!NOTIFY || !outbox_.length || typeof MailApp === 'undefined') return;
  try {
    var sent = Number(cache.get('mails')) || 0, to = Session.getEffectiveUser().getEmail();
    outbox_.forEach(function (m) {
      if (sent >= MAX_MAILS) return;
      MailApp.sendEmail(to, 'ختمة وصدقة: ' + m[0], m[1] + '\n\n' + SITE);
      sent++;
    });
    cache.put('mails', String(sent), 21600);
  } catch (x) { console.error('تعذّر إرسال الإشعار: ' + x.message); }
}
/** شغّلها مرة من محرر Apps Script لمنح إذن البريد، وتصلك رسالة تجربة. */
function testNotification() {
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'ختمة وصدقة: تجربة الإشعارات', 'وصلتك هذه الرسالة، فالإشعارات تعمل.\n\n' + SITE);
}

function doGet() { return reply_({ ok: true, app: 'khatma' }); }

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents) || {}; } catch (x) { return reply_({ error: 'طلب غير صالح' }); }
  var cache = CacheService.getScriptCache();
  if (req.do === 'state') {
    var hit = cache.get('state');
    if (hit && !(req.ks && req.ks.length)) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
  }
  outbox_ = [];
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return reply_({ error: 'الموقع مزدحم، حاول بعد لحظات' });
  var answer;
  try {
    var db = openDb_(), out;
    try { out = handle_(db, req, Date.now()); }
    catch (x) { if (!x.user) throw x; out = { error: x.message, code: x.code }; }
    if (db.commit()) cache.remove('state');
    // عند الخطأ أيضًا نعيد الحالة الحالية حتى تتحدّث شاشة القارئ
    var own = Array.isArray(req.ks) && req.ks.length > 0;
    out.state = publicState_(db, own ? req.ks : []);
    var plain = JSON.stringify({ state: out.state });
    if (!own && plain.length < 45000) cache.put('state', plain, 300);
    answer = out;
  } catch (x) {
    outbox_ = [];
    answer = { error: 'تعذّر الحفظ، حاول مرة أخرى' };
  } finally { lock.releaseLock(); }
  sendMails_(cache);
  return reply_(answer);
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
/** «أحمد» و«احمد»، و«عبد الله» و«عبدالله»، اسم واحد؛ فلا يتكرر اسم بين القرّاء. */
function nameKey_(n) {
  return n.replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s/g, '').toLowerCase();
}
function pin_(v) { var p = digits_(v); if (!/^\d{4,6}$/.test(p)) fail_('الرقم السري من ٤ إلى ٦ أرقام'); return p; }
/** عند اختيار رقم جديد فقط، فلا يتعطل دخول من سجّل من قبل. */
function newPin_(v) {
  var p = pin_(v);
  if (p === '1234' || p === '0000') fail_('هذا الرقم سهل التخمين، اختر رقمًا آخر');
  return p;
}
/** إذا نسي المشرف رقمه: اختر هذه الدالة في محرر Apps Script واضغط «تشغيل»، ثم ادخل بالرقم 2580 وغيّره من حسابك. */
function resetAdminPin() {
  var db = openDb_(), a = db.list('u:').filter(function (u) { return u.a && !u.x; })[0];
  if (!a) return;
  setPin_(a, '2580'); a.t = [];
  db.commit();
  console.log('الرقم السري المؤقت لـ ' + a.n + ' هو 2580');
}
function setPin_(u, p) { u.s = rand_().slice(0, 12); u.h = hash_(u.s + ':' + p); u.f = 0; u.l = 0; u.q = 0; u.r = Date.now(); delete u.np; delete u.ok; }

function people_(db) { return db.list('c:').sort(function (a, b) { return a.o - b.o; }); }
function nextOrder_(db) { var p = people_(db); return p.length ? p[p.length - 1].o + 1 : 1; }
function actives_(db) { return people_(db).filter(function (c) { return c.st === 'active' && !c.pv; }); }
/** الختمات الخاصة: ينشئها أي قارئ، ولا تظهر إلا لصاحبها ومن شارك فيها ومن معه رابطها. */
function mine_(db, id) {
  return people_(db).filter(function (c) {
    return c.pv && (c.by === id || (c.st === 'active' && c.j.some(function (x) { return x[1] === id; })));
  }).slice(-10).map(function (c) { return c.id; });
}
function addKeys_(q, more) { q.ks = (Array.isArray(q.ks) ? q.ks.map(String) : []).concat(more).filter(function (k, i, l) { return l.indexOf(k) === i; }).slice(0, 20); }
function startNext_(db, now) {
  var c = people_(db).filter(function (c) { return c.st === 'queue'; })[0];
  if (c) start_(c, now);
  return c;
}
/** تجري عدة ختمات معًا، ولكل واحدة أجزاؤها ومسبحتها. */
function startIfIdle_(db, now) { if (!actives_(db).length) startNext_(db, now); }
function startNow_(db, c, now) {
  if (actives_(db).length >= MAX_TOGETHER) fail_('أقصى عدد للختمات الجارية معًا ' + MAX_TOGETHER);
  start_(c, now);
}
function start_(c, now) {
  c.st = 'active'; c.b = now; c.j = [];
  if (c.d && !c.due) c.due = now + c.d * DAY;
  for (var i = 0; i < (c.k || 30); i++) c.j.push([FREE, '', 0, '', 0, []]); // حالة، قارئ، صفحة، آية، وقت، المشاركون
}

/** عدّاد السور والتسبيح لكل ختمة في سجل مستقل. */
function tally_(db, id) { return db.rows['t:' + id] || { z: 0, s: {} }; }

/** في ذكرى الوفاة كل سنة تُضاف ختمة جديدة في مقدمة الانتظار، ولا تقطع الختمة الجارية. */
function yearOf_(now) { return new Date(now + 4 * 3600000).getUTCFullYear(); } // بتوقيت عُمان
function anniversary_(dd, y) { var p = dd.split('-'); return Date.UTC(y, p[1] - 1, p[2]) - 4 * 3600000; }
function markYear_(c, now) {
  var y = yearOf_(now);
  c.ay = Math.max(Number(c.dd.slice(0, 4)), anniversary_(c.dd, y) <= now ? y : y - 1);
}
function anniversaries_(db, now) {
  var y = yearOf_(now), all = people_(db);
  all.forEach(function (c) {
    if (!c.dd || c.st === 'ask' || c.ay >= y || anniversary_(c.dd, y) > now) return;
    c.ay = y;
    if (c.st !== 'done') return; // ختمته جارية أو قادمة أصلًا
    var id = rand_().slice(0, 8), n = { id: id, st: 'queue', o: Math.min.apply(null, all.map(function (x) { return x.o; })) - 1, yr: 1 };
    ['n', 'g', 'k', 'd', 'goal', 'sq', 'dd', 'ay'].forEach(function (f) { if (c[f] !== undefined) n[f] = c[f]; });
    db.rows['c:' + id] = n;
    delete c.dd; delete c.ay; // انتقل الموعد إلى الختمة الجديدة
  });
  startIfIdle_(db, now);
}

function fields_(c, q, now) {
  c.n = text_(q.name, 60);
  if (c.n.length < 2) fail_('اكتب الاسم');
  c.g = ['m', 'f', 'n', 'k'].indexOf(q.g) < 0 ? 'm' : q.g; // k: ختمة عامة بلا صدقة عن أحد
  if (c.st !== 'active' && q.k) c.k = Number(q.k) === 60 ? 60 : 30;
  if (q.days !== undefined) c.d = Math.min(365, Math.max(0, Math.round(Number(digits_(q.days))) || 0));
  if (q.due !== undefined) { var t = Number(q.due) || 0; c.due = t > c.b && t < now + 3 * 365 * DAY ? t : 0; }
  if (q.goal !== undefined) c.goal = Math.min(10000000, Math.max(0, Math.round(Number(digits_(q.goal))) || 0));
  if (Array.isArray(q.sq)) {
    var sq = q.sq.slice(0, 10).map(function (x) { return [text_(x && x[0], 60), Math.min(1000, Math.round(Number(digits_(x && x[1]))) || 0)]; })
      .filter(function (x) { return x[0] && x[1] > 0; });
    if (sq.length) c.sq = sq; else if (c.goal) fail_('اكتب عددًا لذكر واحد على الأقل في المسبحة');
  }
  if (c.pv || c.g === 'k') { delete c.dd; delete c.ay; }
  else if (q.dd !== undefined && q.dd !== (c.dd || '')) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(q.dd)) {
      if (!(Date.parse(q.dd) <= now + DAY)) fail_('تاريخ الوفاة غير صحيح');
      c.dd = q.dd; markYear_(c, now);
    } else { delete c.dd; delete c.ay; }
  }
}

function publicState_(db, keys) {
  var who = function (id) { var u = db.rows['u:' + id]; return !u ? 'قارئ' : u.v ? 'فاعل خير' : u.n; };
  var team = function (ids) { return ids.map(who).filter(function (n, i, l) { return l.indexOf(n) === i; }); };
  var own = people_(db).filter(function (c) { return c.pv && keys.indexOf(c.id) >= 0; });
  var all = people_(db).filter(function (c) { return !c.pv; }), brief = function (c) {
    return { id: c.id, n: c.n, g: c.g, k: c.k || 30, d: c.d || 0, due: c.due || 0, goal: c.goal === undefined ? 10000 : c.goal, sq: c.sq || (c.ph ? [[c.ph, 10]] : ROUND), dd: c.dd || '', yr: c.yr || 0, pv: c.pv || 0, by: c.pv ? c.by : '', t: tally_(db, c.id) };
  };
  var full = function (a) {
    var act = brief(a);
    act.b = a.b;
    act.j = a.j.map(function (x) {
      return { s: x[0], u: x[1], n: x[1] ? who(x[1]) : '', p: x[2], a: x[3], t: x[4], c: team(x[5]) };
    });
    return act;
  };
  return {
    actives: actives_(db).concat(own.filter(function (c) { return c.st === 'active'; })).map(full),
    forgot: db.list('u:').filter(function (u) { return u.q; }).length,
    asks: all.filter(function (c) { return c.st === 'ask'; }).length,
    queue: all.filter(function (c) { return c.st === 'queue'; }).map(brief),
    done: all.concat(own).filter(function (c) { return c.st === 'done'; }).sort(function (x, y) { return y.e - x.e; }).slice(0, 60).map(function (c) {
      var b = brief(c); b.b = c.b; b.e = c.e; b.r = team(c.r); return b;
    })
  };
}

function handle_(db, q, now) {
  anniversaries_(db, now);
  if (q.do === 'state') return {};
  if (q.do === 'enter') return enter_(db, q, now);
  if (q.do === 'forgot' || q.do === 'asked') {
    var fk = nameKey_(text_(q.name, 30)), fu = db.list('u:').filter(function (x) { return nameKey_(x.n) === fk && !x.x; })[0];
    if (!fu) fail_('لا يوجد حساب بهذا الاسم، اكتبه كما سجّلت به');
    // «asked»: جهاز صاحب الطلب يسأل هل غيّر المشرف الرقم بعد طلبه
    if (q.do === 'asked') {
      var changed = (fu.r || 0) > Number(q.at);
      return { changed: changed, chosen: changed && !!q.code && fu.ok === q.code, waiting: !!fu.np && fu.np.code === q.code };
    }
    // الرقم الجديد يبقى معلقًا حتى يوافق المشرف، والرمز يميّز هذا الطلب من غيره
    var tmp = {}; setPin_(tmp, newPin_(q.pin));
    fu.np = { s: tmp.s, h: tmp.h, code: String(100 + parseInt(rand_().slice(0, 6), 16) % 900) };
    if (!fu.q) mail_('نسي ' + fu.n + ' رقمه السري', 'اختار ' + fu.n + ' رقمًا جديدًا وينتظر موافقتك.\nافتح الموقع، واسأله عن رمز الطلب قبل أن توافق.');
    fu.q = 1;
    return { at: now, code: fu.np.code };
  }

  var u = db.rows['u:' + q.uid], th = q.token && hash_(String(q.token));
  if (!u || !th || u.t.indexOf(th) < 0 || u.x) fail_('سجّل دخولك من جديد', 'auth');
  addKeys_(q, mine_(db, u.id));
  var me = function () { return { uid: u.id, name: u.n, admin: !!u.a, count: u.c, hide: !!u.v }; };

  if (q.do === 'me') return { me: me() };
  if (q.do === 'out') { u.t = u.t.filter(function (t) { return t !== th; }); return {}; }
  if (['take', 'save', 'done', 'leave', 'free'].indexOf(q.do) >= 0) return juz_(db, q, now, u, me);

  if (q.do === 'mypin') { setPin_(u, newPin_(q.pin)); u.t = [th]; return {}; }
  if (q.do === 'hide') { u.v = q.hide ? 1 : 0; return { me: me() }; }
  if (q.do === 'tally') {
    var tc = db.rows['c:' + q.id], n = Math.round(Number(q.n)), key = String(q.k);
    if (!tc || !(n > 0) || (key !== 'z' && SURAHS_QUICK.indexOf(key) < 0)) fail_('طلب غير صالح', 'bad');
    n = Math.min(n, 1000);
    var tl = db.rows['t:' + q.id] = tally_(db, q.id);
    if (key === 'z') tl.z += n; else tl.s[key] = (tl.s[key] || 0) + n;
    return {};
  }
  if (q.do === 'open') {
    var ps = people_(db).filter(function (x) { return x.pv && x.st === 'active'; });
    if (ps.filter(function (x) { return x.by === u.id; }).length >= MAX_OWN) fail_('لديك ختمتان جاريتان، أتمّ إحداهما أولًا');
    if (ps.length >= MAX_PRIVATE) { // نزيل ما هُجر أكثر من شهر
      ps.filter(function (x) { return now - Math.max.apply(null, x.j.map(function (y) { return y[4]; }).concat(x.b)) > 30 * DAY; })
        .forEach(function (x) { delete db.rows['c:' + x.id]; delete db.rows['t:' + x.id]; ps.pop(); });
      if (ps.length >= MAX_PRIVATE) fail_('اكتمل عدد الختمات الخاصة الآن، حاول لاحقًا');
    }
    var pc = { id: rand_().slice(0, 10), st: 'queue', o: nextOrder_(db), by: u.id, pv: 1 };
    fields_(pc, q, now);
    start_(pc, now);
    db.rows['c:' + pc.id] = pc;
    addKeys_(q, [pc.id]);
    return { opened: pc.id };
  }
  if (q.do === 'suggest') {
    var open = people_(db).filter(function (x) { return x.st !== 'done' && !x.pv; });
    if (open.length >= MAX_PEOPLE) fail_('القائمة ممتلئة');
    if (open.filter(function (x) { return x.st === 'ask' && x.by === u.id; }).length >= 3) fail_('لديك ٣ اقتراحات تنتظر المشرف');
    var s = { id: rand_().slice(0, 8), st: 'ask', o: nextOrder_(db), by: u.id };
    fields_(s, { name: q.name, g: q.g }, now);
    db.rows['c:' + s.id] = s;
    mail_('طلب ختمة جديدة', 'طلب ' + u.n + ' ختمة صدقةً عن: ' + s.n + '\nافتح الموقع لتوافق أو ترفض.');
    return {};
  }

  var pr = db.rows['c:' + q.id], owner = pr && pr.pv && pr.by === u.id && (q.do === 'rename' || q.do === 'remove');
  if (!u.a && !owner) fail_('هذه الخطوة للمشرف فقط');
  var c = db.rows['c:' + q.id], t = db.rows['u:' + q.user];
  switch (q.do) {
    case 'add':
      if (people_(db).filter(function (x) { return x.st !== 'done' && !x.pv; }).length >= MAX_PEOPLE) fail_('القائمة ممتلئة');
      var a1 = { id: rand_().slice(0, 8), st: 'queue', o: nextOrder_(db) };
      fields_(a1, q, now);
      if (q.now) startNow_(db, a1, now);
      db.rows['c:' + a1.id] = a1;
      startIfIdle_(db, now);
      return {};
    case 'rename':
      if (!c || c.st === 'done') fail_('الاسم غير موجود');
      fields_(c, q, now);
      return {};
    case 'asks':
      return { asks: people_(db).filter(function (x) { return x.st === 'ask'; }).map(function (x) {
        var by = db.rows['u:' + x.by];
        return { id: x.id, n: x.n, g: x.g, by: by ? by.n : '' };
      }) };
    case 'accept':
      if (!c || c.st !== 'ask') fail_('الاقتراح غير موجود');
      fields_(c, q, now);
      c.st = 'queue'; c.o = nextOrder_(db);
      if (q.now) startNow_(db, c, now);
      startIfIdle_(db, now);
      return {};
    case 'start':
      if (!c || c.st !== 'queue') fail_('هذا الاسم ليس في الانتظار');
      startNow_(db, c, now);
      return {};
    case 'remove':
      if (!c || c.st === 'done') fail_('لا يمكن حذف هذا الاسم');
      if (c.st === 'active' && c.j.some(function (x) { return x[0] !== FREE || x[5].length; })) fail_('بدأت القراءة في هذه الختمة، فلا تُحذف');
      delete db.rows['c:' + q.id]; delete db.rows['t:' + q.id];
      startIfIdle_(db, now);
      return {};
    case 'up':
      var qu = people_(db).filter(function (x) { return x.st === 'queue'; }), i = qu.indexOf(c);
      if (i > 0) { var o = c.o; c.o = qu[i - 1].o; qu[i - 1].o = o; }
      return {};
    case 'users':
      return { users: db.list('u:').map(function (x) { return { id: x.id, n: x.n, a: !!x.a, x: !!x.x, v: !!x.v, c: x.c, q: !!x.q, code: x.np ? x.np.code : '' }; }) };
    case 'pin':
      if (!t) fail_('القارئ غير موجود');
      setPin_(t, newPin_(q.pin)); t.t = t.id === u.id ? [th] : [];
      return {};
    case 'approve':
      if (!t || !t.np || t.np.code !== q.code) fail_('تغيّر هذا الطلب أو أُلغي، افتح القائمة من جديد');
      if (t.a) fail_('هذا حساب مشرف، اكتب له رقمًا جديدًا بنفسك وسلّمه له');
      t.s = t.np.s; t.h = t.np.h; t.ok = t.np.code; t.f = 0; t.l = 0; t.q = 0; t.r = now; t.t = []; delete t.np;
      return {};
    case 'reject':
      if (t) { t.q = 0; delete t.np; }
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
      if (t.x) people_(db).filter(function (x) { return x.st === 'active'; }).forEach(function (a) { a.j.forEach(function (x) { if (x[0] === READING && x[1] === t.id) release_(x, now); }); });
      return {};
  }
  fail_('طلب غير معروف');
}

function enter_(db, q, now) {
  var name = text_(q.name, 30), p = pin_(q.pin), key = nameKey_(name);
  if (name.length < 2) fail_('اكتب اسمك');
  // لقب مشترك: لو سُجّل اسمًا لدخل شخصان بالرقم نفسه على حساب واحد
  if (/^فاعل[هي]?\s*(ال)?خير/.test(key)) fail_('اكتب اسمك الحقيقي، ثم اختر «أخفِ اسمي» فتظهر للجميع باسم «فاعل خير»');
  var users = db.list('u:'), u = users.filter(function (x) { return nameKey_(x.n) === key; })[0];
  if (!u) {
    if (!q.create) return { fresh: true };
    newPin_(q.pin);
    if (users.length >= MAX_USERS) fail_('اكتمل عدد القرّاء، تواصل مع المشرف');
    var first = !users.some(function (x) { return x.a; });
    u = { id: rand_().slice(0, 8), n: name, t: [], c: 0, a: first ? 1 : 0, x: 0, v: q.hide ? 1 : 0 };
    setPin_(u, p);
    db.rows['u:' + u.id] = u;
  } else {
    if (q.create) fail_('هذا الاسم مسجّل لقارئ آخر. أضف اسم الجد أو القبيلة للتمييز. وإن كان حسابك فارجع واختر «عندي حساب»');
    if (u.l > now) fail_('محاولات كثيرة، انتظر ' + Math.ceil((u.l - now) / 60000) + ' دقيقة');
    if (hash_(u.s + ':' + p) !== u.h) {
      u.f++;
      if (u.f >= 5) { u.f = 0; u.l = now + 10 * 60000; }
      fail_('الرقم السري غير صحيح لهذا الاسم');
    }
    if (u.x) fail_('هذا الحساب موقوف، تواصل مع المشرف');
    u.f = 0; u.q = 0; delete u.np;
  }
  var token = rand_() + rand_();
  u.t = u.t.concat(hash_(token)).slice(-4);
  addKeys_(q, mine_(db, u.id));
  return { token: token, me: { uid: u.id, name: u.n, admin: !!u.a, count: u.c, hide: !!u.v } };
}

/** الجزء المتروك يحتفظ بموضع التوقف ليكمله غيره. */
function release_(x, now) { x[0] = FREE; x[1] = ''; x[4] = now; }

function juz_(db, q, now, u, me) {
  var c = db.rows['c:' + q.id], i = Number(q.j) - 1;
  if (!c || c.st !== 'active') fail_('أُغلقت هذه الختمة، اختر ختمة أخرى', 'moved');
  var x = c.j[i];
  if (!x) fail_('الرقم غير صحيح');

  if (q.do === 'take') {
    if (x[0] === READING && x[1] === u.id) return {};
    if (x[0] !== FREE) fail_('سبقك قارئ آخر إلى هذا الجزء، اختر غيره');
    var mine = c.j.filter(function (y) { return y[0] === READING && y[1] === u.id; }).length;
    if (mine >= MAX_ACTIVE) fail_('معك ' + MAX_ACTIVE + ' أجزاء، أتمّ أحدها أولًا');
    x[0] = READING; x[1] = u.id; x[4] = now;
    if (!x[2]) x[2] = firstPage_(c, i);
    return {};
  }
  if (q.do === 'free') {
    if (!u.a && !(c.pv && c.by === u.id)) fail_('هذه الخطوة للمشرف فقط');
    if (x[0] === DONE) {
      var r = db.rows['u:' + x[1]];
      if (r) r.c = Math.max(0, r.c - 30 / c.j.length);
      x[2] = firstPage_(c, i); x[3] = ''; x[5] = [];
    }
    release_(x, now);
    return {};
  }
  if (x[0] !== READING || x[1] !== u.id) fail_('هذا الجزء ليس معك الآن', 'lost');
  if (q.do === 'save' || q.do === 'leave') {
    var p = Math.round(Number(q.p));
    if (p) {
      if (p < firstPage_(c, i) || p > lastPage_(c, i)) fail_('الصفحة خارج هذا الجزء');
      var moved = p !== x[2] || !!q.a;
      x[2] = p; x[3] = /^\d{1,3}:\d{1,3}$/.test(q.a) ? q.a : ''; x[4] = now;
      if (moved && x[5].indexOf(u.id) < 0 && x[5].length < 6) x[5].push(u.id);
    }
    if (q.do === 'leave') release_(x, now);
    return {};
  }
  // done
  x[0] = DONE; x[2] = lastPage_(c, i); x[3] = ''; x[4] = now;
  if (x[5].indexOf(u.id) < 0) { x[5] = x[5].slice(0, 5); x[5].push(u.id); }
  u.c += 30 / c.j.length; // الحزب نصف جزء
  if (!c.j.every(function (y) { return y[0] === DONE; })) return { me: me() };
  // اكتملت كل الأجزاء: أغلق الختمة وانتقل إلى الاسم التالي
  c.st = 'done'; c.e = now; c.r = [];
  c.j.forEach(function (y) { y[5].forEach(function (id) { if (c.r.indexOf(id) < 0) c.r.push(id); }); });
  delete c.j;
  // الأقدم يُحذف حفاظًا على مساحة التخزين، إلا من له ذكرى سنوية
  people_(db).filter(function (y) { return y.st === 'done' && !y.dd; }).sort(function (m, n) { return n.e - m.e; }).slice(KEEP_DONE)
    .forEach(function (y) { delete db.rows['c:' + y.id]; delete db.rows['t:' + y.id]; });
  addKeys_(q, [c.id]);
  var next = c.pv ? null : startNext_(db, now);
  if (!c.pv) mail_('اكتملت ختمة ' + c.n, 'اكتملت بحمد الله ختمة القرآن: ' + c.n + '.' + (next ? '\nوبدأت ختمة ' + next.n + '.' : ''));
  return { me: me(), closed: c.id, started: next ? next.id : '' };
}
