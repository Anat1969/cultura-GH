import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import Breadcrumbs from '@/components/Breadcrumbs';
import FitImage from '@/components/FitImage';
import { Flag } from '@/components/CultureMarks';
import NeedIcon, { needColor } from '@/components/NeedIcon';
import Rich from '@/components/Rich';
import { conceptImage } from '@/components/atlas/ConceptChip';
import { CultureProfile, ThemeGroup, cultureOf, distinctArticles } from '@/lib/atlas';
import { orderedProfiles, portraitTitle } from '@/pages/Portrait';
import { compareTitle, orderedThemes } from '@/pages/Compare';
import { matchesKeywords } from '@/lib/search';
import { getArticles, syncArticlesFromSupabase } from '@/lib/storage';
import { Article, HUMAN_NEEDS, articleLede } from '@/types/article';

/**
 * A miniature of the printed sheet itself, so the card says what you get:
 * one concept, one A4 page. The image is shown whole, the text under it.
 */
const SheetCard: React.FC<{ article: Article }> = ({ article }) => {
  const d = article.dimensions;
  const img = conceptImage(article);
  const color = needColor(d.humanNeed);
  return (
    <div className="group min-w-0">
      <Link
        to={`/print/${article.id}`}
        className="flex aspect-[210/297] flex-col overflow-hidden bg-white p-[7%] text-neutral-900 shadow-[0_10px_30px_-14px_hsl(0_0%_0%/0.45)] transition-all duration-200 group-hover:-translate-y-1 group-hover:shadow-[0_20px_40px_-16px_hsl(0_0%_0%/0.5)]"
        aria-label={`כתבה: ${article.concept}`}
      >
        <span className="flex items-center justify-between border-b border-neutral-900 pb-1 text-[9px]">
          <span className="font-bold">CultureArch</span>
          <span className="flex items-center gap-1 font-bold" style={{ color }}>
            <NeedIcon need={d.humanNeed} size={11} title={false} />
            {d.humanNeed}
          </span>
        </span>
        <span className="mx-auto mt-[6%] block w-[80%]">
          {img ? (
            <FitImage src={img} alt="" className="aspect-square w-full" />
          ) : (
            <span className="flex aspect-square w-full items-center justify-center bg-neutral-100 text-3xl" dir="auto">
              {d.origin.script}
            </span>
          )}
        </span>
        <span className="mt-[6%] flex items-center gap-1.5 text-[10px] text-neutral-500">
          <Flag article={article} />
          <span className="truncate">{cultureOf(article)}</span>
        </span>
        <span className="mt-0.5 flex items-baseline gap-2">
          <span className="truncate font-heading text-lg font-bold leading-tight">{article.concept}</span>
          <span className="shrink-0 text-sm text-neutral-500" dir="auto">
            {d.origin.script}
          </span>
        </span>
        <span className="mt-1 line-clamp-3 border-r-2 pr-1.5 text-[11px] leading-snug" style={{ borderColor: color }}>
          <Rich as="span" text={articleLede(d)} />
        </span>
      </Link>
      <div className="mt-2 flex items-center justify-between gap-2 text-xs">
        <Link to={`/print/${article.id}`} className="font-bold hover:underline">
          קריאה
        </Link>
        <Link to={`/print/${article.id}?print=1`} className="text-muted-foreground hover:text-foreground hover:underline">
          הורדה כ-PDF
        </Link>
        <Link to={`/article/${article.id}`} className="text-muted-foreground hover:text-foreground hover:underline">
          המאמר המלא
        </Link>
      </div>
    </div>
  );
};

