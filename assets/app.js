"use strict";
const $ = (s) => document.querySelector(s),
  app = $("#app"),
  dlg = $("dialog"),
  admin = location.pathname === "/admin/",
  login = location.pathname === "/login",
  ru =
    admin || login ? localStorage.lang === "ru" : location.pathname === "/ru/",
  L = ru ? "ru" : "kk";
localStorage.lang = L;
let D,
  C,
  P,
  O,
  tab = 0,
  slide = 0,
  selected,
  receipt,
  editing,
  queue = [],
  current,
  filters = {},
  view = "",
  latest;
const t = (k) => String(k).split("|")[+ru] ?? k,
  e = (x) =>
    String(x ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;"),
  fmt = (n) => Number(n).toLocaleString("ru-RU") + " ₸",
  list = (x) =>
    String(x || "")
      .split("\n")
      .filter(Boolean),
  join = (a) => a.join(""),
  date = (x) => x?.slice(0, 16).replace("T", " "),
  form = (f) => Object.fromEntries(new FormData(f)),
  city = () => list(C.cities),
  phone = () =>
    C.phone.replace(/^(\d)(\d{3})(\d{3})(\d\d)(\d\d)$/, "+$1 $2 $3 $4 $5"),
  price = () => fmt(C.low).slice(0, -2) + " – " + fmt(C.high) + "/м²",
  days = (x) => e(x || C.days) + t(" күн| дней");
const names = {
  g: "Қақпалар|Ворота",
  n: "Бастырмалар|Навесы",
  m: "Металл құрылымдар|Металлоконструкции",
  c: "Жиынтықтар|Комплекты",
  d: "Есіктер|Калитки и двери",
  w: "Дәнекерлеу|Сварочные работы",
  work: "Жұмыстар|Работы",
  before: "Дейін / кейін|До и после",
  video: "Өндіріс|Производство",
  appeal: "Бейнеүндеу|Обращение",
  promo: "Акциялар|Акции",
  news: "Жаңалықтар|Новости",
};
const stages = [
  "Өтінім қабылданды|Заявка принята",
  "Байланыс орнатылды|Связались",
  "Өлшеу белгіленді|Назначен замер",
  "Баға келісілді|Цена согласована",
  "Шарт бекітілді|Договор подтверждён",
  "Өндірісте|В производстве",
  "Бояу|Покраска",
  "Дайын|Готово",
  "Жолда|В пути",
  "Орнатылды|Установлено",
  "Аяқталды|Завершён",
];
const labels = {
  model: "Үлгі|Модель",
  name: "Аты-жөніңіз|Имя",
  phone: "Телефон",
  city: "Қала|Город",
  address: "Мекенжай|Адрес",
  width: "Ені, м|Ширина, м",
  height: "Биіктігі, м|Высота, м",
  material: "Металл",
  thick: "Қалыңдығы, мм|Толщина, мм",
  paint: "Бояу|Покрытие",
  color: "Түс|Цвет",
  design: "Дизайн",
  note: "Ескертпе|Комментарий",
  when: "Қоңырау уақыты|Время звонка",
  id: "№",
  code: "Құпия код|Секретный код",
  password: "Құпиясөз|Пароль",
  otp: "2FA",
  old: "Қазіргі құпиясөз|Текущий пароль",
  body: "Мәтін|Текст",
  step: "Кезең|Этап",
  total: "Келісілген баға|Согласованная цена",
  due: "Мерзімі|Срок сдачи",
  private: "Жеке жазба|Внутренняя заметка",
  terms: "Шарт талаптары|Условия договора",
  start: "Басталуы|Начало",
  end: "Аяқталуы|Окончание",
  stars: "Баға|Оценка",
  reply: "Жауап|Ответ",
  amount: "Сома|Сумма",
  kind: "Санат|Категория",
  company: "Компания",
  wa: "WhatsApp",
  kaspi: "Kaspi Pay URL",
  tiktok: "TikTok URL",
  logo: "Логотип URL",
  cities: "Қалалар|Города",
  hours: "Жұмыс уақыты|Время работы",
  experience: "Тәжірибе, жыл|Опыт, лет",
  days: "Күн саны|Срок в днях",
  low: "Мин. ₸/м²",
  high: "Макс. ₸/м²",
  colors: "Түстер HEX|Цвета HEX",
  paints: "Бояулар|Покрытия",
  materials: "Материалдар|Материалы",
  extras: "Қосымша қызметтер|Доп. услуги",
  warranty: "Кепілдік|Гарантия",
  faq: "FAQ",
  ga: "Google Analytics ID",
  ads: "Google Ads ID",
  ru: "Название RU",
  kk: "Атауы KZ",
  cat: "Санат|Категория",
  state: "Күйі|Статус",
  rate: "₸/м²",
  discount: "% жеңілдік|Скидка %",
  details: "Сипаттама|Описание",
  size: "Өлшем|Размер",
  price: "Дайын өнім ₸|Готовое изделие ₸",
  search: "Іздеу|Поиск",
  order: "Сұрыптау|Сортировка",
  max: "Макс. ₸/м²",
};
const icons = {
  photo: "M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M15 7a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
  camera: "M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  film: "M2 6h13v12H2zM15 10l7-4v12l-7-4z",
  folder: "M2 5h7l2 2h11v13H2zM2 10h20",
  calc: "M5 2h14v20H5z M8 6h8M8 11h1m3 0h1m3 0h.1M8 15h1m3 0h1m3 0v4M8 19h1m3 0h1",
  wa: "M3 21l1.4-5A9.3 9.3 0 1 1 8 20z M8 7q-2 2 2 6t6 2l-2-2-1.5 1Q9 12 9 10l1-1z",
  phone: "M4 3l4 0 2 5-3 2q2 5 7 7l2-3 5 2v4Q5 23 3 5z",
  user: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  home: "M2 11l10-9 10 9M5 9v12h14V9M10 21v-7h4v7",
  shield: "M12 2l9 4q0 12-9 16Q3 18 3 6zM8 12l3 3 5-6",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  truck:
    "M2 17V5h13v12H9m6-9h4l3 5v4h-1M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  award:
    "M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0M8 15l-2 7 6-3 6 3-2-7M10 9l1 1 3-3",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  pin: "M12 22Q-3 7 12 2Q27 7 12 22M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  heart: "M12 21L3 12C-2 5 7 0 12 7C17 0 26 5 21 12Z",
};
const I = (k) =>
    `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`,
  B = (a, s, v = "", cl = "") =>
    `<button type="button" class="${cl}" data-a="${a}" data-v="${e(v)}">${s}</button>`,
  A = (url, s, cl = "", track = "") =>
    `<a class="${cl}" ${track ? 'data-track="' + track + '"' : ""} href="${e(url)}">${s}</a>`,
  consultation = () => t("Сәлеметсіз бе! NUR METAL сайтындағы жұмыстарыңызды көрдім. Тапсырыс бермес бұрын сізбен ақылдасқым келеді. Бағасын есептеу үшін қандай өлшемдер немесе фотосуреттер жіберейін?|Здравствуйте! Мне понравились ваши работы на сайте NUR METAL. Можно с вами посоветоваться насчёт заказа? Подскажите, пожалуйста, какие размеры или фотографии прислать для расчёта стоимости?"),
  wa = (msg = "", cl = "btn", num = C.wa) =>
    A(
      "https://wa.me/" + num + "?text=" + encodeURIComponent(msg || consultation()),
      I("wa") + " WhatsApp",
      cl,
      "wa",
    ),
  F = (k, val = "", type = "text", req = false, label = "") =>
    `<label>${t(label || labels[k] || k)}${req ? " *" : ""}${type === "area" ? `<textarea name="${k}" ${req ? "required" : ""}>${e(val)}</textarea>` : `<input type="${type}" name="${k}" value="${e(val)}" ${req ? "required" : ""} ${type === "number" ? 'min="0" step="0.01"' : ""}>`}</label>`,
  S = (k, opts, v = "", label = "") =>
    `<label>${t(label || labels[k] || k)}<select name="${k}">${join(Object.entries(Array.isArray(opts) ? Object.fromEntries(opts.map((x) => [x, x])) : opts).map(([x, y]) => `<option value="${e(x)}" ${String(v) === x ? "selected" : ""}>${e(t(y))}</option>`))}</select></label>`,
  submit = (s = "Сақтау|Сохранить") =>
    `<button class="gold">${t(s)} ${I("arrow")}</button>`,
  check = (k, label, on = false, req = false) =>
    `<label class="line"><input type="checkbox" name="${k}" ${on ? "checked" : ""} ${req ? "required" : ""}>${t(label)}</label>`,
  upload = (multi = false, pdf = false) =>
    `<label>Фото / Видео ${pdf ? "/ PDF" : ""} · 80 MB<input type="file" name="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime${pdf ? ",application/pdf" : ""}" ${multi ? "multiple" : ""}></label><progress hidden max="100"></progress><output></output>`,
  media = (f, alt = "", zoom = true) =>
    !f
      ? ""
      : isMovie(f)
        ? `<video playsinline controls preload="metadata" src="${e(f)}"></video>`
        : f.endsWith(".pdf")
          ? A(f, "PDF ↗", "btn")
          : `<img loading="lazy" src="${e(f)}" alt="${e(alt)}" ${zoom ? 'data-a="zoom" data-v="' + e(f) + '"' : ""}>`,
  block = (id, title, body) =>
    `<section id="${id}"><h2>${t(title)}</h2>${body}</section>`,
  grid = (x) => '<div class="grid">' + x + "</div>",
  row = (x) => '<div class="row">' + x + "</div>",
  box = (x) => "<article>" + x + "</article>",
  empty = () => "<p>" + t("Әзірге жазба жоқ|Пока нет записей") + "</p>",
  fold = (s, x, on = false) =>
    `<details ${on ? "open" : ""}><summary>${t(s)}</summary>${x}</details>`;
let timer;
function toast(s = "Сақталды|Сохранено") {
  let n = $("aside");
  (dlg.open ? dlg : document.body).append(n);
  n.hidden = false;
  n.textContent = t(s);
  clearTimeout(timer);
  timer = setTimeout(() => (n.hidden = true), 4200);
}
function modal(html) {
  document.body.append($("aside"));
  dlg.innerHTML = B("close", "×", "", "close") + html;
  dlg.showModal();
  dlg.scrollTop = 0;
}
async function api(op, d) {
  let r = await fetch("/api/" + op, {
    ...(d
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-NM": "6" },
          body: JSON.stringify(d),
          keepalive: op === "event",
        }
      : {}),
  });
  if (r.status === 401 && admin && op === "state?staff=1") location.replace("/login");
  if (!r.ok) throw Error(r.status);
  return r.json();
}
function error(x) {
  console.error(x);
  toast(
    {
      404: "Өнім табылмады. Бетті жаңартыңыз|Товар не найден. Обновите страницу",
      424: "Render · NM_CATALOG_TOKEN тексеріңіз|Проверьте NM_CATALOG_TOKEN в Render",
      409: "Каталог өзгерді. Қайта кіріңіз|Каталог изменился. Войдите заново",
      502: "GitHub уақытша қолжетімсіз|GitHub временно недоступен",
      401: "Кіру деректерін тексеріңіз|Проверьте вход",
      403: "Рұқсат жоқ|Нет доступа",
      429: "Бір минут күтіңіз|Подождите минуту",
      415: "Файл жарамсыз|Файл не поддерживается",
      413: "Файл тым үлкен|Слишком большой файл",
    }[x.message] ||
      "Деректер мен байланысты тексеріңіз|Проверьте данные и соединение",
  );
}
async function load() {
  D = await api("state?staff=" + Number(admin));
  C = D.config;
  P = D.products.filter((p) => ["g", "n", "m", "d", "c", "w"].includes(p.cat));
  O = D.orders;
  if (admin && !D.staff) location.replace("/login");
}
function sendfile(file, pub = false, scope = dlg, prefix = "") {
  if (!file?.size) return Promise.resolve("");
  if (file.size > 80000000) throw Error("413");
  return new Promise((resolve, reject) => {
    let x = new XMLHttpRequest(),
      fd = new FormData();
    fd.append("file", file);
    x.open("POST", "/upload?public=" + pub);
    x.setRequestHeader("X-NM", "6");
    x.upload.onprogress = (z) =>
      scope.querySelectorAll("progress").forEach((n) => {
        n.hidden = false;
        n.value = (z.loaded / z.total) * 100;
        n.title = Math.round(n.value) + "%";
        n.nextElementSibling.textContent =
          prefix +
          n.title +
          (n.value >= 100 ? t(" · Өңделуде…| · Обработка…") : "");
      });
    x.onload = () =>
      x.status === 200
        ? resolve(JSON.parse(x.response).file)
        : reject(Error(x.status));
    x.onerror = () => reject(Error());
    x.send(fd);
  });
}
const lang = () => B("lang", ru ? "RU ⌄" : "KZ ⌄", "", "plain"),
  brand = () =>
    A(
      admin ? "/" : ru ? "/ru/" : "/",
      `<img src="${e(C.logo || "/assets/n.svg")}" alt="">${C.company === "NUR METAL" ? "NUR<span>METAL</span>" : e(C.company)}`,
      "brand",
    ),
  nav = () =>
    `<header>${brand()}<nav>${A("#catalog", "Каталог")}${A("#calc", "Калькулятор")}${A("#gallery", t("Жұмыстар|Работы"))}${A("#reviews", t("Пікірлер|Отзывы"))}${A("#contact", t("Байланыс|Контакты"))}</nav>${lang()}${A("tel:+" + C.phone, I("phone") + e(phone()), "call", "tel")}${B("profile", I("user") + "<span>Кабинет</span>", "", "account")}${D.admin ? A("/admin/", "Admin", "btn gold") : ""}</header>`;
