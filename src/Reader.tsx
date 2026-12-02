import { useEffect, useRef, useState } from 'react';
import { BASMALA, arNum, hasBasmala, juzOf, pageOf, loadTranslation, loadTranslit, type Quran } from './data';
import { countOpen, library, setLastRead, settings, useStore } from './store';
import { audioState, cancelDownload, downloadSurah, isSurahSaved, removeSurah } from './audioCache';
import { strings } from './i18n';
import { player, start } from './player';
import { findReciter } from './reciters';
import { go, type SheetState } from './App';
import { BackIcon, BookmarkIcon, CheckIcon, DownloadIcon, GearIcon, MicIcon, PlayIcon, RepeatIcon } from './icons';

interface Props {
  quran: Quran;
  surah: number;
  target: number;
  openSheet: (s: SheetState) => void;
}

export default function Reader({ quran, surah, target, openSheet }: Props) {
  const cfg = useStore(settings);
  const lib = useStore(library);
  const ps = useStore(player);
  const t = strings(cfg.lang);
  const isAr = cfg.lang === 'ar';
  const num = (n: number) => (isAr ? arNum(n) : String(n));
  const info = quran.surahs[surah - 1];
  const verses = quran.verses[surah - 1];
  const [tr, setTr] = useState<string[][] | null>(null);
  const [translit, setTranslit] = useState<string[][] | null>(null);
  const [visible, setVisible] = useState(Math.min(target, info.n));
  const body = useRef<HTMLDivElement>(null);
  const audio = useStore(audioState);
  const [offlineFailed, setOfflineFailed] = useState(false);

  useEffect(() => {
    countOpen(surah);
  }, [surah]);

  // When the recitation rolls over into the next surah, turn the page with it.
  const playingHere = useRef(false);
  useEffect(() => {
    if (!ps.active) playingHere.current = false;
    else if (ps.surah === surah) playingHere.current = true;
    else if (playingHere.current && ps.surah === surah + 1 && !ps.memorize) go(ps.surah, 1);
  }, [ps.active, ps.surah, ps.memorize, surah]);

  useEffect(() => {
    setTr(null);
    if (cfg.trLang) loadTranslation(cfg.trLang).then(setTr, () => undefined);
  }, [cfg.trLang]);
  useEffect(() => {
    if (cfg.translit) loadTranslit().then(setTranslit, () => undefined);
  }, [cfg.translit]);

  const el = (a: number) => body.current?.querySelector<HTMLElement>(`[data-a="${a}"]`) ?? null;

  // Jump to the requested ayah when the surah opens or the link changes.
  useEffect(() => {
    const a = Math.min(target, info.n);
    if (a > 1) el(a)?.scrollIntoView({ block: 'center' });
    else window.scrollTo(0, 0);
    setLastRead(surah, a);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surah, target]);

  // Follow the recitation.
  const activeAyah = ps.active && ps.surah === surah ? ps.ayah : -1;
  useEffect(() => {
    if (activeAyah < 0) return;
    const node = activeAyah === 0 ? body.current?.querySelector<HTMLElement>('.basmala') : el(activeAyah);
    node?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (activeAyah > 0) setLastRead(surah, activeAyah);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAyah, surah]);

  // Remember the reading position while scrolling.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      if (timer) return;
      timer = setTimeout(() => {
        timer = undefined;
        const nodes = body.current?.querySelectorAll<HTMLElement>('[data-a]');
        if (!nodes) return;
        const line = window.innerHeight * 0.35;
        let current = 1;
        for (const n of nodes) {
          if (n.getBoundingClientRect().top <= line) current = +n.dataset.a!;
          else break;
        }
        setVisible(current);
        setLastRead(surah, current);
      }, 400);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      clearTimeout(timer);
    };
  }, [surah]);

  const marked = new Set(lib.bookmarks.filter((b) => b.s === surah).map((b) => b.a));
  const sajda = new Set(quran.sajda.filter((x) => x.startsWith(`${surah}:`)).map((x) => +x.split(':')[1]));
  const juzStart = new Map<number, number>();
  quran.juz.forEach(([s, a], i) => s === surah && juzStart.set(a, i + 1));
  const pageStart = new Map<number, number>();
  quran.pages.forEach(([s, a], i) => s === surah && pageStart.set(a, i + 1));
  const attempted = Object.keys(lib.scores).filter((k) => k.startsWith(`${surah}:`));
  const mastered = attempted.filter((k) => lib.scores[k].last === 100).length;
  const saved = audio.version >= 0 && isSurahSaved(cfg.reciter, surah, info.n);
  const saving = audio.busy === `${cfg.reciter}/${surah}`;
  const open = (a: number) => {
    if (!cfg.hintSeen) settings.set({ hintSeen: true });
    openSheet({ kind: 'ayah', surah, ayah: a });
  };
  const end = (a: number) => ` ۝${arNum(a)}`;

  return (
    <div className="screen reader">
      <header className="bar">
        <button className="icon-btn flip" onClick={() => go(null)} aria-label={t.back}>
          <BackIcon />
        </button>
        <div className="bar-title">
          <strong>{isAr ? `سورة ${info.name}` : info.en}</strong>
          <span>
            {t.juzN} {num(juzOf(quran, surah, visible))} · {t.pageN} {num(pageOf(quran, surah, visible))} · {t.ayah} {num(visible)}
          </span>
        </div>
        <button className="icon-btn" onClick={() => openSheet({ kind: 'recite', surah, from: visible })} aria-label={t.recite}>
          <MicIcon />
        </button>
        <button className="icon-btn" onClick={() => openSheet({ kind: 'memorize', surah })} aria-label={t.memorize}>
          <RepeatIcon />
        </button>
        <button className="icon-btn" onClick={() => openSheet({ kind: 'settings' })} aria-label={t.settings}>
          <GearIcon />
        </button>
      </header>

      <div className="reader-body" ref={body}>
        <div className="surah-head">
          <div className="surah-name" lang="ar" dir="rtl">
            سورة {info.name}
          </div>
          <div className="surah-meta">
            {!isAr && `${info.en} · ${info.meaning} · `}
            {info.type === 'meccan' ? t.meccan : t.medinan} · {num(info.n)} {t.ayahs(info.n)}
          </div>
          {attempted.length > 0 && (
            <div className="mastery">
              <progress value={mastered} max={info.n} aria-label={t.memorized} />
              <span>
                {t.memorized} {num(mastered)}/{num(info.n)} {t.ofAyahs}
              </span>
            </div>
          )}
          {!findReciter(cfg.reciter).timed && (
          <div className="offline">
            {saving ? (
              <button className="link-btn" onClick={cancelDownload}>
                {t.savingOffline} {num(Math.round(audio.progress * 100))}% · {t.cancel}
              </button>
            ) : saved ? (
              <>
                <span className="offline-ok">
                  <CheckIcon />
                  {t.savedOffline}
                </span>
                <button className="link-btn" onClick={() => removeSurah(cfg.reciter, surah, info.n)}>
                  {t.remove}
                </button>
              </>
            ) : (
              <button
                className="link-btn"
                disabled={!!audio.busy}
                onClick={async () => {
                  setOfflineFailed(false);
                  const ok = await downloadSurah(cfg.reciter, surah, info.n);
                  if (!ok && !isSurahSaved(cfg.reciter, surah, info.n)) setOfflineFailed(true);
                }}
              >
                <DownloadIcon />
                {t.saveOffline}
              </button>
            )}
            {offlineFailed && !saving && (
              <p className="offline-bad" role="alert">
                {t.offlineFailed}
              </p>
            )}
          </div>
          )}
        </div>
        {!cfg.hintSeen && (
          <div className="notice hint-box">
            <span>{t.tapHint}</span>
            <button className="link-btn" onClick={() => settings.set({ hintSeen: true })}>
              {t.gotIt}
            </button>
          </div>
        )}
        {hasBasmala(surah) && (
          <div className={`basmala${activeAyah === 0 ? ' active' : ''}`} lang="ar" dir="rtl">
            {BASMALA}
          </div>
        )}

        {cfg.view === 'page' ? (
          <p className="page-text" lang="ar" dir="rtl">
            {verses.map((v, i) => (
              <span
                key={i}
                data-a={i + 1}
                role="button"
                tabIndex={0}
                className={`pa${activeAyah === i + 1 ? ' active' : ''}${marked.has(i + 1) ? ' marked' : ''}`}
                onClick={() => open(i + 1)}
                onKeyDown={(e) => e.key === 'Enter' && open(i + 1)}
              >
                {v}
                {end(i + 1)}{' '}
              </span>
            ))}
          </p>
        ) : (
          <ol className="ayahs">
            {verses.map((v, i) => {
              const a = i + 1;
              return (
                <li key={a} data-a={a} className={`ayah${activeAyah === a ? ' active' : ''}`}>
                  <button className="ayah-btn" onClick={() => open(a)}>
                    <span className="ayah-top">
                      <span className="ayah-no">
                        {num(surah)}:{num(a)}
                      </span>
                      {juzStart.has(a) && (
                        <span className="tag strong">
                          {t.juzN} {num(juzStart.get(a)!)}
                        </span>
                      )}
                      {pageStart.has(a) && (
                        <span className="tag">
                          {t.pageN} {num(pageStart.get(a)!)}
                        </span>
                      )}
                      {sajda.has(a) && <span className="tag">{t.sajda}</span>}
                      {marked.has(a) && (
                        <span className="mark">
                          <BookmarkIcon filled />
                        </span>
                      )}
                    </span>
                    <span className="ayah-text" lang="ar" dir="rtl">
                      {v}
                      {end(a)}
                    </span>
                    {cfg.translit && translit && (
                      <span className="ayah-translit" dir="ltr">
                        {translit[surah - 1][i]}
                      </span>
                    )}
                    {cfg.trLang && tr && (
                      <span className="ayah-tr" dir={cfg.trLang === 'ur' ? 'rtl' : 'ltr'} lang={cfg.trLang}>
                        {tr[surah - 1][i]}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        )}

        <nav className="surah-nav">
          {surah > 1 ? (
            <button className="btn" onClick={() => go(surah - 1)}>
              {t.prevSurah}
              <small>{isAr ? quran.surahs[surah - 2].name : quran.surahs[surah - 2].en}</small>
            </button>
          ) : (
            <span />
          )}
          {surah < 114 && (
            <button className="btn" onClick={() => go(surah + 1)}>
              {t.nextSurah}
              <small>{isAr ? quran.surahs[surah].name : quran.surahs[surah].en}</small>
            </button>
          )}
        </nav>
      </div>

      {!ps.active && (
        <button className="fab" onClick={() => start({ surah, from: visible > 1 ? visible : 1 })} aria-label={t.play}>
          <PlayIcon />
        </button>
      )}
    </div>
  );
}
