import React, { useEffect, useMemo, useState } from "react";
import { useI18n } from "../lib/i18n";

const serviceTiles = [
  {
    ar: {
      title: "التمويل الإسلامي",
      text: "حلول تمويلية وفق الضوابط الشرعية للمؤسسات والأفراد والشركات.",
    },
    en: {
      title: "Islamic Financing",
      text: "Sharia-compliant financing solutions for institutions, individuals, and companies.",
    },
    accent: "from-emerald-600 to-teal-500",
    image: "/bank-assets/sector-commerce.jpg",
  },
  {
    ar: {
      title: "الأوقاف والتنمية",
      text: "خدمات تمويلية وتنموية مستدامة تدعم الأولويات المجتمعية والإنمائية.",
    },
    en: {
      title: "Endowments & Development",
      text: "Sustainable development and financing services supporting social priorities.",
    },
    accent: "from-amber-500 to-yellow-400",
    image: "/bank-assets/svc-waqf.jpg",
  },
  {
    ar: {
      title: "الحسابات والودائع",
      text: "حسابات آمنة مع خدمات إدارية متطورة للمدخرين والجهات والتمويل.",
    },
    en: {
      title: "Accounts & Deposits",
      text: "Secure accounts with advanced administrative services for savers and institutions.",
    },
    accent: "from-sky-600 to-cyan-500",
    image: "/bank-assets/svc-accounts.jpg",
  },
  {
    ar: {
      title: "الصكوك والخدمات المؤسسية",
      text: "إمكانية إيصال رسائل استثمارية ومؤسسية عبر بنية تنظيمية متقدمة.",
    },
    en: {
      title: "Sukuk & Corporate Services",
      text: "Institutional and investment communication through a sophisticated operating structure.",
    },
    accent: "from-violet-600 to-indigo-500",
    image: "/bank-assets/sector-industry.jpg",
  },
];

const clientSegments = {
  ar: [
    "الأفراد",
    "المؤسسات غير الربحية",
    "الشركات والمؤسسات التجارية",
    "الهيئات الحكومية والجهات الخيرية",
  ],
  en: [
    "Individuals",
    "Non-profit institutions",
    "Commercial enterprises",
    "Governmental and charitable entities",
  ],
};

const stats = {
  ar: [
    { label: "أكثر من", value: "18", suffix: "عامًا من الخبرة" },
    { label: "مشاريع مستدامة", value: "72", suffix: "مشروعًا" },
    { label: "مستفيدون", value: "1.4M", suffix: "مستفيد" },
    { label: "مؤشرات جودة", value: "98%", suffix: "التزام" },
  ],
  en: [
    { label: "Over", value: "18", suffix: "years of experience" },
    { label: "Sustainable projects", value: "72", suffix: "projects" },
    { label: "Beneficiaries", value: "1.4M", suffix: "people" },
    { label: "Quality score", value: "98%", suffix: "compliance" },
  ],
};

const processSteps = {
  ar: [
    {
      number: "01",
      title: "اختر الخدمة",
      text: "حدد نوع الخدمة التي تناسب احتياجك من القائمة المتخصصة.",
    },
    {
      number: "02",
      title: "أرسل بياناتك",
      text: "شارك بيانات التواصل ووصفًا مختصرًا للطلب بأمان ووضوح.",
    },
    {
      number: "03",
      title: "ندرس الطلب",
      text: "يقوم فريق مختص بمراجعة الطلب وفق السياسات والضوابط المعتمدة.",
    },
    {
      number: "04",
      title: "نبدأ التنفيذ",
      text: "نتواصل معك بالخطوة التالية ونرافقك حتى استلام الخدمة.",
    },
  ],
  en: [
    {
      number: "01",
      title: "Choose service",
      text: "Select the service that best matches your needs from the specialized list.",
    },
    {
      number: "02",
      title: "Send your details",
      text: "Share your contact information and a brief request description.",
    },
    {
      number: "03",
      title: "Review request",
      text: "A specialist team evaluates the request according to approved policies.",
    },
    {
      number: "04",
      title: "Start execution",
      text: "We contact you and guide you through the next stage.",
    },
  ],
};