const why = () => [
  [
    "award",
    C.experience + t(" жыл тәжірибе| лет опыта"),
    "Металл конструкциялары|Металлоконструкции",
  ],
  ["clock", days(), "Өндіріс мерзімі|Срок изготовления"],
  [
    "truck",
    "Жеткізу және орнату|Доставка и монтаж",
    "Бағаға кіреді|Включены в цену",
  ],
  ["shield", "Кепілдік|Гарантия", "Шарт бойынша|По договору"],
  [
    "grid",
    "Жеке дизайн|Индивидуальный дизайн",
    "Сіздің өлшеміңізбен|По вашим размерам",
  ],
  ["home", city().join(" · "), "Қызмет көрсету аймағы|Зона обслуживания"],
  [
    "calc",
    "Алдын ала есеп|Предварительный расчёт",
    "Өлшем мен тариф бойынша|По размерам и тарифу",
  ],
  [
    "user",
    "Тапсырысты бақылау|Отслеживание заказа",
    "Жеке кабинет пен чат|Личный кабинет и чат",
  ],
];
const benefits = (a) =>
  join(
    a.map(
      ([i, b, c]) =>
        `<div class="benefit">${I(i)}<div><strong>${e(t(b))}</strong><small>${e(t(c))}</small></div></div>`,
    ),
  );
const free =
  "Тапсырыс беруге дайын клиенттер үшін алдын ала келісім бойынша өлшеу мен кеңес тегін.|Готовым к заказу клиентам по договорённости предоставляем бесплатный замер и консультацию.";
const incl =
  "Металл, өндіріс, жеткізу және орнату бағаға кіреді.|Металл, изготовление, доставка и монтаж включены.";
function hero() {
  return `<div class="hero"><div id="scene"></div><div class="copy"><div class="eyebrow">${e(city().join("   /   "))}</div><h1>${t("Металл қақпалар<br><em>мен бастырмалар</em>|Металлические<br><em>ворота и навесы</em>")}</h1><p>${t("Жеке өлшеммен жасаймыз. Жеткіземіз және орнатамыз.|Изготовим по вашим размерам, доставим и установим.")}</p><div class="price">${price()}</div>${row(A("#calc", I("calc") + t("Бағаны есептеу|Рассчитать цену"), "btn gold") + wa())}</div><div class="rail">${B("slide", "‹", -1)}<b id="counter"></b><div class="track"><i></i></div>${B("slide", "›", 1)}<small id="caption"></small></div></div><div class="benefits">${benefits(why().slice(0, 4))}</div>`;
}
function scene(n = 0) {
  let a = [
    "/assets/hero.webp",
    "/assets/173.webp",
    "/assets/464.webp",
    "/assets/673.webp",
  ];
  slide = (slide + n + a.length) % a.length;
  $("#scene").style.backgroundImage = "url(" + a[slide] + ")";
  $("#counter").textContent = "0" + (slide + 1) + " / 04";
  $(".track i").style.width = 25 * (slide + 1) + "%";
  $("#caption").textContent = slide
    ? t("Біздің жұмыс|Наша работа")
    : t("Дизайн үлгісі|Визуализация");
}
function stars(id) {
  let a = D.reviews.filter((x) => x.published && (!id || x.model === id));
  return a.length
    ? "★ " +
        (a.reduce((s, x) => s + x.stars, 0) / a.length).toFixed(1) +
        " (" +
        a.length +
        ")"
    : "";
}
const tariff = (p) =>
  p.rate
    ? fmt(p.rate * (1 - (+p.discount || 0) / 100)) + "/м²"
    : p.cat === "g"
      ? price()
      : t("Келісім бойынша|По запросу");
