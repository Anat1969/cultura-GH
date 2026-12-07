import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import Breadcrumbs from '@/components/Breadcrumbs';
import FitImage from '@/components/FitImage';
import { Flag } from '@/components/CultureMarks';
import NeedIcon, { needColor } from '@/components/NeedIcon';
import Rich from '@/components/Rich';
import { conceptImage } from '@/components/atlas/ConceptChip';
import { civilizationOf } from '@/data/civilizations';
import { languageOf, ORDER_LABEL } from '@/data/languages';
import { countryCode } from '@/data/geo';
import { cultureOf, distinctArticles } from '@/lib/atlas';
import { getArticles, syncArticlesFromSupabase } from '@/lib/storage';
import { Article, HUMAN_NEEDS, practiceLabels } from '@/types/article';

export const needRank = (a: Article) => {
  const i = (HUMAN_NEEDS as readonly string[]).indexOf(a.dimensions.humanNeed);
  return i < 0 ? HUMAN_NEEDS.length : i;
};

const SITE = 'https://culturearch.vercel.app';
const yearLabel = (y: number) => (y < 0 ? `${Math.abs(y)} לפנה״ס` : String(y));

/** The same need answered elsewhere: one concept per other culture, the ones with images first. */
function parallels(article: Article, all: Article[], max = 5): Article[] {
  const own = cultureOf(article);
  const seen = new Set<string>([own]);
  return all
    .filter(a => a.id !== article.id && a.dimensions.humanNeed === article.dimensions.humanNeed)
    .sort((a, b) => Number(!!conceptImage(b)) - Number(!!conceptImage(a)))
    .filter(a => {
      const c = cultureOf(a);
      if (seen.has(c)) return false;
      seen.add(c);
      return true;
    })
    .slice(0, max);
}

const Label: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color }) => (
  <h3
    className="mb-1 border-b pb-0.5 text-[8.5pt] font-bold tracking-wide"
    style={{ color: color ?? 'hsl(0 0% 20%)', borderColor: color ?? 'hsl(0 0% 80%)' }}
  >
    {children}
  </h3>
);

/**
 * One concept on one A4 sheet, read from the wide cultural angle: the word and
 * where it comes from, what it says about the people who made it, the same
 * need in other cultures, the deep civilization and the language around it,
 * and the bridge to Israel. Facts carry their source; model readings say so.
 */
