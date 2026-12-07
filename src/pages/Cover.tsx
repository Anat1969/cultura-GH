import React, { useEffect, useMemo, useRef, useState } from 'react';
import FitImage from '@/components/FitImage';
import { Flag } from '@/components/CultureMarks';
import NeedIcon, { needColor } from '@/components/NeedIcon';
import { conceptImage } from '@/components/atlas/ConceptChip';
import { cultureOf, distinctArticles } from '@/lib/atlas';
import { getArticles, syncArticlesFromSupabase } from '@/lib/storage';
import { Article } from '@/types/article';

const MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const TURN_MS = 7000;

/** A Hebrew reader already holds the Hebrew and Jewish words: the cover shows the ones without translation. */
const foreign = (a: Article) =>
  !!conceptImage(a) && !/יהוד|עבר|ישראל/.test(a.dimensions.origin.culture) && !/[א-ת]/.test(a.dimensions.origin.script || '');

/**
 * The cover art, built from the library: a magazine cover where the lens
 * stops on one word at a time. Behind it, every word of the library in its
 * own script drifts like a field of type; in front, the word, its meaning and
 * its image, side by side and never on top of each other; under them the
 * contact sheet of every image. The lens turns every 7 seconds, waits while
 * the pointer rests on it, and stands still for reduced motion.
 */
