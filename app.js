const $ = (q) => document.querySelector(q),
  modal = $("dialog"),
  cfg = config;
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const digits = (v) =>
  String(v).replace(/[۰-۹٠-٩]/g, (c) => String(c.charCodeAt(0) & 15));
const num = (n) => Number(n).toLocaleString("fa-IR");
const money = (n) => num(n) + " تومان";
const jalali = (d) =>
  d
    ? new Date(d).toLocaleDateString("fa-IR", {
        dateStyle: "long",
        timeZone: "Asia/Tehran",
      })
    : "ندارد";
const days = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];
const roles = { member: "عضو", coach: "مربی", admin: "مدیر" };
const icons = {
  arrow: "M20 12H4m7-7-7 7 7 7",
  next: "M15 5l-7 7 7 7",
  prev: "M9 5l7 7-7 7",
  user: "M20 21a8 8 0 0 0-16 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  clock: "M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0M12 6v6l4 2",
  calendar:
    "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 15h.1m4 0h.1m4 0h.1",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "M5 5l14 14M19 5 5 19",
  play: "M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0M10 8l6 4-6 4Z",
  check: "M4 12l5 5 11-11",
  pin: "M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 0-6 0 3 3 0 0 0 6 0",
};
const icon = (k) =>
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="' +
  icons[k] +
  '"/></svg>';
const btn = (label, act, id = "", cls = "primary") =>
  `<button type="button" class="${cls}" data-act="${act}" data-id="${id}">${label}</button>`;
const link = (label, path, cls = "") =>
  `<a href="#${path}" class="${cls}">${label}</a>`;
const photo = (key, title = "") =>
  `<img src="assets/${esc(key)}.webp" alt="${esc(title)}">`;
const logo = () =>
  link('<img src="' + cfg.logo + '" alt="">' + cfg.name, "home", "logo");
const empty = (a, m = "هنوز موردی ثبت نشده است") =>
  a.join("") || "<p>" + m + "</p>";
const head = (title, extra = "") =>
  `<div class="row head"><h2>${title}</h2>${extra}</div>`;
const box = (content, cls = "") =>
  `<article class="box ${cls}">${content}</article>`;
const grid = (html) => '<div class="grid">' + html + "</div>";
const future = (c, d) =>
  Date.parse(d + "T" + c.time + ":00+03:30") > Date.now();
let state,
  me,
  page,
  slide = 0,
  offset = 0,
  day = 0,
  coach = 0,
  tab = "",
  after = "",
  timer;
