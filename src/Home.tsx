import { useEffect, useMemo, useState } from 'react';
import {
  arNum,
  loadTranslation,
  normalizeArabic,
  searchArabic,
  searchTranslation,
  westernDigits,
  type Hit,
  type Quran,
} from './data';
import { currentStreak, library, settings, useStore } from './store';
import { strings } from './i18n';
import { go, type SheetState } from './App';
import { GearIcon, SearchIcon, CloseIcon } from './icons';

type Tab = 'surahs' | 'juz' | 'bookmarks';

export default function Home({ quran, openSheet }: { quran: Quran; openSheet: (s: SheetState) => void }) {
  const cfg = useStore(settings);
  const lib = useStore(library);
  const t = strings(cfg.lang);
  const isAr = cfg.lang === 'ar';
  const num = (n: number) => (isAr ? arNum(n) : String(n));
  const [tab, setTab] = useState<Tab>('surahs');
  const [query, setQuery] = useState('');
  const [tr, setTr] = useState<string[][] | null>(null);

  useEffect(() => {
    setTr(null);
    if (cfg.trLang) loadTranslation(cfg.trLang).then(setTr, () => undefined);
  }, [cfg.trLang]);

  const q = westernDigits(query.trim());
  const surahHits = useMemo(() => {
    if (!q) return quran.surahs;
    const nq = normalizeArabic(q);
    const lq = q.toLowerCase().replace(/[^a-z0-9]/g, '');
    return quran.surahs.filter(
      (s) =>
        String(s.id) === q ||
        (nq && normalizeArabic(s.name).includes(nq)) ||
        (lq && s.en.toLowerCase().replace(/[^a-z0-9]/g, '').includes(lq)) ||
        (lq.length > 2 && s.meaning.toLowerCase().includes(q.toLowerCase())),
    );
  }, [q, quran]);

  const ayahHits: Hit[] = useMemo(() => {
    if (q.length < 2) return [];
    const m = q.match(/^(\d+)\s*[:.\s]\s*(\d+)$/);
    if (m && +m[1] >= 1 && +m[1] <= 114 && +m[2] >= 1 && +m[2] <= quran.surahs[+m[1] - 1].n) {
      return [{ s: +m[1], a: +m[2] }];
    }
    // "page 50", "ص ٥٠", "juz 3", "جزء ٣"
    const pg = q.match(/^(?:page|p|صفحة|صفحه|ص)\s*(\d+)$/i);
    if (pg && +pg[1] >= 1 && +pg[1] <= quran.pages.length) {
      const [s, a] = quran.pages[+pg[1] - 1];
      return [{ s, a }];
    }
    const jz = q.match(/^(?:juz|الجزء|جزء)\s*(\d+)$/i);
    if (jz && +jz[1] >= 1 && +jz[1] <= 30) {
      const [s, a] = quran.juz[+jz[1] - 1];
      return [{ s, a }];
    }
    const arabic = /[؀-ۿ]/.test(q);
    if (arabic) return searchArabic(quran, q);
    return tr ? searchTranslation(tr, q) : [];
  }, [q, quran, tr]);

  const name = (s: number) => (isAr ? quran.surahs[s - 1].name : quran.surahs[s - 1].en);
  const last = lib.last;
  // The app learns from use: surahs opened often, and ayahs that went wrong in recitation checks.
  const streak = currentStreak(lib.streak);
  const frequent = Object.entries(lib.opens)
    .filter(([s, n]) => n >= 3 && +s !== last?.s)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([s]) => +s);
  const review = Object.entries(lib.scores)
    .filter(([, v]) => v.last < 100)
    .sort((a, b) => a[1].last - b[1].last || a[1].t - b[1].t)
    .slice(0, 5)
    .map(([k, v]) => ({ s: +k.split(':')[0], a: +k.split(':')[1], percent: v.last }));

  return (
    <div className="screen">
      <header className="home-head">
        <div className="home-top">
          <div>
            <h1 className="brand">{isAr ? 'ابتهال' : 'Ebtihal'}</h1>
            <p className="brand-sub">{isAr ? t.tagline : `ابتهال · ${t.tagline}`}</p>
          </div>
          <button className="icon-btn on-dark" onClick={() => openSheet({ kind: 'settings' })} aria-label={t.settings}>
            <GearIcon />
          </button>
        </div>
        <label className="search">
          <SearchIcon />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search}
            aria-label={t.search}
            enterKeyHint="search"
          />
          {query && (
            <button className="clear" onClick={() => setQuery('')} aria-label={t.close}>
              <CloseIcon />
            </button>
          )}
        </label>
      </header>

      <main className="home-body">
        {!q && last && (
          <button className="continue" onClick={() => go(last.s, last.a)}>
            <span className="continue-label">{t.continue}</span>
            <span className="continue-name">{name(last.s)}</span>
            <span className="continue-ayah">
              {t.ayah} {num(last.a)}
            </span>
          </button>
        )}
        {!q && (
          <div className="home-cards">
            <a className="learn-card" href="#/learn">
              <strong>{t.learnTitle}</strong>
              <span>{t.learnCard}</span>
            </a>
            <a className="learn-card" href="#/radio">
              <strong>{t.radioTitle}</strong>
              <span>{t.radioCard}</span>
            </a>
          </div>
        )}
        {!q && streak >= 2 && <p className="streak">{t.streak(streak, num(streak))}</p>}

        {!q && frequent.length > 0 && (
          <section className="quick">
            <h2 className="section">{t.frequent}</h2>
            <div className="chips">
              {frequent.map((s) => (
                <button key={s} className="chip surah-chip" onClick={() => go(s, lib.pos?.[s] ?? 1)}>
                  {name(s)}
                </button>
              ))}
            </div>
          </section>
        )}

        {!q && review.length > 0 && (
          <section className="quick">
            <h2 className="section">
              {t.review} <small>· {t.reviewHint}</small>
            </h2>
            <ul className="list">
              {review.map((r) => (
                <li key={`${r.s}:${r.a}`}>
                  <button className="row" onClick={() => openSheet({ kind: 'recite', surah: r.s, from: r.a })}>
                    <span className="badge small">{num(r.percent)}%</span>
                    <span className="row-main">
                      <span className="row-sub">
                        {name(r.s)} · {t.ayah} {num(r.a)}
                      </span>
                      <span className="hit-text one" dir="rtl" lang="ar">
                        {quran.verses[r.s - 1][r.a - 1]}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {!q && (
          <div className="tabs" role="tablist">
            {(['surahs', 'juz', 'bookmarks'] as Tab[]).map((k) => (
              <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
                {t[k]}
              </button>
            ))}
          </div>
        )}

        {(q || tab === 'surahs') && (
          <ul className="list">
            {surahHits.map((s) => (
              <li key={s.id}>
                <button className="row" onClick={() => go(s.id, 1)}>
                  <span className="badge">{num(s.id)}</span>
                  <span className="row-main">
                    <span className="row-title">{isAr ? s.name : s.en}</span>
                    <span className="row-sub">
                      {isAr ? '' : `${s.meaning} · `}
                      {s.type === 'meccan' ? t.meccan : t.medinan} · {num(s.n)} {t.ayahs(s.n)}
                    </span>
                  </span>
                  <span className="row-ar">{isAr ? '' : s.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {q && ayahHits.length > 0 && (
          <>
            <h2 className="section">{t.inVerses}</h2>
            <ul className="list">
              {ayahHits.map((h) => (
                <li key={`${h.s}:${h.a}`}>
                  <button className="row hit" onClick={() => go(h.s, h.a)}>
                    <span className="hit-ref">
                      {name(h.s)} · {num(h.a)}
                    </span>
                    <span className="hit-text" dir="rtl" lang="ar">
                      {quran.verses[h.s - 1][h.a - 1]}
                    </span>
                    {tr && !/[؀-ۿ]/.test(q) && <span className="hit-tr">{tr[h.s - 1][h.a - 1]}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        {q && surahHits.length === 0 && ayahHits.length === 0 && <p className="empty">{t.noResults}</p>}

        {!q && tab === 'juz' && (
          <ul className="list">
            {quran.juz.map(([s, a], i) => (
              <li key={i}>
                <button className="row" onClick={() => go(s, a)}>
                  <span className="badge">{num(i + 1)}</span>
                  <span className="row-main">
                    <span className="row-title">
                      {t.juzN} {num(i + 1)}
                    </span>
                    <span className="row-sub">
                      {name(s)} · {t.ayah} {num(a)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {!q && tab === 'bookmarks' &&
          (lib.bookmarks.length === 0 ? (
            <p className="empty">{t.noBookmarks}</p>
          ) : (
            <ul className="list">
              {lib.bookmarks.map((b) => (
                <li key={`${b.s}:${b.a}`}>
                  <button className="row hit" onClick={() => go(b.s, b.a)}>
                    <span className="hit-ref">
                      {name(b.s)} · {num(b.a)}
                    </span>
                    <span className="hit-text" dir="rtl" lang="ar">
                      {quran.verses[b.s - 1][b.a - 1]}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ))}

        <footer className="credit">
          <p>{t.dedication}</p>
          <a className="about-link" href="#/about">
            {t.creditsLink}
          </a>
        </footer>
      </main>
    </div>
  );
}