const CoverArt: React.FC<{ words: Article[]; all: Article[]; issue: string }> = ({ words, all, issue }) => {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (still || paused || words.length < 2) return;
    const t = setInterval(() => setI(n => (n + 1) % words.length), TURN_MS);
    return () => clearInterval(t);
  }, [still, paused, words.length]);

  const w = words[i % Math.max(1, words.length)];
  const field = useMemo(() => all.map(a => a.dimensions.origin.script).filter(Boolean), [all]);
  const rows = useMemo(() => [0, 1, 2, 3, 4, 5].map(r => field.filter((_, k) => k % 6 === r)), [field]);

  if (!w) return <div slot="art" className="bg-white" />;
  const d = w.dimensions;
  const color = needColor(d.humanNeed);

  return (
    <div
      slot="art"
      className="cover-art overflow-hidden bg-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label={`כריכה: ${w.concept}`}
    >
      {/* The field of type: every word of the library, in its own script */}
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-around overflow-hidden py-4 opacity-[0.05]" aria-hidden dir="ltr">
        {rows.map((row, r) => (
          <div key={r} className={`flex w-max gap-10 whitespace-nowrap font-heading ${still ? '' : r % 2 ? 'cover-drift-rev' : 'cover-drift'}`}
            style={{ fontSize: `${28 + (r % 3) * 18}px` }}>
            {[...row, ...row].map((s, k) => (
              <span key={k}>{s}</span>
            ))}
          </div>
        ))}
      </div>

      <div className="relative flex h-full flex-col p-[4%]">
        {/* Masthead */}
        <div className="flex items-baseline justify-between border-b-2 border-neutral-900 pb-2">
          <span className="font-heading text-[clamp(22px,3.2vw,46px)] font-bold leading-none tracking-tight">CultureArch</span>
          <span className="text-left text-[11px] leading-tight text-neutral-500">
            {issue}
            <br />
            מילים שאין להן תרגום
          </span>
        </div>

        {/* The word on the cover: image and type side by side */}
        <div key={w.id} className="cover-in flex min-h-0 flex-1 items-center gap-[5%] py-[4%]">
          <div className="w-[54%] shrink-0 max-sm:w-[48%]">
            <FitImage src={conceptImage(w)!} alt={w.concept} className="aspect-square w-full shadow-[0_24px_50px_-24px_hsl(0_0%_0%/0.55)]" loading="eager" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-xs text-neutral-500">
              <Flag article={w} />
              {cultureOf(w)}
            </p>
            <p className="mt-2 break-words font-heading text-[clamp(30px,6.4vw,104px)] leading-[0.95]" dir="auto">
              {d.origin.script}
            </p>
            <p className="mt-1 text-[clamp(13px,1.1vw,17px)] italic text-neutral-500" dir="ltr">
              {d.origin.transliteration}
            </p>
            <p className="mt-4 border-r-[3px] pr-3 text-[clamp(16px,1.5vw,24px)] font-bold leading-snug" style={{ borderColor: color }}>
              {d.origin.literal}
            </p>
            <p className="mt-3 flex items-center gap-1.5 text-xs" style={{ color }}>
              <NeedIcon need={d.humanNeed} size={16} />
              <span className="font-bold">{d.humanNeed}</span>
            </p>
          </div>
        </div>

        {/* The contact sheet: every face of the issue, the current one marked */}
        <div className="flex gap-1 overflow-hidden max-sm:hidden" role="tablist" aria-label="כל המילים בגיליון">
          {words.map((a, k) => (
            <button
              key={a.id}
              role="tab"
              aria-selected={k === i}
              aria-label={a.concept}
              title={a.concept}
              onClick={() => setI(k)}
              className={`h-7 w-7 shrink-0 overflow-hidden transition-all ${k === i ? 'scale-110 opacity-100 ring-2 ring-neutral-900' : 'opacity-45 hover:opacity-100'}`}
            >
              <img src={conceptImage(a)!} alt="" loading="lazy" className="h-full w-full object-contain" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/**
 * The cover (כריכה): the shared <app-cover> frame, with this app's content
 * and its own art. It feels before it explains; "פתיחה" leads on.
 */
const CoverPage: React.FC = () => {
  const ref = useRef<HTMLElement>(null);
  const [raw, setRaw] = useState<Article[]>(getArticles);

  useEffect(() => {
    void syncArticlesFromSupabase().then(setRaw);
  }, []);

  const all = useMemo(() => distinctArticles(raw), [raw]);
  // A fixed shuffle per day: the cover changes from day to day, not from click to click.
  const words = useMemo(() => {
    const seed = Math.floor(Date.now() / 86_400_000);
    return all
      .filter(foreign)
      .map((a, k) => ({ a, r: Math.sin(seed * 9301 + k * 49297) }))
      .sort((x, y) => x.r - y.r)
      .map(x => x.a);
  }, [all]);
  const cultures = useMemo(() => new Set(all.map(cultureOf)).size, [all]);
  const needs = useMemo(() => new Set(all.map(a => a.dimensions.humanNeed).filter(Boolean)).size, [all]);
  const now = new Date();
  const issue = `גיליון ${MONTHS[now.getMonth()]} ${now.getFullYear()}`;

  useEffect(() => {
    const el = ref.current as (HTMLElement & { config?: unknown }) | null;
    if (!el) return;
    el.config = {
      name: 'CultureArch',
      subtitle: 'מרחבי תרבות',
      kicker: [issue, `${all.length} מילים · ${cultures} תרבויות · ${needs} צרכים`],
      haiku: ['מילה בלי תרגום', 'נושאת בתוכה חדר', 'ואנחנו נכנסים'],
      vision: 'יש מילים שאין להן תרגום, **ויש להן מקום**.',
      goal: `לקרוא **${all.length}** מילים מ-**${cultures}** תרבויות, להבין במה הן שונות, ולתרגם כל אחת למרחב חי בישראל.`,
      open: { label: 'פתיחה', href: '#/open' },
      video: {
        src: `${import.meta.env.BASE_URL}video/cover-film.mp4`,
        poster: `${import.meta.env.BASE_URL}video/cover-film-poster.jpg`,
        caption: 'דקה אחת: ממילה אחת אל מרחב חי. קול: Gemini, מוזיקה מקורית.',
      },
      share: { title: 'CultureArch · מרחבי תרבות', text: 'יש מילים שאין להן תרגום, ויש להן מקום.' },
      credit: 'השראה: המילון האטימולוגי, וטקסט הקיר במוזיאון.',
      palette: { ink: '#141414', paper: '#ffffff', accent: '#3a3a3a', marker: '#FFE45C' },
    };
  }, [all.length, cultures, needs, issue]);

  return (
    <div className="container max-w-7xl px-4">
      <app-cover ref={ref}>
        <CoverArt words={words} all={all} issue={issue} />
      </app-cover>
    </div>
  );
};

export default CoverPage;