const find = (table, id) => state[table].find((x) => x.id === Number(id));
const nameOf = (id) => esc(find("users", id)?.name || "—");
const coaches = () => state.users.filter((x) => x.role === "coach");
const active = (u) => u.until > today();
function toast(message) {
  clearTimeout(timer);
  $("#toast").textContent = message;
  timer = setTimeout(() => ($("#toast").textContent = ""), 4200);
}
async function rpc(action = "state", data = {}) {
  if (cfg.demo) state = await demo(action, data);
  else {
    const res = await fetch(cfg.api, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Ahan": "1" },
      body: JSON.stringify({ action, ...data }),
    });
    if (!res.headers.get("Content-Type")?.includes("application/json"))
      throw Error("ارتباط با سرور برقرار نشد");
    const result = await res.json();
    if (!res.ok || result.error)
      throw Error(result.error || "درخواست ناموفق بود");
    state = result;
  }
  me = find("users", state.me);
  return state.hint;
}
function show(title, html) {
  modal.innerHTML = `<div class="row"><h2>${title}</h2><button type="button" aria-label="بستن" data-act="close">${icon("close")}</button></div>${html}<p class="error" role="alert"></p>`;
  if (!modal.open) modal.showModal();
}
function error(e) {
  if (modal.open) modal.querySelector(".error").textContent = e.message;
  else toast(e.message);
}
function render() {
  page = location.hash.slice(1) || "home";
  const nav = Object.entries(cfg.nav)
    .map(([k, v]) => link(v, k, page === k ? "active" : ""))
    .join("");
  $("header").innerHTML =
    `<div class="wrap row"><button class="hamburger" aria-label="فهرست" data-act="menu">${icon("menu")}</button>${logo()}<nav>${nav}</nav><div class="actions">${cfg.demo && !me ? btn("<i></i>" + cfg.demoTitle, "demoMenu", "", "demo") : ""}${me ? link(icon("user") + "پنل " + roles[me.role], "panel", "outline") : btn(icon("user") + "ورود / ثبت‌نام", "login", "", "outline")}</div></div>`;
  $("footer").innerHTML =
    `<div class="wrap row">${logo()} ${cfg.demo ? "<small>نسخه نمایشی · اطلاعات واقعی وارد نکنید</small>" : ""}<div class="actions">${btn("قوانین باشگاه", "rules", "", "")}${btn("حریم خصوصی", "privacy", "", "")}</div></div>`;
  document.title = cfg.name + " | " + (cfg.nav[page] || "پنل کاربری");
  const pages = {
    classes: schedule,
    coaches: trainers,
    plans: plans,
    gallery: gallery,
    contact: contact,
    panel: panel,
  };
  $("main").innerHTML = Object.hasOwn(pages, page)
    ? '<section class="wrap inner">' + pages[page]() + "</section>"
    : home();
}
function home() {
  return `<div class="hero">${photo(["hero", "bar", "cross"][slide])}<div class="wrap stage">
 <div class="eyebrow">${cfg.label}</div>
 <h1>${cfg.headline[0]}<br><em>${cfg.headline[1]}</em></h1>
 <p>${cfg.intro}</p>
 <div class="actions">${link(cfg.join + icon("arrow"), "plans", "primary")}${link(icon("calendar") + cfg.schedule, "classes", "outline")}</div>
 <div class="slides" dir="ltr"><button data-act="slide" data-id="-1" aria-label="عکس قبل">${icon("next")}</button><button data-act="slide" data-id="1" aria-label="عکس بعد">${icon("prev")}</button><strong>0${slide + 1}</strong><span style="--progress:${((slide + 1) * 100) / 3}%"></span>03</div>
 </div></div>
 <section class="wrap featured">${head("کلاس‌های گروهی", link("برنامه هفتگی " + icon("arrow"), "classes", "more"))}
 ${grid(
   [
     ...new Map(
       state.classes.filter((c) => !c.private).map((c) => [c.name, c]),
     ).values(),
   ]
     .slice(0, 3)
     .map(
       (c) =>
         `<button data-act="featured" data-id="${c.id}" class="tile">${photo(c.image)}<span>${esc(c.name)}${icon("arrow")}</span></button>`,
     )
     .join(""),
 )}</section>
 <section class="wrap">${plans()}</section>`;
}
function plans() {
  return (
    head("تعرفه‌های عضویت") +
    "<p>" +
    cfg.planIntro +
    "</p>" +
    grid(
      state.plans
        .map((p) =>
          box(
            `<h3>${esc(p.name)}</h3><small>${num(p.days)} روز</small><h2>${money(p.price)}</h2>${btn("انتخاب طرح " + icon("arrow"), "choose", p.id)}`,
            "plan",
          ),
        )
        .join(""),
    )
  );
}
function trainers() {
  return (
    head("مربیان باشگاه") +
    "<p>" +
    cfg.coachIntro +
    "</p>" +
    grid(
      coaches()
        .map((c) =>
          box(
            photo(c.image) +
              `<h3>${esc(c.name)}</h3><p>${esc(c.bio)}</p>${btn("رزرو خصوصی", "personal", c.id)}`,
            "trainer",
          ),
        )
        .join(""),
    )
  );
}
function gallery() {
  return (
    head("گالری باشگاه") +
    grid(
      Object.entries(cfg.gallery)
        .map(
          ([k, v]) =>
            `<button class="tile" data-act="photo" data-id="${k}">${photo(k, v)}<span>${v}</span></button>`,
        )
        .join(""),
    )
  );
}
function contact() {
  const [lat, lng] = cfg.location;
  return (
    head("تماس با ما") +
    box(
      `<h3>${cfg.name}</h3><p>${icon("pin")} ${cfg.address}</p><p>${icon("clock")} ${cfg.hours}</p><div class="actions"><a class="primary" href="tel:${cfg.phone}">${cfg.phone}</a><a class="outline" href="https://maps.google.com/?q=${lat},${lng}" target="_blank" rel="noopener">مسیریابی</a></div><iframe title="نقشه باشگاه" src="https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.01},${lat - 0.006},${lng + 0.01},${lat + 0.006}&amp;layer=mapnik&amp;marker=${lat},${lng}"></iframe>`,
    )
  );
}
function schedule() {
  const date = dateAt(offset + day);
  const classes = state.classes
    .filter(
      (c) =>
        c.day === weekday(date) && (!coach || (c.coach === coach && c.private)),
    )
    .sort((a, b) => a.time.localeCompare(b.time));
  return (
    head("برنامه هفتگی کلاس‌ها") +
    "<p>" +
    cfg.classIntro +
    "</p>" +
    (coach ? btn(nameOf(coach) + " ×", "personal", 0, "outline") : "") +
    `<div class="row week">${offset ? btn(icon("prev") + " قبلی", "week", -7, "") : ""}<strong>${jalali(date)}</strong>${offset < 28 ? btn("بعدی " + icon("next"), "week", 7, "") : ""}</div>
 <div class="days">${Array.from({ length: 7 }, (_, i) => {
   const d = dateAt(offset + i);
   return btn(
     days[weekday(d)] +
       "<b>" +
       new Date(d).toLocaleDateString("fa-IR", {
         day: "numeric",
         timeZone: "Asia/Tehran",
       }) +
       "</b>",
     "day",
     i,
     i === day ? "primary" : "",
   );
 }).join("")}</div>` +
    empty(
      classes.map((c) => {
        const booked = state.bookings.filter(
          (b) => b.slot === c.id && b.date === date,
        );
        const free = c.cap - booked.length;
        return box(
          `<div class="row"><strong>${esc(c.name)} · <bdi>${c.time}</bdi></strong><span>${nameOf(c.coach)} · ${c.private ? "خصوصی" : "گروهی"}</span><small>${num(free)} از ${num(c.cap)} جای خالی</small>${!future(c, date) ? "پایان رزرو" : me && booked.some((b) => b.user === me?.id) ? link("رزرو شده", "panel", "more") : free > 0 ? btn("رزرو جلسه", "book", c.id) : "تکمیل ظرفیت"}</div>`,
        );
      }),
      "برای این روز جلسه‌ای وجود ندارد.",
    )
  );
}
const input = (key, label, value = "", type = "text", extra = "") =>
  `<label>${label}<input name="${key}" type="${type}" value="${esc(value)}" ${extra} required></label>`;
