import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { BASMALA, TRANSLATIONS, arNum, loadTafsir, normalizeArabic, type Quran } from './data';
import { FONTS, TITLE_FONTS, library, settings, toggleBookmark, toggleFavReciter, useStore, type Theme } from './store';
import { strings } from './i18n';
import { RECITERS } from './reciters';
import { start } from './player';
import type { SheetState } from './App';
import { BookmarkIcon, CheckIcon, CloseIcon, CopyIcon, MicIcon, PlayIcon, RepeatIcon, SearchIcon, ShareIcon, StarIcon } from './icons';

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const t = strings(useStore(settings).lang);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.classList.add('no-scroll');
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.classList.remove('no-scroll');
    };
  }, [onClose]);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label={t.close}>
            <CloseIcon />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

function Chips<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className={`chips${options.length > 3 && options.every((o) => o.label.length <= 3) ? ' even' : options.length > 4 ? ' tight' : ''}`}>
      {options.map((o) => (
        <button key={String(o.value)} className={`chip${o.value === value ? ' on' : ''}`} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="field">
      <div className="field-label">{label}</div>
      {children}
    </div>
  );
}

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const cfg = useStore(settings);
  const t = strings(cfg.lang);
  const isAr = cfg.lang === 'ar';
  return (
    <Sheet title={t.settings} onClose={onClose}>
      <div className="preview" lang="ar" dir="rtl">
        {BASMALA}
      </div>
      <Field label={t.fontSize}>
        <input
          type="range"
          min={20}
          max={56}
          step={2}
          value={cfg.fontSize}
          onChange={(e) => settings.set({ fontSize: +e.target.value })}
          aria-label={t.fontSize}
        />
      </Field>
      <Field label={t.font}>
        <div className="font-list">
          {FONTS.map((f) => (
            <button key={f.id} className={`font-opt${cfg.font === f.id ? ' on' : ''}`} aria-pressed={cfg.font === f.id} onClick={() => settings.set({ font: f.id })}>
              <span className="font-sample" style={{ fontFamily: f.family }} lang="ar" dir="rtl">
                ٱلۡحَمۡدُ لِلَّهِ
              </span>
              <span className="font-name">{isAr ? f.ar : f.en}</span>
            </button>
          ))}
        </div>
      </Field>
      <Field label={t.titleFont}>
        <div className="font-list three">
          {TITLE_FONTS.map((f) => (
            <button key={f.id} className={`font-opt${cfg.titleFont === f.id ? ' on' : ''}`} aria-pressed={cfg.titleFont === f.id} onClick={() => settings.set({ titleFont: f.id })}>
              <span className="font-sample" style={{ fontFamily: f.family }} lang="ar" dir="rtl">
                سورة الفاتحة
              </span>
              <span className="font-name">{isAr ? f.ar : f.en}</span>
            </button>
          ))}
        </div>
      </Field>
      <Field label={t.theme}>
        <Chips<Theme>
          value={cfg.theme}
          onChange={(theme) => settings.set({ theme })}
          options={[
            { value: 'auto', label: t.themeAuto },
            { value: 'light', label: t.light },
            { value: 'sepia', label: t.sepia },
            { value: 'dark', label: t.dark },
          ]}
        />
      </Field>
      <Field label={t.view}>
        <Chips
          value={cfg.view}
          onChange={(view) => settings.set({ view })}
          options={[
            { value: 'list' as const, label: t.viewList },
            { value: 'page' as const, label: t.viewPage },
          ]}
        />
      </Field>
      <Field label={t.translation}>
        <select value={cfg.trLang} onChange={(e) => settings.set({ trLang: e.target.value })} aria-label={t.translation}>
          <option value="">{t.none}</option>
          {TRANSLATIONS.map((x) => (
            <option key={x.id} value={x.id}>
              {x.label}
            </option>
          ))}
        </select>
      </Field>
      <label className="switch">
        <span>{t.translit}</span>
        <input type="checkbox" checked={cfg.translit} onChange={(e) => settings.set({ translit: e.target.checked })} />
      </label>
      <label className="switch">
        <span>{t.autoNext}</span>
        <input type="checkbox" checked={cfg.autoNext} onChange={(e) => settings.set({ autoNext: e.target.checked })} />
      </label>
      <Field label={t.language}>
        <Chips
          value={cfg.lang}
          onChange={(lang) => settings.set({ lang })}
          options={[
            { value: 'ar' as const, label: 'العربية' },
            { value: 'en' as const, label: 'English' },
          ]}
        />
      </Field>
      <a className="about-link" href="#/about">
        {t.creditsLink}
      </a>
    </Sheet>
  );
}