export const A4Article: React.FC<{ article: Article; all: Article[] }> = ({ article, all }) => {
  const d = article.dimensions;
  const o = d.origin;
  const need = d.humanNeed;
  const color = needColor(need);
  const img = conceptImage(article);
  const code = countryCode(o);
  const civ = code ? civilizationOf(code, o.culture) : undefined;
  const lang = languageOf(o);
  const others = parallels(article, all);
  const when = [o.era, typeof o.year === 'number' ? `(${yearLabel(o.year)})` : ''].filter(Boolean).join(' ');

  return (
    <article
      className="a4-sheet relative flex flex-col overflow-hidden bg-white text-[9.5pt] leading-[1.5] text-neutral-900"
      dir="rtl"
      style={{ width: '210mm', height: '297mm', padding: '12mm 13mm 10mm' }}
    >
      {/* Running head */}
      <header className="flex items-center justify-between border-b border-neutral-900 pb-1.5 text-[8pt]">
        <span className="font-bold tracking-wide">CultureArch · אטלס תרבויות</span>
        <span className="flex items-center gap-1.5" style={{ color }}>
          <NeedIcon need={need} size={14} />
          <span className="font-bold">{need}</span>
        </span>
      </header>

      {/* Title: the word, its script and its place, then the standfirst */}
      <section className="mt-4 grid grid-cols-[1.618fr_1fr] gap-6">
        <div className="min-w-0">
          <p className="text-[8.5pt] text-neutral-500">
            <span className="inline-flex items-center gap-1.5">
              {code && <Flag code={code} />}
              {cultureOf(article)}
              {o.place ? ` · ${o.place}` : ''}
              {when ? ` · ${when}` : ''}
            </span>
          </p>
          <h1 className="mt-1 font-heading text-[30pt] font-bold leading-[1.05]">{article.concept}</h1>
          <p className="mt-1 flex items-baseline gap-3">
            <span className="text-[20pt] leading-none" dir="auto">
              {o.script}
            </span>
            <span className="text-[10pt] italic text-neutral-600" dir="ltr">
              {o.transliteration}
            </span>
          </p>
          {o.literal && (
            <p className="mt-2 text-[10pt]">
              <span className="text-neutral-500">פירוש מילולי: </span>
              <strong>{o.literal}</strong>
            </p>
          )}
          {d.lede && (
            <p className="mt-3 border-r-[3px] pr-3 text-[11.5pt] font-bold leading-snug" style={{ borderColor: color }}>
              <Rich as="span" text={d.lede} />
            </p>
          )}
          <div className="mt-3">
            <Label color={color}>המהות</Label>
            <Rich text={d.insight} className="max-h-[44mm] overflow-hidden text-[9.5pt]" />
          </div>
        </div>

        <div className="min-w-0">
          {img ? (
            <FitImage src={img} alt={article.concept} mode="natural" loading="eager" />
          ) : (
            <div className="flex aspect-square items-center justify-center bg-neutral-100 text-[40pt]" dir="auto">
              {o.script}
            </div>
          )}
          {d.proverb && (
            <p className="mt-2 text-[9pt] italic leading-snug text-neutral-700">
              {d.proverb}
              <span className="block text-[7pt] not-italic text-neutral-400">שורה ברוח המושג, לא פתגם מקורי</span>
            </p>
          )}
        </div>
      </section>

      {/* Where it comes from and what the language carries */}
      <section className="mt-4 grid grid-cols-2 gap-6">
        <div className="min-w-0">
          <Label>מקור המילה</Label>
          {o.story ? <Rich as="span" text={o.story} className="line-clamp-[6]" /> : <p className="text-neutral-400">עוד לא נאסף מקור.</p>}
          {o.figure && (
            <p className="mt-1 text-[8.5pt]">
              <span className="text-neutral-500">דמות: </span>
              {o.figure}
            </p>
          )}
        </div>
        <div className="min-w-0">
          <Label>הלשון</Label>
          {o.lang?.insight && <Rich as="span" text={o.lang.insight} className="block font-bold" />}
          {o.lang?.untranslatable && <Rich as="span" text={o.lang.untranslatable} className="line-clamp-3" />}
          {lang ? (
            <p className="mt-1 text-[8.5pt] text-neutral-700">
              {lang.he}: {lang.script}, סדר {ORDER_LABEL[lang.order]}
              {lang.context ? `, הקשר ${lang.context}` : ''}. {lang.trait}
            </p>
          ) : (
            !o.lang?.insight && <p className="text-neutral-400">אין עדיין נתוני שפה.</p>
          )}
        </div>
      </section>

      {/* The wide view: the same need in other cultures */}
      <section className="mt-4">
        <Label color={color}>אותו צורך, תרבויות אחרות</Label>
        {others.length ? (
          <div className="grid grid-cols-5 gap-3">
            {others.map(a => {
              const im = conceptImage(a);
              return (
                <div key={a.id} className="min-w-0">
                  {im ? (
                    <FitImage src={im} alt={a.concept} className="aspect-square w-full" loading="eager" />
                  ) : (
                    <div className="flex aspect-square items-center justify-center bg-neutral-100 text-[16pt]" dir="auto">
                      {a.dimensions.origin.script}
                    </div>
                  )}
                  <p className="mt-1 flex items-center gap-1 truncate text-[8.5pt] font-bold">
                    <Flag article={a} />
                    {a.concept}
                  </p>
                  <p className="line-clamp-2 text-[7.5pt] leading-snug text-neutral-600">{a.dimensions.origin.literal}</p>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-neutral-400">עוד אין בספרייה תרבות אחרת שעונה על {need}.</p>
        )}
      </section>

      {/* Practice and the deep root */}
      <section className="mt-4 grid grid-cols-[1.618fr_1fr] gap-6">
        <div className="min-w-0">
          <Label>בחיים עצמם</Label>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
            {(Object.keys(practiceLabels) as (keyof typeof practiceLabels)[]).map(k =>
              d.practice[k] ? (
                <React.Fragment key={k}>
                  <dt className="font-bold text-neutral-500">{practiceLabels[k]}</dt>
                  <dd className="line-clamp-2">{d.practice[k]}</dd>
                </React.Fragment>
              ) : null
            )}
          </dl>
        </div>
        <div className="min-w-0">
          <Label>השורש העתיק</Label>
          {civ ? (
            <>
              <p className="font-bold">
                <span className="ml-1.5 inline-block h-2.5 w-2.5 align-middle" style={{ background: civ.color }} aria-hidden />
                {civ.name}: {civ.archetype}
              </p>
              <p className="line-clamp-4 text-[8.5pt]">{civ.insight}</p>
            </>
          ) : (
            <p className="text-neutral-400">אין קו ישיר לאחת מאחת־עשרה הציוויליזציות של ARCHITAIP.</p>
          )}
        </div>
      </section>

      {/* The bridge to Israel */}
      {d.interpretation?.length > 0 && (
        <section className="mt-4">
          <Label>הגשר לתרבות המקומית{d.spaceName ? `: ${d.spaceName}` : ''}</Label>
          <ol className="grid grid-cols-2 gap-x-6 gap-y-1">
            {d.interpretation.slice(0, 4).map((t, i) => (
              <li key={i} className="line-clamp-2">
                <strong className="ml-1">{i + 1}.</strong>
                <Rich as="span" text={t} />
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Sources and levels of knowledge */}
      <footer className="mt-auto flex items-end justify-between gap-4 border-t border-neutral-300 pt-1.5 text-[7pt] text-neutral-500">
        <span>
          עובדה: מקור המילה {o.basis === 'wikipedia' ? 'על פי ויקיפדיה' : 'הערכת מודל, לא אומתה'}
          {o.lang?.basis ? `; מבנה המילה ${o.lang.basis === 'wiktionary' ? 'על פי ויקימילון' : 'הערכת מודל'}` : ''}
          {lang ? '; נתוני השפה מ-WALS ומאלפביתים רשמיים' : ''}. פרשנות: המהות, הגשר והשורה ברוח המושג נכתבו בעזרת
          Gemini.
          {o.source && (
            <span className="block truncate" dir="ltr">
              {o.source}
            </span>
          )}
        </span>
        <span className="shrink-0 text-left" dir="ltr">
          {SITE}/#/article/{article.id.slice(0, 8)}
        </span>
      </footer>
    </article>
  );
};

/** Scales the sheet down to the screen width; on paper it prints at full size. */
export const Sheet: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => setScale(Math.min(1, (window.innerWidth - 24) / 794));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  return (
    <div className="a4-frame mx-auto" style={{ width: 794 * scale, height: 1123 * scale }}>
      <div
        className="a4-scale origin-top-right shadow-[0_20px_50px_-20px_hsl(0_0%_0%/0.35)]"
        style={{ transform: `scale(${scale})`, width: 794 }}
      >
        {children}
      </div>
    </div>
  );
};

const PrintArticlePage: React.FC = () => {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const need = params.get('need');
  const autoPrint = params.get('print') === '1';
  const [raw, setRaw] = useState<Article[]>(getArticles);

  useEffect(() => {
    void syncArticlesFromSupabase().then(setRaw);
  }, []);

  const all = useMemo(() => distinctArticles(raw), [raw]);
  // One reading order for the whole collection: by need, then by name.
  const ordered = useMemo(
    () =>
      // Same order as the articles page: the needs in their fixed order, then by name.
      [...all].sort((a, b) => needRank(a) - needRank(b) || a.concept.localeCompare(b.concept, 'he')),
    [all]
  );
  const list = useMemo(() => {
    if (id) {
      const one = raw.find(a => a.id === id);
      return one ? [one] : [];
    }
    return ordered.filter(a => !need || a.dimensions.humanNeed === need);
  }, [id, need, raw, ordered]);
  const at = id ? ordered.findIndex(a => a.id === id) : -1;
  const prev = at > 0 ? ordered[at - 1] : undefined;
  const next = at >= 0 && at < ordered.length - 1 ? ordered[at + 1] : undefined;

  // "הורדה כ-PDF" from the articles page: open the print window once the images are in.
  useEffect(() => {
    if (!autoPrint || !list.length) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      const imgs = [...document.querySelectorAll<HTMLImageElement>('.a4-sheet img')];
      await Promise.all(imgs.map(i => (i.complete ? null : new Promise(r => { i.onload = i.onerror = r; }))));
      if (cancelled) return;
      const rest = new URLSearchParams(params);
      rest.delete('print');
      setParams(rest, { replace: true });
      window.print();
    }, 600);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPrint, list.length]);

  const title = id ? list[0]?.concept : need ? `כתבות A4 - ${need}` : 'כתבות A4 - כל המושגים';

  useEffect(() => {
    if (!title) return;
    const prev = document.title;
    // The saved PDF takes the page title as its file name.
    document.title = `${title} - CultureArch`;
    return () => {
      document.title = prev;
    };
  }, [title]);

  return (
    <div className="a4-page min-h-screen bg-muted/50 py-6">
      <div className="container mb-5 max-w-4xl print:hidden">
        <Breadcrumbs
          items={[
            { label: 'פתיחה', to: '/open' },
            { label: 'כתבות', to: '/articles' },
            ...(id && list[0] ? [{ label: list[0].concept }] : need ? [{ label: need }] : [{ label: 'כל הכתבות' }]),
          ]}
        />
      </div>
      <div className="container mb-5 flex max-w-4xl flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="font-heading text-2xl font-bold">{title ?? 'כתבה לא נמצאה'}</h1>
          <p className="text-sm text-muted-foreground">
            {list.length > 1 ? `${list.length} כתבות, כל אחת על דף A4 אחד. ` : 'דף A4 אחד, ערוך להדפסה. '}
            בחלון ההדפסה בוחרים "שמירה כ-PDF" להורדה, בלי שוליים.
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => window.print()} disabled={!list.length}>
            הורדה והדפסה
          </Button>
          <Button variant="ghost" asChild>
            <Link to="/articles">לכל הכתבות</Link>
          </Button>
        </div>
      </div>

      {id && (prev || next) && (
        <nav className="container mb-5 flex max-w-4xl items-center justify-between gap-3 text-sm print:hidden" aria-label="מעבר בין כתבות">
          {prev ? (
            <Link to={`/print/${prev.id}`} className="inline-flex min-w-0 items-center gap-2 hover:underline">
              <span aria-hidden>→</span>
              <NeedIcon need={prev.dimensions.humanNeed} size={14} />
              <span className="truncate">{prev.concept}</span>
            </Link>
          ) : (
            <span />
          )}
          <span className="shrink-0 text-xs text-muted-foreground">
            {at + 1} מתוך {ordered.length}
          </span>
          {next ? (
            <Link to={`/print/${next.id}`} className="inline-flex min-w-0 items-center gap-2 hover:underline">
              <span className="truncate">{next.concept}</span>
              <NeedIcon need={next.dimensions.humanNeed} size={14} />
              <span aria-hidden>←</span>
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}

      {!list.length ? (
        <p className="py-20 text-center text-muted-foreground">טוען…</p>
      ) : (
        <div className="space-y-8 print:space-y-0">
          {list.map(a => (
            <Sheet key={a.id}>
              <A4Article article={a} all={all} />
            </Sheet>
          ))}
        </div>
      )}
    </div>
  );
};

export default PrintArticlePage;