function card(p, preview = false) {
  return `<article class="card">${media(p.files[0], p[L], false)}<div>${preview ? "" : B("fav", I("heart"), p.id, "heart " + (D.fav.includes(p.id) ? "liked" : ""))}<small>${e(p.id)}　${stars(p.id)} ${+p.discount ? "−" + e(p.discount) + "%" : ""}</small><h3>${e(p[L])}</h3>${row("<b>" + tariff(p) + "</b>" + (preview ? "" : B("product", I("arrow"), p.id)))}</div></article>`;
}
function catalog() {
  let f = filters,
    a = P.filter(
      (p) =>
        (!f.cat || p.cat === f.cat) &&
        (!f.color || list(p.colors || C.colors).includes(f.color)) &&
        (!f.max || +(p.rate || (p.cat === "g" ? C.low : Infinity)) <= +f.max) &&
        (!f.search ||
          [p.id, p.ru, p.kk, p.details]
            .join(" ")
            .toLowerCase()
            .includes(f.search.toLowerCase())),
    );
  if (f.order === "new") a.reverse();
  if (f.order === "views") a.sort((a, b) => b.views - a.views);
  if (f.order === "days")
    a.sort((a, b) => parseInt(a.days || C.days) - parseInt(b.days || C.days));
  if (f.order === "rate")
    a.sort(
      (a, b) =>
        (a.rate || (a.cat === "g" ? C.low : Infinity)) -
        (b.rate || (b.cat === "g" ? C.low : Infinity)),
    );
  $("#cards").innerHTML = grid(join(a.map((p) => card(p))) || empty());
}
function content(cats) {
  return grid(
    join(
      D.products
        .filter((p) => cats.includes(p.cat))
        .map((p) =>
          box(
            join(p.files.map((f) => media(f, p[L]))) +
              "<h3>" +
              e(p[L]) +
              "</h3>" +
              e(p.details),
          ),
        ),
    ),
  );
}
function home() {
  let categories = Object.fromEntries(Object.entries(names).slice(0, 6)),
    all = "Барлығы|Все",
    promo = content(["promo", "news"]);
  app.innerHTML =
    nav() +
    hero() +
    (promo.includes("article")
      ? block("news", "Акциялар мен жаңалықтар|Акции и новости", promo)
      : "") +
    block(
      "catalog",
      "Өнімдер каталогы|Каталог изделий",
      `<form id="filters" class="fields">${F("search", "", "search") + S("cat", { "": all, ...categories }) + F("max", "", "number") + S("color", { "": all, ...Object.fromEntries(list(C.colors).map((x) => [x, x])) }) + S("order", { base: "Әдепкі|По умолчанию", views: "Танымал|Популярные", new: "Жаңа|Сначала новые", rate: "Баға|Цена", days: "Мерзім|Срок" })}</form><div id="cards"></div>`,
    ) +
    block(
      "calc",
      "Бағаны есептеу|Калькулятор стоимости",
      '<div id="builder"></div>',
    ) +
    block(
      "gallery",
      "Біздің жұмыстар|Наши работы",
      content(["work", "before"]) +
        '<div class="gallery">' +
        join(P.flatMap((p) => p.files).map((f) => media(f))) +
        "</div>",
    ) +
    block(
      "videos",
      "Өндіріс барысы|Производство",
      content(["video", "appeal"]) +
        `<div class="workshop">${A(C.tiktok, "TikTok ↗", "btn gold")}</div>`,
    ) +
    block(
      "why",
      "Неге NUR METAL?|Почему NUR METAL?",
      grid(benefits(why())) + "<p>" + t(free) + "</p>",
    ) +
    block(
      "process",
      "Тапсырыс кезеңдері|Как мы работаем",
      grid(
        join(
          [
            "Өтінім және өлшеу|Заявка и замер",
            "Баға мен шарт|Смета и договор",
            "Өндіріс және бояу|Изготовление и покраска",
            "Жеткізу және орнату|Доставка и монтаж",
          ].map((x, i) => box("<b>0" + (i + 1) + "</b><h3>" + t(x) + "</h3>")),
        ),
      ),
    ) +
    block(
      "terms",
      "Кепілдік және шарт|Гарантия и договор",
      "<p>" +
        e(t(C.warranty)) +
        "</p>" +
        t(
          "Өлшем, баға және мерзім жеке кабинеттегі шартта көрсетіледі.|Размеры, цена и сроки фиксируются в договоре в кабинете.",
        ) +
        pay(),
    ) +
    block(
      "reviews",
      "Клиенттер пікірі|Отзывы клиентов",
      "<b>" +
        stars() +
        "</b>" +
        grid(
          join(
            D.reviews.map((x) =>
              box(
                "★".repeat(x.stars) +
                  " · " +
                  t("Расталған тапсырыс|Подтверждённый заказ") +
                  "<p>" +
                  e(x.body) +
                  "</p>" +
                  media(x.file) +
                  e(x.reply),
              ),
            ),
          ) || empty(),
        ),
    ) +
    block(
      "faq",
      "Жиі қойылатын сұрақтар|Частые вопросы",
      join(
        list(C.faq).map((x) => {
          let a = x.split("|");
          return fold(
            e(a[+ru]),
            "<p>" +
              e(
                (a[2 + Number(ru)] || "")
                  .replace("{price}", price())
                  .replace("{days}", C.days)
                  .replace("{warranty}", t(C.warranty)),
              ) +
              "</p>",
          );
        }),
      ),
    ) +
    block(
      "contact",
      "Байланыс|Контакты",
      row(
        A("tel:+" + C.phone, I("phone") + phone(), "btn gold", "tel") +
          wa() +
          A(C.tiktok, "TikTok ↗", "btn") +
          map(C.address),
      ) +
        "<p>" +
        e(C.hours) +
        "</p>",
    ) +
    `<footer>${brand()} © ${D.today.slice(0, 4)}</footer><div class="floating">${wa("", "circle")}</div><div class="bottom">${A("#", I("home") + t("Басты|Главная")) + A("#catalog", I("grid") + "Каталог") + A("#calc", I("calc") + t("Есептеу|Расчёт")) + B("profile", I("user") + t("Тапсырыстар|Заказы")) + A("#contact", I("phone") + t("Байланыс|Контакты"))}</div>`;
  scene();
  filters = {};
  catalog();
  builder();
  let obs = new IntersectionObserver((entries) =>
    entries.forEach((n) => {
      if (n.isIntersecting) n.target.classList.add("appear");
    }),
  );
  document.querySelectorAll("section").forEach((n) => obs.observe(n));
}
const map = (x) =>
  A(
    "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(x),
    I("pin") + e(x),
    "btn",
  );
function pay() {
  return (
    "<h3>Kaspi · " +
    t("Бөліп төлеу|Рассрочка") +
    "</h3><p>" +
    t(
      "Төлем шарттарын шебермен келісіңіз.|Согласуйте условия оплаты с мастером.",
    ) +
    "</p>" +
    row(
      (C.kaspi
        ? A(C.kaspi, "Kaspi Pay ↗", "btn")
        : B("copy", phone() + " ⧉", "+" + C.phone)) + wa(),
    )
  );
}

const model = (id) => P.find((x) => x.id === id) || P[0],
  link = (id) => location.origin + (ru ? "/ru/" : "/") + "#" + id,
  ask = "Тапсырыс беру|Оформить заказ",
  save = "Сақтау|Сохранить",
  calc = "Есептеу|Рассчитать";
