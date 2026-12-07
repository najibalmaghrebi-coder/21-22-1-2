import { Suspense, lazy, useEffect, useState } from "react";
import { permsFor } from "./lib/finance";
import { I18nProvider, useI18n } from "./lib/i18n";
import { auth, supabase } from "./lib/supabase";
import type { Profile, Role } from "./lib/types";
import { Badge, btn, btnGhost, roleTone } from "./lib/ui";
import PublicLanding from "./pages/PublicLanding";

// code-splitting: each module loads on demand
const Dashboard = lazy(() => import("./pages/Dashboard"));
const ChatPage = lazy(() => import("./pages/Chat"));
const Endowments = lazy(() => import("./pages/Endowments"));
const Accounts = lazy(() => import("./pages/Accounts"));
const Financings = lazy(() => import("./pages/Financings"));
const Projects = lazy(() => import("./pages/Projects"));
const Shariah = lazy(() => import("./pages/Shariah"));
const Ledger = lazy(() => import("./pages/Ledger"));
const Admin = lazy(() => import("./pages/Admin"));
const SukukPage = lazy(() => import("./pages/Sukuk"));

type PageKey =
  | "dashboard"
  | "chat"
  | "endowments"
  | "accounts"
  | "financings"
  | "projects"
  | "sukuk"
  | "shariah"
  | "ledger"
  | "admin";

const NAV: PageKey[] = [
  "dashboard",
  "chat",
  "endowments",
  "sukuk",
  "accounts",
  "financings",
  "projects",
  "shariah",
  "ledger",
  "admin",
];

function Gate() {
  const { t, lang, setLang } = useI18n();
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 p-6">
      <div className="w-full max-w-md rounded-2xl bg-white/95 p-8 text-center shadow-2xl">
        <div className="mx-auto mb-4 inline-flex rounded-3xl bg-gradient-to-br from-white to-emerald-50 p-4 shadow-xl ring-1 ring-emerald-200/80">
          <img
            src="/logo.png"
            alt="شعار البنك الوقفي للتنمية المستدامة"
            className="h-24 w-24 object-contain"
          />
        </div>
        <h1 className="text-xl font-extrabold text-emerald-900">
          {t("appName")}
        </h1>
        <p className="mt-1 text-xs text-slate-500">{t("appTag")}</p>
        <p className="mt-6 rounded-xl bg-emerald-50 p-3 text-xs leading-6 text-emerald-900">
          {t("loginHint")}
        </p>
        <button
          className={`${btn} mt-4 w-full py-3 text-base`}
          onClick={() => auth.openSignInModal()}
        >
          {t("signIn")}
        </button>
        <button
          className="mt-4 text-xs font-bold text-emerald-700 underline"
          onClick={() => setLang(lang === "ar" ? "en" : "ar")}
        >
          {lang === "ar" ? "English" : "العربية"}
        </button>
      </div>
    </div>
  );
}

