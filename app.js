"use strict";
const $ = (s) => document.querySelector(s),
  app = $("#app"),
  dlg = $("dialog"),
  ru = document.documentElement.lang === "ru",
  L = ru ? "ru" : "kk";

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
  media = (f, alt = "", zoom = true) =>
    !f
      ? ""
      : f.endsWith(".mp4")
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
function error(x) {
  console.error(x);
  toast("Қайталап көріңіз|Попробуйте ещё раз");
}
const data = JSON.parse(document.getElementById("catalog-data").textContent);
function load() {
  D = {
    ...data,
    fav: [],
    saved: [],
    reviews: [],
    today: new Date().toISOString(),
  };
  try {
    for (const k of ["fav", "saved"])
      D[k] = JSON.parse(localStorage.getItem("nm6-" + k) || "[]");
  } catch {}
  C = D.config;
  P = D.products;
}
function storeLocal(k, data) {
  try {
    localStorage.setItem("nm6-" + k, JSON.stringify(data));
    load();
    return true;
  } catch {
    toast("Браузер сақтауға рұқсат бермеді|Браузер запретил сохранение");
    return false;
  }
}
const lang = () => A(ru ? "/" : "/ru/", ru ? "ҚАЗ" : "RU", "plain"),
  brand = () =>
    A(
      ru ? "/ru/" : "/",
      `<img src="${e(C.logo || "/assets/n.svg")}" alt="">${C.company === "NUR METAL" ? "NUR<span>METAL</span>" : e(C.company)}`,
      "brand",
    ),
  nav = () =>
    `<header>${brand()}<nav>${A("#catalog", "Каталог")}${A("#calc", "Калькулятор")}${A("#gallery", t("Жұмыстар|Работы"))}${A("#faq", t("Сұрақтар|Вопросы"))}${A("#contact", t("Байланыс|Контакты"))}</nav>${lang()}${A("tel:+" + C.phone, I("phone") + e(phone()), "call", "tel")}${B("profile", I("heart") + "<span>" + t("Сақталған|Сохранённое") + "</span>", "", "account")}</header>`;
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
    "Шебермен байланыс|Связь с мастером",
    "Жеке кеңес|Индивидуальная консультация",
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
  return `<div class="hero"><div id="scene"></div><div class="copy"><div class="eyebrow">${e(city().join("   /   "))}</div><h1>${t("Металл қақпалар<br><em>мен бастырмалар</em>|Металлические<br><em>ворота и навесы</em>")}</h1><p>${t("Шымкент пен Алматыда тапсырыспен жасаймыз. Жеткізу мен орнату бағаға кіреді.|На заказ в Шымкенте и Алматы. Доставка и монтаж входят в цену.")}</p><div class="price">${price()}</div>${row(A("#calc", I("calc") + t("Бағаны есептеу|Рассчитать цену"), "btn gold") + wa())}</div><div class="rail">${B("slide", "‹", -1)}<b id="counter"></b><div class="track"><i></i></div>${B("slide", "›", 1)}<small id="caption"></small></div></div><div class="benefits">${benefits(why().slice(0, 4))}</div>`;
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
      `<form id="filters" class="fields">${F("search", "", "search") + S("cat", { "": all, ...categories }) + F("max", "", "number") + S("color", { "": all, ...Object.fromEntries(list(C.colors).map((x) => [x, x])) }) + S("order", { base: "Әдепкі|По умолчанию", rate: "Баға|Цена", days: "Мерзім|Срок" })}</form><div id="cards"></div>`,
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
          "Өлшем, баға және мерзім шартта көрсетіледі.|Размеры, цена и сроки фиксируются в договоре.",
        ) +
        pay(),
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
        t("ИП Давлятов · Шымкент, Алматы|ИП Давлятов · Шымкент, Алматы") +
        enquiry() +
        "</p>",
    ) +
    `<footer>${brand()} © ${D.today.slice(0, 4)}　<a href="/admin/" rel="nofollow">${t("Шеберге кіру|Вход для мастера")}</a></footer><div class="floating">${wa("", "circle")}</div><div class="bottom">${A("#", I("home") + t("Басты|Главная")) + A("#catalog", I("grid") + "Каталог") + A("#calc", I("calc") + t("Есептеу|Расчёт")) + B("profile", I("heart") + t("Сақталған|Сохранено")) + A("#contact", I("phone") + t("Байланыс|Контакты"))}</div>`;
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
      t("Сәлеметсіз бе! NUR METAL сайтында есептеп көрдім. Осы өлшемдер бойынша орнату құны мен дайын болу мерзімін нақтылап бере аласыз ба?|Здравствуйте! На сайте NUR METAL получился такой расчёт. Уточните, пожалуйста, итоговую цену с установкой и срок изготовления."),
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
function enquiry() {
  return (
    '<form class="enquiry"><h3>' +
    t("Шеберге жазу|Написать мастеру") +
    "</h3>" +
    F("name", "", "text", false, "Атыңыз (міндетті емес)|Имя (необязательно)") +
    S("cat", Object.fromEntries(Object.entries(names).slice(0, 6))) +
    F("note", "", "area", false, "Өлшем, үлгі, сұрақ|Размеры, модель, вопрос") +
    '<button class="gold">' +
    I("wa") +
    t("WhatsApp-та ашу|Открыть в WhatsApp") +
    "</button><small>" +
    t(
      "Хабарламаны WhatsApp-та өзіңіз жібересіз. Сайт өтінімді сақтамайды.|Отправьте сообщение в WhatsApp самостоятельно. Сайт не хранит заявку.",
    ) +
    "</small></form>"
  );
}
function order() {
  modal(
    "<h2>" +
      t(ask) +
      "</h2>" +
      estimate(selected) +
      "<p>" +
      t(
        "Есепті шеберге жіберіп, нақты баға мен мерзімді келісіңіз. Фото мен видеоны WhatsApp-та қоса аласыз.|Отправьте расчёт мастеру, чтобы согласовать цену и срок. Фото и видео можно добавить в WhatsApp.",
      ) +
      "</p>" +
      row(
        wa(summary(selected), "btn gold") +
          A("tel:+" + C.phone, I("phone") + phone(), "btn"),
      ),
  );
}
function profile() {
  modal(
    "<h2>" +
      t("Сақталған|Сохранённое") +
      "</h2><p>" +
      t("Осы браузерде ғана сақталады|Сохраняется только в этом браузере") +
      "</p>" +
      fold(
        "Таңдаулылар|Избранное",
        grid(
          join(P.filter((x) => D.fav.includes(x.id)).map((x) => card(x))) ||
            empty(),
        ),
        true,
      ) +
      fold(
        "Есептер|Расчёты",
        row(
          join(
            D.saved.map((d, i) =>
              B("restore", e(d.model + " · " + d.width + " × " + d.height), i),
            ),
          ) || empty(),
        ),
        true,
      ) +
      B("clear", t("Тазарту|Очистить")),
  );
}
async function click(a, v, n) {
  switch (a) {
    case "close":
      dlg.close();
      break;
    case "clear":
      if (confirm(t("Сақталғандарды өшіру керек пе?|Очистить сохранённое?"))) {
        storeLocal("fav", []);
        storeLocal("saved", []);
        profile();
      }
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
      storeLocal(
        "fav",
        D.fav.includes(v) ? D.fav.filter((x) => x !== v) : D.fav.concat(v),
      );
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
      if (storeLocal("saved", [selected, ...D.saved].slice(0, 15))) toast();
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
  }
}
document.onclick = (ev) => {
  let n = ev.target.closest("[data-a],[data-track]");
  if (!n) return;
  let { a, v, track } = n.dataset;
  if (track) {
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
};
document.onsubmit = (ev) => {
  ev.preventDefault();
  if (ev.target.classList.contains("enquiry")) {
    let d = form(ev.target);
    let msg = [
      t("Сәлеметсіз бе! NUR METAL сайтынан хабарласып тұрмын. Тапсырыс бойынша кеңес алғым келеді.|Здравствуйте! Пишу с сайта NUR METAL. Хочу посоветоваться с вами насчёт заказа."),
      d.name.trim() ? t("Менің атым |Меня зовут ") + d.name.trim() + "." : "",
      t("Тапсырыс түрі — |Вид работ — ") + t(names[d.cat]),
      d.note.trim() || t("Бағасын есептеу үшін қандай өлшемдер жіберейін?|Какие размеры прислать для расчёта стоимости?"),
    ]
      .filter(Boolean)
      .join("\n");
    location.href =
      "https://wa.me/" + C.wa + "?text=" + encodeURIComponent(msg);
  }
};
const panelOrigin = "https://raw.githubusercontent.com/bijumanovdnr/nur-metal/catalog";
function applyPublication(snapshot) {
  if (!snapshot?.published || !Array.isArray(snapshot.products)) return;
  const src = path => path.startsWith("/published/") ? panelOrigin + path : path;
  const config = {...snapshot.config};
  if (config.logo) config.logo = src(config.logo);
  const products = snapshot.products.map(p => ({...p, files:p.files.map(src)}));
  Object.assign(data, {config, products});
  const schema = document.querySelector('script[type="application/ld+json"]');
  if (schema) {
    const [business] = JSON.parse(schema.textContent);
    const itemListElement = products.map((p,i)=>({"@type":"ListItem",position:i+1,name:p[L],url:link(p.id),image:new URL(p.files[0],location.origin).href}));
    schema.textContent = JSON.stringify([business,{"@context":"https://schema.org","@type":"ItemList",itemListElement}]).replaceAll("<","\\u003c");
  }
}
function startCatalog() {
  load();
  home();
  const hash = location.hash.slice(1);
  if (P.some((p) => p.id === hash)) product(hash);
  else if (hash) document
    .getElementById({ services: "why", about: "why", top: "app" }[hash] || hash)
    ?.scrollIntoView();
}
async function syncCatalog() {
  const urls = [
    panelOrigin + "/catalog.json",
    "https://api.github.com/repos/bijumanovdnr/nur-metal/contents/catalog.json?ref=catalog"
  ];
  for (const url of urls) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8500);
    try {
      const response = await fetch(url, {
        credentials: "omit", cache: "no-store", signal: controller.signal,
        headers: url === urls[1] ? {Accept:"application/vnd.github.raw+json"} : {}
      });
      if (!response.ok) continue;
      const snapshot = await response.json();
      if (!snapshot.published || !Array.isArray(snapshot.products)) continue;
      applyPublication(snapshot);
      startCatalog();
      return;
    } catch {
      // Retry against the GitHub API if the raw file is not available.
    } finally { clearTimeout(timer); }
  }
  $("#cards").innerHTML = '<button type="button" id="reload-catalog">' + t("Каталогты қайта жүктеу|Загрузить каталог ещё раз") + "</button>";
  $("#reload-catalog").onclick = () => location.reload();
}
startCatalog();
$("#cards").textContent = t("Каталог жүктелуде…|Загружаем каталог…");
syncCatalog();
