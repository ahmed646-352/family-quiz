{
const SURAHS = ["الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"];
const LIVE = !!API_URL;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const load = (k, d) => { try { return JSON.parse(localStorage['khatma.' + k]) ?? d; } catch { return d; } };
const keep = (k, v) => { try { localStorage['khatma.' + k] = JSON.stringify(v); } catch {} };

let state = null, me = load('me', null), busy = false;
const juzNo = n => `الجزء ${ar(n)}`;
const title = c => (c.g === 'm' ? 'المرحوم ' : c.g === 'f' ? 'المرحومة ' : '') + c.n;
const stop = x => `صفحة ${ar(x.p)}` + (x.a ? `، ${SURAHS[x.a.split(':')[0] - 1]} آية ${ar(x.a.split(':')[1])}` : '');
const pages = i => LAST[i] - FIRST[i] + 1;
const readPages = (x, i) => x.s === 2 ? pages(i) : x.p ? x.p - FIRST[i] : 0;
const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${ar(n)} ${few}` : `${ar(n)} ${many}`;
const juzCount = n => n === 0 ? 'لا أجزاء' : count(n, 'جزء واحد', 'جزآن', 'أجزاء', 'جزءًا');
const ago = t => {
  const m = Math.floor((Date.now() - t) / 6e4);
  if (m < 2) return 'الآن';
  if (m < 60) return 'قبل ' + count(m, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة');
  if (m < 1440) return 'قبل ' + count(Math.floor(m / 60), 'ساعة', 'ساعتين', 'ساعات', 'ساعة');
  return 'قبل ' + count(Math.floor(m / 1440), 'يوم', 'يومين', 'أيام', 'يومًا');
};
const day = t => new Date(t).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
const dua = c => c.g === 'f'
  ? 'اللهم اغفر لها وارحمها، وعافها واعفُ عنها، وأكرم نزلها، ووسّع مدخلها، واجعل ثواب ما قرأناه نورًا لها في قبرها ورفعةً في درجاتها.'
  : c.g === 'm' ? 'اللهم اغفر له وارحمه، وعافه واعفُ عنه، وأكرم نزله، ووسّع مدخله، واجعل ثواب ما قرأناه نورًا له في قبره ورفعةً في درجاته.'
  : 'اللهم تقبّل منا هذه الختمة، واجعل ثوابها صدقةً عمّن نويناها له، واغفر لنا وله وارحمنا أجمعين.';

/* ---------- الاتصال ---------- */
async function call(req) {
  const body = { ...req };
  if (me && !['state', 'enter'].includes(req.do)) { body.uid = me.uid; body.token = me.token; }
  let r;
  if (LIVE) {
    try { r = await (await fetch(API_URL, { method: 'POST', body: JSON.stringify(body) })).json(); }
    catch { r = { error: 'لا يوجد اتصال، حاول مرة أخرى', offline: true }; }
  } else r = demoCall(body);
  if (r.state) { state = r.state; draw(); }
  if (r.me && me && r.me.uid === me.uid) { Object.assign(me, r.me); keep('me', me); draw(); }
  if (r.code === 'auth') { me = null; keep('me', null); draw(); }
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
  const a = state.active, url = location.href.split(/[?#]/)[0];
  if (!a) return `ختمة وصدقة\n${url}`;
  const free = a.j.map((x, i) => x.s === 0 ? ar(i + 1) : 0).filter(Boolean), d = a.j.filter(x => x.s === 2).length;
  return `ختمة قرآن صدقةً عن ${title(a)}\nأتممنا ${ar(d)} من ٣٠ جزءًا.\n` + (free.length ? `الأجزاء المتاحة: ${free.join('، ')}\n` : 'كل الأجزاء محجوزة، بارك الله فيكم.\n') + `احجز جزءك واقرأ:\n${url}`;
}
const wa = (t, label) => `<a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(t)}">${label}</a>`;