const select = (key, label, options, v) =>
  `<label>${label}<select required name="${key}">${options.map(([id, t]) => `<option value="${id}" ${id == v ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
const form = (action, body, title, id = "") =>
  `<form data-form="${action}" data-id="${id}">${body}<button class="primary">${title}</button></form>`;
const textarea = (key, title, v) =>
  `<label>${title}<textarea name="${key}" rows="4" maxlength="4000">${esc(v)}</textarea></label>`;
const phone = (v) =>
  input(
    "phone",
    "شماره موبایل",
    v,
    "tel",
    'placeholder="09123456789" maxlength="11"',
  );
function auth(mode = "login") {
  const password = input(
    "password",
    mode === "reset" ? "رمز جدید" : "رمز عبور",
    "",
    "password",
    'minlength="8" placeholder="حداقل ۸ نویسه"',
  );
  const title = {
    login: "ورود با رمز",
    sms: "ورود پیامکی",
    register: "ثبت‌نام",
    reset: "بازیابی رمز",
  }[mode];
  const fields =
    (mode === "register"
      ? input("name", "نام و نام خانوادگی") +
        input(
          "national",
          "کد ملی",
          "",
          "text",
          'inputmode="numeric" maxlength="10"',
        )
      : "") +
    phone("") +
    (mode !== "sms" ? password : "") +
    (mode !== "login"
      ? btn("ارسال کد تأیید", "otp", "", "outline") +
        '<small id="hint"></small>' +
        input(
          "code",
          "کد تأیید",
          "",
          "text",
          'inputmode="numeric" maxlength="6"',
        )
      : "");
  show(
    title,
    (cfg.demo ? "<p>دمو است؛ از اطلاعات و رمز واقعی استفاده نکنید.</p>" : "") +
      form(mode, fields, title) +
      `<div class="actions">${mode === "login" ? btn("ورود پیامکی", "sms", "", "more") + btn("فراموشی رمز", "reset", "", "") : btn("ورود با رمز", "login", "", "")}${mode !== "register" ? btn("ثبت‌نام", "register", "", "more") : ""}</div>` +
      (cfg.demo ? btn(cfg.demoTitle, "demoMenu", "", "outline") : ""),
  );
}
function demos() {
  show(
    "ورود به نسخه نمایشی",
    "<p>حساب آزمایشی را انتخاب کنید. اطلاعات روی همین مرورگر ذخیره می‌شود.</p>" +
      Object.entries(roles)
        .map(([k, v]) =>
          btn(
            "ورود به عنوان " + v + icon("arrow"),
            "demo",
            k,
            k === "member" ? "primary" : "outline",
          ),
        )
        .join(""),
  );
}
function chart(rows, key, label) {
  const max = Math.max(1, ...rows.map((x) => x[key]));
  return box(
    "<h3>" +
      label +
      '</h3><div class="chart">' +
      empty(
        rows.map(
          (x) =>
            `<div><small>${num(x[key])}</small><i style="height:${Math.max(1, (100 * x[key]) / max)}px"></i><small>${new Date(x.date).toLocaleDateString("fa-IR", { month: "numeric", day: "numeric", timeZone: "Asia/Tehran" })}</small></div>`,
        ),
      ) +
      "</div>",
  );
}
const sections = {
  overview: "داشبورد",
  plans: "طرح‌ها",
  classes: "کلاس‌ها",
  coach: "مربیان",
  member: "اعضا",
  payments: "پرداخت‌ها",
  codes: "کدهای تخفیف",
  bookings: "رزروها",
  program: "برنامه من",
  measure: "پیشرفت",
  students: "شاگردان",
};
function panel() {
  if (!me) return btn("ورود به پنل", "login");
  const admin = me.role === "admin",
    trainer = me.role === "coach";
  const tabs = admin
    ? ["overview", "plans", "classes", "coach", "member", "payments", "codes"]
    : trainer
      ? ["bookings", "students"]
      : ["overview", "bookings", "program", "measure", "payments"];
  if (!tabs.includes(tab)) tab = tabs[0];
  const members = state.users.filter(
    (x) =>
      x.role === "member" &&
      (!trainer ||
        x.coach === me.id ||
        state.bookings.some((b) => b.coach === me.id && b.user === x.id)),
  );
  const pay = state.payments.filter((x) => admin || x.user === me.id);
  let body = "";
  if (tab === "overview") {
    if (admin) {
      const revenue = pay.filter((p) => p.status === "paid");
      const sum = (rows) => rows.reduce((s, x) => s + x.amount, 0);
      body =
        grid(
          [
            ["عضو فعال", num(members.filter(active).length)],
            ["درآمد کل", money(sum(revenue))],
            [
              "رزرو امروز",
              num(state.bookings.filter((b) => b.date === today()).length),
            ],
          ]
            .map(([l, v]) => box(l + "<h3>" + v + "</h3>"))
            .join(""),
        ) +
        chart(
          Array.from({ length: 7 }, (_, i) => {
            const date = dateAt(i - 6);
            return { date, total: sum(revenue.filter((p) => p.date === date)) };
          }),
          "total",
          "درآمد هفت روز اخیر (تومان)",
        );
    } else
      body = box(
        `<h3>عضویت ${active(me) ? "فعال" : "غیرفعال"}</h3><p>تاریخ انقضا: ${jalali(me.until)}</p><p>مربی: ${nameOf(me.coach)}</p><div class="actions">${link("خرید یا تمدید", "plans", "primary")}${link("رزرو جلسه", "classes", "outline")}</div>`,
      );
  } else if (tab === "bookings") {
    body = empty(
      state.bookings
        .filter((x) => (trainer ? x.coach === me.id : x.user === me.id))
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
        .map((b) =>
          box(
            `<div class="row"><strong>${esc(b.name)} · ${nameOf(trainer ? b.user : b.coach)}</strong><span>${jalali(b.date)} · ${b.time}</span>${!trainer && future(b, b.date) ? btn("لغو رزرو", "cancel", b.id, "outline") : ""}</div>`,
          ),
        ),
    );
    if (trainer)
      body +=
        head("ساعت‌های هفتگی") +
        empty(
          state.classes
            .filter((c) => c.coach === me.id)
            .map((c) =>
              box(esc(c.name) + " · " + days[c.day] + " · " + c.time),
            ),
        );
  } else if (tab === "measure") {
    const rows = state.measures.filter((x) => x.user === me.id).slice(-7);
    body =
      box(
        form(
          "measure",
          ["وزن (کیلوگرم)", "دور کمر (سانتی‌متر)", "دور بازو (سانتی‌متر)"]
            .map((l, i) =>
              input(
                ["weight", "waist", "arm"][i],
                l,
                "",
                "number",
                'min="1" max="500" step="0.1"',
              ),
            )
            .join(""),
          "ثبت اندازه‌ها",
        ),
      ) +
      chart(rows, "weight", "وزن (کیلوگرم)") +
      chart(rows, "waist", "دور کمر (سانتی‌متر)") +
      chart(rows, "arm", "دور بازو (سانتی‌متر)");
  } else if (tab === "program")
    body = grid(
      ["تمرین", "تغذیه"]
        .map((v, i) =>
          box(
            "<h3>برنامه " +
              v +
              '</h3><p class="pre">' +
              esc(me[i ? "food" : "work"] || "هنوز برنامه‌ای ارسال نشده است.") +
              "</p>",
          ),
        )
        .join(""),
    );
  else if (tab === "payments")
    body = empty(
      pay
        .reverse()
        .map((x) =>
          box(
            `<div class="row"><strong>${esc(x.name)} · ${nameOf(x.user)}</strong>${money(x.amount)}<span>${jalali(x.date)} · ${{ paid: "موفق", failed: "ناموفق", pending: "در انتظار تأیید" }[x.status]}</span><small>پیگیری: ${esc(x.ref || x.id)}</small>${admin && x.status === "pending" ? btn("استعلام پرداخت", "verify", x.id, "outline") : ""}</div>`,
          ),
        ),
    );
  else {
    const rows =
      tab === "coach"
        ? coaches()
        : ["member", "students"].includes(tab)
          ? members
          : state[tab];
    body =
      (admin ? btn("افزودن +", "edit") : "") +
      empty(
        rows.map((x) =>
          box(
            `<div class="row"><strong>${esc(x.name)}</strong>${esc(x.phone || "")}${x.role === "member" ? jalali(x.until) : x.role ? esc(x.bio) : tab === "classes" ? days[x.day] + " · " + x.time + " · " + nameOf(x.coach) : tab === "plans" ? money(x.price) : num(x.percent) + "٪"}<div class="actions">${x.role === "member" ? btn("ارسال برنامه", "program", x.id, "more") : ""}${admin ? btn("ویرایش", "edit", x.id, "outline") + btn("حذف", "remove", x.id, "") : ""}</div></div>`,
          ),
        ),
      );
  }
  return (
    head(
      "پنل " + roles[me.role] + " · " + esc(me.name),
      btn("خروج", "logout", "", "outline"),
    ) +
    '<div class="actions tabs">' +
    tabs
      .map((k) => btn(sections[k], "tab", k, k === tab ? "primary" : "outline"))
      .join("") +
    "</div>" +
    body
  );
}
const table = () => (["coach", "member"].includes(tab) ? "users" : tab);
function edit(id) {
  const x = find(table(), id) || {};
  const coachList = coaches().map((c) => [c.id, c.name]);
  const pic = select(
    "image",
    "تصویر",
    Object.keys(cfg.gallery)
      .concat("trainer", "hero")
      .map((k) => [k, cfg.gallery[k] || k]),
    x.image,
  );
  let fields = input("name", tab === "codes" ? "کد تخفیف" : "نام", x.name);
  if (table() === "users")
    fields +=
      phone(x.phone) +
      (tab === "coach"
        ? input("bio", "تخصص", x.bio) + pic
        : input("until", "تاریخ انقضا (میلادی)", x.until || today(), "date") +
          select("coach", "مربی", [[0, "بدون مربی"], ...coachList], x.coach));
  if (tab === "plans")
    fields +=
      input("days", "تعداد روز", x.days, "number", 'min="1" max="3650"') +
      input(
        "price",
        "قیمت (تومان)",
        x.price,
        "number",
        'min="1000" max="1000000000"',
      );
  if (tab === "codes")
    fields += input(
      "percent",
      "درصد تخفیف",
      x.percent,
      "number",
      'min="1" max="99"',
    );
  if (tab === "classes")
    fields +=
      select(
        "day",
        "روز",
        days.map((d, i) => [i, d]),
        x.day,
      ) +
      input("time", "ساعت", x.time, "time") +
      select("coach", "مربی", coachList, x.coach) +
      select(
        "private",
        "نوع",
        [
          [0, "گروهی"],
          [1, "خصوصی"],
        ],
        +x.private,
      ) +
      input(
        "cap",
        "ظرفیت (خصوصی یک نفر)",
        x.cap || 1,
        "number",
        'min="1" max="500"',
      ) +
      pic;
  show(sections[tab], form("save", fields, "ذخیره", id));
}
function validNational(v) {
  if (!/^\d{10}$/.test(v) || /^(\d)\1+$/.test(v)) return false;
  const r = [...v.slice(0, 9)].reduce((s, d, i) => s + d * (10 - i), 0) % 11;
  return Number(v[9]) === (r < 2 ? r : 11 - r);
}
function checkPhone(p) {
  if (!/^09\d{9}$/.test(p))
    throw Error("شماره موبایل ۱۱ رقمی با ۰۹ شروع می‌شود");
}
function go(k) {
  if (location.hash === "#" + k) render();
  else location.hash = k;
}
function signedIn() {
  modal.close();
  tab = "";
  if (after && me.role === "member") {
    const fn = after;
    after = "";
    render();
    return fn();
  }
  after = "";
  go("panel");
}
function member(fn) {
  if (!me) {
    after = fn;
    auth();
    return;
  }
  if (me.role !== "member") throw Error("برای این کار با حساب عضو وارد شوید");
  return fn();
}
let checkout;
function choose(id) {
  const p = find("plans", id);
  checkout = { plan: id };
  show(
    "خرید عضویت",
    `<h3>${esc(p.name)} · ${money(p.price)}</h3>` +
      form(
        "quote",
        '<label>کد تخفیف (اختیاری)<input name="discount"></label>' +
          (cfg.demo ? "<small>کد آزمایشی: AHAN20</small>" : ""),
        "بررسی و ادامه",
        id,
      ),
  );
}
function booking(id) {
  const c = find("classes", id),
    date = dateAt(offset + day);
  if (!(me.until > date)) {
    show(
      "نیاز به عضویت",
      "<p>تا روز جلسه باید عضویت فعال داشته باشید.</p>" +
        link("خرید عضویت", "plans", "primary"),
    );
    return;
  }
  show(
    "تأیید رزرو",
    form(
      "book",
      `<p>${esc(c.name)} با ${nameOf(c.coach)} · ${jalali(date)} ساعت ${c.time}</p>`,
      "رزرو قطعی",
      id,
    ),
  );
}
async function act(a, key) {
  const id = Number(key);
  switch (a) {
    case "close":
      modal.close();
      after = "";
      return;
    case "menu":
      $("nav").classList.toggle("open");
      return;
    case "slide":
      slide = (slide + id + 3) % 3;
      render();
      return;
    case "rules":
    case "privacy":
      show(
        a === "rules" ? "قوانین باشگاه" : "حریم خصوصی",
        "<p>" + cfg[a] + "</p>",
      );
      return;
    case "photo":
      show(cfg.gallery[key], photo(key));
      return;
    case "login":
    case "sms":
    case "register":
    case "reset":
      auth(a);
      return;
    case "demoMenu":
      demos();
      return;
    case "demo":
      await rpc(a, { role: key });
      return signedIn();
    case "otp": {
      const phone = digits(modal.querySelector("[name=phone]").value);
      checkPhone(phone);
      const hint = await rpc(a, { phone });
      modal.querySelector(".error").textContent = "";
      $("#hint").textContent = cfg.demo
        ? "کد آزمایشی: " + hint
        : "کد تأیید ارسال شد";
      return;
    }
    case "logout":
      await rpc(a);
      tab = "";
      go("home");
      return;
    case "featured": {
      const c = find("classes", id);
      day =
        Array.from({ length: 7 }, (_, i) => i).find((i) =>
          state.classes.some(
            (x) =>
              x.name === c.name &&
              x.day === weekday(dateAt(i)) &&
              future(x, dateAt(i)),
          ),
        ) ?? 0;
      offset = coach = 0;
      go("classes");
      return;
    }
    case "personal":
      coach = id;
      offset = 0;
      day = coach
        ? (Array.from({ length: 7 }, (_, i) => i).find((i) =>
            state.classes.some(
              (c) =>
                c.private &&
                c.coach === coach &&
                c.day === weekday(dateAt(i)) &&
                future(c, dateAt(i)),
            ),
          ) ?? 0)
        : 0;
      go("classes");
      return;
    case "day":
      day = id;
      render();
      return;
    case "week":
      offset += id;
      render();
      return;
    case "book":
      return member(() => booking(id));
    case "choose":
      return member(() => choose(id));
    case "tab":
      tab = key;
      render();
      return;
    case "edit":
      if (tab === "classes" && !coaches().length)
        throw Error("ابتدا یک مربی اضافه کنید");
      edit(id);
      return;
    case "program": {
      const u = find("users", id);
      show(
        "برنامه " + esc(u.name),
        form(
          a,
          textarea("work", "تمرین", u.work) + textarea("food", "تغذیه", u.food),
          "ارسال برنامه",
          id,
        ),
      );
      return;
    }
    case "cancel":
    case "remove":
      show(
        "آیا مطمئن هستید؟",
        form(a, "", a === "cancel" ? "لغو رزرو" : "حذف", id),
      );
      return;
    case "verify":
      await rpc(a, { id });
      render();
      return;
  }
}
async function submit(f) {
  let a = f.dataset.form,
    id = Number(f.dataset.id);
  const p = Object.fromEntries(new FormData(f));
  for (const k in p) {
    if (k !== "password") p[k] = digits(p[k].trim());
    if (!p[k] && !["work", "food", "discount"].includes(k))
      throw Error("همه فیلدها را کامل کنید");
    if (
      [
        "price",
        "days",
        "percent",
        "coach",
        "day",
        "cap",
        "weight",
        "waist",
        "arm",
      ].includes(k)
    )
      p[k] = Number(p[k]);
  }
  if (p.phone) checkPhone(p.phone);
  if (p.national && !validNational(p.national))
    throw Error("کد ملی معتبر نیست");
  if (a === "save") {
    p.table = table();
    if (id) p.id = id;
    if (p.table === "users") p.role = tab;
    if (tab === "classes") {
      p.private = p.private === "1";
      if (p.private) p.cap = 1;
    }
  }
  if (a === "program" || a === "cancel" || a === "remove") p.id = id;
  if (a === "remove") p.table = table();
  if (a === "book") Object.assign(p, { slot: id, date: dateAt(offset + day) });
  if (a === "quote") {
    checkout.discount = p.discount;
    checkout.amount = await rpc(a, checkout);
    show(
      cfg.demo ? "درگاه آزمایشی" : "تأیید پرداخت",
      form(
        "pay",
        "<h3>مبلغ نهایی: " +
          money(checkout.amount) +
          "</h3>" +
          (cfg.demo
            ? "<p>این پرداخت شبیه‌سازی شده و پولی کسر نمی‌شود.</p>"
            : ""),
        cfg.demo ? "پرداخت آزمایشی" : "اتصال به درگاه",
      ) + btn("انصراف", "close", "", "outline"),
    );
    return;
  }
  if (a === "pay") Object.assign(p, checkout);
  await rpc(a === "sms" ? "login" : a, p);
  if (state.url) {
    location.assign(state.url);
    return;
  }
  if (["login", "register", "sms", "reset"].includes(a)) return signedIn();
  modal.close();
  if (a === "pay") {
    tab = "overview";
    go("panel");
  } else render();
  toast(
    a === "pay"
      ? "پرداخت موفق بود؛ عضویت فعال شد."
      : a === "book"
        ? "جلسه رزرو شد"
        : "انجام شد",
  );
}
let busy = false;
async function run(fn) {
  if (busy) return;
  busy = true;
  try {
    await fn();
  } catch (e) {
    error(e);
  } finally {
    busy = false;
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (b) run(() => act(b.dataset.act, b.dataset.id));
  if (e.target.closest("a")) {
    modal.close();
    $("nav")?.classList.remove("open");
    after = "";
  }
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  run(() => submit(e.target));
});
modal.oncancel = () => (after = "");
window.onhashchange = () => {
  modal.close();
  window.scrollTo(0, 0);
  if (state) render();
};
document.documentElement.style.setProperty("--lime", cfg.accent);
run(async () => {
  await rpc();
  render();
  const result = new URLSearchParams(location.search).get("result");
  if (result) {
    toast(
      result === "paid" && state.payments.some((x) => x.status === "paid")
        ? "پرداخت موفق بود"
        : "وضعیت پرداخت را در پنل بررسی کنید",
    );
    history.replaceState(null, "", location.pathname + location.hash);
  }
});