const governancePillars = {
  ar: [
    {
      title: "حوكمة رشيدة",
      text: "قرارات مسؤولة وضوابط واضحة تحمي مصالح العملاء.",
    },
    { title: "التزام شرعي", text: "منتجات وخدمات مصممة وفق أطر شرعية معتمدة." },
    {
      title: "أثر مستدام",
      text: "نحوّل رأس المال إلى قيمة اجتماعية وتنموية قابلة للقياس.",
    },
  ],
  en: [
    {
      title: "Sound governance",
      text: "Responsible decisions and clear controls that protect customer interests.",
    },
    {
      title: "Sharia compliance",
      text: "Products and services designed according to approved Sharia frameworks.",
    },
    {
      title: "Sustainable impact",
      text: "Transforming capital into measurable social and developmental value.",
    },
  ],
};

const leadershipProfiles = {
  ar: [
    {
      image: "/abdulmajid.webp",
      role: "رئيس مجلس الإدارة",
      name: "السيد العلامة / عبدالمجيد عبدالرحمن الحوثي",
      alt: "صورة السيد العلامة عبدالمجيد عبدالرحمن الحوثي",
    },
    {
      image: "/mohammed-rafiq.webp",
      role: "نائب رئيس مجلس الإدارة",
      name: "أ.د/ محمد يحيى الرفيق",
      alt: "صورة الأستاذ الدكتور محمد يحيى الرفيق",
    },
    {
      image: "/najib.png",
      role: "المدير التنفيذي",
      name: "أ. نجيب احمد المغربي",
      alt: "صورة الأستاذ نجيب احمد المغربي",
    },
  ],
  en: [
    {
      image: "/abdulmajid.webp",
      role: "Chairman of the Board",
      name: "Sheikh Abdulmajid Abdulrahman Al-Houthi",
      alt: "Chairman portrait",
    },
    {
      image: "/mohammed-rafiq.webp",
      role: "Vice Chairman",
      name: "Dr. Mohammed Yahya Al-Rafiq",
      alt: "Vice chairman portrait",
    },
    {
      image: "/najib.png",
      role: "Executive Director",
      name: "Eng. Najib Ahmed Al-Maghribi",
      alt: "Executive director portrait",
    },
  ],
};

const arabicRequestOptions = [
  "طلب تمويل شخصي",
  "تمويل مؤسسي أو تجاري",
  "استشارة وقفية أو خيرية",
  "تقديم طلب مشروعي",
  "استفسار عن الصكوك",
  "استفسار عام",
];

const englishRequestOptions = [
  "Personal financing request",
  "Corporate or commercial financing",
  "Waqf or charity consultation",
  "Project proposal request",
  "Sukuk inquiry",
  "General inquiry",
];