function product(id) {
  let p = model(id);
  api("event", { event: "view", id }).catch(error);
  modal(
    `<small>${e(p.id)} · ${t(names[p.cat])} ${stars(id)}</small><h2>${e(p[L])}</h2>${join(p.files.map((f) => media(f, p[L])))}<p>${e(p.details)}</p><b>${tariff(p)} ${p.price ? " · " + fmt(p.price) : ""}</b><p>${days(p.days)} · ${e(t(p.warranty || C.warranty))}</p>${props({ ...p, material: p.material || C.materials, paint: p.paint || C.paints }, ["material", "thick", "paint", "size", "colors"])}<p>${t(incl)}</p>` +
      row(
        B("choose", t(calc) + " →", id, "gold") +
          wa(
            [
              t("Сәлеметсіз бе! NUR METAL сайтында мына үлгі ұнады.|Здравствуйте! Мне понравилась эта модель на сайте NUR METAL."),
              p[L] + " (" + id + ")",
              t("Өз өлшеміммен жасатсам, орнатумен бірге қанша тұрады? Қанша күнде дайын болады?|Сколько будет стоить изготовление по моим размерам с установкой? Какие сроки?"),
              link(id),
            ].join("\n"),
          ) +
          B("share", t("Бөлісу|Поделиться"), link(id)),
      ) +
      "<h3>" +
      t("Ұқсас үлгілер|Похожие модели") +
      "</h3>" +
      row(
        join(
          P.filter((x) => x.cat === p.cat && x.id !== id)
            .slice(0, 3)
            .map((x) => B("product", e(x[L]), x.id)),
        ),
      ),
  );
}
const props = (d, keys) =>
  join(
    keys
      .filter((k) => d[k])
      .map((k) => `<p>${t(labels[k])} · <strong>${e(d[k])}</strong></p>`),
  );
