import { useEffect, useRef, useState } from 'react';
import { arNum, type Quran } from './data';
import { settings, useStore } from './store';
import { strings } from './i18n';
import { ayahUrl } from './reciters';
import { stop as stopPlayer } from './player';
import { TAJWEED, TEACHER, type Example } from './tajweed';
import { go } from './App';
import { BackIcon, PlayIcon } from './icons';

const bare = (s: string) =>
  s
    .replace(/[^ء-غف-يٱ ]/g, '')
    .replace(/[ٱأإآ]/g, 'ا');

/** Mushaf marks that the interface font does not have, in everyday spelling. */
const plain = (s: string) => s.replace(/\u06E1/g, '\u0652').replace(/\u0671/g, 'ا').replace(/\u0670/g, 'ا').replace(/\u0653/g, '');

/** The example as it is written in the mushaf text of the app, so the marks always match. */
function excerpt(quran: Quran, ex: Example): string {
  const words = quran.verses[ex.s - 1][ex.a - 1].split(/\s+/).filter(Boolean);
  const want = ex.text.split(/\s+/).filter(Boolean).map(bare);
  const have = words.map(bare);
  for (let i = 0; i + want.length <= have.length; i++) {
    if (want.every((w, k) => have[i + k] === w)) return words.slice(i, i + want.length).join(' ');
  }
  return ex.text;
}

export default function Learn({ quran }: { quran: Quran }) {
  const cfg = useStore(settings);
  const t = strings(cfg.lang);
  const isAr = cfg.lang === 'ar';
  const num = (n: number) => (isAr ? arNum(n) : String(n));
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    const a = new Audio();
    audio.current = a;
    const done = () => setPlaying(null);
    a.addEventListener('ended', done);
    a.addEventListener('pause', done);
    return () => {
      a.pause();
      a.removeAttribute('src');
    };
  }, []);

  const listen = (key: string, ex: Example) => {
    const a = audio.current;
    if (!a) return;
    if (playing === key) {
      a.pause();
      return;
    }
    stopPlayer();
    setFailed(null);
    a.src = ayahUrl(TEACHER, ex.s, ex.a);
    a.play().then(
      () => setPlaying(key),
      (e: { name?: string }) => {
        if (e?.name !== 'AbortError') setFailed(key);
      },
    );
  };

  return (
    <div className="screen reader learn">
      <header className="bar">
        <button className="icon-btn flip" onClick={() => go(null)} aria-label={t.back}>
          <BackIcon />
        </button>
        <div className="bar-title">
          <strong>{t.learnTitle}</strong>
          <span>{t.learnSub}</span>
        </div>
      </header>
      <div className="reader-body">
        <p className="notice">{t.learnIntro}</p>
        {TAJWEED.map((ch, ci) => (
          <details key={ch.id} className="chapter" open={ci === 0}>
            <summary>{isAr ? plain(ch.ar) : ch.en}</summary>
            {(isAr ? ch.introAr : ch.introEn) && <p className="chapter-intro">{isAr ? ch.introAr : ch.introEn}</p>}
            {ch.rules.map((r, ri) => (
              <section key={ri} className="rule">
                <h3>{isAr ? plain(r.ar) : r.en}</h3>
                <p>{isAr ? plain(r.bodyAr) : r.bodyEn}</p>
                <ul className="examples">
                  {r.examples.map((ex, ei) => {
                    const key = `${ch.id}-${ri}-${ei}`;
                    const info = quran.surahs[ex.s - 1];
                    const note = isAr ? ex.noteAr : ex.noteEn;
                    return (
                      <li key={key} className={`example${playing === key ? ' active' : ''}`}>
                        <button
                          className="ex-play"
                          onClick={() => listen(key, ex)}
                          aria-label={`${playing === key ? t.pause : t.play} ${isAr ? info.name : info.en} ${ex.a}`}
                        >
                          {playing === key ? <span className="ex-stop" aria-hidden="true" /> : <PlayIcon />}
                        </button>
                        <button className="ex-body" onClick={() => go(ex.s, ex.a)}>
                          <span className="ex-text" lang="ar" dir="rtl">
                            {excerpt(quran, ex)}
                          </span>
                          <span className="ex-ref">
                            {isAr ? info.name : info.en} {num(ex.a)}
                            {note && <em>{note}</em>}
                          </span>
                          {failed === key && <span className="ex-bad">{t.audioError}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </details>
        ))}
        <p className="chapter-intro">{t.learnOutro}</p>
      </div>
    </div>
  );
}