export default function PublicLanding({
  onOpenLogin,
}: {
  onOpenLogin: () => void;
}) {
  const { lang, setLang } = useI18n();
  const isArabic = lang === "ar";

  const nav = {
    about: isArabic ? "من نحن" : "About",
    services: isArabic ? "الخدمات" : "Services",
    clients: isArabic ? "العملاء" : "Clients",
    request: isArabic ? "تقديم طلب" : "Request",
    staff: isArabic ? "دخول الموظفين" : "Staff login",
    branded: isArabic ? "البنك الوقفي" : "Waqf Bank",
    subBrand: isArabic ? "للتنمية المستدامة" : "For sustainable development",
  };

  const hero = {
    kicker: isArabic
      ? "خدمات مالية ومجتمعية مستدامة"
      : "Sustainable financial and social services",
    title: isArabic
      ? "بنك وقفي يربط الاستثمار بالتنمية الاجتماعية."
      : "A waqf bank connecting investment to social development.",
    text: isArabic
      ? "نقدم خدمات تمويلية وإدارية وفق الضوابط الشرعية للمؤسسات والأفراد والشركات، مع دعم مشاريع التنمية المستدامة والرفاه المجتمعي."
      : "We provide financial and administrative services in accordance with Sharia principles for institutions, individuals, and companies, while supporting sustainable development projects and social welfare.",
    requestBtn: isArabic ? "تقديم طلب خدمة" : "Request a service",
    staffBtn: isArabic ? "لوحة الموظفين" : "Staff dashboard",
    statLead: isArabic ? "قيمة محورية" : "Key value",
  };

  const requestOptions = isArabic
    ? arabicRequestOptions
    : englishRequestOptions;

  const [name, setName] = useState("");
  const [org, setOrg] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [selectedType, setSelectedType] = useState<string>(requestOptions[0]);

  useEffect(() => {
    setSelectedType(requestOptions[0]);
  }, [isArabic]);

  const requestSummary = useMemo(
    () =>
      `${selectedType} • ${name || (isArabic ? "مقدم الطلب" : "Applicant")} • ${org || (isArabic ? "غير محدد" : "Not specified")}`,
    [selectedType, name, org, isArabic],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = {
      requestType: selectedType,
      name,
      org,
      phone,
      message,
      submittedAt: new Date().toISOString(),
    };
    localStorage.setItem("waqf-public-request", JSON.stringify(body));
    const nextTitle = isArabic
      ? "تم استلام طلبك بنجاح"
      : "Your request has been received";
    const nextText = isArabic
      ? "سيتواصل فريق البنك معك قريبًا لتلقي الخدمة المطلوبة."
      : "Our team will contact you soon to process your request.";
    window.alert(`${nextTitle}\n${nextText}`);
    setName("");
    setOrg("");
    setPhone("");
    setMessage("");
  };

  return (
    <div
      dir={isArabic ? "rtl" : "ltr"}
      className="public-landing home-page-typography min-h-screen bg-white text-slate-800"
    >
      <header className="sticky top-0 z-50 border-b border-emerald-100 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 overflow-hidden rounded-xl bg-emerald-50">
              <img
                src="/logo.png"
                alt="Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <div className="text-lg font-bold text-emerald-950">
                {nav.branded}
              </div>
              <div className="text-xs text-emerald-700">{nav.subBrand}</div>
            </div>
          </div>

          <nav className="hidden items-center gap-8 font-medium text-slate-600 md:flex">
            <a href="#about" className="hover:text-emerald-700">
              {nav.about}
            </a>
            <a href="#services" className="hover:text-emerald-700">
              {nav.services}
            </a>
            <a href="#segments" className="hover:text-emerald-700">
              {nav.clients}
            </a>
            <a
              href="#request"
              className="rounded-full bg-emerald-900 px-6 py-2 text-white hover:bg-emerald-800 transition"
            >
              {nav.request}
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded-full border border-emerald-200 bg-white/80 px-2.5 py-1.5 text-[10px] font-black text-emerald-800 shadow-sm transition hover:bg-white"
              onClick={() => setLang(isArabic ? "en" : "ar")}
            >
              {isArabic ? "EN" : "AR"}
            </button>
            <button
              className="rounded-full bg-emerald-900 px-4 py-2 text-[10px] font-black text-white shadow-sm transition hover:bg-emerald-800"
              onClick={onOpenLogin}
            >
              {nav.staff}
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden bg-emerald-950 py-24 text-white">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-800 via-emerald-950 to-emerald-950" />
          <div className="relative mx-auto max-w-7xl px-6">
            <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
              <div className="text-center lg:text-right">
                <span className="mb-4 inline-block rounded-full border border-emerald-700 bg-emerald-900/50 px-4 py-1 text-sm font-medium text-emerald-200">
                  {hero.kicker}
                </span>
                <h1 className="mb-8 text-white">{hero.title}</h1>
                <p className="mx-auto mb-10 max-w-3xl text-emerald-100 lg:mx-0">
                  {hero.text}
                </p>
                <div className="flex justify-center gap-4 lg:justify-start">
                  <a
                    href="#request"
                    className="rounded-xl bg-amber-500 px-8 py-4 font-bold text-emerald-950 hover:bg-amber-400 transition"
                  >
                    {hero.requestBtn}
                  </a>
                  <button
                    onClick={onOpenLogin}
                    className="rounded-xl border border-emerald-700 px-8 py-4 text-white hover:bg-emerald-900 transition"
                  >
                    {hero.staffBtn}
                  </button>
                </div>
              </div>

              <div className="flex justify-center lg:justify-end">
                <div className="w-full max-w-sm rounded-[32px] border border-emerald-700/50 bg-white/8 p-4 shadow-[0_24px_60px_rgba(4,20,15,0.38)] backdrop-blur-md">
                  <div className="rounded-[26px] bg-[linear-gradient(135deg,rgba(255,255,255,0.08),rgba(16,94,70,0.38))] p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <div className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-200">
                          {isArabic ? "نظرة سريعة" : "Quick view"}
                        </div>
                        <div className="mt-2 text-xl font-black text-white">
                          {isArabic ? "محفظة الأثر" : "Impact portfolio"}
                        </div>
                      </div>
                      <div className="rounded-full bg-emerald-400/20 px-2.5 py-1 text-[10px] font-black text-emerald-100 ring-1 ring-emerald-300/40">
                        LIVE
                      </div>
                    </div>

                    <div className="space-y-3">
                      {[
                        {
                          label: isArabic ? "الاستثمارات" : "Investments",
                          value: "SAR 1.8B",
                        },
                        {
                          label: isArabic
                            ? "المشاريع النشطة"
                            : "Active projects",
                          value: "72",
                        },
                        {
                          label: isArabic ? "الأثر المجتمعي" : "Social impact",
                          value: "1.4M",
                        },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="rounded-2xl border border-white/10 bg-white/5 px-3 py-3"
                        >
                          <div className="flex items-center justify-between gap-4 text-sm">
                            <span className="text-emerald-50/80">
                              {item.label}
                            </span>
                            <span className="font-black text-white">
                              {item.value}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-50">
                      <span className="font-black">
                        {isArabic ? "التزام شرعي" : "Sharia based"}
                      </span>
                      <span className="mx-2 text-amber-200/70">•</span>
                      <span>
                        {isArabic ? "حوكمة مسؤولة" : "Responsible governance"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-emerald-100 bg-white/80">
          <div className="mx-auto max-w-7xl px-6 py-6">
            <div className="grid gap-4 md:grid-cols-4">
              {stats[lang].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 text-center shadow-sm"
                >
                  <div className="text-3xl font-black text-emerald-950">
                    {item.value}
                  </div>
                  <div className="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                    {item.label}
                  </div>
                  <div className="mt-2 text-xs text-slate-600">
                    {item.suffix}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          id="about"
          className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
        >
          <div className="public-section-card rounded-[30px] p-6 md:p-8">
            <div className="mb-7 text-center">
              <div className="text-xs font-black tracking-[0.2em] text-emerald-600">
                {isArabic ? "من نحن" : "About us"}
              </div>
              <h2 className="mt-3 text-3xl font-black text-emerald-950 md:text-[2.1rem]">
                {isArabic
                  ? "نموذج بنكي ووقفي يضع التنمية في قلب الخدمة"
                  : "A banking and waqf model that places development at the center of service"}
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              <div className="rounded-[24px] border border-emerald-100 bg-emerald-50 p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md">
                <div className="mb-3 text-xl font-black text-emerald-900">
                  {isArabic ? "الرسالة" : "Mission"}
                </div>
                <p className="text-sm leading-7 text-slate-600">
                  {isArabic
                    ? "بناء منظومة تمويلية مستدامة تضع الشراكة مع المجتمع والقطاع الخاص في خدمة التنمية والرفاه."
                    : "Build a sustainable financing system that places partnerships with society and the private sector at the service of development and welfare."}
                </p>
              </div>

              <div className="rounded-[24px] border border-amber-100 bg-amber-50 p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md">
                <div className="mb-3 text-xl font-black text-amber-800">
                  {isArabic ? "الرؤية" : "Vision"}
                </div>
                <p className="text-sm leading-7 text-slate-600">
                  {isArabic
                    ? "أن نكون مؤسسة مرجعية في التمويل الوقفي والتنمية المستدامة، بما يحقق أثرًا طويل المدى."
                    : "To be a reference institution in waqf financing and sustainable development, delivering long-term impact."}
                </p>
              </div>

              <div className="rounded-[24px] border border-sky-100 bg-sky-50 p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md">
                <div className="mb-3 text-xl font-black text-sky-800">
                  {isArabic ? "القيم" : "Values"}
                </div>
                <p className="text-sm leading-7 text-slate-600">
                  {isArabic
                    ? "الشرعية، الشفافية، العدالة، المسؤولية الاجتماعية، والحوكمة الرشيدة."
                    : "Sharia compliance, transparency, justice, social responsibility, and sound governance."}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="services" className="py-24 px-6 bg-slate-50">
          <div className="mx-auto max-w-7xl">
            <h2 className="mb-16 text-center">
              {isArabic ? "خدماتنا" : "Our Services"}
            </h2>
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
              {serviceTiles.map((item, i) => {
                const copy = item[lang];
                return (
                  <div
                    key={i}
                    className="group overflow-hidden rounded-[28px] bg-white shadow-[0_18px_40px_rgba(15,23,42,0.06)] ring-1 ring-slate-100 transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_28px_60px_rgba(15,23,42,0.12)]"
                  >
                    <div className="relative h-44 overflow-hidden">
                      <img
                        src={item.image}
                        alt={copy.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-900/10 to-transparent" />
                      <div
                        className={`absolute left-4 top-4 h-12 w-12 rounded-2xl bg-gradient-to-br ${item.accent} p-2 shadow-lg`}
                      >
                        <div className="h-full w-full rounded-xl border border-white/40 bg-white/15" />
                      </div>
                    </div>
                    <div className="p-6">
                      <h3 className="mb-3 text-xl font-bold text-slate-900">
                        {copy.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-slate-600">
                        {copy.text}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-[30px] border border-emerald-100 bg-[linear-gradient(135deg,#f8faf8,#eef9f4,#fefaf0)] shadow-[0_24px_60px_rgba(8,43,32,0.08)]">
            <div className="grid gap-0 lg:grid-cols-[1.2fr_0.8fr]">
              <div className="p-6 md:p-8">
                <div className="mb-4 text-xs font-black tracking-[0.2em] text-emerald-700">
                  {isArabic ? "رؤية الأداء" : "Performance snapshot"}
                </div>
                <h2 className="mb-6 text-3xl font-black text-emerald-950 md:text-[2.1rem]">
                  {isArabic
                    ? "تأثير مستدام في كل مرحلة من مراحل النمو"
                    : "Sustainable impact at every stage of growth"}
                </h2>
                <div className="grid gap-4 md:grid-cols-3">
                  {[
                    {
                      value: "SAR 1.8B",
                      label: isArabic ? "رأس المال الموزع" : "Capital deployed",
                    },
                    {
                      value: "96%",
                      label: isArabic ? "معدل التنفيذ" : "Execution rate",
                    },
                    {
                      value: "18 days",
                      label: isArabic ? "متوسط التسليم" : "Avg. turnaround",
                    },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-[22px] border border-emerald-200 bg-white/80 p-4 shadow-sm"
                    >
                      <div className="text-2xl font-black text-emerald-950">
                        {stat.value}
                      </div>
                      <div className="mt-2 text-xs font-bold uppercase tracking-[0.12em] text-slate-600">
                        {stat.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-emerald-100 bg-slate-950 p-6 text-white lg:border-l lg:border-t-0 md:p-8">
                <div className="mb-5 text-xs font-black uppercase tracking-[0.2em] text-amber-300">
                  {isArabic ? "مؤشرات حيوية" : "Live indicators"}
                </div>

                {[
                  {
                    title: isArabic
                      ? "تمويلات مشروعة"
                      : "Sharia-backed financing",
                    value: "82%",
                  },
                  {
                    title: isArabic ? "نماذج تنموية" : "Development models",
                    value: "64",
                  },
                  {
                    title: isArabic ? "مستثمرون موثوقون" : "Trusted investors",
                    value: "1.4K",
                  },
                ].map((item) => (
                  <div key={item.title} className="mb-5 last:mb-0">
                    <div className="mb-2 flex items-center justify-between text-sm font-bold text-emerald-50/90">
                      <span>{item.title}</span>
                      <span>{item.value}</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-300 to-amber-500"
                        style={{
                          width: item.value.includes("%")
                            ? item.value
                            : `${Math.min(Number(item.value) / 20, 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="py-24 px-6 bg-slate-950 text-white">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-16 lg:grid-cols-2 lg:items-center">
              <div>
                <span className="text-amber-500 font-bold tracking-widest uppercase text-sm">
                  {isArabic ? "لماذا البنك الوقفي؟" : "Why Waqf Bank?"}
                </span>
                <h2 className="mt-4 mb-8 text-white">
                  {isArabic
                    ? "ثقة مالية، وأثر يتجاوز الأرقام"
                    : "Financial trust with impact beyond the numbers"}
                </h2>
                <p className="text-lg text-slate-400 mb-12 leading-relaxed">
                  {isArabic
                    ? "نبني شراكات طويلة الأمد تجمع بين الانضباط المالي والرسالة المجتمعية، لتصبح كل خدمة خطوة نحو تنمية أكثر استدامة."
                    : "We build long-term partnerships that combine financial discipline with social mission, turning every service into a step toward more sustainable development."}
                </p>
                <div className="space-y-8">
                  {governancePillars[lang].map((pillar, i) => (
                    <div key={i} className="flex gap-6">
                      <div className="flex-none flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-900 text-amber-500 font-bold text-lg border border-emerald-800">
                        0{i + 1}
                      </div>
                      <div>
                        <h4 className="font-bold text-white mb-2">
                          {pillar.title}
                        </h4>
                        <p className="text-slate-400 text-sm leading-relaxed">
                          {pillar.text}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-4 pt-12">
                  <div className="h-64 rounded-3xl bg-emerald-900 shadow-2xl border border-emerald-800" />
                  <div className="h-40 rounded-3xl bg-emerald-800 shadow-2xl border border-emerald-700" />
                </div>
                <div className="space-y-4">
                  <div className="h-40 rounded-3xl bg-emerald-700 shadow-2xl border border-emerald-600" />
                  <div className="h-64 rounded-3xl bg-slate-800 shadow-2xl border border-slate-700" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="leadership"
          className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
        >
          <div className="leadership-shell rounded-[30px] p-6 shadow-[0_24px_60px_rgba(8,43,32,0.18)] md:p-8">
            <div className="mb-7 flex flex-col gap-3 text-center md:flex-row md:items-end md:justify-between md:text-right">
              <div>
                <div className="text-xs font-black tracking-[0.2em] text-amber-200">
                  {isArabic ? "القيادة والحوكمة" : "Leadership & governance"}
                </div>
                <h2 className="mt-3 text-3xl font-black text-white md:text-[2.1rem]">
                  {isArabic
                    ? "قيادة تجمع الخبرة بالمسؤولية"
                    : "Leadership that combines expertise with responsibility"}
                </h2>
              </div>
              <p className="max-w-md text-sm leading-7 text-emerald-100/75">
                {isArabic
                  ? "نخبة مؤسسية تشرف على التوجه الاستراتيجي والالتزام الشرعي واستدامة الأثر التنموي."
                  : "An institutional elite overseeing strategic direction, Sharia compliance, and sustainable developmental impact."}
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {leadershipProfiles[lang].map((leader) => (
                <article
                  key={leader.name}
                  className="leadership-card rounded-[26px] p-5 text-center"
                >
                  <div className="portrait-shell mx-auto flex h-36 w-36 items-center justify-center overflow-hidden rounded-full">
                    <img
                      src={leader.image}
                      alt={leader.alt}
                      className="h-full w-full rounded-full object-cover object-center"
                    />
                  </div>
                  <div className="mt-5 text-[10px] font-bold tracking-[0.1em] text-amber-100/80">
                    {leader.role}
                  </div>
                  <h3 className="leadership-name mt-2 text-base font-extrabold leading-7 text-white">
                    {leader.name}
                  </h3>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          id="segments"
          className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
        >
          <div className="rounded-[30px] border border-amber-200 bg-[linear-gradient(180deg,rgba(255,255,255,0.96),rgba(255,250,235,0.94))] p-6 shadow-[0_22px_56px_rgba(15,23,42,0.04)] md:p-8">
            <div className="text-center">
              <div className="text-xs font-black tracking-[0.2em] text-amber-600">
                {isArabic ? "العملاء" : "Clients"}
              </div>
              <h2 className="mt-3 text-3xl font-black text-emerald-950 md:text-[2.1rem]">
                {isArabic
                  ? "موجهة لمن يحتاج خدمات بنكية ووقفية متكاملة"
                  : "Designed for those who need integrated banking and waqf services"}
              </h2>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {clientSegments[lang].map((segment) => (
                <div
                  key={segment}
                  className="rounded-[22px] border border-amber-100 bg-white p-5 text-center font-bold text-slate-700 shadow-sm transition hover:-translate-y-1 hover:border-emerald-200 hover:text-emerald-800"
                >
                  {segment}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="public-section-card rounded-[30px] p-6 md:p-8">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <div className="text-xs font-black tracking-[0.2em] text-emerald-600">
                  {isArabic ? "رحلة العميل" : "Customer journey"}
                </div>
                <h2 className="mt-3 text-3xl font-black text-emerald-950 md:text-[2.1rem]">
                  {isArabic
                    ? "خدمة واضحة من أول تواصل"
                    : "Clear service from the first contact"}
                </h2>
              </div>
              <p className="max-w-md text-sm leading-7 text-slate-500">
                {isArabic
                  ? "صممنا التجربة لتكون بسيطة، مهنية، ومناسبة للأفراد والجهات بمختلف أحجامها."
                  : "We designed the experience to be simple, professional, and suitable for individuals and institutions of all sizes."}
              </p>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-4">
              {processSteps[lang].map((step, index) => (
                <div
                  key={step.number}
                  className="relative rounded-[22px] border border-emerald-100 bg-emerald-50/60 p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-black text-emerald-800">
                      {step.number}
                    </span>
                    {index < processSteps[lang].length - 1 && (
                      <span className="hidden text-xl text-amber-500 md:block">
                        {isArabic ? "←" : "→"}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-5 font-black text-emerald-950">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-xs leading-6 text-slate-600">
                    {step.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="rounded-[30px] bg-[linear-gradient(135deg,#0f3d2e,#0d2f25,#153f35)] p-6 text-white shadow-[0_22px_60px_rgba(12,45,35,0.22)] md:p-8">
            <div className="grid gap-5 md:grid-cols-3">
              {[
                {
                  title: isArabic ? "حوكمة شرعية" : "Sharia governance",
                  text: isArabic
                    ? "مراجعات دورية وضوابط متقدمة للمنتجات والخدمات."
                    : "Continuous reviews and advanced controls across products and services.",
                },
                {
                  title: isArabic ? "تنفيذ مشروعي" : "Project execution",
                  text: isArabic
                    ? "إدارة مشاريع تنموية مع متابعة واضحة للأثر والمخرجات."
                    : "Development project management with clear tracking of impact and outcomes.",
                },
                {
                  title: isArabic ? "خدمة أولًا" : "Client-first service",
                  text: isArabic
                    ? "تواصل سريع، فهماً عميقاً، وقرارات مهنية موجهة للعميل."
                    : "Fast communication, deep understanding, and professional decisions centered on the client.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-[22px] border border-emerald-500/30 bg-white/5 p-5 backdrop-blur-sm"
                >
                  <div className="mb-3 text-xs font-black uppercase tracking-[0.2em] text-amber-300">
                    {isArabic ? "الثقة" : "Trust"}
                  </div>
                  <h3 className="mb-2 text-lg font-black text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-7 text-emerald-50/80">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="request" className="py-24 px-6">
          <div className="mx-auto max-w-4xl grid gap-12 items-center lg:grid-cols-2">
            <div>
              <h2 className="mb-6">
                {isArabic ? "تقديم طلب الخدمة" : "Request Service"}
              </h2>
              <p className="text-slate-600 leading-relaxed">
                {isArabic
                  ? "نحن هنا لخدمتك. يرجى ملء النموذج أدناه وسيقوم فريقنا المختص بمراجعة طلبك والتواصل معك في أقرب وقت ممكن."
                  : "We are here to serve you. Please fill out the form below and our specialized team will review your request and contact you as soon as possible."}
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="bg-slate-50 p-8 rounded-3xl border border-slate-100 shadow-sm"
            >
              <div className="space-y-5">
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="w-full p-4 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-emerald-500 outline-none transition"
                >
                  {requestOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>

                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isArabic ? "الاسم الكامل" : "Full Name"}
                  className="w-full p-4 rounded-xl border border-slate-200 bg-white"
                />

                <input
                  value={org}
                  onChange={(e) => setOrg(e.target.value)}
                  type="text"
                  placeholder={
                    isArabic ? "اسم الجهة / المؤسسة" : "Organization / company"
                  }
                  className="w-full p-4 rounded-xl border border-slate-200 bg-white"
                />

                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={isArabic ? "رقم الهاتف" : "Phone Number"}
                  className="w-full p-4 rounded-xl border border-slate-200 bg-white"
                />

                <textarea
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={isArabic ? "تفاصيل الطلب" : "Request Details"}
                  className="w-full h-32 p-4 rounded-xl border border-slate-200 bg-white"
                />

                <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm hover:border-emerald-200 hover:text-emerald-800"
                    onClick={() => {
                      setName("");
                      setOrg("");
                      setPhone("");
                      setMessage("");
                    }}
                  >
                    {isArabic ? "مسح" : "Clear"}
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-emerald-900 px-5 py-2.5 text-sm font-black text-white shadow-[0_18px_28px_rgba(15,94,72,0.22)] transition hover:bg-emerald-800"
                  >
                    {isArabic ? "إرسال الطلب" : "Submit request"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </section>
      </main>

      <footer className="border-t border-emerald-100 bg-slate-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 md:grid-cols-[1.3fr_0.8fr_0.9fr]">
          <div>
            <div className="mb-4 flex items-center gap-3">
              <div className="h-12 w-12 overflow-hidden rounded-xl bg-emerald-900/60 p-2">
                <img
                  src="/logo.png"
                  alt="Logo"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <div className="text-lg font-black text-white">
                  {isArabic ? "البنك الوقفي" : "Waqf Bank"}
                </div>
                <div className="text-xs text-emerald-200">
                  {isArabic
                    ? "للتنمية المستدامة"
                    : "for sustainable development"}
                </div>
              </div>
            </div>
            <p className="max-w-md text-sm leading-7 text-slate-300">
              {isArabic
                ? "نربط رأس المال بالمسؤولية الاجتماعية، وبناء منظومة تمويلية مستدامة تخدم الأفراد والمنظمات والقطاع التنموي."
                : "We connect capital with social responsibility to build a sustainable financing system that serves individuals, organizations, and the development sector."}
            </p>
          </div>

          <div>
            <div className="mb-4 text-sm font-black uppercase tracking-[0.2em] text-emerald-300">
              {isArabic ? "روابط سريعة" : "Quick links"}
            </div>
            <ul className="space-y-3 text-sm text-slate-300">
              <li>
                <a href="#about" className="hover:text-white">
                  {isArabic ? "من نحن" : "About"}
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-white">
                  {isArabic ? "الخدمات" : "Services"}
                </a>
              </li>
              <li>
                <a href="#segments" className="hover:text-white">
                  {isArabic ? "العملاء" : "Clients"}
                </a>
              </li>
              <li>
                <a href="#request" className="hover:text-white">
                  {isArabic ? "تقديم طلب" : "Request"}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <div className="mb-4 text-sm font-black uppercase tracking-[0.2em] text-emerald-300">
              {isArabic ? "تواصل معنا" : "Contact us"}
            </div>
            <ul className="space-y-3 text-sm text-slate-300">
              <li>
                {isArabic
                  ? "الرياض - المملكة العربية السعودية"
                  : "Riyadh - Saudi Arabia"}
              </li>
              <li>help@waqfbank.example</li>
              <li>+966 11 000 0000</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-emerald-900/80 bg-slate-950 px-6 py-4 text-center text-xs text-slate-400">
          © 2026{" "}
          {isArabic
            ? "البنك الوقفي للتنمية المستدامة"
            : "Waqf Bank for Sustainable Development"}
        </div>
      </footer>
    </div>
  );
}
