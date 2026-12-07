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
import { civilizationOf } from '@/data/civilizations';
import { languageOf, ORDER_LABEL } from '@/data/languages';
import { countryCode } from '@/data/geo';
import { CultureDistillation, CultureProfile, cultureProfiles, distillCulture, distinctArticles, loadEntry, saveEntry } from '@/lib/atlas';
import { getArticles, syncArticlesFromSupabase } from '@/lib/storage';
import { Article } from '@/types/article';

const SITE = 'https://culturearch.vercel.app';
const mostlyLatin = (t = '') => (t.match(/[A-Za-z]/g) || []).length > (t.match(/[א-ת]/g) || []).length;

/** The headline is counted from the library. */
export const portraitTitle = (p: CultureProfile) =>
  `${p.culture}: ${p.articles.length} ${p.articles.length === 1 ? 'מושג' : 'מושגים'}, ${p.needs.length} ${p.needs.length === 1 ? 'צורך' : 'צרכים'}`;

/** Portraits read in alphabetical order, so the series is easy to find in. */
export const orderedProfiles = (articles: Article[]) =>
  cultureProfiles(articles).sort((a, b) => a.culture.localeCompare(b.culture, 'he'));

const Label: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color }) => (
  <h3
    className="mb-1.5 border-b pb-0.5 text-[8.5pt] font-bold tracking-wide"
    style={{ color: color ?? 'hsl(0 0% 20%)', borderColor: color ?? 'hsl(0 0% 80%)' }}
  >
    {children}
  </h3>
);

/**
 * One culture against all the others in the library, on one A4 sheet: its
 * essence, its signatures, how its answer to each need differs from the
 * others', what it leaves unanswered, its deep root and its language.
 */
