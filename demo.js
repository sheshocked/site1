const dayMs = 86400000;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
function today() {
  return iso(Date.now() + 12600000);
}
function dateAt(offset, base = today()) {
  return iso(Date.parse(base) + offset * dayMs);
}
function weekday(d) {
  return (new Date(d).getUTCDay() + 1) % 7;
}
function seed() {
  return {
    users: [
      {
        id: 1,
        name: "آرمان نوری",
        phone: "09120000001",
        role: "member",
        until: dateAt(21),
        coach: 2,
        work: "سه روز در هفته، بعد از گرم کردن: اسکوات، پرس سینه و زیربغل قایقی، هر حرکت ۳ ست ۱۰ تکراری.",
        food: "صبحانه نان سبوس‌دار و تخم‌مرغ، ناهار برنج و مرغ با سبزیجات و عصرانه ماست و میوه.",
      },
      {
        id: 2,
        name: "کیان راد",
        phone: "09120000002",
        role: "coach",
        bio: "بدنسازی و تمرین قدرتی",
        image: "trainer",
      },
      { id: 3, name: "مدیریت آهن", phone: "09120000003", role: "admin" },
      {
        id: 4,
        name: "سارا مهر",
        phone: "09120000004",
        role: "coach",
        bio: "پیلاتس و تمرینات عملکردی",
        image: "power",
      },
      {
        id: 5,
        name: "علی زمانی",
        phone: "09120000005",
        role: "coach",
        bio: "کراس‌فیت و آمادگی جسمانی",
        image: "lift",
      },
    ],
    plans: [
      { id: 1, name: "ماهانه", days: 30, price: 1500000 },
      { id: 2, name: "سه‌ماهه", days: 90, price: 3900000 },
      { id: 3, name: "سالانه", days: 365, price: 13500000 },
    ],
    classes: ["کراس‌فیت", "پیلاتس", "بدنسازی", "تمرین خصوصی"].flatMap(
      (name, i) =>
        [0, 1, 2, 3, 4, 5, 6].map((day) => ({
          id: i * 7 + day + 1,
          name,
          day,
          coach: [5, 4, 2, [2, 4, 5][day % 3]][i],
          time: ["09:00", "11:30", "18:00", "15:00"][i],
          cap: [10, 12, 16, 1][i],
          image: ["cross", "yoga", "power", "bar"][i],
          private: i === 3,
        })),
    ),
    codes: [{ id: 1, name: "AHAN20", percent: 20 }],
    bookings: [],
    payments: [
      {
        id: 1,
        user: 1,
        name: "ماهانه",
        amount: 1500000,
        date: dateAt(-4),
        status: "paid",
      },
    ],
    measures: [81, 80, 80.5, 79, 78].map((weight, i) => ({
      user: 1,
      date: dateAt((i - 4) * 7),
      weight,
      waist: 92 - i,
      arm: 33 + i / 2,
    })),
  };
}
const storageKey = "ahan-v1";
async function demoPassword(password, salt) {
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    bytes.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: bytes.encode(salt),
      iterations: 210000,
      hash: "SHA-256",
    },
    key,
    256,
  );
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}
async function demo(action, p) {
  const s = JSON.parse(localStorage.getItem(storageKey) || "null") || seed();
  const u = s.users.find((x) => x.id === s.me);
  const account = s.users.find((x) => x.phone === p.phone);
  const id = Date.now();
  let hint, url;
  function verify() {
    if (
      !s.otp ||
      s.otp.phone !== p.phone ||
      p.code !== s.otp.code ||
      id > s.otp.expire
    )
      throw Error("کد تأیید معتبر نیست");
    delete s.otp;
  }
  switch (action) {
    case "demo":
      if (!s.users.some((x) => x.role === p.role))
        throw Error("ابتدا یک حساب از این نوع اضافه کنید");
      s.me = s.users.find((x) => x.role === p.role).id;
      break;
    case "logout":
      delete s.me;
      break;
    case "otp":
      hint = String(Math.floor(100000 + Math.random() * 900000));
      s.otp = { phone: p.phone, code: hint, expire: id + 120000 };
      break;
    case "register":
      verify();
      if (account || s.users.some((x) => x.national === p.national))
        throw Error("این شماره یا کد ملی قبلاً ثبت شده است");
      s.users.push({
        ...p,
        password: await demoPassword(p.password, String(id)),
        id,
        role: "member",
        code: undefined,
      });
      s.me = id;
      break;
    case "login":
    case "reset":
      if (p.code) verify();
      if (
        !account ||
        (!p.code &&
          (!account.password ||
            (await demoPassword(p.password, String(account.id))) !==
              account.password))
      )
        throw Error("اطلاعات ورود درست نیست");
      if (action === "reset")
        account.password = await demoPassword(p.password, String(account.id));
      s.me = account.id;
      break;
    case "quote":
    case "pay": {
      const plan = s.plans.find((x) => x.id === p.plan),
        code = s.codes.find((x) => x.name === p.discount);
      if (p.discount && !code) throw Error("کد تخفیف معتبر نیست");
      const amount = Math.round(
        (plan.price * (100 - (code?.percent || 0))) / 100,
      );
      if (action === "quote") hint = amount;
      else {
        if (p.amount !== amount)
          throw Error("تعرفه تغییر کرده؛ دوباره انتخاب کنید");
        s.payments.push({
          id,
          user: u.id,
          date: today(),
          amount,
          name: plan.name,
          status: "paid",
        });
        u.until = dateAt(plan.days, u.until > today() ? u.until : today());
      }
      break;
    }
    case "book": {
      const c = s.classes.find((x) => x.id === p.slot);
      const list = s.bookings.filter((x) => x.date === p.date);
      if (
        !c ||
        c.day !== weekday(p.date) ||
        !(u.until > p.date) ||
        !future(c, p.date) ||
        list.filter((x) => x.slot === c.id).length >= c.cap ||
        list.some((x) => x.user === u.id && x.time === c.time)
      )
        throw Error("عضویت یا ظرفیت جلسه را بررسی کنید");
      s.bookings.push({
        ...p,
        id,
        user: u.id,
        name: c.name,
        coach: c.coach,
        time: c.time,
      });
      if (c.private || !u.coach) u.coach = c.coach;
      break;
    }
    case "cancel":
      s.bookings = s.bookings.filter((x) => x.id !== p.id || x.user !== u.id);
      break;
    case "measure":
      s.measures.push({ ...p, date: today(), user: u.id });
      break;
    case "program":
      Object.assign(
        s.users.find((x) => x.id === p.id),
        { work: p.work, food: p.food },
      );
      break;
    case "save":
    case "remove": {
      const { table, ...row } = p;
      const current = s[table].find((x) => x.id === row.id);
      if (
        action === "save" &&
        table === "codes" &&
        s.codes.some((x) => x !== current && x.name === row.name)
      )
        throw Error("این کد قبلاً ثبت شده است");
      if (
        action === "save" &&
        table === "classes" &&
        s.classes.some(
          (x) =>
            x !== current &&
            x.time === row.time &&
            x.coach === row.coach &&
            x.day === row.day,
        )
      )
        throw Error("مربی در این ساعت جلسه دارد");
      if (table === "users" && account && account !== current)
        throw Error("شماره تکراری است");
      if (
        table === "classes" &&
        s.bookings.some((b) => b.slot === row.id && future(b, b.date))
      )
        throw Error("این کلاس رزرو دارد");
      if (action === "remove") {
        if (
          table === "users" &&
          (row.id === s.me ||
            s.classes.some((c) => c.coach === row.id) ||
            s.users.some((x) => x.coach === row.id) ||
            s.bookings.some((b) => b.user === row.id || b.coach === row.id) ||
            s.payments.some((x) => x.user === row.id))
        )
          throw Error("این حساب در حال استفاده است");
        s[table] = s[table].filter((x) => x !== current);
      } else if (current) {
        if (table === "users" && current.phone !== row.phone)
          delete current.password;
        Object.assign(current, row);
      } else s[table].push({ ...row, id });
      break;
    }
  }
  localStorage.setItem(storageKey, JSON.stringify(s));
  return { ...s, hint, url };
}