function builder(d = {}) {
  if (!P.length) {
    $("#builder").innerHTML = wa();
    return;
  }
  let p = model(d.model),
    colors = list(p.colors || C.colors).filter((x) => /^#[\da-f]{6}$/i.test(x));
  $("#builder").innerHTML =
    `<form id="estimate">${S("model", Object.fromEntries(P.map((x) => [x.id, x.id + " · " + x[L]])), p.id)}<div class="fields">${F("width", d.width || 4, "number", true) + F("height", d.height || 2, "number", true) + S("material", list(p.material || C.materials), d.material) + F("thick", d.thick || p.thick) + S("paint", list(p.paint || C.paints), d.paint) + S("city", city(), d.city) + F("design", d.design || p[L])}</div><br>${t(labels.color)}${row(join(colors.map((x, i) => `<label class="swatch" style="--sw:${x}"><input type="radio" name="color" value="${x}" ${(colors.includes(d.color) ? d.color === x : i === 0) ? "checked" : ""}>${x}</label>`)))}${join(list(C.extras).map((x, i) => check("extra" + i, e(x), d.extras?.includes(x))))}</form><article id="result"></article>`;
  calculate();
}
function calculate() {
  let d = form($("#estimate")),
    p = model(d.model),
    area = +(d.width * d.height).toFixed(4),
    extras = list(C.extras).filter((x, i) => d["extra" + i]),
    add = extras.reduce((s, x) => s + Number(x.split("=").pop()), 0);
  let prices = (p.rate ? [p.rate] : p.cat === "g" ? [C.low, C.high] : []).map(
    (n) =>
      Math.round((area * n * (100 - (+p.discount || 0))) / 100 + add + 1e-7),
  );
  selected = {
    ...d,
    area,
    extras,
    prices,
    days: p.days || C.days,
    kk: p.kk,
    ru: p.ru,
  };
  $("#result").innerHTML =
    +d.height > 0 &&
    +d.width > 0 &&
    area > 0 &&
    +d.width <= 100 &&
    +d.height <= 100
      ? media(p.files[0]) +
        estimate(selected) +
        row(
          B("order", t(ask), "", "gold") +
            wa(summary(selected)) +
            B("save", t(save)) +
            B("pdf", "PDF", "result"),
        )
      : t("Өлшемді тексеріңіз|Проверьте размеры");
}
const sumtext = (d) =>
    d.prices.map(fmt).join(" – ") || t("Келісім бойынша|По запросу"),
  summary = (d) =>
    [
      d.model,
      d[L],
      d.width + " × " + d.height + " м",
      d.color,
      d.paint,
      d.material,
      d.design,
      d.city,
      d.extras.join(", "),
      sumtext(d),
      link(d.model),
    ].join("\n"),
  estimate = (d) =>
    `<h3>${e(d.model)} · ${e(d[L])}</h3><p>${e(d.width)} × ${e(d.height)} м · ${d.area} м² · ${days(d.days)}</p><p>${e([d.material, d.thick, d.paint, d.color, d.design, d.city, ...d.extras].filter(Boolean).join(" · "))}</p><b class="sum">${sumtext(d)}</b><p>${t(incl)} ${t("Нақты баға өлшеуден кейін келісіледі.|Итог согласуем после замера.")}</p>`;
const profilefields = () =>
  F("name", D.profile.name, "text", true) +
  F("phone", D.profile.phone, "tel", true) +
  F("address", D.profile.address);
function order() {
  modal(
    "<h2>" +
      t(ask) +
      "</h2>" +
      estimate(selected) +
      `<form id="order">${profilefields() + F("when") + F("note", "", "area") + upload() + check("consent", "Өтінімді өңдеу және байланысу үшін деректерімді сақтауға және өңдеуге келісемін.|Согласен на хранение и обработку данных для заказа и связи.", false, true) + submit(ask)}</form>`,
  );
}
function profile() {
  modal(
    "<h2>" +
      t("Тапсырыстарым|Мои заказы") +
      "</h2>" +
      orders(O) +
      fold(
        "Тапсырысты ашу|Восстановить заказ",
        '<form id="recover">' +
          F("id", "", "text", true) +
          F("code", "", "password", true) +
          submit("Ашу|Открыть") +
          "</form>",
      ) +
      fold(
        "Профиль",
        '<form id="profile">' + profilefields() + submit() + "</form>",
      ) +
      fold(
        "Таңдаулылар|Избранное",
        grid(
          join(P.filter((x) => D.fav.includes(x.id)).map((x) => card(x))) ||
            empty(),
        ),
      ) +
      fold(
        "Есептер|Расчёты",
        join(
          D.saved.map((d, i) =>
            B("restore", e(d.model + " · " + d.width + " × " + d.height), i),
          ),
        ) || empty(),
      ) +
      B("logout", t("Шығу|Выйти")),
  );
}
const kinds = {
    advance: "Аванс",
    payment: "Төлем|Оплата",
    refund: "Қайтару|Возврат",
    metal: "Материал",
    labor: "Еңбек|Работа",
    delivery: "Жеткізу|Доставка",
    other: "Басқа|Прочее",
  },
  sum = (a) => a.reduce((s, x) => s + x.amount, 0),
  paid = (o) => sum(o.payments),
  left = (o) => o.total - paid(o),
  remain = (o) =>
    o.due ? (Date.parse(o.due) - Date.parse(D.today)) / 86400000 : Infinity,
  unread = (o) => o.chat.filter((x) => x.staff !== admin && !x.seen).length;
function orders(a) {
  return (
    join(
      a.map(
        (o) =>
          `<button class="order" data-a="room" data-v="${o.id}"><strong>${o.id} · ${e(o.detail.name)}</strong><span>${t(stages[o.step])} ${unread(o) ? "✉ " + unread(o) : ""}</span><b style="color:${o.step === 10 ? "#72baff" : remain(o) < 0 ? "#ff847a" : remain(o) <= 3 ? "#f1cb66" : "#91dda4"}">${o.due ? e(o.due) + " · " + days(remain(o)) : "—"}</b></button>`,
      ),
    ) || empty()
  );
}
function chat(o) {
  return join(
    o.chat.map((m, i) =>
      box(
        `<small>${m.staff ? t("Шебер|Мастер") : t("Клиент")} · ${date(m.time)} ${m.seen ? "✓✓" : "✓"}</small><p>${e(m.body)}</p>${media(m.file)}${m.history.length ? fold("Тарих|История", join(m.history.map((x) => "<p>" + e(x.join(" · ")) + "</p>"))) : ""}${m.staff === admin ? B("edit", "✎", i) : ""}`,
      ),
    ),
  );
}
function documentView(v, i, last) {
  let d = v.body;
  return box(
    `<div id="doc${i}"><h3>${t("Шарт жобасы|Проект договора")} № ${d.number}</h3><b>${t("Заңгер тексеруі қажет. Бұл ЭЦҚ емес.|Требуется проверка юристом. Это не ЭЦП.")}</b><p>${e(d.company)} · +${e(d.phone)} · ${date(d.time)}</p>${props(d.detail, ["name", "phone", "address", "model", "width", "height", "material", "thick", "paint", "color", "design", "city", "days"])}${media(d.detail.image)}<p>${t(labels.total)} ${fmt(d.total)} · Аванс ${fmt(d.paid)} · ${t("Қалдық|Остаток")} ${fmt(d.total - d.paid)}</p>${props(d, ["start", "due", "warranty", "terms"])}<small>SHA-256 · ${v.hash}</small><p>${v.approved ? "✓ " + date(v.approved) : t("Бекітілмеген|Не подтверждён")}</p></div>` +
      row(
        B("pdf", "PDF", "doc" + i) +
          (!admin && last && !v.approved
            ? B(
                "approve",
                t("Оқыдым, растаймын|Прочитал и подтверждаю"),
                v.hash,
                "gold",
              )
            : ""),
      ),
  );
}
function room(id, focus = "chat") {
  let o = (current = O.find((x) => x.id === id)),
    d = o.detail;
  if (!o) return;
  if (unread(o)) api("read", { id, staff: admin }).catch(error);
  modal(
    `<h2>№ ${id}</h2><b>${t(stages[o.step])}</b> · ${date(o.created)} ${o.due ? " → " + e(o.due) : ""}` +
      (receipt?.id === id
        ? box(
            "<b>" +
              t(
                "Өтінім қабылданды. Нөмір мен құпия кодты сақтаңыз. Ешкімге бермеңіз.|Заявка принята. Сохраните номер и секретный код. Никому не передавайте.",
              ) +
              "</b><p>" +
              receipt.code +
              "</p>" +
              B("copy", "⧉", id + " " + receipt.code),
          )
        : "") +
      fold(
        "Мәліметтер|Данные",
        estimate(d) +
          props(d, ["name", "phone", "address", "note", "when"]) +
          media(d.file) +
          map(d.city + " " + d.address),
        admin,
      ) +
      row(
        wa(
          id + "\n" + summary(d),
          "btn",
          admin ? d.phone.replace(/\D/g, "") : C.wa,
        ) + B("room", "↻", id),
      ) +
      fold(
        "Кезеңдер|Этапы",
        "<ol>" +
          join(
            stages.map(
              (s, i) =>
                `<li class="${i <= o.step ? "done" : ""}">${t(s)}${join(o.events.filter((x) => x.step === i).map((x) => "<small>" + date(x.time) + "</small>" + media(x.file)))}</li>`,
            ),
          ) +
          "</ol>",
        !admin,
      ) +
      (admin
        ? fold(
            "Басқару|Управление",
            '<form id="stage">' +
              S("step", { ...stages }, o.step) +
              F("due", o.due, "date") +
              F("total", o.total, "number") +
              F("private", o.private, "area") +
              upload() +
              submit() +
              "</form>",
            true,
          )
        : "") +
      fold(
        "Чат",
        F("search", "", "search") +
          '<div id="messages">' +
          chat(o) +
          '</div><form id="message">' +
          F("body", "", "area") +
          upload(false, true) +
          row(submit("Жіберу|Отправить") + B("pdf", "PDF", "messages")) +
          "</form>",
        focus === "chat",
      ) +
      fold(
        "Шарттар|Договоры",
        join(
          o.docs.map((v, i) => documentView(v, i, i === o.docs.length - 1)),
        ) +
          (admin
            ? '<form id="document">' +
              F("start", D.today, "date", true) +
              "<p>" +
              t(
                "Алдымен баға мен мерзімді сақтаңыз.|Сначала сохраните сумму и срок сдачи.",
              ) +
              "</p>" +
              F("terms", o.docs.at(-1)?.body.terms || C.terms, "area", true) +
              submit("Жаңа нұсқа|Новая версия") +
              "</form>"
            : emptyIf(!o.docs.length)),
        focus === "document",
      ) +
      fold(
        "Қаржы|Финансы",
        `<h3>${fmt(paid(o))} / ${fmt(o.total)}</h3>${t("Қалдық|Остаток")} ${fmt(left(o))} · ${paymentStatus(o)}` +
          transactions(o) +
          (admin
            ? '<form id="money">' +
              S("kind", kinds) +
              F("amount", "", "number", true) +
              F("note") +
              check("confirm", "Растаймын|Подтверждаю операцию", false, true) +
              submit() +
              "</form>"
            : pay()),
        focus === "money",
      ) +
      (o.step === 10 && !o.reviewed && !admin
        ? '<form id="review"><h3>' +
          t("Пікір қалдыру|Оставить отзыв") +
          "</h3>" +
          S("stars", { 1: "★", 2: "★★", 3: "★★★", 4: "★★★★", 5: "★★★★★" }, 5) +
          F("body", "", "area", true) +
          upload() +
          check(
            "publish",
            "Жариялауға келісемін|Согласен на публикацию",
            false,
            true,
          ) +
          submit() +
          "</form>"
        : ""),
  );
}
const emptyIf = (x) => (x ? empty() : ""),
  transactions = (o) =>
    join(
      [...o.payments, ...(admin ? o.costs : [])].map(
        (x) =>
          `<p>${date(x.time)} · ${t(kinds[x.kind])} · ${fmt(x.amount)} ${e(x.note)}</p>`,
      ),
    ),
  paymentStatus = (o) =>
    paid(o)
      ? left(o)
        ? t("Ішінара|Частично")
        : t("Төленді|Оплачено")
      : o.payments.length
        ? t("Қайтарылды|Возвращено")
        : t("Төленбеген|Не оплачено");

const menus = [
  "Басты|Главная",
  "Өнімдер|Товары",
  "Тапсырыстар|Заказы",
  "Қаржы|Финансы",
  "Баптау|Настройки",
];
const quick = () =>
  row(
    B("new", "+ " + t("Өнім|Товар"), "g", "gold") +
      B("new", "+ Видео", "video") +
      B("new", "+ Акция", "promo") +
      A((ru ? "/ru/" : "/") + "#calc", "+ " + t("Тапсырыс|Заказ"), "btn") +
      B("tab", "+ " + t("Төлем|Платёж"), 3),
  );
let pendingPublish = sessionStorage.getItem("nmPending") === "1";
const publishButton = () => B("publish", t("Сайтқа жариялау|Опубликовать на сайте"), "", pendingPublish ? "gold" : "");
function panel(n = tab) {
  tab = n;
  const site = "https://nur-metal.onrender.com/" + (ru ? "ru/" : "");
  const title = n === 5 ? t("Статистика|Статистика") : t(menus[n]);
  const extra = '<details class="more"><summary>' + t("Тағы|Ещё") + '</summary><div class="moreList">' +
    [2,3,4,5].map(i => B("tab",i===5 ? "Статистика" : t(menus[i]),i)).join("") +
    B("new","+ Видео","video") + B("new","+ Акция","promo") +
    A((ru ? "/ru/" : "/") + "#calc", "+ " + t("Тапсырыс|Заказ"), "btn") +
    A("/admin/backup", t("Көшірме жүктеу|Скачать копию") + " ZIP", "btn") +
    B("logout", t("Шығу|Выйти")) + '</div></details>';
  const home = '<div class="masterActions">' +
    B("new", "+ " + t("Өнім қосу|Добавить товар"), "g", pendingPublish ? "" : "gold") +
    B("tab", t("Менің өнімдерім|Мои товары") + ' <small>' + D.products.length + '</small>', 1) +
    publishButton() + '</div>' + extra;
  app.innerHTML = '<header class="masterHead"><strong>NUR <span>METAL</span></strong>' +
    lang() + '<a class="btn" target="_blank" rel="noopener" href="' + site + '">Сайт</a></header>' +
    '<section class="panel master' + (n ? '' : ' masterHome') + '">' +
    (n ? row(B("tab","← " + t("Басты бет|Главная"),0) + (n === 1 || n === 4 ? publishButton() : "")) : "") +
    '<h2>' + (n ? title : t("Басқару|Управление")) + '</h2>' +
    '<p id="publication" role="status">' + (!D.catalogReady ? t("Жариялау қолжетімсіз. Әкімшіге хабарласыңыз.|Публикация недоступна. Обратитесь к администратору.") :
      pendingPublish ? t("Сақталды. Сайтта көрсету үшін «Сайтқа жариялау» түймесін басыңыз.|Сохранено. Теперь нажмите «Опубликовать на сайте».") : "") + '</p>' +
    (n ? [null,items,requests,finance,settings,dashboard][n]() : home) + '</section>';
}
const metrics = (a) =>
    grid(
      join(
        a.map(([x, y]) =>
          box("<small>" + t(x) + "</small><h3>" + e(y) + "</h3>"),
        ),
      ),
    ),
  count = (f) => O.filter(f).length,
  allpay = () => O.flatMap((o) => o.payments),
  balance = () => O.reduce((s, o) => s + left(o), 0),
  period = (l) =>
    sum(allpay().filter((x) => x.time.startsWith(D.today.slice(0, l))));
function dashboard() {
  let s = D.stats,
    p = [...P].sort((a, b) => b.views - a.views)[0];
  return (
    quick() +
    metrics([
      ["Бүгін|Сегодня", count((o) => o.created.startsWith(D.today))],
      ["Жаңа|Новые", count((o) => !o.step)],
      ["Хабарлар|Непрочитанные", O.reduce((s, o) => s + unread(o), 0)],
      ["Өндірісте|В работе", count((o) => [5, 6].includes(o.step))],
      ["Дайын|Готово", count((o) => o.step === 7)],
      [
        "≤ 3 " + t("күн|дня"),
        count((o) => o.step < 10 && remain(o) >= 0 && remain(o) <= 3),
      ],
      ["Кешіккен|Просрочено", count((o) => o.step < 10 && remain(o) < 0)],
      ["Бүгін ₸|Сегодня ₸", fmt(period(10))],
      ["Ай|Месяц", fmt(period(7))],
      ["Қалдық|Остаток", fmt(balance())],
      ["TOP", p?.views ? p[L] : "—"],
      ["Кіру|Посещения", s.visit],
      ["WhatsApp", s.wa],
      ["Телефон", s.tel],
      [
        "Конверсия",
        s.visit ? ((100 * O.length) / s.visit).toFixed(1) + "%" : "—",
      ],
    ]) +
    orders(O.slice(0, 8))
  );
}
function items() {
  return '<div class="tools">' + B("new", "+ " + t("Өнім қосу|Добавить товар"), "g", "gold") +
    S("catalogFilter", {"": "Барлығы|Все", ...names}, view, "Санат|Категория") + '</div>' +
    grid(join(D.products.filter(p => !view || p.cat === view).map(p =>
      box(media(p.files[0]) + "<small>" + e(p.id) + " · " +
        t(({live:"Ашық|Открыт",hidden:"Жасырын|Скрыт",archive:"Архив"})[p.state] || "—") +
        "</small><h3>" + e(p[L]) + "</h3>" +
        row(B("manage",t("Өзгерту|Изменить"),p.id) + B("delete-product",t("Жою|Удалить"),p.id,"danger"))
      )) ) || empty());
}
document.addEventListener("change", ev => {
  if (ev.target.name === "catalogFilter") { view = ev.target.value; panel(1); }
});
function editor(p) {
  resetMedia();
  editing = p;
  queue = [...(p.files || [])];
  modal(
    "<h2>" +
      t(p.id ? "Өнімді өзгерту|Изменить товар" : "Өнім қосу|Добавить товар") +
      '</h2><form id="product"><div class="fields">' +
      S("cat", names, p.cat) +
      F("kk", p.kk, "text", true, "Қазақша атауы|Название на казахском") +
      F("ru", p.ru, "text", true, "Орысша атауы|Название на русском") +
      "</div>" + picker() +
      '<div class="fields simplePrices">' +
      F("rate",p.rate,"number",false,"1 м² бағасы, ₸|Цена за 1 м², ₸") +
      F("price",p.price,"number",false,"Толық бағасы, ₸|Цена целиком, ₸") +
      '</div><details class="extraFields"' + (p.state && p.state !== "live" ? " open" : "") + '><summary>' +
      t("Қосымша мәліметтер|Дополнительные параметры") + '</summary><div class="fields">' +
      S("state",{live:"Ашық|Открыт",hidden:"Жасырын|Скрыт",archive:"Архив"},p.state) +
      join(
        [
          "discount",
          "days",
          "material",
          "thick",
          "size",
          "warranty",
          "colors",
          "paint",
          "details",
          "start",
          "end",
        ].map((k) =>
          F(
            k,
            p[k],
            ["price", "discount", "rate"].includes(k)
              ? "number"
              : ["start", "end"].includes(k)
                ? "date"
                : ["colors", "paint", "details", "material"].includes(k)
                  ? "area"
                  : "text",
          ),
        ),
      ) +
      "</div>" +
      row(B("preview", t("Алдын ала көру|Предпросмотр")) + (p.id ? B("duplicate",t("Көшірме жасау|Создать копию"),p.id) : "")) + "</details>" + submit() +
      '</form><div id="preview"></div>',
  );
  showqueue();
}
const pending = new Map();
let savingMedia = false;
function discard(url) {
  if (pending.delete(url)) URL.revokeObjectURL(url);
}
function resetMedia() {
  for (const url of pending.keys()) discard(url);
}
dlg.addEventListener("close", () => {
  if (!dlg.open) resetMedia();
});
dlg.addEventListener("cancel", (event) => {
  if (savingMedia) event.preventDefault();
});
function picker() {
  const pick = (icon, title, accept, capture = false, primary = false) =>
    `<label class="btn ${primary ? "gold" : ""}">${I(icon)}${t(title)}<input type="file" accept="${accept}" ${capture ? 'capture="environment"' : "multiple"}></label>`;
  return `<fieldset class="picker"><legend>${t("Фото мен видео|Фото и видео")}</legend>
 <div class="picks">${pick("photo", "Галереядан таңдау|Выбрать из галереи", "image/*,video/*", false, true)}
</div>
 <details class="otherMedia"><summary>${t("Камера немесе файл|Камера или файл")}</summary><div class="picks"> ${pick("camera", "Фото түсіру|Снять фото", "image/*", true)}
 ${pick("film", "Видео түсіру|Снять видео", "video/*", true)}</div>
 <label class="browse">${I("folder")}${t("Файлдардан таңдау|Выбрать из файлов")}<input type="file" name="file" multiple accept=".jpg,.jpeg,.png,.webp,.heic,.heif,.mp4,.mov,.webm,.m4v"></label></details>
 <small>${t("Бірінші сурет мұқаба болады. Жариялау үшін әр файл 16 МБ дейін.|Первое фото станет обложкой. Для публикации каждый файл до 16 МБ.")}</small>
 <div id="queue"></div><progress hidden max="100"></progress><output aria-live="polite"></output></fieldset>`;
}
document.addEventListener("change", (event) => {
  const input = event.target;
  if (!input.matches(".picker input[type=file]") || savingMedia) return;
  let invalid = "";
  for (const file of input.files) {
    if (!file.size || file.size > 80000000) {
      invalid = "413";
      continue;
    }
    if (
      !/\.(jpe?g|webp|png|heic|heif|mp4|mov|webm|m4v)$/i.test(file.name) &&
      !/^(image\/(jpeg|webp|png|heic|heif)|video\/(mp4|webm|quicktime))$/i.test(
        file.type,
      )
    ) {
      invalid = "415";
      continue;
    }
    const url = URL.createObjectURL(file);
    pending.set(url, file);
    queue.push(url);
  }
  input.value = "";
  showqueue();
  if (invalid) error(Error(invalid));
});
function isMovie(url) {
  const file = pending.get(url);
  return (
    url.endsWith(".mp4") ||
    !!(
      file &&
      (file.type.startsWith("video/") ||
        /\.(mov|mp4|webm|m4v)$/i.test(file.name))
    )
  );
}
function showqueue() {
  $("#preview").innerHTML = "";
  $("#queue").innerHTML = join(
    queue.map(
      (f, i) => `<div class="tile">${media(f, "", false)}
 <div>${i === 0 ? `<b>✓ ${t("Мұқаба|Обложка")}</b>` : B("first", t("Мұқаба ету|На обложку"), i)}
 ${B("remove", t("Алып тастау|Убрать"), i)}</div></div>`,
    ),
  );
  $("#queue")
    .querySelectorAll("img,video")
    .forEach((el) => {
      el.addEventListener(
        "error",
        () => {
          if (el.src.startsWith("blob:")) {
            const notice = document.createElement("small");
            notice.textContent = t(
              "Сақтағаннан кейін көрсетіледі|Просмотр после сохранения",
            );
            el.replaceWith(notice);
          }
        },
        { once: true },
      );
    });
}
function freezeMedia(on) {
  savingMedia = on;
  dlg
    .querySelectorAll("button,input,textarea,select")
    .forEach((n) => (n.disabled = on));
}
async function saveMedia(f) {
  if (!queue.length) {
    toast("Фото не видео қосыңыз|Добавьте фото или видео");
    throw Error("no-media");
  }
  freezeMedia(true);
  const output = f.querySelector("output");
  for (let i = 0; i < queue.length; i++) {
    const url = queue[i];
    if (!pending.has(url)) continue;
    const prefix = `${i + 1} / ${queue.length} · `;
    output.textContent = prefix + t("Жүктелуде|Загрузка");
    queue[i] = await sendfile(pending.get(url), true, f, prefix);
    discard(url);
  }
  output.textContent = t("Сақталуда…|Сохранение…");
  return [...queue];
}

function requests() {
  return (
    F("search", "", "search") +
    fold(
      "Күнтізбе|Календарь",
      F("calendar", "", "date", false, "Күн|Дата") +
        '<div id="calendar">' +
        orders(
          [...O]
            .filter((o) => o.due)
            .sort((a, b) => a.due.localeCompare(b.due)),
        ) +
        "</div>",
    ) +
    fold(
      "Клиенттер · Чат · " + t("Шарттар|Договоры"),
      '<div id="orders">' + orders(O) + "</div>",
      true,
    ) +
    fold(
      "Пікірлер|Отзывы",
      join(
        D.reviews.map((x) =>
          box(
            `<form id="moderate-${x.id}">${x.id} · ${"★".repeat(x.stars)}<p>${e(x.body)}</p>${media(x.file)}${F("reply", x.reply)}${check("published", "Жариялау|Опубликовать", x.published)}${submit()}</form>`,
          ),
        ),
      ) || empty(),
    )
  );
}
function finance() {
  let a = allpay(),
    b = O.flatMap((o) => o.costs),
    start = new Date(D.today);
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  let series = Array.from({ length: 12 }, (_, i) =>
    sum(
      a.filter((x) =>
        x.time.startsWith(D.today.slice(0, 5) + String(i + 1).padStart(2, "0")),
      ),
    ),
  );
  return (
    row(A("/admin/report.xlsx", "Excel ↓", "btn") + B("pdf", "PDF", "report")) +
    '<div id="report">' +
    metrics([
      ["Күн|День", fmt(period(10))],
      [
        "Апта|Неделя",
        fmt(sum(a.filter((x) => x.time >= start.toISOString().slice(0, 10)))),
      ],
      ["Ай|Месяц", fmt(period(7))],
      ["Жыл|Год", fmt(period(4))],
      ["Аванс", fmt(sum(a.filter((x) => x.kind === "advance")))],
      ["Қалдық|Остаток", fmt(balance())],
      ...Object.keys(kinds)
        .slice(3)
        .map((k) => [kinds[k], fmt(sum(b.filter((x) => x.kind === k)))]),
      ["Таза кіріс|Прибыль", fmt(sum(a) - sum(b))],
    ]) +
    "<h3>" +
    D.today.slice(0, 4) +
    '</h3><div class="chart">' +
    join(
      series.map(
        (v, i) =>
          `<div title="${fmt(v)}"><i style="height:${Math.max(1, (v / Math.max(1, ...series)) * 120)}px"></i>${i + 1}</div>`,
      ),
    ) +
    "</div>" +
    join(
      O.map((o) =>
        box(
          B("pay", o.id + " · " + paymentStatus(o) + " +", o.id) +
            ` ${fmt(paid(o))} / ${fmt(o.total)} · ${fmt(paid(o) - sum(o.costs))}` +
            transactions(o),
        ),
      ),
    ) +
    "</div>"
  );
}
function settings() {
  return (
    '<form id="config"><p>' +
    t(
      "Тізімдерде әр жолға бір мән. Қосымша қызмет үшін атау=1000. FAQ пішімі төменде.|Списки по одному значению в строке. Допуслуги в формате название=1000. Формат FAQ ниже.",
    ) +
    '</p><div class="fields">' +
    join(
      Object.keys(C).map((k) =>
        F(
          k,
          C[k],
          [
            "cities",
            "paints",
            "colors",
            "materials",
            "extras",
            "faq",
            "terms",
          ].includes(k)
            ? "area"
            : "text",
        ),
      ),
    ) +
    "</div><b>Логотип · JPG / PNG / WEBP</b>" +
    upload() +
    submit() +
    "</form>" +
    fold(
      "Қауіпсіздік|Безопасность",
      "2FA " +
        (D.otp ? "✓" : "—") +
        '<form id="password">' +
        F("old", "", "password", true) +
        F("password", "", "password", true) +
        submit() +
        "</form>" +
        A("/admin/backup", "Backup ZIP", "btn") +
        (D.legacy ? A("/admin/legacy", "V5 JSON", "btn") : "") +
        join(
          D.audit.map(
            (x) =>
              "<p>" + date(x.time) + " " + e(x.op) + " " + e(x.id) + "</p>",
          ),
        ),
    )
  );
}
async function click(a, v, n) {
  switch (a) {
    case "close":
      dlg.close();
      break;
    case "lang":
      localStorage.lang = ru ? "kk" : "ru";
      if (admin || login) location.reload();
      else location.href = (ru ? "/" : "/ru/") + location.hash;
      break;
    case "slide":
      scene(+v);
      break;
    case "profile":
      await load();
      profile();
      break;
    case "product":
      product(v);
      break;
    case "zoom": {
      let z = document.createElement("dialog");
      z.className = "light";
      z.innerHTML = media(v, "", false);
      document.body.append(z);
      z.onclick = () => z.close();
      z.onclose = () => z.remove();
      z.showModal();
      break;
    }
    case "fav":
      await api("fav", { id: v });
      await load();
      n.classList.toggle("liked", D.fav.includes(v));
      break;
    case "choose":
    case "restore":
      dlg.close();
      builder(a === "choose" ? { model: v } : D.saved[v]);
      $("#calc").scrollIntoView();
      break;
    case "order":
      if ($("#estimate").reportValidity()) order();
      break;
    case "save":
      await api("saved", { ...selected, extras: selected.extras.join("\n") });
      toast();
      break;
    case "share":
      if (navigator.share) {
        await navigator.share({ url: v });
        break;
      }
    case "copy":
      await navigator.clipboard.writeText(v);
      toast("Көшірілді|Скопировано");
      break;
    case "pdf": {
      let paper = $("#paper");
      paper.innerHTML = "<h2>" + e(C.company) + "</h2>" + $("#" + v).innerHTML;
      await Promise.all(
        [...paper.querySelectorAll("img")].map((i) => {
          i.loading = "eager";
          return i.decode().catch(() => {});
        }),
      );
      window.print();
      break;
    }
    case "publish": {
      if (!D.catalogReady) return error(Error("424"));
      if (!confirm(t("Сақталған баға, байланыс деректері және белсенді үлгілер негізгі сайтқа шығады. Фотолар GitHub тарихында ашық сақталады. Жариялайсыз ба?|Сохранённые цены, контакты и активные модели появятся на основном сайте. Материалы останутся в открытой истории GitHub. Опубликовать?"))) return;
      n.disabled = true;
      try {
        const result = await api("publish", {});
        pendingPublish = false;
        sessionStorage.removeItem("nmPending");
        panel(0);
        document.querySelector("#publication").textContent = t("Жарияланды. Сайт бірнеше минутта жаңарады · |Опубликовано. Сайт обновится через несколько минут · ") + result.published;
        toast("Сайтқа жарияланды|Опубликовано на сайте");
      } finally { n.disabled = false; }
      return;
    }
    case "logout":
      await api("logout", {});
      location.replace("/login");
      break;
    case "tab":
      await load();
      if (+v === 1) view = "";
      panel(+v);
      window.scrollTo(0,0);
      break;
    case "filter":
      view = v;
      panel(1);
      break;
    case "new":
      editor({ cat: v });
      break;
    case "delete-product": {
      const item = D.products.find(x => x.id === v);
      if (!item || !admin) return;
      const question = t("Өнімді біржола жою керек пе?|Удалить товар навсегда?");
      const warning = t("Өнім панельден және сайттан жойылады. Бұл әрекетті кері қайтару мүмкін емес.|Товар исчезнет из панели и с сайта. Отменить это действие нельзя.");
      if (!confirm(question + "\n\n" + item[L] + " · " + v + "\n\n" + warning)) return;
      n.disabled = true;
      try {
        const result = await api("delete-product", {id:v, confirm:v, kk:item.kk, ru:item.ru});
        if (result.deleted !== v) throw Error("409");
        D.products = D.products.filter(x => x.id !== v);
        P = P.filter(x => x.id !== v);
        panel(1);
        toast(t("Өнім жойылды. Сайт бірнеше минутта жаңарады.|Товар удалён. Сайт обновится через несколько минут."));
      } finally { n.disabled = false; }
      return;
    }
    case "manage":
    case "duplicate": {
      if (a === "duplicate" && dlg.open) { dlg.close(); await new Promise(resolve => dlg.addEventListener("close",resolve,{once:true})); }
      let p = { ...D.products.find((x) => x.id === v) };
      if (a === "duplicate") delete p.id;
      editor(p);
      break;
    }
    case "first":
      queue.unshift(...queue.splice(+v, 1));
      showqueue();
      break;
    case "remove":
      discard(queue.splice(+v, 1)[0]);
      showqueue();
      break;
    case "preview": {
      let files = [...queue];
      if (!files.length)
        return toast("Фото не видео қосыңыз|Добавьте фото или видео");
      $("#preview").innerHTML = card({ ...form($("#product")), files }, true);
      $("#preview").scrollIntoView();
      break;
    }
    case "pay":
    case "room":
      await load();
      room(v, a === "pay" ? "money" : "chat");
      break;
    case "edit": {
      let body = prompt(t(labels.body), current.chat[v].body);
      if (body) {
        await api("edit", { id: current.id, index: v, body, staff: admin });
        await load();
        room(current.id);
      }
      break;
    }
    case "approve":
      if (confirm(t("Осы нұсқаны растайсыз ба?|Подтвердить эту версию?"))) {
        await api("approve", { id: current.id, hash: v });
        await load();
        room(current.id, "document");
      }
      break;
  }
}
document.onclick = (ev) => {
  let n = ev.target.closest("[data-a],[data-track]");
  if (!n) return;
  let { a, v, track } = n.dataset;
  if (track) {
    api("event", { event: track }).catch(error);
    window.gtag?.("event", track);
  } else click(a, v, n).catch(error);
};
document.oninput = (ev) => {
  let n = ev.target,
    f = n.form;
  if (f?.id === "filters") {
    filters = form(f);
    catalog();
  }
  if (f?.id === "estimate") {
    if (n.name === "model")
      builder({
        model: n.value,
        width: f.elements.width.value,
        height: f.elements.height.value,
        city: f.elements.city.value,
      });
    else calculate();
  }
  if (n.name === "search" && dlg.open && $("#messages"))
    $("#messages")
      .querySelectorAll("article")
      .forEach(
        (x) =>
          (x.hidden = !x.textContent
            .toLowerCase()
            .includes(n.value.toLowerCase())),
      );
  else if (admin && n.name === "search" && $("#orders"))
    $("#orders").innerHTML = orders(
      O.filter((x) =>
        JSON.stringify(x).toLowerCase().includes(n.value.toLowerCase()),
      ),
    );
  if (n.name === "calendar")
    $("#calendar").innerHTML = orders(O.filter((o) => o.due === n.value));
};
document.onsubmit = async (ev) => {
  ev.preventDefault();
  let f = ev.target,
    op = f.id.split("-")[0],
    d = form(f),
    btn = f.querySelector("button.gold");
  if (["estimate", "filters"].includes(op) || !btn || btn.disabled) return;
  btn.disabled = true;
  try {
    if (op === "order") d = { ...selected, ...d };
    if (op === "product") {
      delete d.file;
      d.files = await saveMedia(f);
      d.id = editing.id || "";
    } else if (op === "config") {
      if (d.file?.size) d.logo = await sendfile(d.file, true, f);
      delete d.file;
    } else if (d.file) d.file = await sendfile(d.file, false, f);
    if (["message", "document", "stage", "review", "money"].includes(op))
      Object.assign(d, { id: current.id, staff: admin });
    if (op === "moderate")
      Object.assign(d, { id: f.id.split("-")[1], published: !!d.published });
    let res = await api(op, d);
    if (op === "login") {
      location.replace("/admin/");
      return;
    }
    if (op === "password") {
      location.replace("/login");
      return;
    }
    await load();
    if (admin && (op === "product" || op === "config")) {
      pendingPublish = true;
      sessionStorage.setItem("nmPending","1");
      panel(0);
      window.scrollTo(0,0);
    } else if (admin) panel();
    if (op === "order" || op === "recover") {
      receipt = op === "order" ? res : null;
      room(res.id || d.id);
    } else if (op === "profile") profile();
    else if (["message", "document", "stage", "review", "money"].includes(op)) {
      room(d.id, op === "message" ? "chat" : op);
      if (op === "message") $("#message").scrollIntoView();
    } else dlg.close();
    toast();
  } catch (x) {
    if (op === "product") {
      showqueue();
      f.querySelector("output").textContent = "";
      f.querySelector("progress").hidden = true;
    }
    if (x.message !== "no-media") error(x);
  } finally {
    if (op === "product") freezeMedia(false);
    btn.disabled = false;
  }
};
async function init() {
  if (login) {
    C = {company:"NUR METAL", logo:""};
    app.innerHTML =
      '<section class="login">' +
      row(brand() + lang()) +
      '<form id="login">' +
      F("password", "", "password", true) +
      (document.documentElement.dataset.otp === "1" ? F("otp") : "") +
      submit("Кіру|Войти") +
      "</form></section>";
    $("#login input[name=password]").autocomplete = "current-password";
    return;
  }
  await load();
  if (admin) panel();
  else {
    home();
    api("event", { event: "visit" }).catch(error);
    let id = location.hash.slice(1);
    if (P.some((p) => p.id === id)) product(id);
    else document.getElementById(id)?.scrollIntoView();
    let tags = [C.ga, C.ads].filter((x) => /^(G|AW)-[A-Z0-9]+$/.test(x));
    if (
      tags.length &&
      confirm(
        t(
          "Google Analytics / Ads қосуға келісесіз бе?|Разрешить Google Analytics / Ads?",
        ),
      )
    ) {
      let script = document.createElement("script");
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + tags[0];
      document.head.append(script);
      window.dataLayer = [];
      window.gtag = function () {
        dataLayer.push(arguments);
      };
      gtag("js", new Date());
      tags.forEach((x) => gtag("config", x));
    }
  }
  latest = O.reduce((n, o) => n + unread(o), 0);
  setInterval(async () => {
    if (document.hidden) return;
    try {
      await load();
      let count = O.reduce((n, o) => n + unread(o), 0);
      if (count > latest) toast("Жаңа хабарлама ✉|Новое сообщение ✉");
      latest = count;
      let o = O.find((x) => x.id === current?.id);
      if (
        o &&
        dlg.open &&
        $("#messages") &&
        (current.step !== o.step ||
          o.docs.length !== current.docs.length ||
          o.payments.length !== current.payments.length)
      )
        toast("Тапсырыс өзгерді. ↻ басыңыз|Заказ изменён. Нажмите ↻");
      if (!admin && $("#news") && !$("#news video:not([paused])"))
        $("#news").innerHTML =
          "<h2>" +
          t("Акциялар мен жаңалықтар|Акции и новости") +
          "</h2>" +
          content(["promo", "news"]);
      if (
        o &&
        dlg.open &&
        $("#messages") &&
        JSON.stringify(current.chat) !== JSON.stringify(o.chat)
      ) {
        current = o;
        $("#messages").innerHTML = chat(o);
        if (unread(o)) await api("read", { id: o.id, staff: admin });
      }
    } catch (x) {
      console.warn(x);
    }
  }, 15000);
}
init().catch(error);
