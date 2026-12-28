{
const SURAHS = ["الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"];
const HSTART = [1001,2075,2142,2203,2253,3015,3093,3171,4024,4088,4148,5027,5082,6036,6111,7001,7088,7171,8041,9034,9093,10026,11006,11084,12053,13019,15001,16051,17001,17099,18075,20001,21001,22001,23001,24021,25021,26111,27056,28051,29046,31022,33031,34024,36028,37145,39032,40041,41047,43024,46001,48018,51031,55001,58001,62001,67001,72001,78001,87001]; // أول آية في كل حزب: السورة×1000+الآية
const LIVE = !!API_URL;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const load = (k, d) => { try { const v = JSON.parse(localStorage['khatma.' + k]); return v === null ? d : v; } catch { return d; } };
const keep = (k, v) => { try { localStorage['khatma.' + k] = JSON.stringify(v); } catch {} };

let state = null, me = load('me', null), busy = false;
const half = () => state.active && state.active.k === 60;
const first = i => (half() ? HFIRST : FIRST)[i], last = i => (half() ? HLAST : LAST)[i];
const unit = () => half() ? 'الحزب' : 'الجزء';
const juzNo = n => `${unit()} ${ar(n)}`;
const ofAll = () => half() ? '٦٠ حزبًا' : '٣٠ جزءًا';
const num = n => ar(Number(n).toLocaleString('en').replace(/,/g, '٬'));
const title = c => (c.g === 'm' ? 'المرحوم ' : c.g === 'f' ? 'المرحومة ' : '') + c.n;
const forWho = c => c.g === 'k' ? `«${c.n}»` : `صدقةً عن ${title(c)}`;
const stop = x => `صفحة ${ar(x.p)}` + (x.a ? `، ${SURAHS[x.a.split(':')[0] - 1]} آية ${ar(x.a.split(':')[1])}` : '');
const pages = i => last(i) - first(i) + 1;
const readPages = (x, i) => x.s === 2 ? pages(i) : x.p ? x.p - first(i) : 0;
const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${ar(n)} ${few}` : `${ar(n)} ${many}`;
const juzCount = n => n % 1 ? (n < 1 ? 'نصف جزء' : juzCount(n - .5) + ' ونصف') : n === 0 ? 'لا أجزاء' : count(n, 'جزء واحد', 'جزآن', 'أجزاء', 'جزءًا');
const ago = t => {
  const m = Math.floor((Date.now() - t) / 6e4);
  if (m < 2) return 'الآن';
  if (m < 60) return 'قبل ' + count(m, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة');
  if (m < 1440) return 'قبل ' + count(Math.floor(m / 60), 'ساعة', 'ساعتين', 'ساعات', 'ساعة');
  return 'قبل ' + count(Math.floor(m / 1440), 'يوم', 'يومين', 'أيام', 'يومًا');
};
const day = t => new Date(t).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
/** كم بقي على الموعد، وكم يلزم يوميًا للّحاق به. */
function dueLine(a) {
  if (!a.due) return '';
  const sod = t => new Date(t).setHours(0, 0, 0, 0), n = Math.round((sod(a.due) - sod(Date.now())) / 864e5), left = a.j.filter(x => x.s < 2).length;
  if (n < 0) return `كان موعد الختم ${day(a.due)}، فلنسارع إلى إتمامها`;
  const per = Math.ceil(left / (n + 1));
  return `نختم قبل ${new Date(a.due).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' })}، ` + (n === 0 ? 'وهو اليوم' : 'باقٍ ' + count(n, 'يوم واحد', 'يومان', 'أيام', 'يومًا')) + (n > 0 && per > 1 ? `، بمعدل ${half() ? count(per, 'حزب', 'حزبين', 'أحزاب', 'حزبًا') : count(per, 'جزء', 'جزأين', 'أجزاء', 'جزءًا')} يوميًا` : '');
}
const dua = c => c.g === 'f'
  ? 'اللهم اغفر لها وارحمها، وعافها واعفُ عنها، وأكرم نزلها، ووسّع مدخلها، واجعل ثواب ما قرأناه نورًا لها في قبرها ورفعةً في درجاتها.'
  : c.g === 'k' ? 'اللهم تقبّل منا ختم كتابك، واجعل القرآن ربيع قلوبنا ونور صدورنا وجلاء أحزاننا، واجعله شفيعًا لنا يوم القيامة، واغفر لنا ولوالدينا وللمسلمين أجمعين.'
  : c.g === 'm' ? 'اللهم اغفر له وارحمه، وعافه واعفُ عنه، وأكرم نزله، ووسّع مدخله، واجعل ثواب ما قرأناه نورًا له في قبره ورفعةً في درجاته.'
  : 'اللهم تقبّل منا هذه الختمة، واجعل ثوابها صدقةً عمّن نويناها له، واغفر لنا وله وارحمنا أجمعين.';

/* ---------- الختمة المعروضة من بين الجارية ---------- */
const asksZikr = new URLSearchParams(location.search).get('k') === 'tasbih'; // رابط المسبحة العامة
const asksQuran = new URLSearchParams(location.search).get('k') === 'quran'; // رابط المصحف يفتحه مباشرة
let pick = !asksQuran && !asksZikr && new URLSearchParams(location.search).get('k') || load('pick', '');
function choose(old) {
  const a = state.actives.find(c => c.id === pick);
  // أُغلقت ختمة والقارئ داخلها: لا نبدّلها تحت يده، والخادم يرفض الحفظ فيها
  if (!a && old && old.id === pick && typing()) { state.active = old; return; }
  state.active = a || state.actives[0] || null;
  pick = state.active ? state.active.id : ''; keep('pick', pick);
}
function select(id) { pick = id; choose(); draw(); $('top').scrollIntoView(); }
const link = c => location.href.split(/[?#]/)[0] + (c && LIVE ? '?k=' + c.id : '');

/* ---------- الاتصال ---------- */
let at = null; // مواضع لا يراها إلا صاحبها والمشرف
function addPlaces() {
  if (!me || !at) return;
  for (const [id, j, u, p, a, t] of at.p) {
    const c = state.actives.find(c => c.id === id), x = c && c.j[j - 1];
    if (x && x.s === 1 && x.u === u && (me.admin || u === me.uid)) Object.assign(x, { p, a, t });
  }
}
/** أسماء من أخفوا أسماءهم: للمشرف وحده، وفي الذاكرة فقط فلا تُحفظ في الجهاز. */
let names = {}, asking = false;
const HID = 'فاعل خير';
const real = x => me && me.admin && x.n === HID && names[x.u] || '';
async function findNames() {
  if (!me || !me.admin || asking || !state) return;
  if (!state.actives.some(c => c.j.some(x => x.s && x.n === HID && !(x.u in names)))) return;
  asking = true;
  const r = await call({ do: 'users' });
  asking = false;
  if (r.users && me && me.admin) { names = Object.fromEntries(r.users.map(u => [u.id, u.n])); for (const c of state.actives) for (const x of c.j) if (x.u && !(x.u in names)) names[x.u] = ''; draw(); }
}
/** بعد الخروج لا تبقى مواضع القرّاء ظاهرة على الجهاز. */
function hidePlaces() { if (state) for (const c of state.actives) for (const x of c.j) if (x.s === 1) Object.assign(x, { p: 0, a: '', t: 0 }); }
/** بعض أجهزة آيفون تفشل في الطلب الأول أو في تحويل Google، فنعيده من عنوان ثانٍ. ولا نعيد إلا ما لا يضرّ تكراره. */
const REPEAT = ['state', 'me', 'asked', 'users', 'asks', 'enter', 'take', 'save', 'read', 'hide'];
const post = async (url, body) => (await fetch(url, { method: 'POST', body: JSON.stringify(body) })).json();
async function reach(body) {
  try { return await post(API_URL, body); } catch {}
  if (REPEAT.includes(body.do)) {
    await new Promise(ok => setTimeout(ok, 700));
    const url = API_URL.replace('.com/macros/', '.com/a/~/macros/');
    try {
      if (!body.create) return await post(url, body);
      // ربما سُجّل الحساب ولم يصل الرد: نجرّب الدخول قبل أن نسجّله مرة ثانية
      const r = await post(url, { ...body, create: false });
      return !r.fresh && !r.error ? r : await post(url, body);
    } catch {}
  }
  return { error: await whyNot(), offline: true };
}
let why = null;
/** أين انقطع الاتصال؟ الرقم في آخر الرسالة: ١ عنوان Google الأول محجوب، ٢ عنوانه الثاني، ٣ كلاهما يفتح والرد لا يصل. */
async function whyNot() {
  if (why && Date.now() - why.t < 30000) return why.m;
  const open = url => Promise.race([fetch(url, { mode: 'no-cors', cache: 'no-store' }).then(() => true, () => false), new Promise(ok => setTimeout(ok, 5000, false))]);
  const [net, g1, g2] = await Promise.all([open('config.js?ping=' + Date.now()), open('https://script.google.com/robots.txt'), open('https://script.googleusercontent.com/robots.txt')]);
  const m = !net ? 'لا يوجد اتصال بالإنترنت، حاول مرة أخرى'
    : `الإنترنت يعمل، لكن الاتصال بخادم الحفظ (Google) لم ينجح. بدّل بين الواي فاي وبيانات الجوال، أو أوقف VPN ومانع الإعلانات، ثم حاول مرة أخرى. (رمز ${ar(!g1 ? 1 : !g2 ? 2 : 3)})`;
  why = { t: Date.now(), m };
  return m;
}
async function call(req) {
  const body = { ...req };
  if (me && !['state', 'enter', 'forgot', 'asked'].includes(req.do)) { body.uid = me.uid; body.token = me.token; }
  let r;
  if (LIVE) {
    r = await reach(body);
  } else r = demoCall(body);
  if (r.places) at = r.places;
  if (r.state) { const old = state && state.active; if (r.closed) pick = r.started || ''; state = r.state; if (LIVE) keep('last', state); addPlaces(); choose(r.closed ? null : old); draw(); }
  if (r.me && me && r.me.uid === me.uid) { Object.assign(me, r.me); keep('me', me); syncQ(r.me.read); draw(); }
  if (r.code === 'auth') { me = null; at = null; names = {}; hidePlaces(); keep('me', null); draw(); }
  return r;
}
/** أمر من زر: يمنع الضغط المكرر ويعرض الخطأ. */
async function act(req, ok) {
  if (busy) return null;
  busy = true; document.body.style.cursor = 'progress';
  const r = await call(req);
  busy = false; document.body.style.cursor = '';
  if (r.error) { toast(r.error); if (r.code === 'auth') enterBox(); return null; }
  if (ok) toast(ok);
  return r;
}
let tt;
function toast(m) { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 3500); }

/* ---------- الصفحة الرئيسية ---------- */
function shareText() {
  const a = state.active, url = link(a);
  if (!a) return `ختمة وصدقة\n${url}`;
  const free = a.j.map((x, i) => x.s === 0 ? ar(i + 1) : 0).filter(Boolean), d = a.j.filter(x => x.s === 2).length;
  const n = free.length, left = half() ? count(n, 'حزب واحد', 'حزبان', 'أحزاب', 'حزبًا') : count(n, 'جزء واحد', 'جزآن', 'أجزاء', 'جزءًا');
  const pray = { f: 'اللهم اغفر لها وارحمها، واجعل القرآن نورًا لها في قبرها 🤲', m: 'اللهم اغفر له وارحمه، واجعل القرآن نورًا له في قبره 🤲' }[a.g];
  const lines = l => l.filter(Boolean).join('\n');
  return ['السلام عليكم ورحمة الله وبركاته',
    lines([a.g === 'k' ? `نختم القرآن الكريم معًا: *${a.n}*` : `نختم القرآن الكريم صدقةً عن *${title(a)}*`, pray]),
    lines([d && `أتممنا ${ar(d)} من ${ofAll()}.`, a.due && dueLine(a) + '.', n && n <= 10 && `المتاح ${left}: ${free.join('، ')}.`]),
    lines([n ? `شاركنا ولو ${half() ? 'بحزب واحد' : 'بجزء واحد'}.` : `كل ${half() ? 'الأحزاب' : 'الأجزاء'} محجوزة الآن، بارك الله فيكم.`, url])].filter(Boolean).join('\n\n');
}
/** أندرويد: يفتح تطبيق الواتساب مباشرة من الصفحة نفسها. فتح wa.me في تبويب جديد كان يترك صفحة بيضاء في متصفح سامسونج. */
const ANDROID = /Android/i.test(navigator.userAgent);
function wa(t, label) {
  const q = 'text=' + encodeURIComponent(t), web = `https://wa.me/?${q}`;
  return ANDROID
    ? `<a class="btn" href="${esc(`intent://send?${q}#Intent;scheme=whatsapp;S.browser_fallback_url=${encodeURIComponent(web)};end`)}">${label}</a>`
    : `<a class="btn" target="_blank" rel="noopener" href="${esc(web)}">${label}</a>`;
}

/** بعد كم يوم بلا قراءة ننبّه: قبل إتاحة الجزء لغيره بيومين. */
const lateFor = (c, x) => c.w && x.t && Date.now() - x.t >= Math.max(1, c.w - 2) * 864e5;
function drawLate() {
  const h = [], unitOf = c => c.k === 60 ? 'الحزب' : 'الجزء', of = c => `${esc(title(c))}`;
  if (me) for (const c of state.actives) c.j.forEach((x, i) => {
    if (x.s !== 1 || x.u !== me.uid || !lateFor(c, x)) return;
    const left = Math.max(1, Math.ceil(c.w - (Date.now() - x.t) / 864e5)), k = `${c.id}/${i + 1}`;
    h.push(`<div><p><b>${unitOf(c)} ${ar(i + 1)} ينتظرك</b>، ختمة ${of(c)}. آخر قراءة ${ago(x.t)}، ويصبح متاحًا لغيرك بعد ${count(left, 'يوم', 'يومين', 'أيام', 'يومًا')}.</p><div class="row"><button class="main" data-late="read/${k}">أكمل القراءة</button><button data-late="keep/${k}">ما زلت أقرؤه</button><button data-late="leave/${k}">اتركه لغيري</button></div></div>`);
  });
  if (me && at) for (const [id, j] of at.lost) {
    const c = state.actives.find(c => c.id === id);
    if (c && c.j[j - 1].s === 0) h.push(`<div><p><b>أصبح ${unitOf(c)} ${ar(j)} متاحًا لغيرك</b>، ختمة ${of(c)}، لأنه بقي أيامًا بلا قراءة. موضع توقفك محفوظ.</p><div class="row"><button class="main" data-late="again/${id}/${j}">احجزه من جديد</button><button data-do="seen">حسنًا</button></div></div>`);
  }
  $('late').hidden = !h.length; $('late').firstElementChild.innerHTML = h.join('');
}
async function lateDo([what, id, j]) {
  select(id); j = +j;
  if (what === 'read') return openReader(j);
  if (what === 'again') return take(j);
  if (what === 'leave') return ask(`تترك ${juzNo(j)}؟`, 'يبقى موضع توقفك محفوظًا ليكمل منه قارئ آخر.', `data-left="${j}"`, 'نعم، اتركه');
  const x = state.active.j[j - 1];
  await act({ do: 'save', id, j, p: x.p, a: x.a }, 'أبقيناه معك، أعانك الله');
}
/** مربع البحث يبقى مخفيًا حتى يبلغ مجموع الختمات الجارية والمكتملة هذا العدد. */
const FIND_FROM = 10;
const plain = t => t.normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640\s]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
function drawTabs() {
  const on = state.actives.length + state.done.length >= FIND_FROM, q = on ? plain($('findQ').value) : '';
  const hit = l => q ? l.filter(c => plain(title(c)).includes(q)) : l, live = hit(state.actives), old = q ? hit(state.done) : [], next = q ? hit(state.queue) : [];
  const n = live.length + old.length + next.length;
  $('find').hidden = !on;
  $('findN').textContent = !q ? '' : n ? count(n, 'نتيجة واحدة', 'نتيجتان', 'نتائج', 'نتيجة') : 'لا يوجد';
  $('tabs').hidden = q ? !n : state.actives.length < 2;
  $('tabs').innerHTML = live.map(c => `<button data-pick="${c.id}" aria-pressed="${c.id === pick}"><b>${esc(c.n)}</b><small>${ar(c.j.filter(x => x.s === 2).length)} من ${ar(c.k)}</small></button>`).join('') +
    next.map(c => `<button data-do="waits"><b>${esc(c.n)}</b><small>في الانتظار</small></button>`).join('') +
    old.map(c => `<button data-past="${c.id}"><b>${esc(c.n)}</b><small>اكتملت</small></button>`).join('');
}
function draw() {
  findNames();
  if (!state) return;
  const a = state.active, admin = me && me.admin;
  drawTabs();
  drawCard(); drawLate();
  $('whoN').textContent = me ? me.name : 'دخول'; $('who').setAttribute('aria-label', me ? `حسابي، ${me.name}` : 'دخول');
  const todo = admin ? state.asks + state.forgot : 0;
  $('todo').hidden = !todo;
  $('todoR').hidden = !state.forgot; $('todoR').textContent = `نسوا الرقم السري (${ar(state.forgot || 0)})`;
  $('todoA').hidden = !state.asks; $('todoA').textContent = `طلبات ختمة (${ar(state.asks || 0)})`;
  if (a) {
    const my = me ? a.j.findIndex(x => x.s === 1 && x.u === me.uid) : -1;
    const d = a.j.filter(x => x.s === 2).length, all = a.j.reduce((s, x, i) => s + (x.s === 2 ? pages(i) : 0), 0), tot = a.j.reduce((s, x, i) => s + pages(i), 0);
    $('sum').className = 'arch';
    $('sum').innerHTML = `${ARCH}<div class="in"><div class="bsm">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div><p>${a.g === 'k' ? 'نختم القرآن معًا' : a.yr ? 'في ذكرى الوفاة، نختم القرآن صدقةً عن' : 'نختم القرآن صدقةً عن'}</p><h1>${esc(title(a))}</h1>
      <div class="track in2"><i style="width:${all / tot * 100}%"></i></div>
      <p>اكتمل ${ar(d)} من ${ofAll()}</p>${a.due ? `<p><b>${dueLine(a)}</b></p>` : ''}
      ${my < 0 ? `<button class="main" data-do="any">${half() ? 'احجز حزبًا' : 'احجز جزءًا'}</button>` : `<button class="main" data-read="${my + 1}">أكمل قراءتك</button>`}
      <div class="row">${wa(shareText(), 'أرسل للواتساب')}<button data-do="copy">نسخ الدعوة</button></div></div>`;
    $('grid').className = half() ? 'h' : '';
    $('grid').innerHTML = a.j.map((x, i) => {
      const mine = me && x.u === me.uid && x.s === 1, label = x.s === 2 ? 'اكتمل' : x.s === 1 ? (mine ? 'معك' : x.n) : x.p > first(i) ? 'يُكمَل' : 'متاح';
      const full = x.s === 2 ? `اكتمل، ${x.n}` : x.s === 1 ? `يقرؤه ${x.n}` + (x.p ? `، وقف عند ${stop(x)}` : '') : x.p > first(i) ? `متاح، يُكمل من ${stop(x)}` : 'متاح';
      return `<button class="s${x.s}" data-juz="${i + 1}" aria-label="${esc(juzNo(i + 1) + '، ' + full)}"><em>${x.s < 2 ? `<i style="height:${readPages(x, i) / pages(i) * 100}%"></i>` : ''}<b>${ar(i + 1)}</b></em><span>${esc(label)}</span></button>`;
    }).join('');
  } else {
    $('sum').className = '';
    $('sum').innerHTML = `<h1>${state.done.length ? 'اكتملت كل الختمات' : 'لم تبدأ ختمة بعد'}</h1><p>${admin ? 'أضف اسم من تريدون الختمة صدقةً عنه لتبدأ.' : state.done.length ? 'تقبّل الله منكم. تبدأ ختمة جديدة حين يضيف المشرف اسمًا.' : 'أول من يسجّل يصبح المشرف، ويضيف الأسماء.'}</p>
      ${admin ? '<button class="main" data-do="add">أضف اسمًا</button>' : me ? '' : '<button class="main" data-do="enter">دخول</button>'}`;
    $('grid').innerHTML = '';
  }

  const J = a ? a.j.map((x, i) => ({ ...x, i })) : [], mine = me ? J.filter(x => x.s === 1 && x.u === me.uid) : [];
  const others = me ? state.actives.filter(c => c !== a).map(c => [c, c.j.map((x, i) => x.s === 1 && x.u === me.uid ? i + 1 : 0).filter(Boolean)]).filter(x => x[1].length) : [];
  $('mine').hidden = !mine.length && !others.length;
  $('mine').innerHTML = '<h2>قراءتك</h2><ul>' + mine.map(x => `<li><div><b>${juzNo(x.i + 1)}</b><small>وقفت عند ${stop(x)}</small></div><div class="row"><button class="main" data-read="${x.i + 1}">أكمل القراءة</button><button data-juz="${x.i + 1}">خيارات</button></div></li>`).join('') +
    others.map(([c, l]) => `<li><div><b>${esc(title(c))}</b><small>معك ${c.k === 60 ? 'الحزب' : 'الجزء'} ${l.map(ar).join('، ')}</small></div><button data-pick="${c.id}">انتقل إليها</button></li>`).join('') + '</ul>' + (mine.length ? '<div class="row"><button data-remind="mine">ذكّرني يوميًا</button></div>' : '');

  const now = J.filter(x => x.s === 1 && !(me && x.u === me.uid)), left = J.filter(x => x.s === 0 && x.p > first(x.i));
  $('now').hidden = !now.length && !left.length;
  $('now').innerHTML = `<h2>${admin ? 'أين توقف القرّاء' : 'من يقرأ معنا'}</h2>${admin ? '<p class="soft">الصفحة والوقت تراهما أنت وصاحب الجزء فقط.</p>' : ''}<ul>` +
    now.sort((x, y) => y.t - x.t).map(x => `<li><div><b>${esc(real(x) || x.n)}</b>${real(x) ? `<small>يريد أن يكون «${HID}»</small>` : ''}${x.p ? `<small>${stop(x)}</small>` : ''}</div><div>${juzNo(x.i + 1)}${x.t ? `<small>${ago(x.t)}${lateFor(a, x) ? '، متأخر' : ''}</small>` : ''}</div></li>`).join('') +
    left.map(x => `<li><div><b>${juzNo(x.i + 1)} ينتظر من يكمله</b><small>من ${stop(x)}</small></div><button data-juz="${x.i + 1}">أكمله</button></li>`).join('') + '</ul>';

  $('extra').hidden = !a;
  if (a) {
    const t = shown(a);
    $('extra').innerHTML = `<div><h2>ورد سريع ${a.g === 'k' ? '' : 'صدقةً عن ' + esc(a.n)}</h2><ul>${QUICK.map(([k, n, w]) => `<li><div><b>سورة ${n}</b><small>${t[k] ? 'قُرئت ' + times(t[k]) : 'كن أول من يقرؤها'}</small></div><button data-surah="${k}">${w}</button></li>`).join('')}</ul></div>` +
      (a.goal ? `<div><h2>نسبّح معًا</h2><p>هدفنا كلنا ${num(a.goal)} تسبيحة. كل ضغطة منك تُضاف إلى عدّاد الجميع.</p><div class="track in"><i style="width:${Math.min(100, t.z / a.goal * 100)}%"></i></div><p><b>${t.z >= a.goal ? `بلغنا الهدف والحمد لله، وعددنا ${num(t.z)}` : `سبّحنا ${num(t.z)}، وبقي ${num(a.goal - t.z)}`}</b></p><p class="soft">${a.sq.length > 1 ? 'بالترتيب: ' : ''}${roundText(a.sq)}</p><button class="main" data-do="tasbih">ابدأ التسبيح</button></div>` : '');
  }

  $('queue').innerHTML = '<h2>الختمات القادمة</h2>' + (state.queue.length
    ? '<ul>' + state.queue.map((c, i) => `<li><div><b>${esc(title(c))}</b>${[i ? '' : 'تبدأ فور اكتمال ختمة جارية', c.yr && 'ذكرى سنوية', c.k === 60 && 'بالأحزاب'].filter(Boolean).map(x => `<small>${x}</small>`).join('')}</div>${admin ? `<button data-name="${c.id}">تعديل</button>` : ''}</li>`).join('') + '</ul>'
    : '<p class="soft">لا توجد أسماء في الانتظار.</p>') +
    (admin ? '<div class="row"><button data-do="add">أضف اسمًا</button>' + (state.asks ? `<button class="main" data-do="asks">اقتراحات القرّاء (${ar(state.asks)})</button>` : '') + (a ? `<button data-name="${a.id}">عدّل الختمة المعروضة</button>` : '') + (state.forgot ? `<button class="main" data-do="users">القرّاء (${ar(state.forgot)} نسي رقمه)</button>` : '<button data-do="users">القرّاء</button>') + '</div>' : '<p class="soft">تحب أن يختم الجميع لمتوفاك؟ أرسل اسمه، ويظهر هنا بعد موافقة المشرف.</p><div class="row"><button data-do="suggest">اطلب ختمة لمتوفاك</button></div>');
  $('past').innerHTML = '<h2>ختمات اكتملت</h2>' + (state.done.length
    ? '<ul>' + state.done.map(c => `<li><div><b>${esc(title(c))}</b><small>${day(c.e)}</small></div><button data-past="${c.id}">الدعاء</button></li>`).join('') + '</ul>'
    : '<p class="soft">ستظهر هنا بعد أول ختمة.</p>');
}

/* ---------- النوافذ ---------- */
// آيفون قبل ١٥٫٤ لا يعرف <dialog>: نفتحها ونغلقها بأنفسنا. ولهذه الأجهزة لا نكتب في هذا الملف ما هو أحدث من ES2019
if (!$('dlg').showModal) {
  const g = $('dlg');
  g.classList.add('own');
  Object.defineProperty(g, 'open', { get: () => g.hasAttribute('open') });
  g.showModal = () => g.setAttribute('open', '');
  g.close = () => { g.removeAttribute('open'); g.dispatchEvent(new Event('close')); };
}
function box(html) { $('box').innerHTML = html + '<button type="button" data-do="close">إغلاق</button>'; if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; }
const shutBox = () => $('dlg').open && $('dlg').close();
function onForm(fn) {
  const f = $('box').querySelector('form');
  f.onsubmit = async e => {
    e.preventDefault();
    const b = f.querySelector('.main'), er = f.querySelector('.err');
    if (b.disabled) return;
    b.disabled = true; er.textContent = '';
    const m = await fn(Object.fromEntries(new FormData(f)));
    if (b.isConnected) b.disabled = false;
    if (m) er.textContent = m;
  };
}
let after = null;
function enterBox(then) {
  after = then || null;
  box(`<h2>أهلًا بك</h2><p class="soft">هل سبق أن سجّلت هنا؟</p><button type="button" class="main" data-enter="new">قارئ جديد</button><button type="button" data-enter="old">عندي حساب</button>`);
}
/** التسجيل منفصل عن الدخول، حتى لا يدخل من تشابه اسمه ورقمه على حساب غيره. */
function enterForm(create, name = '') {
  box(`<h2>${create ? 'قارئ جديد' : 'دخول'}</h2><p class="soft">${create ? 'اكتب اسمك واختر رقمًا سريًا، واحفظهما للدخول من أي جهاز.' : 'اكتب الاسم والرقم السري كما سجّلت بهما.'}</p>
    <form><label>الاسم واسم الأب<input name="name" id="fname" maxlength="30" autocomplete="off" value="${esc(name)}" required></label>
    <label>الرقم السري (٤ إلى ٦ أرقام)<input name="pin" id="fpin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" required></label>
    ${create ? '<label class="chk"><input type="checkbox" name="hide" id="fhide">أخفِ اسمي، وأظهرني باسم «فاعل خير»</label>' : ''}
    <p class="err" role="alert"></p><button class="main">${create ? 'سجّلني' : 'دخول'}</button></form>${create ? '' : '<button type="button" data-do="forgot">نسيت الرقم السري</button>'}<button type="button" data-do="enter">رجوع</button>`);
  onForm(async v => {
    const r = await call({ do: 'enter', name: v.name, pin: v.pin, hide: !!v.hide, create });
    if (r.error) return r.error;
    if (r.fresh) return 'لا يوجد حساب بهذا الاسم. تأكد من كتابته، أو ارجع واختر «قارئ جديد»';
    me = { ...r.me, token: r.token }; keep('me', me); addPlaces(); joinQ(r.me.read); asked = null; keep('asked', null); notice(); draw(); shutBox();
    toast(me.admin && create ? `أهلًا ${me.name}، أنت المشرف` : `أهلًا ${me.name}`);
    if (after) { const f = after; after = null; f(); }
  });
}

/** إشعار أعلى الصفحة لمن طلب رقمًا جديدًا من هذا الجهاز. */
let asked = load('asked', null);
function notice() {
  $('notice').hidden = !asked || !!me;
  if (!asked || me) return;
  $('noticeT').textContent = asked.name + ': ' + ({
    chosen: 'وافق المشرف. ادخل برقمك السري الجديد الذي اخترته.',
    set: 'غيّر المشرف رقمك السري إلى رقم آخر، فاسأله عنه ثم ادخل به.',
    no: 'لم يُقبل طلب تغيير الرقم السري. تواصل مع المشرف أو أرسل طلبًا جديدًا.'
  }[asked.ok] || `طلبك عند المشرف، ورمزه ${ar(asked.code || '')}.`);
  $('noticeB').hidden = asked.ok !== 'chosen' && asked.ok !== 'set';
}
async function checkAsked() {
  if (!asked || me || asked.ok) return;
  const r = await call({ do: 'asked', ...asked });
  const ok = r.error ? '' : r.changed ? (r.chosen ? 'chosen' : 'set') : r.waiting ? '' : 'no';
  if (ok && asked) { asked.ok = ok; keep('asked', asked); notice(); }
}
function forgotBox(name) {
  box(`<h2>نسيت الرقم السري؟</h2><p class="soft">اكتب اسمك كما سجّلت به. واختر رقمًا جديدًا. يعمل الرقم بعد موافقة المشرف. قراءتك وموضع توقفك محفوظان.</p>
    <form><label>الاسم واسم الأب<input name="name" id="gname" maxlength="30" autocomplete="off" value="${esc(name)}" required></label>
    <label>الرقم السري الجديد (٤ إلى ٦ أرقام)<input name="pin" id="gpin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" required></label><p class="err" role="alert"></p><button class="main">أرسل الطلب للمشرف</button></form><button type="button" data-enter="old">رجوع</button>`);
  onForm(async v => {
    const r = await call({ do: 'forgot', name: v.name, pin: v.pin });
    if (r.error) return r.error;
    asked = { name: v.name, at: r.at, code: r.code }; keep('asked', asked); notice();
    box('<h2>وصل طلبك إلى المشرف</h2><p>رمز طلبك</p><p class="dhikr">' + ar(r.code) + '</p><p>قد يسألك المشرف عن هذا الرمز ليتأكد أنك صاحب الطلب. حين يوافق يظهر لك إشعار أعلى الصفحة، فتدخل برقمك الجديد.</p>');
  });
}
function myPinBox() {
  box(`<h2>تغيير رقمي السري</h2><form><label>الرقم الجديد (٤ إلى ٦ أرقام)<input name="pin" id="mpin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" required></label><p class="err" role="alert"></p><button class="main">احفظ</button></form>`);
  onForm(async v => { const r = await call({ do: 'mypin', pin: v.pin }); if (r.error) return r.error; shutBox(); toast('تغيّر رقمك السري'); });
}

function juzBox(n) {
  const a = state.active, x = a && a.j[n - 1], i = n - 1;
  if (!x) return;
  const mine = me && x.u === me.uid, head = `<h2>${juzNo(n)}</h2><p class="soft">من صفحة ${ar(first(i))} إلى ${ar(last(i))}</p>`;
  const secret = real(x) ? `<p class="soft">يريد أن يكون «${HID}»، فلا يرى اسمه إلا المشرف.</p>` : '';
  const team = x.c.length ? `<p>قرأ فيه: ${x.c.map(esc).join('، ')}</p>` : '';
  const adm = me && me.admin && (x.s === 2 || x.s === 1 && !mine)
    ? `<button type="button" class="danger" data-free="${n}">${x.s === 2 ? 'أعد فتحه (للمشرف)' : 'حرّره لقارئ آخر (للمشرف)'}</button>` : '';
  if (x.s === 2) return box(`${head}<p>اكتمل بقراءة <b>${esc(real(x) || x.n)}</b>، ${ago(x.t)}.</p>${secret}${team}${adm}`);
  if (x.s === 1 && !mine) return box(`${head}<p>يقرؤه <b>${esc(real(x) || x.n)}</b>${x.p ? `، ووقف عند ${stop(x)}، ${ago(x.t)}` : ''}.</p>${secret}${team}${adm}`);
  if (x.s === 0 || mine) fetchJuz(half() ? Math.ceil(n / 2) : n); // يُجهَّز أثناء قراءة النافذة
  if (x.s === 0) return box(`${head}<p>${x.p > first(i) ? `قُرئ بعضه، وتكمله من ${stop(x)}.` : 'متاح للقراءة.'}</p>${team}<button type="button" class="main" data-take="${n}">احجزه وابدأ القراءة</button><button type="button" data-take="${n}" data-paper="1">احجزه، وأقرأ من مصحفي</button>`);
  let o = ''; for (let p = first(i); p <= last(i); p++) o += `<option value="${p}"${p === x.p ? ' selected' : ''}>صفحة ${ar(p)}</option>`;
  box(`${head}<button type="button" class="main" data-read="${n}">أكمل القراءة هنا</button>
    <form><label>تقرأ من مصحفك؟ أين وقفت؟<select name="p" id="fp">${o}</select></label><p class="err" role="alert"></p><button class="main">احفظ موضع التوقف</button></form>
    <button type="button" data-finish="${n}">أتممت ${juzNo(n)}</button>
    <button type="button" class="danger" data-leave="${n}">اتركه ليكمله غيري</button>`);
  onForm(async v => {
    const r = await call({ do: 'save', id: a.id, j: n, p: v.p, a: '' });
    if (r.error) return r.error;
    shutBox(); toast('حُفظ موضع التوقف');
  });
}

const ask = (h, p, attr, label) => box(`<h2>${h}</h2><p>${p}</p><button type="button" class="main" ${attr}>${label}</button>`);

const iso = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/** mode: add للمشرف، suggest للقارئ، accept لاعتماد اقتراح، edit لاسم موجود */
/** ختمة جديدة بإعدادات ختمة اكتملت. تاريخ الوفاة لا يُنسخ، فالختمة الأولى تتكفل بالذكرى السنوية. */
function againBox(c) {
  nameBox('add', { n: c.n, g: c.g, k: c.k, d: c.d, w: c.w, goal: c.goal, sq: c.sq });
  const same = x => plain(x.n) === plain(c.n), where = state.actives.some(same) ? 'جارية الآن' : state.queue.some(same) ? 'في الانتظار' : '';
  if (where) $('box').querySelector('h2').insertAdjacentHTML('afterend', `<p><b>انتبه: توجد ختمة بهذا الاسم ${where}.</b></p>`);
  if (c.dd) $('ddL').remove();
}
function nameBox(mode, c) {
  const e = c || {}, g = e.g || 'm', cur = c && state.actives.some(x => x.id === c.id), q = c ? state.queue.findIndex(x => x.id === c.id) : -1;
  const opt = (list, sel) => list.map(([v, t]) => `<option value="${v}"${String(v) === String(sel) ? ' selected' : ''}>${t}</option>`).join('');
  const sq = e.sq || ROUND;
  const more = mode === 'suggest' ? '' :
    (cur ? `<label>نختم قبل (اختياري)<input type="date" name="due" id="cdue" value="${e.due ? iso(e.due) : ''}"></label>`
      : `<label>التقسيم<select name="k" id="ck">${opt([[30, '٣٠ جزءًا'], [60, '٦٠ حزبًا (نصف جزء لكل قارئ)']], e.k || 30)}</select></label>
         <label>مدة الختمة بالأيام (اختياري)<input name="days" id="cdays" inputmode="numeric" maxlength="3" value="${e.d ? ar(e.d) : ''}" placeholder="مثال: ٧"></label>`) +
    `<label id="ddL"${g === 'k' ? ' hidden' : ''}>تاريخ الوفاة، لختمة تلقائية في ذكراها كل سنة (اختياري)<input type="date" name="dd" id="cdd" max="${iso(Date.now())}" value="${esc(e.dd || '')}"></label>
     <label>يُتاح الجزء لغيره بعد كم يوم بلا قراءة؟ (صفر: لا يُتاح تلقائيًا)<input name="w" id="cw" inputmode="numeric" maxlength="2" value="${ar(e.w === undefined ? 5 : e.w)}"></label>
     <fieldset><legend>أذكار المسبحة وعدد كل منها</legend><p class="soft">تنتقل المسبحة من ذكر إلى الذي يليه، ثم تعيد من الأول. السهم ▲ يقدّم الذكر و▼ يؤخّره. اترك العدد فارغًا لما لا تريده.</p>
     ${rowsEditor(sq, PHRASES)}</fieldset>
     <label>هدف المسبحة (صفر لإخفائها)<input name="goal" id="cgoal" inputmode="numeric" maxlength="8" value="${ar(e.goal === undefined ? 10000 : e.goal)}"></label>`;
  box(`<h2>${{ add: 'ختمة جديدة', suggest: 'ختمة لمتوفاك', accept: 'اعتماد الاقتراح', edit: 'تعديل الختمة' }[mode]}</h2>${mode === 'suggest' ? '<p class="soft">اكتب اسم من تحب أن نختم له. يصل الطلب إلى المشرف، وتظهر الختمة بعد موافقته.</p>' : ''}
    <form><label>نوع الختمة<select name="g" id="cg">${opt([['k', 'ختمة عامة، بدون صدقة عن أحد'], ['m', 'صدقة عن المرحوم'], ['f', 'صدقة عن المرحومة'], ['n', 'صدقة، بدون لقب']].slice(mode === 'suggest' ? 1 : 0), g)}</select></label>
    <label><span id="nameL"></span><input name="name" id="cname" maxlength="60" value="${esc(e.n || '')}" required autocomplete="off"></label>
    ${mode === 'add' || mode === 'accept' ? '<label>متى تبدأ؟<select name="now" id="cnow"><option value="1">الآن، مع الختمات الجارية</option><option value="">في الانتظار، بعد اكتمال ختمة جارية</option></select></label>' : ''}
    ${more}<p class="err" role="alert"></p><button class="main">${{ add: 'أضف', suggest: 'أرسل الطلب', accept: 'اعتمد وأضفه', edit: 'احفظ' }[mode]}</button></form>
    ${q >= 0 ? `<button type="button" data-start="${c.id}">ابدأها الآن مع الجارية</button>` : ''}
    ${q > 0 ? `<button type="button" data-up="${c.id}">قدّمه في الترتيب</button>` : ''}
    ${mode === 'edit' || mode === 'accept' ? `<button type="button" class="danger" data-del="${c.id}">${mode === 'accept' ? 'ارفض الاقتراح' : 'احذف هذه الختمة'}</button>` : ''}`);
  const kind = () => {
    const k = $('cg').value === 'k';
    $('nameL').textContent = k ? 'اسم الختمة' : 'اسم المتوفى'; $('cname').placeholder = k ? 'مثال: ختمة رمضان' : '';
    if ($('ddL')) $('ddL').hidden = k;
  };
  $('cg').onchange = kind; kind();
  onForm(async v => {
    if (v.due !== undefined) v.due = v.due ? new Date(v.due + 'T23:59:59').getTime() : 0;
    if ($('rl')) { v.sq = readRows(); if (v.sq.length > 10) return 'أقصى عدد للأذكار ١٠، اترك بعضها فارغًا'; }
    const r = await call({ do: mode === 'edit' ? 'rename' : mode, id: c && c.id, ...v });
    if (r.error) return r.error;
    shutBox(); toast(mode === 'suggest' ? 'وصل طلبك إلى المشرف' : mode === 'edit' ? 'حُفظ التعديل' : 'أُضيف الاسم');
  });
}
let asks = [];
async function asksBox() {
  const r = await act({ do: 'asks' });
  if (!r) return;
  asks = r.asks;
  box('<h2>اقتراحات القرّاء</h2>' + (asks.length ? '<ul>' + asks.map(x => `<li><div><b>${esc(title(x))}</b><small>اقترحه ${esc(x.by || 'قارئ')}</small></div><button type="button" data-ask="${x.id}">راجعه</button></li>`).join('') + '</ul>' : '<p class="soft">لا توجد اقتراحات.</p>'));
}

/* ---------- الورد السريع والمسبحة ---------- */
const QUICK = [['36', 'يس', 'اقرأها'], ['67', 'الملك', 'اقرأها'], ['112', 'الإخلاص', 'اقرأها']];
const times = n => count(n, 'مرة واحدة', 'مرتين', 'مرات', 'مرة');
let taps = load('taps', {}), tapT = 0, sending = false; // ضغطات لم تصل الخادم بعد: {«ختمة/عدّاد»: عدد}
const waiting = (id, k) => taps[id + '/' + k] || 0;
const shown = a => ({ z: a.t.z + waiting(a.id, 'z'), ...Object.fromEntries(QUICK.map(([k]) => [k, (a.t.s[k] || 0) + waiting(a.id, k)])) });
function tap(id, k) {
  const key = id + '/' + k;
  taps[key] = (taps[key] || 0) + 1; keep('taps', taps);
  clearTimeout(tapT); tapT = setTimeout(sendTaps, 5000);
}
/* المسبحة العامة: لا ترتبط بختمة، وتعمل بلا تسجيل. عدد القارئ على جهازه، ومجموع الجميع في الخادم. */
const ALL = 'all';
const sharedZ = () => state && state.z !== undefined; // الخادم القديم لا يعرف العدّاد العام، فتبقى الضغطات محفوظة حتى يُحدَّث
function myZ() { const z = load('zikr', { d: '', n: 0, all: 0 }), d = iso(Date.now()); return z.d === d ? z : { d, n: 0, all: z.all }; }
const zikrLine = () => { const z = myZ(); return `سبّحت اليوم ${num(z.n)}${z.all > z.n ? `، ومنذ بدأت ${num(z.all)}` : ''}`; };
const zikrAll = () => !sharedZ() ? '' : `مجموعنا كلنا ${num(state.z + waiting(ALL, 'z'))}${me ? '' : '. ادخل باسمك ليُضاف تسبيحك إليه'}`;
/** ترتيب الأذكار وأعدادها كما اختارها القارئ لنفسه على هذا الجهاز. */
const myRound = () => { const l = load('round', null); return Array.isArray(l) && l.length ? l : ROUND; };
const roundRow = (t, n) => `<li class="rr"><button type="button" data-mv="-1" aria-label="قدّم ${esc(t)}">▲</button><button type="button" data-mv="1" aria-label="أخّر ${esc(t)}">▼</button><span>${esc(t)}</span><input inputmode="numeric" maxlength="4" aria-label="عدد ${esc(t)}" value="${n ? ar(n) : ''}"></li>`;
/** قائمة أذكار تُرتَّب بالأسهم، ويُضاف إليها. للمسبحة العامة ولنموذج الختمة. */
const rowsEditor = (sq, all) => `<ul id="rl">${sq.map(x => roundRow(...x)).join('')}${all.filter(p => !sq.some(x => x[0] === p)).map(p => roundRow(p, 0)).join('')}</ul>
    <div class="dz"><input id="newz" maxlength="60" aria-label="ذكر آخر" placeholder="ذكر آخر تكتبه"><button type="button" data-do="roundAdd">أضف</button></div><p id="newE" role="alert"></p>`;
const readRows = () => [...$('rl').children].map(li => [li.querySelector('span').textContent, Math.min(1000, Math.round(Number(digits_(li.querySelector('input').value))) || 0)]).filter(x => x[1] > 0);
function roundBox() {
  box(`<h2>رتّب الأذكار</h2><p class="soft">السهم ▲ يقدّم الذكر و▼ يؤخّره. اترك العدد فارغًا لما لا تريده. يتغيّر الترتيب عندك وحدك.</p><form>${rowsEditor(myRound(), PHRASES.slice(0, 7))}<p class="err" role="alert"></p><button class="main">احفظ الترتيب</button></form><button type="button" data-do="roundReset">أعد الترتيب الأصلي</button>`);
  onForm(async () => { const l = readRows(); if (!l.length) return 'اكتب عددًا لذكر واحد على الأقل'; saveRound(l); });
}
function saveRound(l) { keep('round', l); keep('beadAll', 0); zikrBox(); }
function moveRow(b) {
  const li = b.closest('li'), up = b.dataset.mv < 0, to = up ? li.previousElementSibling : li.nextElementSibling;
  if (!to) return;
  up ? to.before(li) : to.after(li);
  b.focus(); li.scrollIntoView({ block: 'nearest' });
}
function addRow() {
  const t = text_($('newz').value, 60), er = $('newE');
  if (!t) return $('newz').focus();
  if ([...$('rl').children].some(li => li.querySelector('span').textContent === t)) { er.textContent = 'هذا الذكر موجود في القائمة'; return; }
  er.textContent = ''; $('newz').value = '';
  $('rl').insertAdjacentHTML('beforeend', roundRow(t, 10)); $('rl').lastElementChild.scrollIntoView({ block: 'nearest' });
}
function zikrBox() { bead = { id: ALL, n: load('beadAll', 0) }; beadBox('التسبيح', `<div class="row zr"><button type="button" data-do="round">رتّب الأذكار</button><button type="button" data-do="shareZ">انشر الرابط</button></div>`); }
function tapBead() {
  const sq = beadSq(); if (!sq) return;
  const i = where(sq, bead.n++).i;
  if (bead.id === ALL) { const z = myZ(); z.n++; z.all++; keep('zikr', z); keep('beadAll', bead.n); } else keep('bead', bead);
  tap(bead.id, 'z'); paintTap(); if (navigator.vibrate) navigator.vibrate(where(sq, bead.n).i !== i ? 120 : 15);
}
/** آخر «أتممتها» في الورد السريع لا تُرسل حتى يخرج القارئ من السورة، ليستطيع التراجع عنها. */
let held = '', lockT = 0;
function letGo() { held = ''; if (R && R.surah) $('prev').disabled = true; }
function openNext() { clearTimeout(lockT); if (R && R.surah) { $('next').disabled = false; $('next').textContent = 'أتممتها'; } }
function markSurah() {
  tap(R.id, R.surah); held = R.id + '/' + R.surah;
  $('prev').disabled = false; $('next').disabled = true; $('next').textContent = 'سُجّلت ✓';
  // مهلة تمنع احتساب الضغطة المكررة بالغلط
  clearTimeout(lockT); lockT = setTimeout(openNext, R.surah === '112' ? 3000 : 60000);
  surahCount(); $('page').scrollTop = 0; toast('تقبّل الله منك');
}
function undoSurah() {
  if (!held) return;
  if (!--taps[held]) delete taps[held];
  keep('taps', taps); letGo(); openNext(); surahCount(); toast('أُلغيت آخر قراءة');
}
async function sendTaps() {
  clearTimeout(tapT);
  if (sending || !me) return;
  sending = true;
  for (const key of Object.keys(taps)) {
    const n = Math.min(1000, taps[key] - (key === held ? 1 : 0)), [id, k] = key.split('/');
    if (n < 1) continue;
    if (id === ALL && !sharedZ()) continue;
    const r = await call({ do: 'tally', id, k, n });
    if (r.error && r.code !== 'bad') break; // تبقى محفوظة وتُرسل لاحقًا
    if (r.code === 'bad') delete taps[key]; else if (!(taps[key] -= n)) delete taps[key];
    keep('taps', taps);
  }
  sending = false; draw(); paintTap();
}
const roundText = sq => sq.length === 1 ? esc(sq[0][0]) : sq.map(([t, n]) => `${esc(t)} ${ar(n)}`).join('، ثم ');
/** موضع القارئ في الدورة: الذكر الحالي وكم أتم منه. */
function where(sq, n) {
  n %= sq.reduce((s, x) => s + x[1], 0);
  let i = 0;
  while (n >= sq[i][1]) n -= sq[i++][1];
  return { i, n };
}
let bead = null; // المسبحة المفتوحة
const beadSq = () => !bead ? null : bead.id === ALL ? myRound() : state.active && state.active.id === bead.id ? state.active.sq : null;
function paintTap() {
  const el = $('beadN'), sq = beadSq();
  if (!el || !sq) return;
  const w = where(sq, bead.n), next = sq[(w.i + 1) % sq.length];
  el.textContent = ar(w.n); $('beadT').textContent = sq[w.i][0];
  $('beadOf').textContent = `من ${ar(sq[w.i][1])}`; $('beadNext').textContent = sq.length > 1 ? `بعده: ${next[0]}` : '';
  $('beadAll').textContent = bead.id === ALL ? [zikrLine(), zikrAll()].filter(Boolean).join('. ') : `مجموعنا كلنا ${num(shown(state.active).z)} من ${num(state.active.goal)}`;
}
function tasbihBox() {
  if (!me) return enterBox(tasbihBox);
  const a = state.active; const old = load('bead', null);
  bead = old && old.id === a.id ? old : { id: a.id, n: 0 };
  beadBox(esc(forWho(a)));
}
function beadBox(t, more = '') {
  box(`<h2>${t}</h2><p class="dhikr" id="beadT" aria-live="polite"></p><button type="button" id="bead" data-bead="1" aria-label="تسبيحة"><span id="beadN"></span><small id="beadOf"></small></button><p id="beadNext" style="text-align:center"></p><p class="soft" style="text-align:center">اضغط الدائرة مع كل تسبيحة</p><p id="beadAll" class="soft" style="text-align:center"></p>${more}`);
  paintTap();
}
async function openSurah(k) {
  if (!me) return enterBox(() => openSurah(k));
  const s = +k, id = state.active.id;
  showReader(`سورة ${SURAHS[s - 1]}`);
  again = () => openSurah(k);
  const turnNo = opening;
  const v = await loadJuz(s === 36 ? [22, 23] : s === 67 ? [29] : [30]);
  if (!v || $('reader').hidden || turnNo !== opening) return;
  R = { surah: k, id, v: v.filter(r => r[0] === s) };
  $('text').innerHTML = ayat(R.v, ''); $('text').style.setProperty('--fs', fs + 'px');
  $('prev').textContent = 'تراجع'; $('prev').disabled = true; openNext(); $('page').scrollTop = 0;
  $('rs').textContent = `${forWho(state.active)}`; surahCount();
}
function surahCount() { if (state.active && R.id === state.active.id) $('pn').textContent = times(shown(state.active)[R.surah] || 0).replace(/^٠ مرة$/, 'لم تُقرأ بعد'); }

let users = [];
async function usersBox() {
  const r = await act({ do: 'users' });
  if (!r) return;
  users = r.users.sort((x, y) => y.q - x.q || y.a - x.a || x.n.localeCompare(y.n, 'ar'));
  box('<h2>القرّاء</h2><ul>' + users.map(u => `<li><div><b>${esc(u.n)}</b><small>${[u.q && '<b class="err">نسي رقمه السري</b>', u.a && 'مشرف', u.x && 'موقوف', u.v && 'يريد أن يكون «فاعل خير»', 'أتم ' + juzCount(u.c)].filter(Boolean).join('، ')}</small></div><button type="button" data-user="${u.id}">خيارات</button></li>`).join('') + '</ul>');
}
function userBox(u) {
  const self = u.id === me.uid;
  const req = u.code && !u.a ? `<div class="req"><p><b>نسي رقمه واختار رقمًا جديدًا.</b> رمز الطلب <b>${ar(u.code)}</b></p><p class="soft">قبل الموافقة اسأله عن الرمز باتصال أو وجهًا لوجه، حتى لا يأخذ غيره حسابه.</p><button type="button" class="main" data-ok="${u.id}">الرمز صحيح، وافق</button><button type="button" class="danger" data-no="${u.id}">ارفض الطلب</button></div>` : '';
  box(`<h2>${esc(u.n)}</h2>${req}<form><label>${req ? 'أو اكتب له رقمًا بنفسك' : 'رقم سري جديد'}<input name="pin" id="npin" inputmode="numeric" maxlength="6" required autocomplete="off"></label><p class="err" role="alert"></p><button class="main">غيّر الرقم السري</button></form>` +
    (self ? '' : `<button type="button" data-adm="${u.id}">${u.a ? 'ألغِ الإشراف' : 'اجعله مشرفًا'}</button><button type="button" class="danger" data-block="${u.id}">${u.x ? 'أعد تفعيل الحساب' : 'أوقف الحساب'}</button>`));
  onForm(async v => { const r = await call({ do: 'pin', user: u.id, pin: v.pin }); if (r.error) return r.error;
    box(`<h2>تغيّر الرقم السري</h2><p>الرقم الجديد لـ <b>${esc(u.n)}</b> هو <b>${ar(esc(v.pin))}</b>. أخبره به بنفسك، ويمكنه تغييره من حسابه بعد الدخول.</p>`); });
}
function pastBox(c, fresh, started) {
  const t0 = c.t || { z: 0, s: {} }, extras = QUICK.filter(([k]) => t0.s[k]).map(([k, n]) => `سورة ${n} ${times(t0.s[k])}`).concat(t0.z ? `${num(t0.z)} في المسبحة` : []);
  const t = `اكتملت بحمد الله ختمة القرآن ${forWho(c)}.\n${dua(c)}` + (started ? `\n\nوبدأنا ختمة جديدة ${forWho(state.active)}، احجز نصيبك:\n${link(state.active)}` : '');
  box(`<h2>${fresh ? 'اكتملت الختمة' : 'ختمة'} ${esc(forWho(c))}</h2><p class="dua">${dua(c)}</p>
    ${extras.length ? `<p>ومعها: ${extras.join('، ')}.</p>` : ''}
    <p class="soft">من ${day(c.b)} إلى ${day(c.e)}. شارك فيها: ${c.r.map(esc).join('، ')}.</p>
    ${fresh ? `<p><b>${started ? 'أُغلقت، وبدأت ختمة ' + esc(title(state.active)) + '.' : 'أُغلقت هذه الختمة.' + (state.actives.length ? ' ويمكنك المشاركة في الختمات الجارية.' : '')}</b></p>` : ''}${wa(t, 'أرسل الخبر للواتساب')}${me && me.admin && !fresh ? `<button type="button" data-again="${c.id}">${c.g === 'k' ? 'أعد هذه الختمة' : 'اختم ' + ({ m: 'له', f: 'لها' }[c.g] || 'عنه') + ' مرة أخرى'}</button>` : ''}`);
}

/* ---------- القراءة ---------- */
const cacheJ = {};
/** ملفات المصحف ثابتة: تُحفظ على الجهاز بعد أول تنزيل، وتُعاد المحاولة مرة إن تعثر الاتصال. */
const coming = {}; // تنزيل جارٍ: لا يُطلب الملف مرتين معًا
const getFile = url => coming[url] || (coming[url] = fetchFile(url).finally(() => { delete coming[url]; }));
async function fetchFile(url) {
  let store = null;
  try { store = await caches.open('khatma-mushaf-1'); const hit = await store.match(url); if (hit) return await hit.json(); } catch {}
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, AbortSignal.timeout ? { signal: AbortSignal.timeout(20000) } : {});
      if (!r.ok) throw new Error(r.status);
      const copy = r.clone(), data = await r.json();
      if (store) store.put(url, copy).catch(() => {});
      return data;
    } catch (e) { if (i) throw e; }
  }
}
/** يجهّز المصحف قبل أن يطلبه القارئ: خط العرض المختار، ثم أجزاؤه التي يقرؤها. */
function warmUp() {
  if (navigator.connection && navigator.connection.saveData) return;
  document.fonts.load(`20px ${view === 'text' ? 'Mushaf' : 'M' + view}`, 'قرآن').catch(() => {});
  loadIndex().then(ok => ok && !R && qLoad(qPlace()));
  const a = state && state.active;
  if (!a) return;
  const list = a.j.map((x, i) => me && x.s === 1 && x.u === me.uid ? i + 1 : 0).filter(Boolean);
  for (const n of list.length ? list : [a.j.findIndex(x => x.s === 0) + 1]) if (n) fetchJuz(half() ? Math.ceil(n / 2) : n);
}
const fetchJuz = j => Promise.all([loadJuz([j], true), view === 'text' ? null : loadPrint(view, j)]);
let R = null; // الجزء المفتوح
let fs = load('fs', 27);
function showReader(t) {
  shutBox();
  $('reader').hidden = false; document.body.style.overflow = 'hidden';
  $('rt').textContent = t; $('text').textContent = 'جارٍ فتح المصحف…'; $('rs').textContent = ''; $('pn').textContent = '';
  letGo(); clearTimeout(lockT); $('prev').textContent = 'السابقة'; $('prev').disabled = $('next').disabled = true;
  R = null; opening++; $('toc').hidden = true;
  if (location.hash !== '#read') history.pushState(null, '', '#read'); // تغيير hash أثناء التحميل لا يضيف خطوة، فيُخرج «رجوع» من الموقع
}
async function loadJuz(list, quiet) {
  try {
    const parts = [];
    for (const n of list) parts.push(cacheJ[n] || (cacheJ[n] = await getFile(`quran/${n}.json`)));
    return parts.flat();
  } catch { if (!quiet) loadFail(); return null; }
}
/* طريقة العرض: نص مكبّر، أو صفحات المصحف المطبوع بأسطرها */
const VIEWS = [['1405', 'مصحف المدينة (١٤٠٥هـ)', 'صفحات المصحف القديم المنتشر، ١٥ سطرًا'], ['1441', 'مصحف المدينة (١٤٤١هـ)', 'صفحات الطبعة الجديدة، ١٥ سطرًا'], ['text', 'نص مكبّر', 'خط كبير تتحكم في حجمه']];
let view = load('view', '1405');
const keyOf = a => a.split(':')[0] * 1000 + +a.split(':')[1];
const printed = {};
async function loadPrint(ed, j) {
  try { return printed[ed + j] || (printed[ed + j] = await getFile(`mushaf/${ed}/${j}.json`)); } catch { return null; }
}
let again = null, opening = 0; // رقم آخر فتح، فلا يظهر جزء سابق تأخر تحميله
function loadFail() {
  if ($('reader').hidden) return;
  $('text').innerHTML = '<div class="fail"><p>تعذّر تحميل المصحف. تأكد من الاتصال.</p><button type="button" class="main" data-do="again">حاول مرة أخرى</button></div>';
}
async function openReader(n) {
  const x = state.active.j[n - 1], id = state.active.id, h = half(), lo = first(n - 1), hi = last(n - 1), name = juzNo(n), juz = h ? Math.ceil(n / 2) : n;
  showReader(name);
  again = () => openReader(n);
  const turnNo = opening;
  fetchJuz(juz); // الملفان معًا
  let v = await loadJuz([juz]);
  if (!v || $('reader').hidden || turnNo !== opening) return;
  if (h) v = v.filter(r => { const k = r[0] * 1000 + r[1]; return k >= HSTART[n - 1] && k < (HSTART[n] || 1e9); });
  const old = load('pend', null), p = old && old.id === id && old.j === n ? old : x;
  const r = { n, id, v, lo, hi, name, juz, p: p.p || lo, a: p.a || '', page: new Map(v.map(r => [r[0] * 1000 + r[1], r[2]])) };
  if (!await setView(r) || turnNo !== opening) return;
  R = r;
  if (p === old) queueSave();
  drawPage();
}
/** يجهّز صفحات العرض المختار. الموضع يُحفظ دائمًا بصفحات ١٤٠٥هـ (r.p) حتى يتفق القرّاء مهما اختلف عرضهم. */
async function setView(r) {
  if (view === 'text') {
    r.pages = []; for (let p = r.lo; p <= r.hi; p++) r.pages.push(p);
    r.at = r.top = r.pages.indexOf(r.p); r.print = null;
    return true;
  }
  const all = await loadPrint(view, r.juz);
  if ($('reader').hidden) return false;
  if (!all) { loadFail(); return false; }
  r.print = all.filter(([, L]) => L.some(l => l[6].some(w => r.page.has(w[2]))));
  r.pages = r.print.map(x => x[0]);
  const want = r.a ? keyOf(r.a) : r.v.find(x => x[2] === r.p)[0] * 1000 + r.v.find(x => x[2] === r.p)[1];
  const has = r.print.map(([, L]) => L.some(l => l[6].some(w => w[2] === want)));
  r.at = r.top = r.a ? has.lastIndexOf(true) : has.indexOf(true);
  return true;
}
/** صفحة ١٤٠٥هـ المقابلة لأول آية تبدأ في الصفحة المعروضة. */
function basePage(i) {
  if (!R.print) return R.pages[i];
  const before = i ? new Set(R.print[i - 1][1].flatMap(l => l[6].map(w => w[2]))) : new Set();
  const keys = R.print[i][1].flatMap(l => l[6].map(w => w[2])).filter(k => R.page.has(k));
  return R.page.get(keys.find(k => !before.has(k)) || keys[0]);
}
const feats = f => f.split(',').filter(Boolean).map(t => { const [a, b] = t.split('='); return `'${a.startsWith('jp') ? 'q' + a.slice(2) + Number(b || 1).toString(36) : a}'`; }).join(',');
/** رسم الأسطر كما في المطبوع: عرض كل سطر ومسافاته وتمديد حروفه محسوبة مسبقًا بوحدة em. */
function printPage([, lines]) {
  return `<div class="pg e${view}">` + lines.map(([kind, w, z, x, c, sp, words]) => {
    const text = kind === 'text';
    return `<div class="ln ${kind}" style="font-size:${z}em;line-height:${1.8 / z};width:${w / z}em${x !== 1 ? `;transform:scaleX(${x})` : ''}">` + words.map(([t, f, k], i) => {
      const gap = !i ? '' : !text ? ' ' : `<i style="${sp[i - 1] >= 0 ? `width:${sp[i - 1]}em` : `width:0;margin-left:${sp[i - 1]}em`}"> </i>`;
      const css = (f ? `font-feature-settings:${feats(f)};` : '') + (text && c !== 1 && !t.includes('\u06dd') ? `display:inline-block;transform:scaleX(${c});${i === 0 ? 'transform-origin:right' : i === sp.length ? 'transform-origin:left' : ''}` : '');
      const mine = R.page.has(k), a = k && `${Math.floor(k / 1000)}:${k % 1000}`;
      return gap + `<span${mine ? ` data-a="${a}"` : k ? ' class="off"' : ''}${css ? ` style="${css}"` : ''}>${t}</span>`;
    }).join('') + '</div>';
  }).join('') + '</div>';
}
function ayat(rows, mark) {
  let h = '';
  for (const [s, a, , t] of rows) {
    if (a === 1) h += `<h3>سورة ${SURAHS[s - 1]}</h3>` + (s === 1 || s === 9 ? '' : '<div class="bas">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>');
    h += `<span data-a="${s}:${a}"${mark === s + ':' + a ? ' class="mark"' : ''}>${t} <span class="no">\u06dd${ar(a)}</span></span> `;
  }
  return h;
}
function drawPage() {
  const no = R.pages[R.at], end = R.at === R.pages.length - 1;
  let sura;
  if (R.print) {
    $('text').innerHTML = printPage(R.print[R.at]);
    sura = +$('text').querySelector('[data-a]').dataset.a.split(':')[0];
  } else {
    const rows = R.v.filter(r => r[2] === no);
    $('text').innerHTML = ayat(rows, '');
    sura = rows[0][0];
  }
  $('text').style.setProperty('--fs', fs + 'px');
  if (R.top === R.at) paintMark();
  $('rt').textContent = `${R.name}، سورة ${SURAHS[sura - 1]}`;
  $('pn').textContent = `صفحة ${ar(no)} من ${ar(R.pages[R.pages.length - 1])}`;
  $('prev').disabled = !R.at;
  $('next').disabled = false;
  $('next').textContent = end ? 'أتممته' : 'التالية';
  $('page').scrollTop = 0;
  const m = $('text').querySelector('.mark');
  if (m && !R.print) m.scrollIntoView({ block: 'center' });
  status();
}
function paintMark() {
  for (const e of $('text').querySelectorAll('[data-a]')) e.classList.toggle('mark', e.dataset.a === R.a);
}
async function changeView(v) {
  view = v; keep('view', v);
  drawCard();
  if (!R || R.surah) return;
  if (R.q) return qDraw(R.at === R.top ? qPlace() : pageOf(R.k));
  if (await setView(R)) drawPage();
}
function status(t) { $('rs').textContent = t || (R.a ? `علامتك: ${stop(R)}` : 'اضغط على آخر آية قرأتها لحفظ موضعك'); }
let st;
function queueSave() { keep('pend', { id: R.id, j: R.n, p: R.p, a: R.a }); clearTimeout(st); st = setTimeout(flush, 1500); }
async function flush() {
  clearTimeout(st);
  const p = load('pend', null);
  if (!p || !me) return;
  const r = await call({ do: 'save', ...p });
  if (r.offline) { if (R) status('محفوظ على جهازك، ويُرسل عند عودة الاتصال'); return; }
  const q = load('pend', null);
  if (q && JSON.stringify(q) === JSON.stringify(p)) keep('pend', null);
  if (r.error) { toast(r.error); if (r.code && R && !R.surah) closeReader(); }
}
function closeReader() {
  if ($('reader').hidden) return;
  $('reader').hidden = true; document.body.style.overflow = ''; letGo(); clearTimeout(lockT); R = null;
  if (location.hash === '#read') history.back();
  flush(); sendQ(); $('toc').hidden = true; if (Object.keys(taps).length) sendTaps(); draw();
}
addEventListener('hashchange', () => { if (location.hash !== '#read' && !$('reader').hidden) closeReader(); });
$('shut').onclick = closeReader;
$('next').onclick = () => {
  if (R.q) return qNext();
  if (R.surah) return markSurah();
  if (R.at >= R.pages.length - 1) return ask(`أتممت ${R.name}؟`, `نسجّل ${R.name} مكتملًا باسمك.`, `data-finished="${R.n}"`, 'نعم، أتممته');
  R.at++;
  if (R.at > R.top) { R.top = R.at; R.p = basePage(R.at); R.a = ''; queueSave(); }
  drawPage();
};
$('prev').onclick = () => { if (R.surah) return undoSurah(); if (R.q) return qDraw(R.at - 1); R.at--; drawPage(); };
$('text').onclick = e => {
  const s = e.target.closest('[data-a]');
  if (!s || !R || R.surah) return;
  if (R.q) { R.top = R.at; R.a = s.dataset.a; moveQ(keyOf(R.a), 1); paintMark(); qStatus(); return; }
  R.top = R.at; R.a = s.dataset.a; R.p = R.page.get(keyOf(R.a)); queueSave(); paintMark(); status();
};
const zoom = d => { fs = Math.min(48, Math.max(20, fs + d)); keep('fs', fs); $('text').style.setProperty('--fs', fs + 'px'); };

