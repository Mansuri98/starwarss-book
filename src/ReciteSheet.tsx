import { useEffect, useRef, useState } from 'react';
import { arNum, type Quran } from './data';
import { recordScores, settings, useStore } from './store';
import { strings } from './i18n';
import { keepAwake, player, start, stop as stopPlayer } from './player';
import { Sheet, Field } from './Sheets';
import { MicIcon, PlayIcon, RepeatIcon } from './icons';
import type { CheckResult, Recording } from './asr';

type Phase =
  | { k: 'checking' }
  | { k: 'need-model' }
  | { k: 'downloading'; p: number }
  | { k: 'idle' }
  | { k: 'recording' }
  | { k: 'analysing' }
  | { k: 'result'; r: CheckResult }
  | { k: 'error'; msg: string; back: 'need-model' | 'idle' };

const MAX_SECONDS = 180;

export default function ReciteSheet({
  quran,
  surah,
  from: from0,
  to: to0,
  onClose,
}: {
  quran: Quran;
  surah: number;
  from: number;
  to?: number;
  onClose: () => void;
}) {
  const cfg = useStore(settings);
  const t = strings(cfg.lang);
  const isAr = cfg.lang === 'ar';
  const num = (n: number) => (isAr ? arNum(n) : String(n));
  const info = quran.surahs[surah - 1];
  const verses = quran.verses[surah - 1];
  const [from, setFrom] = useState(Math.min(from0, info.n));
  const [to, setTo] = useState(Math.min(to0 ?? from0, info.n));
  const [hide, setHide] = useState(false);
  const [phase, setPhase] = useState<Phase>({ k: 'checking' });
  const [seconds, setSeconds] = useState(0);
  const rec = useRef<Recording | null>(null);
  const ayahs = Array.from({ length: info.n }, (_, i) => i + 1);

  useEffect(() => {
    let alive = true;
    import('./asr').then(async (asr) => {
      const stored = await asr.isModelStored();
      if (!alive) return;
      if (!stored) return setPhase({ k: 'need-model' });
      setPhase({ k: 'downloading', p: 1 });
      asr.prepareModel().then(
        () => alive && setPhase({ k: 'idle' }),
        () => alive && setPhase({ k: 'error', msg: t.modelError, back: 'need-model' }),
      );
    });
    return () => {
      alive = false;
      rec.current?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const download = async () => {
    setPhase({ k: 'downloading', p: 0 });
    try {
      const asr = await import('./asr');
      navigator.storage?.persist?.().catch(() => undefined); // ask the browser not to evict the model
      await asr.prepareModel((p) => setPhase({ k: 'downloading', p }));
      setPhase({ k: 'idle' });
    } catch {
      setPhase({ k: 'error', msg: t.modelError, back: 'need-model' });
    }
  };

  const finish = async () => {
    const r = rec.current;
    if (!r) return;
    rec.current = null;
    setPhase({ k: 'analysing' });
    try {
      const asr = await import('./asr');
      const pcm = await r.stop();
      keepAwake(false);
      const result = await asr.checkRecitation(pcm, verses.slice(from - 1, to));
      if (result.attempt) recordScores(surah, perAyah(result, verses.slice(from - 1, to), from));
      setPhase(result.silent ? { k: 'error', msg: t.noSpeech, back: 'idle' } : { k: 'result', r: result });
    } catch {
      setPhase({ k: 'error', msg: t.checkError, back: 'idle' });
    }
  };

  const record = async () => {
    if (player.get().active) stopPlayer();
    try {
      const asr = await import('./asr');
      rec.current = await asr.startRecording();
      setSeconds(0);
      setPhase({ k: 'recording' });
      keepAwake(true);
    } catch {
      setPhase({ k: 'error', msg: t.micError, back: 'idle' });
    }
  };

  useEffect(() => {
    if (phase.k !== 'recording') return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [phase.k]);
  useEffect(() => {
    if (phase.k === 'recording' && seconds >= MAX_SECONDS) finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds, phase.k]);

  const clock = `${num(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, '0').replace(/\d/g, (d) => num(+d))}`;
  const expectedText = (
    <p className={`recite-text${hide ? ' hidden-text' : ''}`} lang="ar" dir="rtl">
      {verses.slice(from - 1, to).map((v, i) => (
        <span key={i}>
          {v}
          {` ۝${arNum(from + i)} `}
        </span>
      ))}
    </p>
  );

  return (
    <Sheet title={t.recite} onClose={onClose}>
      {(phase.k === 'checking' || phase.k === 'need-model' || phase.k === 'idle' || phase.k === 'error') && (
        <>
          <p className="hint">
            {isAr ? `سورة ${info.name}` : info.en}. {t.reciteHint}
          </p>
          <div className="two">
            <Field label={t.from}>
              <select
                value={from}
                aria-label={t.from}
                onChange={(e) => {
                  const v = +e.target.value;
                  setFrom(v);
                  if (v > to) setTo(v);
                }}
              >
                {ayahs.map((a) => (
                  <option key={a} value={a}>
                    {num(a)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t.to}>
              <select
                value={to}
                aria-label={t.to}
                onChange={(e) => {
                  const v = +e.target.value;
                  setTo(v);
                  if (v < from) setFrom(v);
                }}
              >
                {ayahs.map((a) => (
                  <option key={a} value={a}>
                    {num(a)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <label className="switch">
            <span>{t.hideText}</span>
            <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />
          </label>
          {expectedText}
        </>
      )}

      {phase.k === 'error' && (
        <p className="notice bad" role="alert">
          {phase.msg}
        </p>
      )}

      {(phase.k === 'need-model' || (phase.k === 'error' && phase.back === 'need-model')) && (
        <>
          <p className="notice">{t.modelNeeded}</p>
          <button className="btn primary big" onClick={download}>
            {t.modelDownload}
          </button>
        </>
      )}

      {phase.k === 'downloading' && (
        <div className="center-block" role="status">
          <p>{phase.p < 1 ? `${t.modelDownloading} ${num(Math.round(phase.p * 100))}%` : t.modelLoading}</p>
          <progress value={phase.p} max={1} />
        </div>
      )}

      {(phase.k === 'idle' || (phase.k === 'error' && phase.back === 'idle')) && (
        <button className="btn primary big" onClick={record}>
          <MicIcon />
          {t.recStart}
        </button>
      )}

      {phase.k === 'recording' && (
        <div className="center-block">
          {expectedText}
          <div className="rec-dot" aria-hidden="true" />
          <p role="status">
            {t.recording} · {clock}
          </p>
          <button className="btn primary big stop" onClick={finish}>
            {t.recStop}
          </button>
        </div>
      )}

      {phase.k === 'analysing' && (
        <div className="center-block" role="status">
          <div className="spinner" />
          <p>{t.analysing}</p>
        </div>
      )}

      {phase.k === 'result' && phase.r.attempt && (
        <Result
          result={phase.r}
          from={from}
          verses={verses.slice(from - 1, to)}
          onRetry={() => setPhase({ k: 'idle' })}
          onNext={
            to < info.n
              ? () => {
                  setFrom(to + 1);
                  setTo(to + 1);
                  setPhase({ k: 'idle' });
                }
              : undefined
          }
          onListen={() => {
            start({ surah, from, to, memorize: true });
            onClose();
          }}
        />
      )}

      <p className="about">
        {t.recitePrivacy} {t.reciteHafs}
      </p>
    </Sheet>
  );
}

/** Share of correctly recited words for each ayah that was at least started. */
function perAyah(result: CheckResult, verses: string[], from: number): { ayah: number; percent: number }[] {
  const out: { ayah: number; percent: number }[] = [];
  let offset = 0;
  verses.forEach((v, i) => {
    const count = v.split(/\s+/).filter(Boolean).length;
    const words = result.attempt!.words.filter(
      (w) => w.expectedIndex != null && w.expectedIndex >= offset && w.expectedIndex < offset + count,
    );
    offset += count;
    if (words.length === 0 || words.every((w) => w.operation === 'unattempted')) return;
    const ok = words.filter((w) => w.judgment === 'correct' && w.operation !== 'omission').length;
    out.push({ ayah: from + i, percent: Math.round((ok / count) * 100) });
  });
  return out;
}

function Result({
  result,
  from,
  verses,
  onRetry,
  onListen,
  onNext,
}: {
  result: CheckResult;
  from: number;
  verses: string[];
  onRetry: () => void;
  onListen: () => void;
  onNext?: () => void;
}) {
  const cfg = useStore(settings);
  const t = strings(cfg.lang);
  const isAr = cfg.lang === 'ar';
  const num = (n: number) => (isAr ? arNum(n) : String(n));
  const a = result.attempt!;

  // The display words are always the canonical text. The model's output only decides the colors.
  const display: string[] = [];
  const ends = new Map<number, number>(); // index of last word of an ayah -> ayah number
  verses.forEach((v, i) => {
    display.push(...v.split(/\s+/).filter(Boolean));
    ends.set(display.length - 1, from + i);
  });

  const total = display.length;
  const correct = a.correct;
  const extras = a.words.filter((w) => w.expectedIndex == null && w.observed);
  const mistakes = a.words.filter(
    (w) => w.expectedIndex != null && (w.judgment === 'apparent-error' || w.operation === 'omission'),
  ).length;
  const perfect = mistakes === 0 && extras.length === 0 && correct === total;
  const score = a.overallPercent ?? Math.round((correct / Math.max(1, total)) * 100);
  const headline = perfect ? t.resultPerfect : score >= 70 ? t.resultGood : t.resultRetry;

  const cls = (w: (typeof a.words)[number]) => {
    if (w.operation === 'unattempted') return 'w-none';
    if (w.operation === 'omission') return 'w-missed';
    if (w.judgment === 'correct') return 'w-ok';
    if (w.judgment === 'uncertain') return 'w-unsure';
    return 'w-bad';
  };

  return (
    <div className="result">
      <div className={`score${perfect ? ' perfect' : ''}`}>
        <strong>
          {num(correct)}/{num(total)}
        </strong>
        <span>{t.wordsCorrect}</span>
        <p>{headline}</p>
      </div>
      <p className="result-text" lang="ar" dir="rtl">
        {a.words
          .filter((w) => w.expectedIndex != null)
          .map((w) => {
            const i = w.expectedIndex!;
            const wrong = w.operation === 'substitution' && w.judgment !== 'correct' && w.observed;
            return (
              <span key={i}>
                <span className={`w ${cls(w)}`}>
                  {display[i]}
                  {wrong && (
                    <small>
                      {t.heardAs}: {w.observed}
                    </small>
                  )}
                </span>{' '}
                {ends.has(i) && <span className="w-end">{`۝${arNum(ends.get(i)!)} `}</span>}
              </span>
            );
          })}
      </p>
      {extras.length > 0 && (
        <p className="notice">
          {t.extraWords}: <span lang="ar">{extras.map((w) => w.observed).join(' · ')}</span>
        </p>
      )}
      <div className="legend">
        <span className="w w-ok">{t.legendCorrect}</span>
        <span className="w w-bad">{t.legendWrong}</span>
        <span className="w w-missed">{t.legendMissed}</span>
        <span className="w w-unsure">{t.legendUnsure}</span>
        <span className="w w-none">{t.legendNotReached}</span>
      </div>
      <div className="two">
        <button className="btn" onClick={onListen}>
          <PlayIcon />
          {t.listenCorrect}
        </button>
        <button className={`btn${onNext && perfect ? '' : ' primary'}`} onClick={onRetry}>
          <RepeatIcon />
          {t.tryAgain}
        </button>
      </div>
      {!perfect && (
        <a className="link-btn tips-link" href="#/learn">
          {t.tajweedTips}
        </a>
      )}
      {onNext && (
        <button className={`btn big${perfect ? ' primary' : ''}`} onClick={onNext}>
          {t.nextAyah}
        </button>
      )}
    </div>
  );
}
