import { arNum, type Quran } from './data';
import { settings, useStore } from './store';
import { strings } from './i18n';
import { player, setSleep, skip, stop, toggle } from './player';
import { findReciter } from './reciters';
import { go, type SheetState } from './App';
import { CloseIcon, NextIcon, PauseIcon, PlayIcon, RepeatIcon, TimerIcon } from './icons';

export default function PlayerBar({ quran, openSheet }: { quran: Quran; openSheet: (s: SheetState) => void }) {
  const ps = useStore(player);
  const cfg = useStore(settings);
  const t = strings(cfg.lang);
  if (!ps.active) return null;
  const isAr = cfg.lang === 'ar';
  const num = (n: number) => (isAr ? arNum(n) : String(n));
  const info = quran.surahs[ps.surah - 1];
  const reciter = findReciter(ps.active && ps.voice ? ps.voice : cfg.reciter);
  const busy = ps.status === 'playing' || ps.status === 'loading' || ps.status === 'gap';
  const count = (n: number, of: number) => `${num(n)}/${of === 0 ? t.endless : num(of)}`;

  let status: string;
  if (ps.error) status = t.audioError;
  else if (ps.status === 'gap') status = t.yourTurn;
  else if (ps.memorize)
    status = `${t.rep} ${count(ps.ayahCount, cfg.ayahRepeat)} · ${t.round} ${count(ps.rangeCount, cfg.rangeRepeat)}`;
  else status = isAr ? reciter.ar : reciter.en;

  return (
    <div className={`player${ps.error ? ' has-error' : ''}`} role="region" aria-label={t.play}>
      <div className="player-row">
        <button className="player-info" onClick={() => go(ps.surah, Math.max(ps.ayah, 1))}>
          <strong>
            {isAr ? info.name : info.en} · {ps.ayah === 0 ? t.basmala : `${t.ayah} ${num(ps.ayah)}`}
          </strong>
          <span className={ps.status === 'gap' ? 'turn' : ''} aria-live="polite">
            {status}
          </span>
        </button>
        <button
          className={`chip-btn timer${ps.sleepAt ? ' on' : ''}`}
          onClick={() => {
            // Cycles: off, 15, 30, 60 minutes.
            const left = ps.sleepAt ? (ps.sleepAt - Date.now()) / 60000 : 0;
            setSleep(left <= 0 ? 15 : left <= 15 ? 30 : left <= 30 ? 60 : 0);
          }}
          aria-label={`${t.sleep}: ${ps.sleepAt ? `${Math.max(1, Math.round((ps.sleepAt - Date.now()) / 60000))} ${t.min}` : t.sleepOff}`}
        >
          <TimerIcon />
          {ps.sleepAt > 0 && (
            <span>
              {num(Math.max(1, Math.round((ps.sleepAt - Date.now()) / 60000)))} {t.min}
            </span>
          )}
        </button>
        <button className="icon-btn" onClick={stop} aria-label={t.stop}>
          <CloseIcon />
        </button>
      </div>
      <div className="player-controls">
        <button className="chip-btn" onClick={() => openSheet({ kind: 'reciters' })}>
          {t.reciter}
        </button>
        <button className="icon-btn flip mirror" onClick={() => skip(-1)} aria-label="previous">
          <NextIcon />
        </button>
        <button className={`play-btn${ps.status === 'loading' ? ' loading' : ''}`} onClick={toggle} aria-label={busy ? t.pause : t.play}>
          {busy ? <PauseIcon /> : <PlayIcon />}
        </button>
        <button className="icon-btn flip" onClick={() => skip(1)} aria-label="next">
          <NextIcon />
        </button>
        <button
          className={`chip-btn${ps.memorize ? ' on' : ''}`}
          onClick={() =>
            openSheet({ kind: 'memorize', surah: ps.surah, ...(ps.memorize ? { from: ps.from, to: ps.to } : {}) })
          }
        >
          <RepeatIcon />
        </button>
      </div>
    </div>
  );
}
