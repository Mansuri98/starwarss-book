import { useEffect, useMemo, useState } from 'react';
import { loadQuran, type Quran } from './data';
import { FONTS, TITLE_FONTS, settings, useStore } from './store';
import { strings } from './i18n';
import { configurePlayer } from './player';
import Home from './Home';
import Reader from './Reader';
import Learn from './Learn';
import About from './About';
import Radio, { RadioBar } from './Radio';
import { configureRadio } from './radio';
import PlayerBar from './PlayerBar';
import { AyahSheet, MemorizeSheet, RecitersSheet, SettingsSheet } from './Sheets';
import ReciteSheet from './ReciteSheet';

export interface Route {
  surah: number | null;
  ayah: number;
  learn?: boolean;
  radio?: boolean;
  about?: boolean;
}

function parseRoute(): Route {
  const m = location.hash.match(/^#\/s\/(\d+)(?:\/(\d+))?/);
  if (m) {
    const surah = Math.min(114, Math.max(1, +m[1]));
    return { surah, ayah: m[2] ? Math.max(1, +m[2]) : 1 };
  }
  return { surah: null, ayah: 1, learn: location.hash.startsWith('#/learn'), radio: location.hash.startsWith('#/radio'), about: location.hash.startsWith('#/about') };
}

export function go(surah: number | null, ayah = 1) {
  location.hash = surah ? `#/s/${surah}/${ayah}` : '#/';
}

export type SheetState =
  | { kind: 'settings' }
  | { kind: 'reciters' }
  | { kind: 'memorize'; surah: number; from?: number; to?: number }
  | { kind: 'ayah'; surah: number; ayah: number }
  | { kind: 'recite'; surah: number; from: number; to?: number }
  | null;

export default function App() {
  const cfg = useStore(settings);
  const t = strings(cfg.lang);
  const [quran, setQuran] = useState<Quran | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [route, setRoute] = useState<Route>(parseRoute);
  const [sheet, setSheet] = useState<SheetState>(null);

  useEffect(() => {
    setFailed(false);
    loadQuran().then(setQuran, () => setFailed(true));
  }, [attempt]);

  useEffect(() => {
    const onHash = () => {
      setRoute(parseRoute());
      setSheet(null);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Language, theme and fonts are applied on the root element.
  useEffect(() => {
    const root = document.documentElement;
    root.lang = cfg.lang;
    root.dir = cfg.lang === 'ar' ? 'rtl' : 'ltr';
    const dark = window.matchMedia('(prefers-color-scheme: dark)');
    const theme = cfg.theme === 'auto' ? (dark.matches ? 'dark' : 'light') : cfg.theme;
    root.dataset.theme = theme;
    const font = FONTS.find((f) => f.id === cfg.font) ?? FONTS[0];
    const title = TITLE_FONTS.find((f) => f.id === cfg.titleFont) ?? TITLE_FONTS[0];
    root.style.setProperty('--quran-font', font.family);
    root.style.setProperty('--title-font', title.family);
    root.style.setProperty('--quran-size', `${cfg.fontSize}px`);
    const colors = { light: '#0f5c4a', sepia: '#6b4f2a', dark: '#10201c' };
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', colors[theme]);
    if (cfg.theme !== 'auto') return;
    // Follow the phone when it switches between light and dark.
    const onChange = () => {
      root.dataset.theme = dark.matches ? 'dark' : 'light';
    };
    dark.addEventListener('change', onChange);
    return () => dark.removeEventListener('change', onChange);
  }, [cfg.lang, cfg.theme, cfg.font, cfg.titleFont, cfg.fontSize]);

  const lang = cfg.lang;
  useMemo(() => {
    if (quran) {
      configurePlayer(
        quran.surahs.map((s) => s.n),
        (s) => (lang === 'ar' ? `سورة ${quran.surahs[s - 1].name}` : `Surah ${quran.surahs[s - 1].en}`),
      );
      configureRadio((s) => (lang === 'ar' ? `سورة ${quran.surahs[s - 1].name}` : `Surah ${quran.surahs[s - 1].en}`));
    }
  }, [quran, lang]);

  if (!quran) {
    return (
      <div className="splash">
        <div className="splash-name">ابتهال</div>
        {failed ? (
          <>
            <p>{t.loadError}</p>
            <button className="btn primary" onClick={() => setAttempt((n) => n + 1)}>
              {t.retry}
            </button>
          </>
        ) : (
          <div className="spinner" role="status" aria-label="loading" />
        )}
      </div>
    );
  }

  return (
    <>
      {route.surah ? (
        <Reader key={route.surah} quran={quran} surah={route.surah} target={route.ayah} openSheet={setSheet} />
      ) : route.learn ? (
        <Learn quran={quran} />
      ) : route.about ? (
        <About />
      ) : route.radio ? (
        <Radio quran={quran} />
      ) : (
        <Home quran={quran} openSheet={setSheet} />
      )}
      <PlayerBar quran={quran} openSheet={setSheet} />
      {!route.radio && <RadioBar quran={quran} />}
      {sheet?.kind === 'settings' && <SettingsSheet onClose={() => setSheet(null)} />}
      {sheet?.kind === 'reciters' && <RecitersSheet onClose={() => setSheet(null)} />}
      {sheet?.kind === 'memorize' && (
        <MemorizeSheet quran={quran} surah={sheet.surah} from={sheet.from} to={sheet.to} onClose={() => setSheet(null)} />
      )}
      {sheet?.kind === 'ayah' && (
        <AyahSheet quran={quran} surah={sheet.surah} ayah={sheet.ayah} openSheet={setSheet} onClose={() => setSheet(null)} />
      )}
      {sheet?.kind === 'recite' && (
        <ReciteSheet quran={quran} surah={sheet.surah} from={sheet.from} to={sheet.to} onClose={() => setSheet(null)} />
      )}
    </>
  );
}
