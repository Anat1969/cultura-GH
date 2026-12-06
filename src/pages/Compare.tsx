import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import Breadcrumbs from '@/components/Breadcrumbs';
import FitImage from '@/components/FitImage';
import { Flag } from '@/components/CultureMarks';
import NeedIcon, { needColor } from '@/components/NeedIcon';
import Rich from '@/components/Rich';
import { conceptImage } from '@/components/atlas/ConceptChip';
import { Sheet } from '@/pages/PrintArticle';
import { ThemeDistillation, ThemeGroup, cultureOf, distillTheme, distinctArticles, loadEntry, saveEntry, themeGroups } from '@/lib/atlas';
import { getArticles, syncArticlesFromSupabase } from '@/lib/storage';
import { Article, HUMAN_NEEDS } from '@/types/article';

const SITE = 'https://culturearch.vercel.app';
const MAX_ROWS = 9;

/** The fixed order of needs, so the twelve comparisons read as one series. */
export function orderedThemes(articles: Article[]): ThemeGroup[] {
  const rank = (n: string) => (HUMAN_NEEDS as readonly string[]).indexOf(n);
  return themeGroups(articles).sort((a, b) => rank(a.need) - rank(b.need));
}

/** The headline is counted from the data: how many cultures, how many answers. */
export const compareTitle = (g: ThemeGroup) =>
  g.cultures.length > 1 ? `${g.need}: ${g.cultures.length} תרבויות, ${g.articles.length} תשובות` : `${g.need}: תרבות אחת בספרייה`;

const Label: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color }) => (
  <h3
    className="mb-1.5 border-b pb-0.5 text-[8.5pt] font-bold tracking-wide"
    style={{ color: color ?? 'hsl(0 0% 20%)', borderColor: color ?? 'hsl(0 0% 80%)' }}
  >
    {children}
  </h3>
);

/** The model's row names "מא (Ma)"; the library holds "מא". */
const findArticle = (list: Article[], concept: string) =>
  list.find(a => a.concept === concept) ?? list.find(a => concept.startsWith(a.concept)) ?? list.find(a => concept.includes(a.dimensions.origin.transliteration));

/**
 * One need, every culture that answers it, on one A4 sheet: what they share,
 * what each one stresses and what only it brings, the axes that pull them
 * apart, and what that means for a space. The table rows come from the
 * library; the reading comes from Gemini and says so.
 */
