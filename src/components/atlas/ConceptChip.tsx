import React from 'react';
import { Link } from 'react-router-dom';
import { Article } from '@/types/article';
import FitImage, { usableImage } from '@/components/FitImage';
import { Flag } from '@/components/CultureMarks';
import NeedIcon from '@/components/NeedIcon';
import { countryCode } from '@/data/geo';
import { cultureOf } from '@/lib/atlas';

export const conceptImage = (a: Article) => usableImage(a.images.exterior) || usableImage(a.images.interior);

/** Culture name to a flag code, taken from the first article of that culture that has one. */
export function flagCodes(articles: Article[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const a of articles) {
    const c = cultureOf(a);
    if (!map.has(c)) {
      const code = countryCode(a.dimensions.origin);
      if (code) map.set(c, code);
    }
  }
  return map;
}

/** A culture with its flag in front of its name. */
export const CultureName: React.FC<{ name: string; code?: string; className?: string }> = ({ name, code, className = '' }) => (
  <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${className}`}>
    {code && <Flag code={code} />}
    {name}
  </span>
);

/**
 * A concept as it appears in every atlas table: its image, its need icon in the
 * need's colour, its name and its flag. The image is square like every
 * generated image, shown whole.
 */
export const ConceptChip: React.FC<{ article: Article; size?: 'sm' | 'md'; link?: boolean }> = ({
  article,
  size = 'sm',
  link = false,
}) => {
  const img = conceptImage(article);
  const box = size === 'sm' ? 'h-9 w-9' : 'h-12 w-12';
  const body = (
    <span className="inline-flex min-w-0 items-center gap-2">
      {img ? (
        <FitImage src={img} alt={article.concept} className={`${box} shrink-0`} />
      ) : (
        <span className={`${box} flex shrink-0 items-center justify-center bg-muted text-xs text-muted-foreground`} dir="auto">
          {article.dimensions.origin.script?.slice(0, 2)}
        </span>
      )}
      <NeedIcon need={article.dimensions.humanNeed} size={size === 'sm' ? 16 : 20} />
      <span className="min-w-0 truncate font-bold">{article.concept}</span>
      <Flag article={article} />
    </span>
  );
  return link ? (
    <Link to={`/article/${article.id}`} onClick={e => e.stopPropagation()} className="hover:underline">
      {body}
    </Link>
  ) : (
    body
  );
};

export default ConceptChip;