/** A comparison as a miniature sheet: the need, the counted headline, four faces, every flag. */
const CompareGallery: React.FC<{ themes: ThemeGroup[] }> = ({ themes }) => (
  <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <p className="max-w-2xl text-sm text-muted-foreground">
        כל כתבה מניחה זו לצד זו את התרבויות שעונות על אותו צורך: <strong className="text-foreground">המשותף לכולן</strong>,
        מה כל אחת מדגישה, מה רק היא מביאה, ואיפה הן נפרדות.
      </p>
      <Link
        to="/compare?print=1"
        className="bg-foreground px-4 py-2.5 text-sm font-bold text-background shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg"
      >
        הורדת כל {themes.length} ההשוואות כקובץ אחד
      </Link>
    </div>
    <div className="grid min-w-0 grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {themes.map(g => {
        const color = needColor(g.need);
        const faces = g.articles.filter(a => conceptImage(a)).slice(0, 4);
        const href = `/compare/${encodeURIComponent(g.need)}`;
        return (
          <div key={g.need} className="group min-w-0">
            <Link
              to={href}
              className="flex aspect-[210/297] flex-col overflow-hidden bg-white p-[7%] text-neutral-900 shadow-[0_10px_30px_-14px_hsl(0_0%_0%/0.45)] transition-all duration-200 group-hover:-translate-y-1 group-hover:shadow-[0_20px_40px_-16px_hsl(0_0%_0%/0.5)]"
              aria-label={compareTitle(g)}
            >
              <span className="flex items-center justify-between border-b border-neutral-900 pb-1 text-[9px]">
                <span className="font-bold">כתבת השוואה</span>
                <span className="flex items-center gap-1 font-bold" style={{ color }}>
                  <NeedIcon need={g.need} size={11} title={false} />
                  {g.need}
                </span>
              </span>
              <span className="mt-[6%] flex items-center gap-2" style={{ color }}>
                <NeedIcon need={g.need} size={30} title={false} />
                <span className="font-heading text-2xl font-bold leading-none">{g.need}</span>
              </span>
              <span className="mt-1 text-[11px] font-bold">
                {g.cultures.length} תרבויות · {g.articles.length} תשובות
              </span>
              <span className="mt-[6%] grid grid-cols-2 gap-1">
                {faces.map(a => (
                  <FitImage key={a.id} src={conceptImage(a)!} alt="" className="aspect-square w-full" />
                ))}
              </span>
              <span className="mt-auto flex flex-wrap gap-1 pt-2">
                {g.cultures.map(c => {
                  const a = g.articles.find(x => cultureOf(x) === c)!;
                  return <Flag key={c} article={a} />;
                })}
              </span>
            </Link>
            <div className="mt-2 flex items-center justify-between gap-2 text-xs">
              <Link to={href} className="font-bold hover:underline">
                קריאה
              </Link>
              <Link to={`${href}?print=1`} className="text-muted-foreground hover:text-foreground hover:underline">
                הורדה כ-PDF
              </Link>
              <Link to={`/atlas?tab=theme&key=${encodeURIComponent(g.need)}`} className="text-muted-foreground hover:text-foreground hover:underline">
                באטלס
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

/** A culture portrait as a miniature sheet: flag, name, counts, its words' faces. */
const PortraitGallery: React.FC<{ profiles: CultureProfile[] }> = ({ profiles }) => (
  <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <p className="max-w-2xl text-sm text-muted-foreground">
        כל דיוקן קורא תרבות אחת מול כל שאר הספרייה: <strong className="text-foreground">המהות</strong>, שלוש חתימות, ההבדל
        המכריע בכל צורך, ומה חסר לה.
      </p>
      <Link
        to="/portrait?print=1"
        className="bg-foreground px-4 py-2.5 text-sm font-bold text-background shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg"
      >
        הורדת כל {profiles.length} הדיוקנאות כקובץ אחד
      </Link>
    </div>
    <div className="grid min-w-0 grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
      {profiles.map(p => {
        const faces = p.articles.filter(a => conceptImage(a)).slice(0, 4);
        const href = `/portrait/${encodeURIComponent(p.culture)}`;
        return (
          <div key={p.culture} className="group min-w-0">
            <Link
              to={href}
              className="flex aspect-[210/297] flex-col overflow-hidden bg-white p-[7%] text-neutral-900 shadow-[0_10px_30px_-14px_hsl(0_0%_0%/0.45)] transition-all duration-200 group-hover:-translate-y-1 group-hover:shadow-[0_20px_40px_-16px_hsl(0_0%_0%/0.5)]"
              aria-label={portraitTitle(p)}
            >
              <span className="flex items-center justify-between border-b border-neutral-900 pb-1 text-[9px]">
                <span className="font-bold">דיוקן תרבות</span>
                <Flag article={p.articles[0]} />
              </span>
              <span className="mt-[6%] truncate font-heading text-xl font-bold leading-tight">{p.culture}</span>
              <span className="mt-1 text-[11px] font-bold">
                {p.articles.length} מושגים · {p.needs.length} צרכים
              </span>
              <span className="mt-[6%] grid grid-cols-2 gap-1">
                {faces.map(a => (
                  <FitImage key={a.id} src={conceptImage(a)!} alt="" className="aspect-square w-full" />
                ))}
              </span>
              <span className="mt-auto flex flex-wrap gap-1.5 pt-2">
                {p.needs.map(n => (
                  <NeedIcon key={n} need={n} size={13} />
                ))}
              </span>
            </Link>
            <div className="mt-2 flex items-center justify-between gap-2 text-xs">
              <Link to={href} className="font-bold hover:underline">
                קריאה
              </Link>
              <Link to={`${href}?print=1`} className="text-muted-foreground hover:text-foreground hover:underline">
                הורדה כ-PDF
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

const ArticlesPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const need = params.get('need');
  const view: 'compare' | 'portrait' | 'concepts' =
    params.get('view') === 'concepts' ? 'concepts' : params.get('view') === 'portrait' ? 'portrait' : 'compare';
  const [q, setQ] = useState('');
  const [raw, setRaw] = useState<Article[]>(getArticles);

  useEffect(() => {
    void syncArticlesFromSupabase().then(setRaw);
  }, []);

  const all = useMemo(() => distinctArticles(raw), [raw]);
  const needs = useMemo(() => {
    const extra = [...new Set(all.map(a => a.dimensions.humanNeed))].filter(n => n && !(HUMAN_NEEDS as readonly string[]).includes(n));
    return [...HUMAN_NEEDS, ...extra]
      .map(n => ({ need: n, count: all.filter(a => a.dimensions.humanNeed === n).length }))
      .filter(n => n.count);
  }, [all]);

  const shown = all
    .filter(a => !need || a.dimensions.humanNeed === need)
    .filter(a =>
      matchesKeywords(
        [a.concept, a.dimensions.origin.script, a.dimensions.origin.transliteration, a.dimensions.origin.literal, cultureOf(a), a.dimensions.humanNeed].join(' '),
        q
      )
    )
    .sort((a, b) => a.concept.localeCompare(b.concept, 'he'));

  const groups = needs.map(n => ({ ...n, list: shown.filter(a => a.dimensions.humanNeed === n.need) })).filter(g => g.list.length);
  const setNeed = (n: string | null) => setParams(n ? { view: 'concepts', need: n } : { view: 'concepts' });
  const themes = useMemo(() => orderedThemes(all), [all]);
  const profiles = useMemo(() => orderedProfiles(all), [all]);
  const printAll = `/print?print=1${need ? `&need=${encodeURIComponent(need)}` : ''}`;

  return (
    <div className="container max-w-6xl px-4 py-8">
      <Breadcrumbs items={[{ label: 'פתיחה', to: '/open' }, { label: 'כתבות', to: '/articles' }, ...(need ? [{ label: need }] : [])]} />

      <h1 className="mb-2 font-heading text-fluid-lg font-bold">כתבות</h1>
      <p className="mb-6 max-w-2xl text-muted-foreground">
        שלושה סוגי כתבות, כל אחת על דף <strong className="text-foreground">A4</strong> אחד, לקריאה, להורדה ולהדפסה.
      </p>

      {/* Two kinds of article: across cultures, and one concept deep */}
      <nav className="mb-8 grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-3" aria-label="סוג הכתבות">
        {[
          { id: 'compare', label: 'השוואה בין תרבויות', count: themes.length, lead: 'צורך אנושי אחד, וכל התרבויות שעונות עליו: מה משותף, ובמה כל אחת שונה.' },
          { id: 'portrait', label: 'דיוקן תרבות', count: profiles.length, lead: 'תרבות אחת מול כל האחרות: המהות, החתימות, וההבדל המכריע בכל צורך.' },
          { id: 'concepts', label: 'מושג אחד, דף אחד', count: all.length, lead: 'מילה אחת לעומק: מקור, לשון, אותו צורך אצל אחרים, והגשר לישראל.' },
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setParams({ view: t.id })}
            aria-pressed={view === t.id}
            className={`p-4 text-right shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
              view === t.id ? 'bg-foreground text-background shadow-md' : 'bg-card'
            }`}
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="font-heading text-lg font-bold">{t.label}</span>
              <span className={`text-sm ${view === t.id ? 'opacity-80' : 'text-muted-foreground'}`}>{t.count} כתבות</span>
            </span>
            <span className={`mt-1 block text-xs leading-relaxed ${view === t.id ? 'opacity-80' : 'text-muted-foreground'}`}>{t.lead}</span>
          </button>
        ))}
      </nav>

      {view === 'compare' ? (
        <CompareGallery themes={themes} />
      ) : view === 'portrait' ? (
        <PortraitGallery profiles={profiles} />
      ) : (
      <>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="font-heading text-2xl font-bold">מושג אחד, דף אחד</h2>
          <p className="mt-2 text-muted-foreground">
            כל מושג בספרייה מקבל כתבה על דף <strong className="text-foreground">A4</strong> אחד: המילה ומקורה, הלשון, אותו
            צורך בתרבויות אחרות, השורש העתיק והגשר לישראל.
            <br />
            לחיצה על דף פותחת אותו לקריאה. משם מורידים כ-PDF או מדפיסים.
          </p>
        </div>
        <Link
          to={printAll}
          className="bg-foreground px-4 py-2.5 text-sm font-bold text-background shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg"
        >
          הורדת {need ? `${shown.length} הכתבות של ${need}` : `כל ${all.length} הכתבות`} כקובץ אחד
        </Link>
      </header>

      {/* Filter: the needs are both the legend and the table of contents */}
      <div className="sticky top-16 z-10 -mx-4 mb-8 space-y-3 bg-background/90 px-4 py-3 backdrop-blur">
        <Input value={q} onChange={e => setQ(e.target.value)} placeholder="חיפוש מושג, תרבות או משמעות" className="h-9 max-w-sm text-right" dir="rtl" />
        <div className="flex flex-wrap gap-1.5" aria-label="סינון לפי צורך">
          <button
            onClick={() => setNeed(null)}
            aria-pressed={!need}
            className={`px-2.5 py-1 text-xs shadow-sm transition-all hover:-translate-y-px ${!need ? 'bg-foreground font-bold text-background' : 'bg-muted'}`}
          >
            הכול {all.length}
          </button>
          {needs.map(n => (
            <button
              key={n.need}
              onClick={() => setNeed(n.need === need ? null : n.need)}
              aria-pressed={n.need === need}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs shadow-sm transition-all hover:-translate-y-px ${
                n.need === need ? 'bg-foreground font-bold text-background' : 'bg-muted'
              }`}
            >
              <NeedIcon need={n.need} size={14} title={false} />
              <span style={n.need === need ? undefined : { color: needColor(n.need) }} className="font-bold">
                {n.need}
              </span>
              <span className="opacity-70">{n.count}</span>
            </button>
          ))}
        </div>
      </div>

      {!groups.length ? (
        <p className="py-16 text-center text-muted-foreground">{all.length ? 'אין כתבה שמתאימה לחיפוש.' : 'טוען את הכתבות…'}</p>
      ) : (
        <div className="space-y-12">
          {groups.map(g => (
            <section key={g.need} className="space-y-4">
              <h2 className="flex items-center gap-2 border-b border-border pb-2 font-heading text-xl font-bold" style={{ color: needColor(g.need) }}>
                <NeedIcon need={g.need} size={22} />
                {g.need}
                <span className="font-body text-sm font-normal text-muted-foreground">{g.list.length} כתבות</span>
              </h2>
              <div className="grid min-w-0 grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
                {g.list.map(a => (
                  <SheetCard key={a.id} article={a} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      </>
      )}
    </div>
  );
};

export default ArticlesPage;