export function RecitersSheet({ onClose }: { onClose: () => void }) {
  const cfg = useStore(settings);
  const t = strings(cfg.lang);
  const isAr = cfg.lang === 'ar';
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const nq = normalizeArabic(q);
    const lq = q.trim().toLowerCase();
    // Favorites first, then the usual order.
    const fav = new Set(cfg.favReciters);
    const ordered = [...RECITERS.filter((r) => fav.has(r.id)), ...RECITERS.filter((r) => !fav.has(r.id))];
    if (!lq) return ordered;
    return ordered.filter((r) => r.en.toLowerCase().includes(lq) || (nq && normalizeArabic(r.ar).includes(nq)));
  }, [q, cfg.favReciters]);
  return (
    <Sheet title={t.reciters} onClose={onClose}>
      <label className="search in-sheet">
        <SearchIcon />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchReciter} aria-label={t.searchReciter} />
      </label>
      <ul className="list">
        {list.map((r) => (
          <li key={r.id} className="reciter-row">
            <button
              className={`star${cfg.favReciters.includes(r.id) ? ' on' : ''}`}
              aria-pressed={cfg.favReciters.includes(r.id)}
              aria-label={`${t.favorite}: ${isAr ? r.ar : r.en}`}
              onClick={() => toggleFavReciter(r.id)}
            >
              <StarIcon filled={cfg.favReciters.includes(r.id)} />
            </button>
            <button
              className={`row${cfg.reciter === r.id ? ' selected' : ''}`}
              onClick={() => {
                settings.set({ reciter: r.id });
                onClose();
              }}
            >
              <span className="row-main">
                <span className="row-title">{isAr ? r.ar : r.en}</span>
                <span className="row-sub">{isAr ? r.en : r.ar}</span>
              </span>
              <span className={`tag${r.style ? ' strong' : ''}`}>{t[r.style ?? 'murattal']}</span>
              {cfg.reciter === r.id && (
                <span className="check">
                  <CheckIcon />
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      {list.length === 0 && <p className="empty">{t.noResults}</p>}
    </Sheet>
  );
}

export function MemorizeSheet({
  quran,
  surah,
  from: from0,
  to: to0,
  onClose,
}: {
  quran: Quran;
  surah: number;
  from?: number;
  to?: number;
  onClose: () => void;
}) {
  const cfg = useStore(settings);
  const t = strings(cfg.lang);
  const isAr = cfg.lang === 'ar';
  const num = (n: number) => (isAr ? arNum(n) : String(n));
  const info = quran.surahs[surah - 1];
  const [from, setFrom] = useState(from0 ?? 1);
  const [to, setTo] = useState(to0 ?? info.n);
  const ayahs = Array.from({ length: info.n }, (_, i) => i + 1);
  const rep = (n: number) => ({ value: n, label: n === 0 ? t.endless : num(n) });

  return (
    <Sheet title={t.memorize} onClose={onClose}>
      <p className="hint">
        {isAr ? `سورة ${info.name}` : info.en}. {t.memorizeHint}
      </p>
      <div className="two">
        <Field label={t.from}>
          <select
            value={from}
            onChange={(e) => {
              const v = +e.target.value;
              setFrom(v);
              if (v > to) setTo(v);
            }}
            aria-label={t.from}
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
            onChange={(e) => {
              const v = +e.target.value;
              setTo(v);
              if (v < from) setFrom(v);
            }}
            aria-label={t.to}
          >
            {ayahs.map((a) => (
              <option key={a} value={a}>
                {num(a)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label={t.ayahRepeat}>
        <Chips value={cfg.ayahRepeat} onChange={(ayahRepeat) => settings.set({ ayahRepeat })} options={[1, 2, 3, 5, 7, 10, 0].map(rep)} />
      </Field>
      <Field label={t.rangeRepeat}>
        <Chips value={cfg.rangeRepeat} onChange={(rangeRepeat) => settings.set({ rangeRepeat })} options={[1, 2, 3, 5, 10, 0].map(rep)} />
      </Field>
      <Field label={t.gap}>
        <Chips
          value={cfg.gap}
          onChange={(gap) => settings.set({ gap })}
          options={[
            { value: 0, label: t.gapNone },
            { value: -1, label: t.gapAyah },
            { value: 3, label: `${num(3)} ${t.sec}` },
            { value: 5, label: `${num(5)} ${t.sec}` },
            { value: 10, label: `${num(10)} ${t.sec}` },
          ]}
        />
      </Field>
      <Field label={t.speed}>
        <Chips
          value={cfg.rate}
          onChange={(rate) => settings.set({ rate })}
          options={[0.75, 1, 1.25, 1.5].map((r) => ({ value: r, label: `${r}×` }))}
        />
      </Field>
      <button
        className="btn primary big"
        onClick={() => {
          start({ surah, from, to, memorize: true });
          onClose();
        }}
      >
        <RepeatIcon />
        {t.start}
      </button>
    </Sheet>
  );
}

export function AyahSheet({
  quran,
  surah,
  ayah,
  openSheet,
  onClose,
}: {
  quran: Quran;
  surah: number;
  ayah: number;
  openSheet: (s: SheetState) => void;
  onClose: () => void;
}) {
  const cfg = useStore(settings);
  const lib = useStore(library);
  const t = strings(cfg.lang);
  const isAr = cfg.lang === 'ar';
  const info = quran.surahs[surah - 1];
  const text = quran.verses[surah - 1][ayah - 1];
  const marked = lib.bookmarks.some((b) => b.s === surah && b.a === ayah);
  const [copied, setCopied] = useState(false);
  const [tafsir, setTafsir] = useState<string | null>(null);
  const [tafsirState, setTafsirState] = useState<'closed' | 'loading' | 'open' | 'error'>('closed');
  const showTafsir = () => {
    if (tafsirState === 'open') return setTafsirState('closed');
    setTafsirState('loading');
    loadTafsir().then(
      (all) => {
        setTafsir(all[surah - 1][ayah - 1]);
        setTafsirState('open');
      },
      () => setTafsirState('error'),
    );
  };
  const title = `${isAr ? info.name : info.en} · ${isAr ? arNum(ayah) : ayah}`;

  const copy = async () => {
    const full = `${text}\n[${info.name}: ${ayah}]`;
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(onClose, 700);
    } catch {
      onClose();
    }
  };

  return (
    <Sheet title={title} onClose={onClose}>
      <p className="sheet-ayah" lang="ar" dir="rtl">
        {text}
      </p>
      <button className="tafsir-toggle" onClick={showTafsir} aria-expanded={tafsirState === 'open'}>
        {t.tafsir}
        <span aria-hidden="true">{tafsirState === 'open' ? '−' : '+'}</span>
      </button>
      {tafsirState === 'loading' && <p className="tafsir-text muted">{t.loading}</p>}
      {tafsirState === 'error' && <p className="tafsir-text muted">{t.tafsirError}</p>}
      {tafsirState === 'open' && (
        <p className="tafsir-text" lang="ar" dir="rtl">
          {tafsir}
        </p>
      )}
      <div className="actions">
        <button
          className="action"
          onClick={() => {
            start({ surah, from: ayah, basmala: false });
            onClose();
          }}
        >
          <PlayIcon />
          {t.playFromHere}
        </button>
        <button
          className="action"
          onClick={() => {
            start({ surah, from: ayah, to: ayah, memorize: true });
            onClose();
          }}
        >
          <RepeatIcon />
          {t.repeatThis}
        </button>
        <button className="action" onClick={() => openSheet({ kind: 'recite', surah, from: ayah })}>
          <MicIcon />
          {t.recite}
        </button>
        <button className="action" onClick={() => openSheet({ kind: 'memorize', surah, from: ayah })}>
          <RepeatIcon />
          {t.memorizeFromHere}
        </button>
        <button
          className="action"
          onClick={() => {
            toggleBookmark(surah, ayah);
            onClose();
          }}
        >
          <BookmarkIcon filled={marked} />
          {marked ? t.removeBookmark : t.addBookmark}
        </button>
        {typeof navigator.share === 'function' && (
          <button
            className="action"
            onClick={() => {
              navigator.share({ text: `${text}\n[${info.name}: ${ayah}]` }).catch(() => undefined);
              onClose();
            }}
          >
            <ShareIcon />
            {t.share}
          </button>
        )}
        <button className="action" onClick={copy}>
          {copied ? <CheckIcon /> : <CopyIcon />}
          {copied ? t.copied : t.copy}
        </button>
      </div>
    </Sheet>
  );
}