/* ---------- المصحف الكامل: لكل قارئ وحده، متصل من الفاتحة إلى الناس ---------- */
// الموضع: k الآية (السورة×1000+الآية)، m هل هي علامة وضعها القارئ، t الوقت، n عدد ختماته
let Q = load('quran', null), PG = null, qt = 0;
const HOME = { k: 1001, m: 0, t: 0, n: 0 };
/** أول آية في كل صفحة لكل عرض؛ وكل صفحة تنتهي بنهاية آية. */
async function loadIndex() { try { PG = PG || await getFile('quran/pages.json'); drawCard(); return true; } catch { return false; } }
const pageOf = k => { let i = 603; while (i && PG[view][i] > k) i--; return i; };
const qPlace = () => pageOf((Q || HOME).k);
const juzOf = k => { let h = 59; while (h && HSTART[h] > k) h--; return (h >> 1) + 1; };
const ayaName = k => `سورة ${SURAHS[Math.floor(k / 1000) - 1]}، آية ${ar(k % 1000)}`;
const qWhere = q => (PG ? `صفحة ${ar(pageOf(q.k) + 1)}، ` : '') + ayaName(q.k);
// عقد محراب يتدلى منه مصباح
const ARCH = `<svg viewBox="0 0 400 176" aria-hidden="true"><g stroke="#e2bd68" stroke-width="2"><path d="M1 178V132C1 66 92 78 142 48C174 29 191 18 200 2C209 18 226 29 258 48C308 78 399 66 399 132V178" style="fill:light-dark(#fdf8ec,#0f3029)" vector-effect="non-scaling-stroke"/></g>
  <path d="M8 178V134C8 76 98 86 146 57C176 39 192 28 200 14C208 28 224 39 254 57C302 86 392 76 392 134V178" fill="none" stroke="#b38a35"/>
  <g fill="#0c5242" stroke="#b38a35" stroke-width="1.5"><path d="M200 15V62M188 84L200 62L212 84" fill="none"/><path d="M184 84H216L210 98C228 106 230 130 212 142H188C170 130 172 106 190 98Z"/><path d="M190 142H210L216 151H184Z"/><path d="M200 105C207 114 209 119 206 125C203 130 197 130 194 125C191 119 193 114 200 105Z" fill="#ffd978" stroke="none"/></g></svg>`;
