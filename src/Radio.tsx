import { useEffect, useMemo, useState } from 'react';
import { arNum, normalizeArabic, type Quran } from './data';
import { settings, useStore } from './store';
import { strings } from './i18n';
import { loadStations, nextTrack, playStation, radio, stopRadio, toggleRadio, trackTitle, tracksOf, type Station } from './radio';
import { go } from './App';
import { BackIcon, CloseIcon, NextIcon, PauseIcon, PlayIcon } from './icons';

// Reciters asked for by name are listed first.
const PINNED = ['shamim', 'mq107', 'mq231'];

export default function Radio({ quran }: { quran: Quran }) {
  const cfg = useStore(settings);
  const rs = useStore(radio);
  const t = strings(cfg.lang);
  const isAr = cfg.lang === 'ar';
  const [stations, setStations] = useState<Station[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    loadStations().then(setStations, () => setFailed(true));
  }, []);

  const name = (s: Station) => (isAr ? s.ar : s.en);
  const num = (n: number) => (isAr ? arNum(n) : String(n));
  const current = rs.station ?? stations?.find((s) => s.id === cfg.radioStation) ?? null;
  const list = useMemo(() => {
    if (!stations) return [];
    const q = query.trim();
    const nq = normalizeArabic(q);
    const lq = q.toLowerCase();
    const hits = q
      ? stations.filter((s) => (nq && normalizeArabic(s.ar).includes(nq)) || s.en.toLowerCase().includes(lq))
      : stations;
    const rank = (s: Station) => {
      const i = PINNED.indexOf(s.id);
      return i < 0 ? PINNED.length : i;
    };
    return [...hits].sort((a, b) => rank(a) - rank(b));
  }, [stations, query]);

  const tracks = current ? tracksOf(current) : [];
  const playing = rs.active && rs.status !== 'paused';
  const title = (i: number) => trackTitle(tracks[i]) || (tracks[i]?.surah ? (isAr ? quran.surahs[tracks[i].surah! - 1].name : quran.surahs[tracks[i].surah! - 1].en) : '');

  return (
    <div className="screen reader radio">
      <header className="bar">
        <button className="icon-btn flip" onClick={() => go(null)} aria-label={t.back}>
          <BackIcon />
        </button>
        <div className="bar-title">
          <strong>{t.radioTitle}</strong>
          <span>{t.radioSub}</span>
        </div>
      </header>
      <div className="reader-body">
        {current && (
          <section className="now" aria-live="polite">
            <span className="now-label">{rs.active ? t.nowPlaying : t.lastStation}</span>
            <strong>{name(current)}</strong>
            {rs.active && <span className="now-track">{title(rs.index)}</span>}
            {rs.error && <span className="ex-bad">{t.audioError}</span>}
            <div className="now-controls">
              <button
                className="play-btn"
                onClick={() => (rs.active ? toggleRadio() : playStation(current))}
                aria-label={playing ? t.pause : t.play}
              >
                {playing ? <PauseIcon /> : <PlayIcon />}
              </button>
              <button className="icon-btn" onClick={() => (rs.active ? nextTrack() : playStation(current))} aria-label={t.nextTrack}>
                <NextIcon />
              </button>
              {rs.active && (
                <button className="icon-btn" onClick={stopRadio} aria-label={t.stop}>
                  <CloseIcon />
                </button>
              )}
            </div>
            <div className="chips">
              <button
                className={`chip${cfg.radioRandom ? ' on' : ''}`}
                aria-pressed={cfg.radioRandom}
                onClick={() => settings.set({ radioRandom: !cfg.radioRandom })}
              >
                {t.radioRandom}
              </button>
              <button className={`chip${picking ? ' on' : ''}`} aria-expanded={picking} onClick={() => setPicking(!picking)}>
                {t.radioPick} ({num(tracks.length)})
              </button>
            </div>
            {picking && (
              <ul className="track-list">
                {tracks.map((tr, i) => (
                  <li key={i}>
                    <button
                      className={`track${rs.active && rs.index === i ? ' on' : ''}`}
                      onClick={() => {
                        playStation(current, i);
                        setPicking(false);
                        window.scrollTo(0, 0);
                      }}
                    >
                      {tr.surah && <span className="badge">{num(tr.surah)}</span>}
                      <span>{title(i)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <label className="radio-search">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchReciter}
            aria-label={t.searchReciter}
          />
        </label>
        {failed && <p className="notice bad">{t.radioError}</p>}
        {!stations && !failed && <div className="spinner" role="status" aria-label="loading" />}
        <ul className="station-list">
          {list.map((s) => {
            const n = tracksOf(s).length;
            return (
              <li key={s.id}>
                <button
                  className={`station${current?.id === s.id ? ' on' : ''}`}
                  onClick={() => {
                    setPicking(false);
                    playStation(s);
                    window.scrollTo(0, 0);
                  }}
                >
                  <span className="station-name">{name(s)}</span>
                  <span className="station-meta">
                    {s.style ? `${t[s.style]} · ` : ''}
                    {s.tracks ? t.radioTracks(num(n)) : n === 114 ? t.radioFull : t.radioSurahs(num(n))}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {stations && list.length === 0 && <p className="chapter-intro">{t.noResults}</p>}
        <p className="chapter-intro">{t.radioCredit}</p>
      </div>
    </div>
  );
}

/** Small bar shown on the other screens while the radio is on. */
export function RadioBar({ quran }: { quran: Quran }) {
  const cfg = useStore(settings);
  const rs = useStore(radio);
  const t = strings(cfg.lang);
  if (!rs.active || !rs.station) return null;
  const isAr = cfg.lang === 'ar';
  const tr = tracksOf(rs.station)[rs.index];
  const title = trackTitle(tr) || (tr?.surah ? (isAr ? quran.surahs[tr.surah - 1].name : quran.surahs[tr.surah - 1].en) : '');
  const playing = rs.status !== 'paused';
  return (
    <div className="player radio-bar" role="region" aria-label={t.radioTitle}>
      <div className="player-row">
        <a className="player-info" href="#/radio">
          <strong>{title}</strong>
          <span>
            {t.radioTitle} · {isAr ? rs.station.ar : rs.station.en}
          </span>
        </a>
        <button className="icon-btn" onClick={toggleRadio} aria-label={playing ? t.pause : t.play}>
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <button className="icon-btn" onClick={nextTrack} aria-label={t.nextTrack}>
          <NextIcon />
        </button>
        <button className="icon-btn" onClick={stopRadio} aria-label={t.stop}>
          <CloseIcon />
        </button>
      </div>
    </div>
  );
}