export const PortraitSheet: React.FC<{ profile: CultureProfile; data: CultureDistillation | null; total: number }> = ({ profile, data, total }) => {
  const first = profile.articles[0];
  const o = first.dimensions.origin;
  const code = countryCode(o);
  const civ = code ? civilizationOf(code, o.culture) : undefined;
  const lang = languageOf(o);
  const faces = profile.articles.slice(0, 5);

  return (
    <article
      className="a4-sheet relative flex flex-col overflow-hidden bg-white text-[9pt] leading-[1.45] text-neutral-900"
      dir="rtl"
      style={{ width: '210mm', height: '297mm', padding: '12mm 13mm 10mm' }}
    >
      <header className="flex items-center justify-between border-b border-neutral-900 pb-1.5 text-[8pt]">
        <span className="font-bold tracking-wide">CultureArch · דיוקן תרבות</span>
        <span className="flex items-center gap-1.5 font-bold">
          {code && <Flag code={code} />}
          {profile.culture}
        </span>
      </header>

      <section className="mt-4">
        <p className="flex flex-wrap items-center gap-3 text-[8pt] text-neutral-500">
          {profile.needs.map(n => (
            <span key={n} className="inline-flex items-center gap-1" style={{ color: needColor(n) }}>
              <NeedIcon need={n} size={12} title={false} />
              {n}
            </span>
          ))}
        </p>
        <h1 className="mt-2 font-heading text-[26pt] font-bold leading-[1.05]">{portraitTitle(profile)}</h1>
        <p className="mt-1 text-[8.5pt] text-neutral-500">
          מול {total - profile.articles.length} מושגים של תרבויות אחרות בספרייה · ייחודיות {Math.round(profile.rarity * 100)}%
        </p>
        {data?.essence ? (
          <div className="mt-3 border-r-[3px] border-neutral-900 pr-3 text-[10.5pt] font-bold leading-snug">
            <span className="ml-1 font-normal text-neutral-500">המהות:</span>
            <Rich as="span" text={data.essence} />
          </div>
        ) : (
          <p className="mt-3 text-neutral-400">הדיוקן עוד לא זוקק.</p>
        )}
      </section>

      {/* Its words, with their faces */}
      <section className="mt-4 grid grid-cols-5 gap-2">
        {faces.map(a => {
          const im = conceptImage(a);
          return (
            <figure key={a.id} className="min-w-0">
              {im ? (
                <FitImage src={im} alt={a.concept} className="aspect-square w-full" loading="eager" />
              ) : (
                <div className="flex aspect-square items-center justify-center bg-neutral-100 text-[16pt]" dir="auto">
                  {a.dimensions.origin.script}
                </div>
              )}
              <figcaption className="mt-0.5 truncate text-[8pt] font-bold">
                {a.concept} <span className="font-normal text-neutral-500" dir="auto">{a.dimensions.origin.script}</span>
              </figcaption>
              <p className="line-clamp-2 text-[7pt] leading-snug text-neutral-600">{a.dimensions.origin.literal}</p>
            </figure>
          );
        })}
      </section>

      {data?.signatures?.length ? (
        <section className="mt-4">
          <Label>החתימות שלה</Label>
          <div className="grid grid-cols-3 gap-4">
            {data.signatures.slice(0, 3).map(s => (
              <div key={s.trait} className="min-w-0">
                <p className="font-bold">{s.trait}</p>
                <p className="line-clamp-3 text-[8pt] text-neutral-700">
                  <Rich as="span" text={s.evidence} />
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {data?.rows?.length ? (
        <section className="mt-4">
          <Label>התשובה שלה מול האחרות</Label>
          <table className="w-full table-fixed border-collapse text-[8pt]">
            <thead>
              <tr className="text-right text-[7.5pt] text-neutral-500">
                <th className="w-[14%] pb-1 font-bold">צורך</th>
                <th className="w-[29%] pb-1 font-bold">התשובה כאן</th>
                <th className="w-[29%] pb-1 font-bold">אצל אחרות</th>
                <th className="pb-1 font-bold">ההבדל המכריע</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.slice(0, 6).map(r => (
                <tr key={r.need} className="border-t border-neutral-200 align-top">
                  <td className="py-1 pl-2">
                    <span className="inline-flex items-center gap-1 font-bold" style={{ color: needColor(r.need) }}>
                      <NeedIcon need={r.need} size={11} title={false} />
                      {r.need}
                    </span>
                  </td>
                  <td className="py-1 pl-2"><span className="line-clamp-3"><Rich as="span" text={r.ownAnswer} /></span></td>
                  <td className="py-1 pl-2"><span className="line-clamp-3"><Rich as="span" text={r.othersAnswer} /></span></td>
                  <td className="py-1"><span className="line-clamp-3 font-bold"><Rich as="span" text={r.difference} /></span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {data && (
        <section className="mt-4 grid grid-cols-[1.618fr_1fr] gap-6">
          <div className="min-w-0">
            <Label>תובנות</Label>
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
            <Label>מה אין לה בספרייה</Label>
            {data.blindSpots.length ? (
              <ul className="space-y-1">
                {data.blindSpots.slice(0, 3).map(b => (
                  <li key={b.need} className="line-clamp-2">
                    <strong className="ml-1">{b.need}:</strong>
                    <Rich as="span" text={b.note} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-neutral-400">אין.</p>
            )}
          </div>
        </section>
      )}

      <section className="mt-4 grid grid-cols-2 gap-6">
        <div className="min-w-0">
          <Label>השורש העתיק</Label>
          {civ ? (
            <p className="line-clamp-3 text-[8.5pt]">
              <span className="ml-1 inline-block h-2.5 w-2.5 align-middle" style={{ background: civ.color }} aria-hidden /><strong>{civ.name}: {civ.archetype}.</strong> {civ.insight}
            </p>
          ) : (
            <p className="text-neutral-400">אין קו ישיר לאחת מאחת־עשרה הציוויליזציות של ARCHITAIP.</p>
          )}
        </div>
        <div className="min-w-0">
          <Label>הלשון</Label>
          {lang ? (
            <p className="line-clamp-3 text-[8.5pt]">
              <strong>{lang.he}</strong>: {lang.script}, סדר {ORDER_LABEL[lang.order]}
              {lang.context ? `, הקשר ${lang.context}` : ''}. {lang.trait}
            </p>
          ) : (
            <p className="text-neutral-400">אין עדיין נתוני שפה.</p>
          )}
        </div>
      </section>

      <footer className="mt-auto flex items-end justify-between gap-4 border-t border-neutral-300 pt-1.5 text-[7pt] text-neutral-500">
        <span>
          עובדה: המושגים, התמונות והמספרים נגזרים מהספרייה; נתוני השפה מ-WALS ומאלפביתים רשמיים. פרשנות: המהות, החתימות,
          ההבדלים והתובנות נכתבו בעזרת Gemini מתוך הספרייה בלבד, ולכן מה שחסר בה חסר גם כאן.
        </span>
        <span className="shrink-0 text-left" dir="ltr">
          {SITE}/#/portrait
        </span>
      </footer>
    </article>
  );
};

function usePortrait(profile: CultureProfile | undefined, all: Article[]) {
  const [data, setData] = useState<CultureDistillation | null>(null);
  const [state, setState] = useState<'loading' | 'distilling' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!profile) return;
    let alive = true;
    setState('loading');
    setData(null);
    (async () => {
      try {
        const entry = await loadEntry<CultureDistillation>('culture', profile.culture);
        const stored = entry.data && (entry.data as CultureDistillation).rows ? (entry.data as CultureDistillation) : null;
        const saved = stored && !mostlyLatin(stored.essence) ? stored : null;
        if (saved) {
          if (alive) {
            setData(saved);
            setState('ready');
          }
          return;
        }
        if (alive) setState('distilling');
        let fresh = await distillCulture(profile, all);
        if (mostlyLatin(fresh.essence)) fresh = await distillCulture(profile, all);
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
  }, [profile?.culture, profile?.articles.length]);

  return { data, state, error };
}

const PortraitOne: React.FC<{ profile: CultureProfile; all: Article[]; onState: (s: string) => void }> = ({ profile, all, onState }) => {
  const { data, state, error } = usePortrait(profile, all);
  useEffect(() => onState(state), [state, onState]);
  return (
    <>
      {state === 'distilling' && (
        <p className="container mb-3 max-w-4xl text-sm text-muted-foreground print:hidden">מזקק את הדיוקן בפעם הראשונה ושומר אותו, כעשר שניות…</p>
      )}
      {state === 'error' && <p className="container mb-3 max-w-4xl text-sm text-destructive print:hidden">{error}</p>}
      <Sheet>
        <PortraitSheet profile={profile} data={data} total={all.length} />
      </Sheet>
    </>
  );
};

const PortraitPage: React.FC = () => {
  const { culture } = useParams();
  const [params, setParams] = useSearchParams();
  const autoPrint = params.get('print') === '1';
  const [raw, setRaw] = useState<Article[]>(getArticles);

  useEffect(() => {
    void syncArticlesFromSupabase().then(setRaw);
  }, []);

  const all = useMemo(() => distinctArticles(raw), [raw]);
  const profiles = useMemo(() => orderedProfiles(all), [all]);
  const list = culture ? profiles.filter(p => p.culture === culture) : profiles;
  const at = culture ? profiles.findIndex(p => p.culture === culture) : -1;
  const prev = at > 0 ? profiles[at - 1] : undefined;
  const next = at >= 0 && at < profiles.length - 1 ? profiles[at + 1] : undefined;
  const title = culture ? `דיוקן תרבות: ${culture}` : 'דיוקנאות תרבות - כל התרבויות';
  const [states, setStates] = useState<Record<string, string>>({});
  const ready = list.length > 0 && list.every(p => states[p.culture] === 'ready' || states[p.culture] === 'error');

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
        <Breadcrumbs items={[{ label: 'פתיחה', to: '/open' }, { label: 'כתבות', to: '/articles?view=portrait' }, { label: culture ?? 'כל הדיוקנאות' }]} />
      </div>
      <div className="container mb-5 flex max-w-4xl flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="font-heading text-2xl font-bold">{title}</h1>
          <p className="text-sm text-muted-foreground">
            {list.length > 1 ? `${list.length} דיוקנאות, כל אחד על דף A4 אחד. ` : 'תרבות אחת מול כל האחרות בספרייה, על דף A4 אחד. '}
            להורדה: בחלון ההדפסה בוחרים "שמירה כ-PDF".
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => window.print()} disabled={!ready}>
            הורדה והדפסה
          </Button>
          <Button variant="ghost" asChild>
            <Link to="/articles?view=portrait">לכל הכתבות</Link>
          </Button>
        </div>
      </div>

      {culture && (prev || next) && (
        <nav className="container mb-5 flex max-w-4xl items-center justify-between gap-3 text-sm print:hidden" aria-label="מעבר בין דיוקנאות">
          {prev ? (
            <Link to={`/portrait/${encodeURIComponent(prev.culture)}`} className="inline-flex items-center gap-2 hover:underline">
              <span aria-hidden>→</span>
              <Flag article={prev.articles[0]} />
              {prev.culture}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-xs text-muted-foreground">
            {at + 1} מתוך {profiles.length}
          </span>
          {next ? (
            <Link to={`/portrait/${encodeURIComponent(next.culture)}`} className="inline-flex items-center gap-2 hover:underline">
              {next.culture}
              <Flag article={next.articles[0]} />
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
          {list.map(p => (
            <PortraitOne
              key={p.culture}
              profile={p}
              all={all}
              onState={s => setStates(prev => (prev[p.culture] === s ? prev : { ...prev, [p.culture]: s }))}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default PortraitPage;