const qSpot = () => Q && (Q.k > 1001 || Q.m) ? `وقفت عند ${qWhere(Q)}` : 'اقرأ المصحف كاملًا بالتتابع، ونحفظ لك أين توقفت.';
const qButtons = () => `<div class="row"><button type="button" data-do="toc">الفهرس</button><button type="button" data-do="shareQ">انشر الرابط</button>`;
const qStart = () => Q && (Q.k > 1001 || Q.m) ? 'أكمل القراءة' : 'ابدأ القراءة';
const qDone = () => Q && Q.n ? `<p>ختمت القرآن ${times(Q.n)}</p>` : '';
/** الختمة الجارية تأخذ القوس. وبلا ختمة يأخذه المصحف. */
function drawCard() {
  const el = $('quran');
  el.hidden = !state || !!state.active; // قبل وصول الرد لا نعرف هل توجد ختمة، فلا نعرض المصحف مكانها أبدًا
  el.innerHTML = el.hidden ? '' : `${ARCH}<div class="in"><div class="bsm">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div><h2>القرآن الكريم</h2><button class="main" data-do="quran">${qStart()}</button><p>${qSpot()}</p>${qDone()}
    ${qButtons()}<button data-remind="quran">ذكّرني يوميًا</button></div></div>`;
}
/** التعليمات كلها في مكان واحد. أسماء الأزرار هنا كما تظهر في الموقع، فغيّرهما معًا. */
function helpBox() {
  const w = state && state.active ? state.active.w : 0, u = half() ? 'حزب' : 'جزء';
  let no = 0;
  const part = (t, html, open) => `<details${open ? ' open' : ''}><summary><b>${ar(++no)}</b>${t}</summary>${html}</details>`, steps = l => `<ol>${l.map(x => `<li>${x}</li>`).join('')}</ol>`;
  box('<h2>التعليمات</h2><div>' + [
    part('كيف أشارك في الختمة؟', steps([`اضغط على أي ${u} مكتوب تحته «متاح».`, 'اضغط «احجزه وابدأ القراءة». وإن كنت تقرأ من مصحفك فاختر «احجزه، وأقرأ من مصحفي».', 'أول مرة فقط: اختر «قارئ جديد»، واكتب اسمك ورقمًا سريًا من ٤ أرقام، ثم «سجّلني».', `تريد أكثر من ${u}؟ احجز حتى ٣ ${half() ? 'أحزاب' : 'أجزاء'} معًا. وكلما أتممت واحدًا تستطيع حجز غيره.`]), true),
    part('كيف أحفظ أين توقفت؟', '<p>اضغط على آخر آية قرأتها. وللرجوع إليها افتح الموقع واضغط «أكمل قراءتك».</p>'),
    part(`كيف أسجّل أني أتممت ال${u}؟`, `<p>في قسم «قراءتك» اضغط «خيارات»، ثم «أتممت ال${u}». وعندما تكتمل كل ${half() ? 'الأحزاب' : 'الأجزاء'} تُختم الختمة.</p>`),
    part(`لا أستطيع إكمال ال${u}`, `<p>اضغط «خيارات»، ثم «اتركه ليكمله غيري»، فيكمل القارئ التالي من حيث وقفت.${w ? ` وإذا بقي ال${u} ${count(w, 'يومًا واحدًا', 'يومين', 'أيام', 'يومًا')} بلا قراءة أصبح متاحًا لغيرك.` : ''}</p>`),
    part('كيف أتذكّر القراءة كل يوم؟', '<p>في قسم «قراءتك» اضغط «ذكّرني يوميًا»، واختر الوقت، فيُضاف التذكير إلى تقويم جوالك.</p>'),
    part('كيف أدخل من جوال آخر؟', '<p>اضغط «دخول»، ثم «عندي حساب»، واكتب الاسم والرقم السري نفسيهما، فتجد قراءتك كما تركتها.</p>'),
    part('المصحف والتسبيح', '<ul><li><b>ورد سريع:</b> سورة تقرؤها كاملة ثم تضغط «أتممتها». إن ضغطتها بالغلط فاضغط «تراجع» قبل أن تخرج من السورة.</li><li><b>المصحف:</b> لقراءتك الخاصة من الفاتحة إلى الناس، ولا علاقة له بالختمة.</li><li><b>التسبيح:</b> مسبحة تعدّ لك، وترتّب أذكارها من «رتّب الأذكار».</li><li><b>نسبّح معًا:</b> تسبيح الختمة، ويُجمع فيه تسبيح الجميع.</li></ul>'),
    part('نسيت رقمي السري', '<p>اضغط «دخول»، ثم «عندي حساب»، ثم «نسيت الرقم السري»، واختر رقمًا جديدًا. يعمل بعد أن يوافق المشرف.</p>'),
    part('لا أريد أن يظهر اسمي', '<p>اضغط على اسمك في الأعلى، ثم «أخفِ اسمي»، فتظهر للناس باسم «فاعل خير». ويبقى اسمك ظاهرًا للمشرف.</p>'),
    part('أريد ختمة لمتوفى من أهلي', '<p>اضغط «اطلب ختمة لمتوفاك» في آخر الصفحة، واكتب الاسم. تظهر الختمة بعد موافقة المشرف.</p>')
  ].join('') + '</div>');
}
function qMenu() { box(`<h2>القرآن الكريم</h2><p>${qSpot()}</p>${qDone()}<button type="button" class="main" data-do="quran">${qStart()}</button>${qButtons()}<button type="button" data-remind="quran">ذكّرني يوميًا</button></div>`); }
function moveQ(k, m) { Q = { k, m, t: Date.now(), n: Q ? Q.n : 0 }; keep('quran', Q); clearTimeout(qt); qt = setTimeout(sendQ, 8000); }
async function sendQ() {
  clearTimeout(qt);
  if (me && Q && Q.t && !(me.read && me.read[2] >= Q.t)) await call({ do: 'read', ...Q });
}
const fromAccount = r => ({ k: r[0], m: r[1], t: r[2], n: r[3] });
/** قرأ من جهاز آخر بالحساب نفسه: نأخذ الأحدث، ولا نبدّل صفحة مفتوحة. */
function syncQ(r) { if (r && !(R && R.q) && (!Q || r[2] > Q.t)) { Q = fromAccount(r); keep('quran', Q); } }
/** عند الدخول: موضع الحساب أولى من قراءة سابقة بلا حساب، ويبقى ذاك في الفهرس. */
function joinQ(r) {
  if (!r) return void sendQ();
  if (Q && Q.k !== r[0] && !(R && R.q)) keep('back', { k: Q.k, m: Q.m });
  if (R && R.q) return;
  Q = fromAccount(r); keep('quran', Q);
}
/** محتوى صفحة: أسطر المطبوع، أو آياتها نصًا (وقد تمتد بين جزأين). */
async function qLoad(at) {
  const j = juzOf(PG[view][at]);
  if (view !== 'text') { const all = await loadPrint(view, j); return all && all.find(x => x[0] === at + 1); }
  const j2 = at < 603 ? juzOf(PG.text[at + 1] - 1) : 30, v = await loadJuz(j2 > j ? [j, j2] : [j], true);
  return v && v.filter(r => r[2] === at + 1);
}
async function openQuran(k, m) {
  showReader('القرآن الكريم');
  again = () => openQuran(k, m);
  const no = opening;
  if (!await loadIndex()) return no === opening && loadFail();
  if (no !== opening || $('reader').hidden) return;
  if (k) await jumpQ(k, m); else await qDraw(qPlace(), true);
}
/** انتقال من الفهرس: يصير هو موضع القراءة، ويُحفظ السابق ليرجع إليه. */
function jumpQ(k, m = 0) {
  if (Q && Q.k !== k && (Q.k > 1001 || Q.m)) keep('back', { k: Q.k, m: Q.m });
  moveQ(k, m);
  return qDraw(qPlace(), true);
}
let drawing = 0;
async function qDraw(at, top) {
  const no = opening, mine = ++drawing, v = view, slow = setTimeout(() => { if (mine === drawing) $('text').textContent = 'جارٍ فتح الصفحة…'; }, 400);
  const data = await qLoad(at);
  clearTimeout(slow);
  if (no !== opening || mine !== drawing || v !== view || $('reader').hidden) return;
  if (!data) { again = () => qDraw(at, top); return loadFail(); }
  const q = Q || HOME, print = v !== 'text';
  R = { q: true, at, top: top || !R ? at : R.top, k: PG[v][at], a: q.m ? `${Math.floor(q.k / 1000)}:${q.k % 1000}` : '', page: { has: Boolean } };
  $('text').innerHTML = print ? printPage(data) : ayat(data, '');
  $('text').style.setProperty('--fs', fs + 'px');
  paintMark();
  $('rt').textContent = `سورة ${SURAHS[Math.floor((at === R.top && !q.m ? q.k : R.k) / 1000) - 1]}`;
  $('pn').textContent = `صفحة ${ar(at + 1)} من ٦٠٤`;
  $('prev').disabled = !at; $('next').disabled = false; $('next').textContent = at === 603 ? 'أتممت الختمة' : 'التالية';
  $('page').scrollTop = 0; $('toc').hidden = false;
  const el = !print && at === R.top && q.k !== R.k && $('text').querySelector(`[data-a="${Math.floor(q.k / 1000)}:${q.k % 1000}"]`);
  if (el) el.scrollIntoView({ block: 'center' });
  qStatus();
  if (!load('hint', 0)) { keep('hint', 1); toast('اضغط على أي آية لتضع علامتك عندها'); }
  if (at < 602) qLoad(at + 2); // نجهّز ما بعدها قبل الوصول إليه
}
function qStatus() { $('rs').textContent = `الجزء ${ar(juzOf(R.k))}` + ($('text').querySelector('.mark') ? `، علامتك ${ar(R.a.split(':')[1])}` : ''); }
async function qNext() {
  if (R.at === 603) return ask('أتممت القرآن كاملًا؟', 'نسجّل لك ختمة، ونعيدك إلى سورة الفاتحة.', 'data-do="khatm"', 'نعم، أتممت الختمة');
  const from = R.top;
  await qDraw(R.at + 1);
  if (R && R.q && R.at > from) { R.top = R.at; R.a = ''; moveQ(R.k, 0); paintMark(); qStatus(); }
}
function khatm() {
  const n = (Q ? Q.n : 0) + 1;
  moveQ(1001, 0); Q.n = n; keep('quran', Q); keep('back', null);
  closeReader();
  box(`<h2>مبارك، ختمت القرآن الكريم</h2><p class="dua">${dua({ g: 'k' })}</p><p>عدد ختماتك: <b>${ar(n)}</b></p>${me ? '' : '<p class="soft">سجّل اسمك ليبقى موضعك محفوظًا على أي جهاز.</p>'}`);
}
let tocBy = 's';
async function tocBox() {
  if (!await loadIndex()) return toast('تعذّر فتح الفهرس، تأكد من الاتصال');
  const cur = R && R.q ? R.k : (Q || HOME).k, back = load('back', null), s = Math.floor(cur / 1000), j = juzOf(cur);
  const item = (k, name, on) => `<button type="button" data-go="${k}"${on ? ' aria-current="true"' : ''}><b>${name}</b><span>صفحة ${ar(pageOf(k) + 1)}</span></button>`;
  box(`<h2 tabindex="-1" autofocus style="outline:0">فهرس المصحف</h2>${back ? `<button type="button" data-do="backQ">ارجع إلى موضعك السابق: ${qWhere(back)}</button>` : ''}
    <form class="goto"><label>اذهب إلى صفحة<input name="p" id="gp" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="١ إلى ٦٠٤"></label><button class="main">اذهب</button><p class="err" role="alert"></p></form>
    <div class="pick3"><button type="button" data-toc="s" aria-pressed="${tocBy === 's'}">السور</button><button type="button" data-toc="j" aria-pressed="${tocBy === 'j'}">الأجزاء</button></div>
    <div class="toc">${tocBy === 's' ? SURAHS.map((n, i) => item((i + 1) * 1000 + 1, `${ar(i + 1)}. ${n}`, i + 1 === s)).join('') : Array.from({ length: 30 }, (_, i) => item(HSTART[i * 2], `الجزء ${ar(i + 1)}`, i + 1 === j)).join('')}</div>`);
  onForm(async v => {
    const p = +v.p.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660);
    if (!(p >= 1 && p <= 604)) return 'اكتب رقمًا من ١ إلى ٦٠٤';
    goQ(PG[view][p - 1]);
  });
}
function goQ(k, m) { shutBox(); if (R && R.q) jumpQ(k, m); else openQuran(k, m); }
const shareQ = () => shareLink('المصحف', 'اقرأ القرآن الكريم كاملًا، ويحفظ لك الموقع أين توقفت:', 'quran');
async function shareLink(name, t, id) {
  const url = link({ id });
  if (navigator.share) try { return await navigator.share({ text: t, url }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${t}\n${url}`); toast('نُسخ الرابط، الصقه حيث تحب'); }
  catch { box(`<h2>رابط ${name}</h2><p dir="ltr" style="overflow-wrap:anywhere">${esc(url)}</p>${wa(`${t}\n${url}`, 'أرسل للواتساب')}`); }
}

/* ---------- تذكير يومي في تقويم الجوال ---------- */
/** يعيد رابط تقويم Google وملف ics لموعد يومي؛ التوقيت محلي كما اختاره القارئ. */
function dailyEvent({ time, days, title, text, url }) {
  const [h, m] = time.split(':').map(Number), s = new Date();
  s.setHours(h, m, 0, 0);
  if (s <= new Date()) s.setDate(s.getDate() + 1);
  const f = d => `${iso(d).replace(/-/g, '')}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`;
  const e = new Date(s); e.setMinutes(e.getMinutes() + 15);
  const rule = 'FREQ=DAILY' + (days ? `;COUNT=${days}` : ''), from = f(s), to = f(e), body = `${text}\n${url}`;
  const google = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: title, details: body, dates: `${from}/${to}`, ctz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Muscat', recur: 'RRULE:' + rule });
  const t = v => v.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//khatma//AR', 'BEGIN:VEVENT', `UID:${id}@khatma`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${from}`, `DTEND:${to}`, `RRULE:${rule}`, `SUMMARY:${t(title)}`, `DESCRIPTION:${t(body)}`, `URL:${url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${t(title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  // المواصفة: لا يزيد السطر عن ٧٥ بايت، والحرف العربي بايتان
  const fold = l => { let out = '', n = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (n + b > 74) { out += '\r\n '; n = 1; } out += c; n += b; } return out; };
  return { google, ics: lines.map(fold).join('\r\n') + '\r\n' };
}
function remindBox(what) {
  const own = what === 'quran', a = state && state.active, old = load('remind', '20:00');
  box(`<h2>ذكّرني يوميًا</h2><p>نضيف موعدًا يوميًا إلى تقويم جوالك، فينبّهك حتى لو كان الموقع مغلقًا.</p>
    <form><label>وقت التذكير<input type="time" name="time" id="rtime" value="${esc(old)}" required></label>
    <label>المدة<select name="days" id="rdays">${[[0, 'دائمًا'], [7, 'أسبوع'], [30, '٣٠ يومًا']].map(([v, t]) => `<option value="${v}"${v === (own ? 0 : 7) ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
    <p class="err" role="alert"></p><button class="main">التالي</button></form>`);
  onForm(async v => {
    if (!/^\d\d:\d\d$/.test(v.time)) return 'اختر الوقت';
    keep('remind', v.time);
    const ev = dailyEvent({ time: v.time, days: +v.days, title: own ? 'وردك من القرآن الكريم' : 'أكمل جزأك من ختمة القرآن', text: own ? 'أكمل من حيث توقفت:' : 'افتح الختمة وأكمل قراءتك:', url: link(own ? { id: 'quran' } : a) });
    const file = URL.createObjectURL(new Blob([ev.ics], { type: 'text/calendar;charset=utf-8' }));
    box(`<h2>اختر تقويمك</h2><a class="btn main" target="_blank" rel="noopener" href="${esc(ev.google)}">تقويم Google (أغلب أجهزة أندرويد)</a><p class="soft">يفتح الموعد جاهزًا، فاضغط «حفظ». وقد ينبّهك قبل الوقت بدقائق حسب إعداد تقويمك.</p>
      <a class="btn" id="icsA" download="khatma.ics" href="${file}">تقويم آيفون أو سامسونج</a><p class="soft">ينزل ملف صغير، افتحه واضغط «إضافة». لإيقاف التذكير احذف الموعد من التقويم.</p>`);
  });
}

/* ---------- العرض والوضع الداكن ---------- */
let theme = load('theme', 'auto');
const applyTheme = () => { if (theme !== 'auto') document.documentElement.dataset.theme = theme; };
applyTheme();
function lookBox() {
  const on = (a, b) => ` aria-pressed="${a === b}"`;
  box(`<h2>المظهر والمصحف</h2><h3>الوضع</h3><div class="pick3">${[['light', 'فاتح'], ['dark', 'داكن'], ['auto', 'حسب الجهاز']].map(([v, t]) => `<button type="button" data-theme-set="${v}"${on(v, theme)}>${t}</button>`).join('')}</div>
    <h3>صفحات القراءة</h3><div class="pickv">${VIEWS.map(([v, t, d]) => `<button type="button" data-view="${v}"${on(v, view)}><b>${t}</b><small>${d}</small></button>`).join('')}</div>
    ${view === 'text' ? '<h3>حجم الخط</h3><div class="pick3"><button type="button" data-zoom="-3">أصغر</button><button type="button" data-zoom="3">أكبر</button></div>' : ''}
    <p class="soft">موضع توقفك محفوظ مهما غيّرت المصحف.</p>`);
}
// سحب الصفحة كالمصحف: إلى اليمين للتالية وإلى اليسار للسابقة
let tx = null;
$('page').addEventListener('touchstart', e => { tx = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
$('page').addEventListener('touchend', e => {
  if (!tx || !R || R.surah) return;
  const dx = e.changedTouches[0].clientX - tx[0], dy = e.changedTouches[0].clientY - tx[1];
  if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) turn(dx > 0);
});
const turn = fwd => { if (fwd ? R.at < (R.q ? 603 : R.pages.length - 1) : R.at > 0) $(fwd ? 'next' : 'prev').click(); };
addEventListener('keydown', e => { if (R && !R.surah && !$('dlg').open && !$('reader').hidden && /^Arrow(Left|Right)$/.test(e.key)) turn(e.key === 'ArrowLeft'); });

/* ---------- الأزرار ---------- */
async function take(n, paper) {
  if (!me) return enterBox(() => take(n, paper));
  const id = state.active && state.active.id;
  if (!await act({ do: 'take', id, j: n })) return;
  if (paper) { shutBox(); toast(`${juzNo(n)} محجوز لك. حدّث موضعك من «خيارات»`); } else openReader(n);
}
async function finish(n) {
  clearTimeout(st);
  const r = await act({ do: 'done', id: state.active && state.active.id, j: n });
  if (!r) return;
  keep('pend', null);
  closeReader();
  const c = r.closed && state.done.find(x => x.id === r.closed);
  if (c) return pastBox(c, true, r.started);
  shutBox(); toast(`تقبّل الله منك. اكتمل ${juzNo(n)}`);
}
// «إدخال» في خانة الذكر الجديد يضيفه، ولا يحفظ النموذج كله
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'newz') { e.preventDefault(); addRow(); } });
$('findQ').addEventListener('input', () => { if (state) drawTabs(); });
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset, id = state && state.active && state.active.id;
  if (d.juz) juzBox(+d.juz);
  else if (d.take) take(+d.take, d.paper);
  else if (d.read) openReader(+d.read);
  else if (d.finish) ask(`أتممت ${juzNo(d.finish)}؟`, `نسجّل ${juzNo(d.finish)} مكتملًا باسمك.`, `data-finished="${d.finish}"`, 'نعم، أتممته');
  else if (d.finished) finish(+d.finished);
  else if (d.leave) ask(`تترك ${juzNo(d.leave)}؟`, 'يبقى موضع توقفك محفوظًا ليكمل منه قارئ آخر.', `data-left="${d.leave}"`, 'نعم، اتركه');
  else if (d.left) { await act({ do: 'leave', id, j: +d.left }, 'أصبح متاحًا لغيرك') && shutBox(); }
  else if (d.free) ask('متأكد؟', state.active.j[d.free - 1].s === 2 ? 'يعود متاحًا من أوله، ويُلغى تسجيل إتمامه.' : 'يصبح متاحًا لقارئ آخر، ويُحفظ موضع التوقف.', `data-freed="${d.free}"`, 'نعم');
  else if (d.freed) { await act({ do: 'free', id, j: +d.freed }, 'أصبح متاحًا') && shutBox(); }
  else if (d.name) nameBox('edit', [...state.actives, ...state.queue].find(c => c.id === d.name));
  else if (d.ask) nameBox('accept', asks.find(x => x.id === d.ask));
  else if (d.surah) openSurah(d.surah);
  else if (d.bead) tapBead();
  else if (d.do === 'tasbih') tasbihBox();
  else if (d.do === 'zikr') zikrBox();
  else if (d.do === 'round') roundBox();
  else if (d.do === 'roundAdd') addRow();
  else if (d.do === 'roundReset') saveRound(null);
  else if (d.mv) moveRow(b);
  else if (d.do === 'shareZ') shareLink('المسبحة', 'سبّح معنا، والموقع يعدّ لك:', 'tasbih');
  else if (d.do === 'asks') asksBox();
  else if (d.do === 'suggest') me ? nameBox('suggest') : enterBox(() => nameBox('suggest'));
  else if (d.do === 'hide') { await act({ do: 'hide', hide: !me.hide }, me.hide ? 'سيظهر اسمك للقرّاء' : 'ستظهر باسم «فاعل خير»') && shutBox(); }
  else if (d.remind) remindBox(d.remind);
  else if (d.late) lateDo(d.late.split('/'));
  else if (d.do === 'seen') act({ do: 'seen' });
  else if (d.do === 'help') helpBox();
  else if (d.do === 'retry') { waitCard('<p>جارٍ التحميل…</p>'); tries = 2; refresh(); }
  else if (d.do === 'waits') toast('هذه الختمة في الانتظار، وتبدأ بعد اكتمال ختمة جارية');
  else if (d.do === 'qMenu') qMenu();
  else if (d.do === 'quran') { shutBox(); openQuran(); }
  else if (d.do === 'toc') tocBox();
  else if (d.toc) { tocBy = d.toc; tocBox(); }
  else if (d.go) goQ(+d.go);
  else if (d.do === 'backQ') { const b0 = load('back', null); goQ(b0.k, b0.m); }
  else if (d.do === 'khatm') khatm();
  else if (d.do === 'shareQ') shareQ();
  else if (d.do === 'again') again && again();
  else if (d.do === 'look') lookBox();
  else if (d.themeSet) { theme = d.themeSet; keep('theme', theme); if (theme === 'auto') delete document.documentElement.dataset.theme; applyTheme(); lookBox(); }
  else if (d.view) { await changeView(d.view); lookBox(); }
  else if (d.zoom) zoom(+d.zoom);
  else if (d.pick) { $('findQ').value = ''; select(d.pick); }
  else if (d.start) { const r = await act({ do: 'start', id: d.start }, 'بدأت الختمة'); if (r) { shutBox(); select(d.start); } }
  else if (d.up) { await act({ do: 'up', id: d.up }, 'تقدّم في الترتيب') && shutBox(); }
  else if (d.del) ask('تحذف الاسم؟', 'لن تُقام ختمة بهذا الاسم.', `data-deleted="${d.del}"`, 'نعم، احذفه');
  else if (d.deleted) { await act({ do: 'remove', id: d.deleted }, 'حُذف الاسم') && shutBox(); }
  else if (d.again) againBox(state.done.find(c => c.id === d.again));
  else if (d.past) pastBox(state.done.find(c => c.id === d.past));
  else if (d.user) userBox(users.find(u => u.id === d.user));
  else if (d.ok) { await act({ do: 'approve', user: d.ok, code: users.find(u => u.id === d.ok).code }, 'تمت الموافقة، ويظهر له الإشعار في الموقع') && usersBox(); }
  else if (d.no) { await act({ do: 'reject', user: d.no }, 'رُفض الطلب') && usersBox(); }
  else if (d.adm) { await act({ do: 'admin', user: d.adm }) && usersBox(); }
  else if (d.block) { await act({ do: 'block', user: d.block }) && usersBox(); }
  else if (d.do === 'forgot') forgotBox($('fname') ? $('fname').value : '');
  else if (d.do === 'mypin') myPinBox();
  else if (d.enter) enterForm(d.enter === 'new', d.enter === 'old' && asked ? asked.name : '');
  else if (d.do === 'unask') { asked = null; keep('asked', null); notice(); }
  else if (d.do === 'close') shutBox();
  else if (d.do === 'enter') enterBox(after);
  else if (d.do === 'add') nameBox('add');
  else if (d.do === 'users') usersBox();
  else if (d.do === 'out') { letGo(); await sendTaps(); await sendQ(); await act({ do: 'out' }); me = null; at = null; names = {}; hidePlaces(); keep('me', null); keep('pend', null); Q = null; keep('quran', null); keep('back', null); taps = {}; keep('taps', taps); keep('zikr', null); keep('beadAll', null); draw(); shutBox(); }
  else if (d.do === 'copy') { try { await navigator.clipboard.writeText(shareText()); toast('نُسخت الدعوة'); } catch { toast('تعذّر النسخ، استخدم زر الواتساب'); } }
  else if (d.do === 'any') {
    const J = state.active.j, i = J.findIndex((x, i) => x.s === 0 && x.p > first(i)), k = i >= 0 ? i : J.findIndex(x => x.s === 0);
    if (k < 0) toast('كل الأجزاء محجوزة الآن، بارك الله فيك'); else juzBox(k + 1);
  }
  else if (b.id === 'who') me ? box(`<h2>${esc(me.name)}</h2><p>أتممت ${juzCount(me.count)} حتى الآن.${me.admin ? ' أنت مشرف.' : ''}</p><button type="button" data-do="hide">${me.hide ? 'أظهر اسمي للقرّاء' : 'أخفِ اسمي (فاعل خير)'}</button><button type="button" data-do="mypin">غيّر رقمي السري</button><button type="button" data-do="out">تسجيل الخروج</button>`) : enterBox();
});