function draw() {
  if (!state) return;
  const a = state.active, admin = me && me.admin;
  $('who').textContent = me ? me.name : 'دخول';
  if (a) {
    const my = me ? a.j.findIndex(x => x.s === 1 && x.u === me.uid) : -1;
    const d = a.j.filter(x => x.s === 2).length, all = a.j.reduce((s, x, i) => s + readPages(x, i), 0), tot = a.j.reduce((s, x, i) => s + pages(i), 0);
    $('sum').innerHTML = `<p>نختم القرآن صدقةً عن</p><h1>${esc(title(a))}</h1>
      <div class="track"><i style="width:${all / tot * 100}%"></i></div>
      <p>اكتمل ${ar(d)} من ٣٠ جزءًا</p>
      <div class="row">${my < 0 ? '<button class="main" data-do="any">احجز جزءًا</button>' : `<button class="main" data-read="${my + 1}">أكمل قراءتك</button>`}${wa(shareText(), 'أرسل للواتساب')}<button data-do="copy">نسخ</button></div>`;
    $('grid').innerHTML = a.j.map((x, i) => {
      const mine = me && x.u === me.uid && x.s === 1, label = x.s === 2 ? 'اكتمل' : x.s === 1 ? (mine ? 'معك' : x.n) : x.p > FIRST[i] ? 'يُكمَل' : 'متاح';
      const full = x.s === 2 ? `اكتمل، ${x.n}` : x.s === 1 ? `يقرؤه ${x.n}، وقف عند ${stop(x)}` : x.p > FIRST[i] ? `متاح، يُكمل من ${stop(x)}` : 'متاح';
      return `<button class="s${x.s}" data-juz="${i + 1}" aria-label="${esc(juzNo(i + 1) + '، ' + full)}">${x.s < 2 ? `<i style="height:${readPages(x, i) / pages(i) * 100}%"></i>` : ''}<b>${ar(i + 1)}</b><span>${esc(label)}</span></button>`;
    }).join('');
  } else {
    $('sum').innerHTML = `<h1>${state.done.length ? 'اكتملت كل الختمات' : 'لم تبدأ ختمة بعد'}</h1><p>${admin ? 'أضف اسم من تريدون الختمة صدقةً عنه لتبدأ.' : state.done.length ? 'تقبّل الله منكم. تبدأ ختمة جديدة حين يضيف المشرف اسمًا.' : 'أول من يسجّل يصبح المشرف، ويضيف الأسماء.'}</p>
      ${admin ? '<button class="main" data-do="add">أضف اسمًا</button>' : me ? '' : '<button class="main" data-do="enter">دخول</button>'}`;
    $('grid').innerHTML = '';
  }

  const J = a ? a.j.map((x, i) => ({ ...x, i })) : [], mine = me ? J.filter(x => x.s === 1 && x.u === me.uid) : [];
  $('mine').hidden = !mine.length;
  $('mine').innerHTML = '<h2>قراءتك</h2><ul>' + mine.map(x => `<li><div><b>${juzNo(x.i + 1)}</b><small>وقفت عند ${stop(x)}</small></div><div class="row"><button class="main" data-read="${x.i + 1}">أكمل القراءة</button><button data-juz="${x.i + 1}">خيارات</button></div></li>`).join('') + '</ul>';

  const now = J.filter(x => x.s === 1 && !(me && x.u === me.uid)), left = J.filter(x => x.s === 0 && x.p > FIRST[x.i]);
  $('now').hidden = !now.length && !left.length;
  $('now').innerHTML = '<h2>أين توقف القرّاء</h2><ul>' +
    now.sort((x, y) => y.t - x.t).map(x => `<li><div><b>${esc(x.n)}</b><small>${stop(x)}</small></div><div>${juzNo(x.i + 1)}<small>${ago(x.t)}</small></div></li>`).join('') +
    left.map(x => `<li><div><b>${juzNo(x.i + 1)} ينتظر من يكمله</b><small>من ${stop(x)}</small></div><button data-juz="${x.i + 1}">أكمله</button></li>`).join('') + '</ul>';

  $('queue').innerHTML = '<h2>الختمات القادمة</h2>' + (state.queue.length
    ? '<ul>' + state.queue.map((c, i) => `<li><div><b>${esc(title(c))}</b>${i ? '' : '<small>تبدأ فور اكتمال الختمة الحالية</small>'}</div>${admin ? `<button data-name="${c.id}">تعديل</button>` : ''}</li>`).join('') + '</ul>'
    : '<p class="soft">لا توجد أسماء في الانتظار.</p>') +
    (admin ? '<div class="row"><button data-do="add">أضف اسمًا</button>' + (a ? `<button data-name="${a.id}">عدّل الاسم الحالي</button>` : '') + '<button data-do="users">القرّاء</button></div>' : '');
  $('past').innerHTML = '<h2>ختمات اكتملت</h2>' + (state.done.length
    ? '<ul>' + state.done.map(c => `<li><div><b>${esc(title(c))}</b><small>${day(c.e)}</small></div><button data-past="${c.id}">الدعاء</button></li>`).join('') + '</ul>'
    : '<p class="soft">ستظهر هنا بعد أول ختمة.</p>');
}

