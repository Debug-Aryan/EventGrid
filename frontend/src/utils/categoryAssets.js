import conferenceImg from '../assets/events/conference_1.jpg';
import concertImg from '../assets/events/consert_1.jpg';
import sportsImg from '../assets/events/sports_1.jpg';
import theatreImg from '../assets/events/theater_1.jpg';

export const EVENT_CATEGORIES = Object.freeze({
  CONCERT: 'CONCERT',
  CONFERENCE: 'CONFERENCE',
  SPORTS: 'SPORTS',
  THEATRE: 'THEATRE',
});

const CATEGORY_META_MAP = Object.freeze({
  [EVENT_CATEGORIES.CONCERT]: Object.freeze({
    label: 'Concert',
    image: concertImg,
    badgeColor: 'border-violet-200 bg-violet-50 text-violet-700',
  }),
  [EVENT_CATEGORIES.CONFERENCE]: Object.freeze({
    label: 'Conference',
    image: conferenceImg,
    badgeColor: 'border-sky-200 bg-sky-50 text-sky-700',
  }),
  [EVENT_CATEGORIES.SPORTS]: Object.freeze({
    label: 'Sports',
    image: sportsImg,
    badgeColor: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  }),
  [EVENT_CATEGORIES.THEATRE]: Object.freeze({
    label: 'Theatre',
    image: theatreImg,
    badgeColor: 'border-amber-200 bg-amber-50 text-amber-700',
  }),
});

const DEFAULT_CATEGORY_META = Object.freeze({
  label: 'Event',
  image: conferenceImg,
  badgeColor: 'border-slate-200 bg-slate-100 text-slate-700',
});

/**
 * Returns display metadata, static card image, and badge classes for an event category.
 * @param {string | null | undefined} category
 * @returns {{ label: string, image: string, badgeColor: string }}
 */
export function getCategoryMeta(category) {
  if (typeof category !== 'string') {
    return DEFAULT_CATEGORY_META;
  }

  const normalized = category.trim().toUpperCase();
  return CATEGORY_META_MAP[normalized] || DEFAULT_CATEGORY_META;
}
