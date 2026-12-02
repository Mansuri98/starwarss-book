import { useEffect } from 'react';
import { settings, useStore } from './store';
import { strings } from './i18n';
import { go } from './App';
import { BackIcon } from './icons';
import { CREDITS } from './credits';

// Licence names stay on one line inside Arabic text, so they do not break in the middle.
const keepTogether = (s: string) =>
  s.replace(/CC BY(-SA)? 4\.0|SIL Open Font License 1\.1|Apache 2\.0/g, (m) => m.replace(/ /g, '\u00a0').replace(/-/g, '\u2011'));

export default function About() {
  const cfg = useStore(settings);
  const t = strings(cfg.lang);
  const isAr = cfg.lang === 'ar';
  useEffect(() => window.scrollTo(0, 0), []);
  return (
    <div className="screen reader about-screen">
      <header className="bar">
        <button className="icon-btn flip" onClick={() => go(null)} aria-label={t.back}>
          <BackIcon />
        </button>
        <div className="bar-title">
          <strong>{t.creditsTitle}</strong>
          <span>{t.creditsSub}</span>
        </div>
      </header>
      <div className="reader-body">
        <p className="about-lead">{t.creditsLead}</p>
        {CREDITS.map((g) => (
          <section key={g.en} className="credit-group">
            <h2 className="section">{isAr ? g.ar : g.en}</h2>
            <ul className="credit-list">
              {g.items.map((c) => (
                <li key={c.en}>
                  <strong>{isAr ? c.ar : c.en}</strong>
                  <span>{isAr ? keepTogether(c.byAr) : c.byEn}</span>
                  {c.url && (
                    <a href={c.url} target="_blank" rel="noopener noreferrer" dir="ltr">
                      {c.url.replace(/^https:\/\//, '').replace(/\/$/, '')}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
        <p className="about-lead">{t.creditsRights}</p>
        <p className="about-lead">{t.creditsFree}</p>
      </div>
    </div>
  );
}