/* ---------- النوافذ ---------- */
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
  box(`<h2>دخول القارئ</h2><p class="soft">اكتب اسمك ورقمًا سريًا تختاره. إن كنت جديدًا نسجّلك مباشرة.</p>
    <form><label>الاسم<input name="name" id="fname" maxlength="30" autocomplete="off" required></label>
    <label>الرقم السري (٤ إلى ٦ أرقام)<input name="pin" id="fpin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" required></label>
    <p class="err" role="alert"></p><button class="main">دخول</button></form>`);
  const go = async (v, create) => {
    const r = await call({ do: 'enter', name: v.name, pin: v.pin, create });
    if (r.error) return r.error;
    if (r.fresh) {
      box(`<h2>قارئ جديد؟</h2><p>لا يوجد قارئ باسم «${esc(v.name)}». هل نسجّلك بهذا الاسم؟ سيظهر اسمك لبقية القرّاء. احفظ رقمك السري، فهو طريقك للدخول من أي جهاز.</p>
        <form><p class="err" role="alert"></p><button class="main">نعم، سجّلني</button></form><button type="button" data-do="enter">لا، أعدّل الاسم</button>`);
      onForm(() => go(v, true));
      return;
    }
    me = { ...r.me, token: r.token }; keep('me', me); draw(); shutBox();
    toast(me.admin && create ? `أهلًا ${me.name}، أنت المشرف` : `أهلًا ${me.name}`);
    if (after) { const f = after; after = null; f(); }
  };
  onForm(v => go(v, false));
}

function juzBox(n) {
  const a = state.active, x = a && a.j[n - 1], i = n - 1;
  if (!x) return;
  const mine = me && x.u === me.uid, head = `<h2>${juzNo(n)}</h2><p class="soft">من صفحة ${ar(FIRST[i])} إلى ${ar(LAST[i])}</p>`;
  const team = x.c.length ? `<p>قرأ فيه: ${x.c.map(esc).join('، ')}</p>` : '';
  const adm = me && me.admin && (x.s === 2 || x.s === 1 && !mine)
    ? `<button type="button" class="danger" data-free="${n}">${x.s === 2 ? 'أعد فتح الجزء (للمشرف)' : 'حرّر الجزء لقارئ آخر (للمشرف)'}</button>` : '';
  if (x.s === 2) return box(`${head}<p>اكتمل بقراءة <b>${esc(x.n)}</b>، ${ago(x.t)}.</p>${team}${adm}`);
  if (x.s === 1 && !mine) return box(`${head}<p>يقرؤه <b>${esc(x.n)}</b>، ووقف عند ${stop(x)}، ${ago(x.t)}.</p>${team}${adm}`);
  if (x.s === 0) return box(`${head}<p>${x.p > FIRST[i] ? `قُرئ بعضه، وتكمله من ${stop(x)}.` : 'هذا الجزء متاح.'}</p>${team}<button type="button" class="main" data-take="${n}">احجزه وابدأ القراءة</button><button type="button" data-take="${n}" data-paper="1">احجزه، وأقرأ من مصحفي</button>`);
  let o = ''; for (let p = FIRST[i]; p <= LAST[i]; p++) o += `<option value="${p}"${p === x.p ? ' selected' : ''}>صفحة ${ar(p)}</option>`;
  box(`${head}<button type="button" class="main" data-read="${n}">أكمل القراءة هنا</button>
    <form><label>تقرأ من مصحفك؟ أين وقفت؟<select name="p" id="fp">${o}</select></label><p class="err" role="alert"></p><button class="main">احفظ موضع التوقف</button></form>
    <button type="button" data-finish="${n}">أتممت الجزء</button>
    <button type="button" class="danger" data-leave="${n}">اتركه ليكمله غيري</button>`);
  onForm(async v => {
    const r = await call({ do: 'save', id: a.id, j: n, p: v.p, a: '' });
    if (r.error) return r.error;
    shutBox(); toast('حُفظ موضع التوقف');
  });
}