function Shell({
  profile,
  onSignOut,
}: {
  profile: Profile;
  onSignOut: () => void;
}) {
  const { t, lang, setLang } = useI18n();
  const [page, setPage] = useState<PageKey>("dashboard");
  const perms = permsFor(profile.role);
  const labels: Record<PageKey, string> = {
    dashboard: t("dashboard"),
    chat: t("chat"),
    endowments: t("endowments"),
    sukuk: t("sukukPg"),
    accounts: t("accounts"),
    financings: t("financings"),
    projects: t("projects"),
    shariah: t("shariahPg"),
    ledger: t("ledger"),
    admin: t("adminPg"),
  };

  const pageInsights: Record<PageKey, { title: string; detail: string }> = {
    dashboard: {
      title: "Portfolio pulse",
      detail: "Core financial and operational performance overview",
    },
    chat: {
      title: "AI assistant",
      detail: "Banking guidance and instant decision support",
    },
    endowments: {
      title: "Waqf capital",
      detail: "Endowment allocation, ratios, and governance tracking",
    },
    sukuk: {
      title: "Sukuk market",
      detail: "Liquidity, instruments, and fund activity",
    },
    accounts: {
      title: "Account base",
      detail: "Customer balances and operational coverage",
    },
    financings: {
      title: "Financing portfolio",
      detail: "Sharia review, approvals, and active exposure",
    },
    projects: {
      title: "Development pipeline",
      detail: "Project execution and social impact monitoring",
    },
    shariah: {
      title: "Sharia governance",
      detail: "Reviews, decisions, and compliance assurance",
    },
    ledger: {
      title: "Ledger integrity",
      detail: "Double-entry controls and audit safety",
    },
    admin: {
      title: "System control",
      detail: "Users, roles, and governance operations",
    },
  };

  const topChips = [
    { label: "Role", value: t(profile.role) },
    { label: "Status", value: "Operational" },
    { label: "Coverage", value: "4.8/5" },
  ];

  const quickActions = [
    { label: "Portfolio", page: "dashboard" as PageKey },
    { label: "AI assistant", page: "chat" as PageKey },
    { label: "Projects", page: "projects" as PageKey },
    { label: "Risk review", page: "shariah" as PageKey },
  ];

  // auto sign-out after 30 minutes of inactivity
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(onSignOut, 30 * 60 * 1000);
    };
    ["mousemove", "keydown", "click", "scroll"].forEach((ev) =>
      window.addEventListener(ev, reset, { passive: true }),
    );
    reset();
    return () => {
      clearTimeout(timer);
      ["mousemove", "keydown", "click", "scroll"].forEach((ev) =>
        window.removeEventListener(ev, reset),
      );
    };
  }, [onSignOut]);

  return (
    <div className="app-shell flex min-h-screen bg-slate-100">
      <aside className="sidebar sticky top-0 flex h-screen w-60 shrink-0 flex-col text-emerald-50">
        <div className="border-b border-emerald-900 p-5">
          <div className="mb-3 inline-flex rounded-2xl bg-white/8 p-2.5 shadow-lg ring-1 ring-amber-400/30">
            <img
              src="/logo.png"
              alt="Waqf Bank logo"
              className="h-14 w-14 object-contain"
            />
          </div>
          <div className="text-sm font-extrabold leading-6">{t("appName")}</div>
          <div className="mt-0.5 text-[10px] text-emerald-300">
            {t("appTag")}
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV.map((k) => (
            <button
              key={k}
              onClick={() => setPage(k)}
              className={`nav-button block w-full px-3 py-2.5 text-start text-sm font-bold transition ${
                page === k ? "active" : ""
              }`}
            >
              {labels[k]}
            </button>
          ))}
        </nav>
        <div className="border-t border-emerald-900 p-4">
          <div className="mb-2 text-sm font-bold">
            {profile.full_name || profile.full_name_en}
          </div>
          <Badge tone={roleTone(profile.role)}>{t(profile.role)}</Badge>
          <button
            className={`${btnGhost} mt-3 block w-full`}
            onClick={onSignOut}
          >
            {t("logout")}
          </button>
        </div>
      </aside>

      <main className="main-panel min-w-0 flex-1">
        <header className="page-header sticky top-0 z-40 flex items-center justify-between px-4 py-3 sm:px-6">
          <div>
            <div className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-700">
              Institutional Console
            </div>
            <h1 className="text-sm font-extrabold text-emerald-900">
              {labels[page]}
            </h1>
          </div>
          <button
            className={btnGhost}
            onClick={() => setLang(lang === "ar" ? "en" : "ar")}
          >
            {lang === "ar" ? "EN" : "ع"}
          </button>
        </header>
        <div className="relative z-10 p-4 sm:p-6">
          <div className="mb-5 overflow-hidden rounded-[26px] border border-emerald-200/80 bg-[linear-gradient(135deg,rgba(255,255,255,0.92),rgba(236,248,242,0.9))] shadow-[0_18px_40px_rgba(14,64,49,0.08)]">
            <div className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-700">
                  Operational overview
                </div>
                <div className="mt-2 text-2xl font-black text-emerald-950">
                  {pageInsights[page].title}
                </div>
                <div className="mt-1 text-sm text-slate-600">
                  {pageInsights[page].detail}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {topChips.map((chip) => (
                  <div
                    key={chip.label}
                    className="rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-[11px] font-bold text-emerald-900 shadow-sm"
                  >
                    <span className="text-slate-500">{chip.label}:</span>{" "}
                    {chip.value}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mb-5 grid gap-3 md:grid-cols-4">
            {quickActions.map((action) => (
              <button
                key={action.label}
                onClick={() => setPage(action.page)}
                className={`rounded-2xl border px-4 py-3 text-left transition hover:-translate-y-0.5 ${
                  page === action.page
                    ? "border-emerald-700 bg-emerald-900 text-white shadow-lg shadow-emerald-900/20"
                    : "border-emerald-200 bg-white/85 text-emerald-900 shadow-sm hover:border-emerald-300 hover:bg-emerald-50"
                }`}
              >
                <div className="text-[10px] font-black uppercase tracking-[0.18em] opacity-70">
                  Action
                </div>
                <div className="mt-1 text-sm font-extrabold">
                  {action.label}
                </div>
              </button>
            ))}
          </div>

          <Suspense
            fallback={
              <div className="p-10 text-center text-sm font-bold text-emerald-700">
                …
              </div>
            }
          >
            {page === "dashboard" && <Dashboard />}
            {page === "chat" && <ChatPage />}
            {page === "endowments" && <Endowments perms={perms} />}
            {page === "sukuk" && <SukukPage perms={perms} />}
            {page === "accounts" && <Accounts perms={perms} />}
            {page === "financings" && (
              <Financings perms={perms} role={profile.role as Role} />
            )}
            {page === "projects" && <Projects perms={perms} />}
            {page === "shariah" && <Shariah perms={perms} />}
            {page === "ledger" && <Ledger perms={perms} />}
            {page === "admin" && <Admin perms={perms} />}
          </Suspense>
        </div>
      </main>
    </div>
  );
}

function Root() {
  const { t } = useI18n();
  const [session, setSession] = useState<boolean | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) =>
      setSession(!!s),
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return setProfile(null);
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return setProfile(null);
      const { data: p } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", u.user.id)
        .single();
      setProfile(
        p ?? {
          user_id: u.user.id,
          full_name: "",
          full_name_en: "",
          role: "auditor",
          lang: "ar",
        },
      );
    })();
  }, [session]);

  if (session === null) return null;
  if (!session)
    return (
      <>
        <PublicLanding onOpenLogin={() => auth.openSignInModal()} />
        <SessionWatcher />
      </>
    );
  if (!profile)
    return (
      <>
        <Gate />
        <SessionWatcher />
      </>
    );
  return (
    <Shell
      profile={profile}
      onSignOut={async () => {
        await supabase.auth.signOut();
      }}
    />
  );
}

/** redirect result of the Verdent sign-in modal back into state */
function SessionWatcher() {
  return null;
}

export default function App() {
  return (
    <I18nProvider>
      <Root />
    </I18nProvider>
  );
}