export const CompareSheet: React.FC<{ group: ThemeGroup; data: ThemeDistillation | null }> = ({ group, data }) => {
  const color = needColor(group.need);
  const rows = data?.rows?.length
    ? data.rows.map(r => ({ article: findArticle(group.articles, r.concept), culture: r.culture, concept: r.concept, a: r.emphasis, b: r.unique }))
    : group.articles.map(a => ({ article: a, culture: cultureOf(a), concept: a.concept, a: a.dimensions.origin.literal, b: a.dimensions.practice.how }));
  const shown = rows.slice(0, MAX_ROWS);
  const strip = group.articles.filter(a => conceptImage(a)).slice(0, 6);

  return (
    <article
      className="a4-sheet relative flex flex-col overflow-hidden bg-white text-[9pt] leading-[1.45] text-neutral-900"
      dir="rtl"
      style={{ width: '210mm', height: '297mm', padding: '12mm 13mm 10mm' }}
    >
      <header className="flex items-center justify-between border-b border-neutral-900 pb-1.5 text-[8pt]">
        <span className="font-bold tracking-wide">CultureArch · כתבת השוואה</span>
        <span className="flex items-center gap-1.5" style={{ color }}>
          <NeedIcon need={group.need} size={14} />
          <span className="font-bold">{group.need}</span>
        </span>
      </header>

      {/* Headline and the shared core */}
      <section className="mt-4">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[8pt] text-neutral-500">
          {group.cultures.map(c => {
            const a = group.articles.find(x => cultureOf(x) === c)!;
            return (
              <span key={c} className="inline-flex items-center gap-1">
                <Flag article={a} />
                {c}
              </span>
            );
          })}
        </p>
        <h1 className="mt-2 font-heading text-[26pt] font-bold leading-[1.05]">{compareTitle(group)}</h1>
        {data?.core ? (
          <div className="mt-3 border-r-[3px] pr-3 text-[10.5pt] font-bold leading-snug" style={{ borderColor: color }}>
            <span className="ml-1 font-normal text-neutral-500">המשותף לכולן:</span>
            <Rich as="span" text={data.core} />
          </div>
        ) : (
          <p className="mt-3 text-neutral-400">הקריאה המשותפת עוד לא זוקקה.</p>
        )}
      </section>

      {/* The faces of the need: the images side by side */}
      {strip.length > 0 && (
        <section className="mt-4 grid grid-cols-6 gap-2">
          {strip.map(a => (
            <figure key={a.id} className="min-w-0">
              <FitImage src={conceptImage(a)!} alt={a.concept} className="aspect-square w-full" loading="eager" />
              <figcaption className="mt-0.5 flex items-center gap-1 truncate text-[7.5pt] font-bold">
                <Flag article={a} />
                {a.concept}
              </figcaption>
            </figure>
          ))}
        </section>
      )}

      {/* The comparison itself */}
      <section className="mt-4">
        <Label color={color}>{data?.rows?.length ? 'כל תרבות ומה שהיא מביאה' : 'כל תרבות והמושג שלה'}</Label>
        <table className="w-full table-fixed border-collapse text-[8pt]">
          <thead>
            <tr className="text-right text-[7.5pt] text-neutral-500">
              <th className="w-[19%] pb-1 font-bold">תרבות ומושג</th>
              <th className="w-[40%] pb-1 font-bold">{data?.rows?.length ? 'מה היא מדגישה' : 'פירוש מילולי'}</th>
              <th className="pb-1 font-bold">{data?.rows?.length ? 'מה רק היא מביאה' : 'איך זה נעשה'}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={i} className="border-t border-neutral-200 align-top">
                <td className="py-1 pl-2">
                  <span className="flex items-center gap-1 font-bold">
                    {r.article && <Flag article={r.article} />}
                    <span className="truncate">{r.article?.concept ?? r.concept}</span>
                  </span>
                  <span className="block truncate text-[7.5pt] text-neutral-500">
                    {r.culture}
                    {r.article?.dimensions.origin.script ? ` · ${r.article.dimensions.origin.script}` : ''}
                  </span>
                </td>
                <td className="py-1 pl-3">
                  <span className="line-clamp-2">
                    <Rich as="span" text={r.a} />
                  </span>
                </td>
                <td className="py-1">
                  <span className="line-clamp-2">
                    <Rich as="span" text={r.b} />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length > shown.length && (
          <p className="mt-1 text-[7.5pt] text-neutral-500">ועוד {rows.length - shown.length} באתר.</p>
        )}
      </section>

      {/* Where they part */}
      {data?.tensions?.length ? (
        <section className="mt-4">
          <Label>איפה הן נפרדות</Label>
          <div className="grid grid-cols-3 gap-4">
            {data.tensions.slice(0, 3).map(t => (
              <div key={t.axis} className="min-w-0">
                <p className="font-bold">{t.axis}</p>
                <p className="line-clamp-2 text-[8pt] text-neutral-600">{t.poles}</p>
                <p className="line-clamp-3 text-[8pt]">
                  <Rich as="span" text={t.meaning} />
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* What follows from it */}
      {data && (
        <section className="mt-4 grid grid-cols-[1.618fr_1fr] gap-6">
          <div className="min-w-0">
            <Label color={color}>תובנות</Label>
            <ol className="space-y-1">
              {data.insights.slice(0, 3).map((t, i) => (
                <li key={i} className="line-clamp-3">
                  <strong className="ml-1">{i + 1}.</strong>
                  <Rich as="span" text={t} />
                </li>
              ))}
            </ol>
          </div>
          <div className="min-w-0">
            <Label>מרחב אחד שמחזיק את כולן</Label>
            <ul className="space-y-1">
              {data.design.slice(0, 3).map((t, i) => (
                <li key={i} className="line-clamp-3">
                  <Rich as="span" text={t} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <footer className="mt-auto flex items-end justify-between gap-4 border-t border-neutral-300 pt-1.5 text-[7pt] text-neutral-500">
        <span>
          עובדה: המושגים, התרבויות והתמונות נגזרים מהספרייה. פרשנות: המשותף, ההדגשים, הצירים והתובנות נכתבו בעזרת Gemini מתוך
          המושגים שבטבלה. זה כלי חשיבה, לא מחקר אתנוגרפי.
        </span>
        <span className="shrink-0 text-left" dir="ltr">
          {SITE}/#/compare/{encodeURIComponent(group.need).slice(0, 18)}
        </span>
      </footer>
    </article>
  );
};

const mostlyLatin = (t = '') => (t.match(/[A-Za-z]/g) || []).length > (t.match(/[א-ת]/g) || []).length;

/** A comparison loads its saved reading; one that was never read is distilled now and kept. */
function useThemeReading(group: ThemeGroup | undefined) {
  const [data, setData] = useState<ThemeDistillation | null>(null);
  const [state, setState] = useState<'loading' | 'distilling' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!group) return;
    let alive = true;
    setState('loading');
    setData(null);
    (async () => {
      try {
        const entry = await loadEntry<ThemeDistillation>('theme', group.need);
        const stored = entry.data && (entry.data as ThemeDistillation).rows ? (entry.data as ThemeDistillation) : null;
        // A reading whose core came back in English is read again: the sheet is in Hebrew.
        const saved = stored && !mostlyLatin(stored.core) ? stored : null;
        if (saved || group.articles.length < 2) {
          // fewer than two concepts: nothing to compare yet
          if (alive) {
            setData(saved);
            setState('ready');
          }
          return;
        }
        if (alive) setState('distilling');
        let fresh = await distillTheme(group);
        if (mostlyLatin(fresh.core)) fresh = await distillTheme(group);
        await saveEntry({ ...entry, data: fresh });
        if (alive) {
          setData(fresh);
          setState('ready');
        }
      } catch (e) {
        if (alive) {
          setError(e instanceof Error ? e.message : 'הזיקוק נכשל.');
          setState('error');
        }
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group?.need, group?.articles.length]);

  return { data, state, error };
}

const CompareOne: React.FC<{ group: ThemeGroup; onState?: (s: string) => void }> = ({ group, onState }) => {
  const { data, state, error } = useThemeReading(group);
  useEffect(() => onState?.(state), [state, onState]);
  return (
    <>
      {state === 'distilling' && (
        <p className="container mb-3 max-w-4xl text-sm text-muted-foreground print:hidden">
          מזקק את ההשוואה בפעם הראשונה ושומר אותה, כחמש שניות…
        </p>
      )}
      {state === 'error' && (
        <p className="container mb-3 max-w-4xl text-sm text-destructive print:hidden">{error} הטבלה מוצגת מהספרייה בלבד.</p>
      )}
      <Sheet>
        <CompareSheet group={group} data={data} />
      </Sheet>
    </>
  );
};

const ComparePage: React.FC = () => {
  const { need } = useParams();
  const [params, setParams] = useSearchParams();
  const autoPrint = params.get('print') === '1';
  const [raw, setRaw] = useState<Article[]>(getArticles);

  useEffect(() => {
    void syncArticlesFromSupabase().then(setRaw);
  }, []);

  const groups = useMemo(() => orderedThemes(distinctArticles(raw)), [raw]);
  const list = need ? groups.filter(g => g.need === need) : groups;
  const at = need ? groups.findIndex(g => g.need === need) : -1;
  const prev = at > 0 ? groups[at - 1] : undefined;
  const next = at >= 0 && at < groups.length - 1 ? groups[at + 1] : undefined;
  const title = need ? `השוואה: ${need}` : 'כתבות השוואה - כל הצרכים';
  const [states, setStates] = useState<Record<string, string>>({});
  const ready = list.length > 0 && list.every(g => states[g.need] === 'ready' || states[g.need] === 'error');

  useEffect(() => {
    const prevTitle = document.title;
    document.title = `${title} - CultureArch`;
    return () => {
      document.title = prevTitle;
    };
  }, [title]);

  useEffect(() => {
    if (!autoPrint || !ready) return;
    const t = setTimeout(async () => {
      const imgs = [...document.querySelectorAll<HTMLImageElement>('.a4-sheet img')];
      await Promise.all(imgs.map(i => (i.complete ? null : new Promise(r => { i.onload = i.onerror = r; }))));
      const rest = new URLSearchParams(params);
      rest.delete('print');
      setParams(rest, { replace: true });
      window.print();
    }, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPrint, ready]);

  return (
    <div className="a4-page min-h-screen bg-muted/50 py-6">
      <div className="container mb-5 max-w-4xl print:hidden">
        <Breadcrumbs
          items={[
            { label: 'פתיחה', to: '/open' },
            { label: 'כתבות', to: '/articles?view=compare' },
            { label: need ?? 'כל ההשוואות' },
          ]}
        />
      </div>
      <div className="container mb-5 flex max-w-4xl flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="font-heading text-2xl font-bold">{title}</h1>
          <p className="text-sm text-muted-foreground">
            {list.length > 1 ? `${list.length} כתבות השוואה, כל אחת על דף A4 אחד. ` : 'צורך אחד, כל התרבויות שעונות עליו, על דף A4 אחד. '}
            להורדה: בחלון ההדפסה בוחרים "שמירה כ-PDF".
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => window.print()} disabled={!ready}>
            הורדה והדפסה
          </Button>
          <Button variant="ghost" asChild>
            <Link to="/articles?view=compare">לכל הכתבות</Link>
          </Button>
        </div>
      </div>

      {need && (prev || next) && (
        <nav className="container mb-5 flex max-w-4xl items-center justify-between gap-3 text-sm print:hidden" aria-label="מעבר בין השוואות">
          {prev ? (
            <Link to={`/compare/${encodeURIComponent(prev.need)}`} className="inline-flex items-center gap-2 hover:underline">
              <span aria-hidden>→</span>
              <NeedIcon need={prev.need} size={14} />
              {prev.need}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-xs text-muted-foreground">
            {at + 1} מתוך {groups.length}
          </span>
          {next ? (
            <Link to={`/compare/${encodeURIComponent(next.need)}`} className="inline-flex items-center gap-2 hover:underline">
              {next.need}
              <NeedIcon need={next.need} size={14} />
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
          {list.map(g => (
            <CompareOne key={g.need} group={g} onState={s => setStates(prev => (prev[g.need] === s ? prev : { ...prev, [g.need]: s }))} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ComparePage;