const ask = (h, p, attr, label) => box(`<h2>${h}</h2><p>${p}</p><button type="button" class="main" ${attr}>${label}</button>`);

function nameBox(c) {
  const g = c ? c.g : 'm', q = c && state.queue.findIndex(x => x.id === c.id);
  box(`<h2>${c ? 'تعديل الاسم' : 'ختمة صدقةً عن'}</h2>
    <form><label>الاسم<input name="name" id="cname" maxlength="60" value="${c ? esc(c.n) : ''}" required autocomplete="off"></label>
    <label>اللقب والدعاء<select name="g" id="cg">${[['m', 'المرحوم'], ['f', 'المرحومة'], ['n', 'بدون لقب']].map(([v, t]) => `<option value="${v}"${v === g ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
    <p class="err" role="alert"></p><button class="main">${c ? 'احفظ' : 'أضف'}</button></form>
    ${c && q > 0 ? `<button type="button" data-up="${c.id}">قدّمه في الترتيب</button>` : ''}
    ${c && q >= 0 ? `<button type="button" class="danger" data-del="${c.id}">احذفه من القائمة</button>` : ''}`);
  onForm(async v => {
    const r = await call({ do: c ? 'rename' : 'add', id: c && c.id, ...v });
    if (r.error) return r.error;
    shutBox(); toast(c ? 'حُفظ الاسم' : 'أُضيف الاسم');
  });
}

let users = [];
async function usersBox() {
  const r = await act({ do: 'users' });
  if (!r) return;
  users = r.users.sort((x, y) => y.a - x.a || x.n.localeCompare(y.n, 'ar'));
  box('<h2>القرّاء</h2><ul>' + users.map(u => `<li><div><b>${esc(u.n)}</b><small>${[u.a && 'مشرف', u.x && 'موقوف', 'أتم ' + juzCount(u.c)].filter(Boolean).join('، ')}</small></div><button type="button" data-user="${u.id}">خيارات</button></li>`).join('') + '</ul>');
}
function userBox(u) {
  const self = u.id === me.uid;
  box(`<h2>${esc(u.n)}</h2><form><label>رقم سري جديد<input name="pin" id="npin" inputmode="numeric" maxlength="6" required autocomplete="off"></label><p class="err" role="alert"></p><button class="main">غيّر الرقم السري</button></form>` +
    (self ? '' : `<button type="button" data-adm="${u.id}">${u.a ? 'ألغِ الإشراف' : 'اجعله مشرفًا'}</button><button type="button" class="danger" data-block="${u.id}">${u.x ? 'أعد تفعيل الحساب' : 'أوقف الحساب'}</button>`));
  onForm(async v => { const r = await call({ do: 'pin', user: u.id, pin: v.pin }); if (r.error) return r.error; shutBox(); toast('تغيّر الرقم السري'); });
}
function pastBox(c, fresh) {
  const t = `اكتملت بحمد الله ختمة القرآن صدقةً عن ${title(c)}.\n${dua(c)}` + (fresh && state.active ? `\n\nوبدأنا ختمة جديدة صدقةً عن ${title(state.active)}، احجز جزءك:\n${location.href.split(/[?#]/)[0]}` : '');
  box(`<h2>${fresh ? 'اكتملت الختمة' : 'ختمة'} صدقةً عن ${esc(title(c))}</h2><p class="dua">${dua(c)}</p>
    <p class="soft">من ${day(c.b)} إلى ${day(c.e)}. شارك فيها: ${c.r.map(esc).join('، ')}.</p>
    ${fresh ? `<p><b>${state.active ? 'أُغلقت، وبدأت ختمة ' + esc(title(state.active)) + '.' : 'أُغلقت، ولا توجد أسماء أخرى في الانتظار.'}</b></p>` : ''}${wa(t, 'أرسل الخبر للواتساب')}`);
}

/* ---------- القراءة ---------- */
const cacheJ = {};
let R = null; // الجزء المفتوح
let fs = load('fs', 27);
async function openReader(n) {
  const x = state.active.j[n - 1], id = state.active.id;
  shutBox();
  $('reader').hidden = false; document.body.style.overflow = 'hidden';
  $('rt').textContent = juzNo(n); $('text').textContent = 'جارٍ فتح المصحف…'; $('rs').textContent = ''; $('pn').textContent = '';
  $('prev').disabled = $('next').disabled = true;
  R = null;
  if (location.hash !== '#read') location.hash = 'read';
  let v = cacheJ[n];
  try { v ??= cacheJ[n] = await (await fetch(`quran/${n}.json`)).json(); }
  catch { $('text').textContent = 'تعذّر تحميل الصفحات. تأكد من الاتصال ثم افتح الجزء من جديد.'; return; }
  if ($('reader').hidden) return;
  const old = load('pend', null), p = old && old.id === id && old.j === n ? old : x;
  R = { n, id, v, at: p.p || FIRST[n - 1], a: p.a || '', saved: { p: x.p, a: x.a } };
  R.top = R.at;
  if (p === old) queueSave();
  drawPage();
}
function drawPage() {
  const { n, v, at } = R, rows = v.filter(r => r[2] === at);
  let h = '';
  for (const [s, a, , t] of rows) {
    if (a === 1) h += `<h3>سورة ${SURAHS[s - 1]}</h3>` + (s === 1 || s === 9 ? '' : '<div class="bas">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>');
    h += `<span data-a="${s}:${a}"${R.a === s + ':' + a && R.top === at ? ' class="mark"' : ''}>${t} <span class="no">\u06dd${ar(a)}</span></span> `;
  }
  $('text').innerHTML = h; $('text').style.setProperty('--fs', fs + 'px');
  $('rt').textContent = `${juzNo(n)}، سورة ${SURAHS[rows[0][0] - 1]}`;
  $('pn').textContent = `صفحة ${ar(at)} من ${ar(LAST[n - 1])}`;
  $('prev').disabled = at <= FIRST[n - 1];
  $('next').disabled = false;
  $('next').textContent = at >= LAST[n - 1] ? 'أتممت الجزء' : 'التالية';
  $('page').scrollTop = 0;
  const m = $('text').querySelector('.mark');
  if (m) m.scrollIntoView({ block: 'center' });
  status();
}
function status(t) { $('rs').textContent = t || (R.a ? `علامتك: ${stop({ p: R.top, a: R.a })}` : 'اضغط على آخر آية قرأتها لحفظ موضعك'); }
let st;
function queueSave() { keep('pend', { id: R.id, j: R.n, p: R.top, a: R.a }); clearTimeout(st); st = setTimeout(flush, 1500); }
async function flush() {
  clearTimeout(st);
  const p = load('pend', null);
  if (!p || !me) return;
  const r = await call({ do: 'save', ...p });
  if (r.offline) { if (R) status('محفوظ على جهازك، ويُرسل عند عودة الاتصال'); return; }
  const q = load('pend', null);
  if (q && JSON.stringify(q) === JSON.stringify(p)) keep('pend', null);
  if (r.error) { toast(r.error); if (r.code) closeReader(); }
}
function closeReader() {
  if ($('reader').hidden) return;
  $('reader').hidden = true; document.body.style.overflow = ''; R = null;
  if (location.hash === '#read') history.back();
  flush();
}
addEventListener('hashchange', () => { if (location.hash !== '#read' && !$('reader').hidden) closeReader(); });
$('shut').onclick = closeReader;
$('next').onclick = () => {
  if (R.at >= LAST[R.n - 1]) return ask('أتممت الجزء؟', `نسجّل ${juzNo(R.n)} مكتملًا باسمك.`, `data-finished="${R.n}"`, 'نعم، أتممته');
  R.at++;
  if (R.at > R.top) { R.top = R.at; R.a = ''; queueSave(); }
  drawPage();
};
$('prev').onclick = () => { R.at--; drawPage(); };
$('text').onclick = e => {
  const s = e.target.closest('[data-a]');
  if (!s || !R) return;
  R.top = R.at; R.a = s.dataset.a; queueSave();
  $('text').querySelector('.mark')?.classList.remove('mark'); s.classList.add('mark'); status();
};
const zoom = d => { fs = Math.min(48, Math.max(20, fs + d)); keep('fs', fs); $('text').style.setProperty('--fs', fs + 'px'); };
$('big').onclick = () => zoom(3); $('small').onclick = () => zoom(-3);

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
  if (c) return pastBox(c, true);
  shutBox(); toast(`تقبّل الله منك. اكتمل ${juzNo(n)}`);
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset, id = state && state.active && state.active.id;
  if (d.juz) juzBox(+d.juz);
  else if (d.take) take(+d.take, d.paper);
  else if (d.read) openReader(+d.read);
  else if (d.finish) ask('أتممت الجزء؟', `نسجّل ${juzNo(d.finish)} مكتملًا باسمك.`, `data-finished="${d.finish}"`, 'نعم، أتممته');
  else if (d.finished) finish(+d.finished);
  else if (d.leave) ask('تترك الجزء؟', 'يبقى موضع توقفك محفوظًا ليكمل منه قارئ آخر.', `data-left="${d.leave}"`, 'نعم، اتركه');
  else if (d.left) { await act({ do: 'leave', id, j: +d.left }, 'أصبح الجزء متاحًا لغيرك') && shutBox(); }
  else if (d.free) ask('متأكد؟', state.active.j[d.free - 1].s === 2 ? 'يعود الجزء متاحًا من أوله، ويُلغى تسجيل إتمامه.' : 'يصبح الجزء متاحًا لقارئ آخر، ويُحفظ موضع التوقف.', `data-freed="${d.free}"`, 'نعم');
  else if (d.freed) { await act({ do: 'free', id, j: +d.freed }, 'أصبح الجزء متاحًا') && shutBox(); }
  else if (d.name) nameBox([state.active, ...state.queue].find(c => c && c.id === d.name));
  else if (d.up) { await act({ do: 'up', id: d.up }, 'تقدّم في الترتيب') && shutBox(); }
  else if (d.del) ask('تحذف الاسم؟', 'يُحذف من قائمة الختمات القادمة.', `data-deleted="${d.del}"`, 'نعم، احذفه');
  else if (d.deleted) { await act({ do: 'remove', id: d.deleted }, 'حُذف الاسم') && shutBox(); }
  else if (d.past) pastBox(state.done.find(c => c.id === d.past));
  else if (d.user) userBox(users.find(u => u.id === d.user));
  else if (d.adm) { await act({ do: 'admin', user: d.adm }) && usersBox(); }
  else if (d.block) { await act({ do: 'block', user: d.block }) && usersBox(); }
  else if (d.do === 'close') shutBox();
  else if (d.do === 'enter') enterBox(after);
  else if (d.do === 'add') nameBox();
  else if (d.do === 'users') usersBox();
  else if (d.do === 'out') { await act({ do: 'out' }); me = null; keep('me', null); keep('pend', null); draw(); shutBox(); }
  else if (d.do === 'copy') { try { await navigator.clipboard.writeText(shareText()); toast('نُسخت الدعوة'); } catch { toast('تعذّر النسخ، استخدم زر الواتساب'); } }
  else if (d.do === 'any') {
    const J = state.active.j, i = J.findIndex((x, i) => x.s === 0 && x.p > FIRST[i]), k = i >= 0 ? i : J.findIndex(x => x.s === 0);
    if (k < 0) toast('كل الأجزاء محجوزة الآن، بارك الله فيك'); else juzBox(k + 1);
  }
  else if (b.id === 'who') me ? box(`<h2>${esc(me.name)}</h2><p>أتممت ${juzCount(me.count)} حتى الآن.${me.admin ? ' أنت مشرف.' : ''}</p><button type="button" data-do="out">تسجيل الخروج</button>`) : enterBox();
});

/* ---------- البداية ---------- */
const typing = () => $('dlg').open || !$('reader').hidden;
async function refresh() { const r = await call({ do: 'state' }); if (r.error && !state) $('sum').innerHTML = `<h1>تعذّر التحميل</h1><p>${esc(r.error)}</p>`; }
(async () => {
  if (location.hash === '#read') history.replaceState(null, '', location.pathname + location.search);
  if (!LIVE) { $('demo').hidden = false; seedDemo(); }
  await refresh();
  if (me) { await call({ do: 'me' }); flush(); }
  setInterval(() => { if (!document.hidden && !typing()) refresh(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else if (!typing()) refresh(); });
  addEventListener('online', flush);
})();
}
