import conferenceImg1 from '../assets/events/conference_1.svg';
import conferenceImg2 from '../assets/events/conference_2.svg';
import conferenceImg3 from '../assets/events/conference_3.svg';
import concertImg1 from '../assets/events/consert_1.svg';
import concertImg2 from '../assets/events/consert_2.svg';
import concertImg3 from '../assets/events/consert_3.svg';
import sportsImg1 from '../assets/events/sports_1.svg';
import sportsImg2 from '../assets/events/sports_2.svg';
import sportsImg3 from '../assets/events/sports_3.svg';
import theatreImg1 from '../assets/events/theater_1.svg';
import theatreImg2 from '../assets/events/theater_2.svg';
import theatreImg3 from '../assets/events/theater_3.svg';

export const EVENT_CATEGORIES = Object.freeze({
  CONCERT: 'CONCERT',
  CONFERENCE: 'CONFERENCE',
  SPORTS: 'SPORTS',
  THEATRE: 'THEATRE',
});

const CATEGORY_META_MAP = Object.freeze({
  [EVENT_CATEGORIES.CONCERT]: Object.freeze({
    label: 'Concert',
    images: Object.freeze([concertImg1, concertImg2, concertImg3]),
    badgeColor: 'border-violet-200 bg-violet-50 text-violet-700',
  }),
  [EVENT_CATEGORIES.CONFERENCE]: Object.freeze({
    label: 'Conference',
    images: Object.freeze([conferenceImg1, conferenceImg2, conferenceImg3]),
    badgeColor: 'border-sky-200 bg-sky-50 text-sky-700',
  }),
  [EVENT_CATEGORIES.SPORTS]: Object.freeze({
    label: 'Sports',
    images: Object.freeze([sportsImg1, sportsImg2, sportsImg3]),
    badgeColor: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  }),
  [EVENT_CATEGORIES.THEATRE]: Object.freeze({
    label: 'Theatre',
    images: Object.freeze([theatreImg1, theatreImg2, theatreImg3]),
    badgeColor: 'border-amber-200 bg-amber-50 text-amber-700',
  }),
});

const DEFAULT_CATEGORY_META = Object.freeze({
  label: 'Event',
  images: Object.freeze([conferenceImg1, conferenceImg2, conferenceImg3]),
  badgeColor: 'border-slate-200 bg-slate-100 text-slate-700',
});

function pickCategoryImage(images, seed) {
  if (!Array.isArray(images) || images.length === 0) {
    return '';
  }

  if (typeof seed === 'number' && Number.isFinite(seed)) {
    return images[Math.abs(Math.trunc(seed)) % images.length];
  }

  if (typeof seed === 'string' && seed.trim().length > 0) {
    const normalizedSeed = seed.trim();
    let hash = 0;
    for (let index = 0; index < normalizedSeed.length; index += 1) {
      hash = (hash * 31 + normalizedSeed.charCodeAt(index)) >>> 0;
    }
    return images[hash % images.length];
  }

  return images[0];
}

/**
 * Returns display metadata, deterministic per-event category image, and badge classes.
 * @param {string | null | undefined} category
 * @param {string | number | null | undefined} [seed]
 * @returns {{ label: string, image: string, images: readonly string[], badgeColor: string }}
 */
export function getCategoryMeta(category, seed = null) {
  const normalized = typeof category === 'string' ? category.trim().toUpperCase() : '';
  const baseMeta = CATEGORY_META_MAP[normalized] || DEFAULT_CATEGORY_META;

  return {
    label: baseMeta.label,
    image: pickCategoryImage(baseMeta.images, seed),
    images: baseMeta.images,
    badgeColor: baseMeta.badgeColor,
  };
}

/**
 * Resolves category metadata using an event object's unique identifier as the image seed.
 * @param {{ category?: string, id?: string, _id?: string, eventCode?: string, name?: string } | null | undefined} event
 */
export function getEventCategoryMeta(event) {
  const seed = event?.id || event?._id || event?.eventCode || event?.name || null;
  return getCategoryMeta(event?.category, seed);
}