/* ---------- البداية ---------- */
const typing = () => $('dlg').open || !$('reader').hidden;
const waitCard = html => { $('sum').className = 'arch'; $('sum').innerHTML = `${ARCH}<div class="in"><div class="bsm">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div><div style="min-height:170px">${html}</div></div>`; };
let tries = 0, retryT = 0;
async function refresh() {
  checkAsked(); clearTimeout(retryT);
  const r = await call({ do: me && me.admin ? 'me' : 'state' });
  if (!r.error) tries = 0;
  if (!r.error || state) return;
  // لم تصل أي حالة بعد: نعيد المحاولة وحدنا مرتين، ثم نترك الزر للقارئ
  if (tries++ < 2) { retryT = setTimeout(refresh, tries * 2000); return; }
  waitCard(`<p><b>تعذّر تحميل الختمة</b></p><p>${esc(r.error)}</p><button class="main" data-do="retry">أعد المحاولة</button>`);
}
/** الجوال قد يحتفظ بنسخة قديمة من الموقع: نسأل عن الأحدث، ونعيد التحميل مرة واحدة إن وُجدت. */
const MY_V = +((document.currentScript && document.currentScript.src.match(/v=(\d+)/)) || [])[1] || 0;
let checkedAt = 0;
async function freshen() {
  if (!LIVE || !MY_V || Date.now() - checkedAt < 600000) return;
  checkedAt = Date.now();
  try {
    const t = await (await fetch(location.href.split('#')[0], { cache: 'reload' })).text(), v = +(t.match(/app\.js\?v=(\d+)/) || [])[1] || 0;
    if (v <= MY_V || typing() || sessionStorage.khatmaV === String(v)) return;
    sessionStorage.khatmaV = v; location.reload();
  } catch {}
}
(async () => {
  if (location.hash === '#read') history.replaceState(null, '', location.pathname + location.search);
  if (!LIVE) { $('demo').hidden = false; seedDemo(); }
  notice();
  // آخر حالة معروفة تظهر فورًا، ثم يحدّثها رد الخادم
  const last = LIVE && load('last', null);
  if (last && last.actives && (!pick || last.actives.some(c => c.id === pick))) { const want = pick; state = last; choose(null); draw(); pick = want; }
  else {
    $('whoN').textContent = me ? me.name : 'دخول';
    waitCard('<p>جارٍ التحميل…</p>');
  }
  window.booted = true;
  if (asksQuran) openQuran(); else loadIndex();
  await refresh();
  if (asksZikr && state) zikrBox();
  if (me) { await call({ do: 'me' }); flush(); sendTaps(); sendQ(); }
  freshen();
  setTimeout(warmUp, 800);
  setInterval(() => { if (!document.hidden && !typing()) refresh(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { letGo(); flush(); sendQ(); if (Object.keys(taps).length) sendTaps(); } else if (!typing()) { refresh(); freshen(); } });
  addEventListener('online', () => { flush(); sendTaps(); sendQ(); });
  $('dlg').addEventListener('close', () => { if ($('dlg').open) return; bead = null; if (state && $('reader').hidden) { choose(); draw(); } if (Object.keys(taps).length) sendTaps(); });
})();
}
