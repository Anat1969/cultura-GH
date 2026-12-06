import React from 'react';
import { HUMAN_NEEDS } from '@/types/article';

/**
 * One line icon per human need. The concept takes the icon of the need it
 * answers, so the icon is its own legend: the same need, the same mark, the
 * same colour, everywhere. Colours are evenly spaced hues, one per need.
 */
const PATHS: Record<string, string[]> = {
  'שייכות': ['M9 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10z', 'M15 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10z'],
  'מנוחה': ['M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z'],
  'געגוע': ['M3 18h18', 'M7 18a5 5 0 0 1 10 0', 'M12 6v3', 'M5.5 9.5l2 2', 'M18.5 9.5l-2 2'],
  'משמעות': ['M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z'],
  'קהילה': ['M12 4a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z', 'M6 15a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z', 'M18 15a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z', 'M10.5 9l-3 6M13.5 9l3 6M8.5 17.5h7'],
  'אירוח': ['M5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z', 'M16 11.5h1.5a2 2 0 0 1 0 4H16', 'M9 4v3M12 4v3'],
  'איזון': ['M12 4v15', 'M8 19h8', 'M4 7h16', 'M4 7l-2.5 6h5z', 'M20 7l-2.5 6h5z'],
  'חוסן': ['M3 19l6-11 4 6 2.5-3.5L21 19z'],
  'שינוי': ['M19.5 13a7.5 7.5 0 0 1-13.4 3.6', 'M4.5 11a7.5 7.5 0 0 1 13.4-3.6', 'M18 4v4h-4', 'M6 20v-4h4'],
  'קבלת אי-שלמות': ['M18.6 7.5A8 8 0 1 0 20 12.5'],
  'חיבור לטבע': ['M5 19C5 11 11 5 19 5c0 8-6 14-14 14z', 'M5 19l8-8'],
  'זמן': ['M7 3h10M7 21h10', 'M8 3c0 5.5 8 5.5 8 9s-8 3.5-8 9', 'M16 3c0 5.5-8 5.5-8 9s8 3.5 8 9'],
};

const FALLBACK = ['M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14z'];

export function needHue(need: string): number {
  const i = (HUMAN_NEEDS as readonly string[]).indexOf(need);
  return i < 0 ? 0 : Math.round((360 / HUMAN_NEEDS.length) * i);
}

/** The need's colour; unknown needs stay grey, like the rest of the interface. */
export function needColor(need: string, alpha = 1): string {
  const known = (HUMAN_NEEDS as readonly string[]).includes(need);
  return known ? `hsl(${needHue(need)} 58% 40% / ${alpha})` : `hsl(0 0% 45% / ${alpha})`;
}

export const NeedIcon: React.FC<{ need: string; size?: number; className?: string; title?: boolean }> = ({
  need,
  size = 18,
  className = '',
  title = true,
}) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke={needColor(need)}
    strokeWidth={1.6}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`inline-block shrink-0 ${className}`}
    role="img"
    aria-label={need}
  >
    {title && <title>{need}</title>}
    {(PATHS[need] ?? FALLBACK).map((d, i) => (
      <path key={i} d={d} />
    ))}
  </svg>
);

export default NeedIcon;
