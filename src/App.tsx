import React, { Suspense, lazy, useEffect, useState } from 'react';
import { supabase, auth } from './lib/supabase';
import type { Profile, Role } from './lib/types';
import { I18nProvider, useI18n } from './lib/i18n';
import { permsFor } from './lib/finance';
import { Badge, btn, btnGhost, roleTone } from './lib/ui';

// code-splitting: each module loads on demand
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Endowments = lazy(() => import('./pages/Endowments'));
const Accounts = lazy(() => import('./pages/Accounts'));
const Financings = lazy(() => import('./pages/Financings'));
const Projects = lazy(() => import('./pages/Projects'));
const Shariah = lazy(() => import('./pages/Shariah'));
const Ledger = lazy(() => import('./pages/Ledger'));
const Admin = lazy(() => import('./pages/Admin'));
const SukukPage = lazy(() => import('./pages/Sukuk'));

type PageKey = 'dashboard' | 'endowments' | 'accounts' | 'financings' | 'projects' | 'sukuk' | 'shariah' | 'ledger' | 'admin';

const NAV: PageKey[] = ['dashboard', 'endowments', 'sukuk', 'accounts', 'financings', 'projects', 'shariah', 'ledger', 'admin'];


function Gate() {
  const { t, lang, setLang } = useI18n();
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 p-6">
      <div className="w-full max-w-md rounded-2xl bg-white/95 p-8 text-center shadow-2xl">
        <div className="mx-auto mb-4 inline-flex rounded-3xl bg-gradient-to-br from-white to-emerald-50 p-4 shadow-xl ring-1 ring-emerald-200/80">
          <img src="/logo.png" alt="شعار البنك الوقفي للتنمية المستدامة" className="h-24 w-24 object-contain" />
        </div>
        <h1 className="text-xl font-extrabold text-emerald-900">{t('appName')}</h1>
        <p className="mt-1 text-xs text-slate-500">{t('appTag')}</p>
        <p className="mt-6 rounded-xl bg-emerald-50 p-3 text-xs leading-6 text-emerald-900">{t('loginHint')}</p>
        <button className={`${btn} mt-4 w-full py-3 text-base`} onClick={() => auth.openSignInModal()}>
          {t('signIn')}
        </button>
        <button className="mt-4 text-xs font-bold text-emerald-700 underline" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>
          {lang === 'ar' ? 'English' : 'العربية'}
        </button>
      </div>
    </div>
  );
}

function Shell({ profile, onSignOut }: { profile: Profile; onSignOut: () => void }) {
  const { t, lang, setLang } = useI18n();
  const [page, setPage] = useState<PageKey>('dashboard');
  const perms = permsFor(profile.role);
  const labels: Record<PageKey, string> = {
    dashboard: t('dashboard'),
    endowments: t('endowments'),
    sukuk: t('sukukPg'),
    accounts: t('accounts'),
    financings: t('financings'),
    projects: t('projects'),
    shariah: t('shariahPg'),
    ledger: t('ledger'),
    admin: t('adminPg'),
  };

  // auto sign-out after 30 minutes of inactivity
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(onSignOut, 30 * 60 * 1000);
    };
    ['mousemove', 'keydown', 'click', 'scroll'].forEach((ev) => window.addEventListener(ev, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(timer);
      ['mousemove', 'keydown', 'click', 'scroll'].forEach((ev) => window.removeEventListener(ev, reset));
    };
  }, [onSignOut]);

  return (
    <div className="flex min-h-screen bg-slate-100">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col bg-emerald-950 text-emerald-50">
        <div className="border-b border-emerald-900 p-5">
          <div className="mb-3 inline-flex rounded-2xl bg-white/8 p-2.5 shadow-lg ring-1 ring-amber-400/30">
            <img src="/logo.png" alt="Waqf Bank logo" className="h-14 w-14 object-contain" />
          </div>
          <div className="text-sm font-extrabold leading-6">{t('appName')}</div>
          <div className="mt-0.5 text-[10px] text-emerald-300">{t('appTag')}</div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV.map((k) => (
            <button
              key={k}
              onClick={() => setPage(k)}
              className={`block w-full rounded-lg px-3 py-2.5 text-start text-sm font-bold transition ${
                page === k ? 'bg-amber-500 text-emerald-950' : 'text-emerald-100 hover:bg-emerald-900'
              }`}
            >
              {labels[k]}
            </button>
          ))}
        </nav>
        <div className="border-t border-emerald-900 p-4">
          <div className="mb-2 text-sm font-bold">{profile.full_name || profile.full_name_en}</div>
          <Badge tone={roleTone(profile.role)}>{t(profile.role)}</Badge>
          <button className={`${btnGhost} mt-3 block w-full`} onClick={onSignOut}>
            {t('logout')}
          </button>
        </div>
      </aside>

      <main className="flex-1">
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white/90 px-6 py-3 backdrop-blur">
          <h1 className="text-sm font-extrabold text-emerald-900">{labels[page]}</h1>
          <button className={btnGhost} onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>
            {lang === 'ar' ? 'EN' : 'ع'}
          </button>
        </header>
        <div className="p-6">
          <Suspense fallback={<div className="p-10 text-center text-sm font-bold text-emerald-700">…</div>}>
            {page === 'dashboard' && <Dashboard />}
            {page === 'endowments' && <Endowments perms={perms} />}
            {page === 'sukuk' && <SukukPage perms={perms} />}
            {page === 'accounts' && <Accounts perms={perms} />}
            {page === 'financings' && <Financings perms={perms} role={profile.role as Role} />}
            {page === 'projects' && <Projects perms={perms} />}
            {page === 'shariah' && <Shariah perms={perms} />}
            {page === 'ledger' && <Ledger perms={perms} />}
            {page === 'admin' && <Admin perms={perms} />}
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
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(!!s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return setProfile(null);
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return setProfile(null);
      const { data: p } = await supabase.from('profiles').select('*').eq('user_id', u.user.id).single();
      setProfile(p ?? { user_id: u.user.id, full_name: '', full_name_en: '', role: 'auditor', lang: 'ar' });
    })();
  }, [session]);

  if (session === null) return null;
  if (!session || !profile)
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
