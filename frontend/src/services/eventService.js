import axiosClient from '../api/axiosClient';

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function toIsoBoundaryDate(value, boundary) {
  if (value === null || value === undefined) {
    return null;
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }

  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const dateOnlyMatch = DATE_ONLY_PATTERN.exec(trimmed);
  if (dateOnlyMatch) {
    const [, yearStr, monthStr, dayStr] = dateOnlyMatch;
    const year = Number(yearStr);
    const month = Number(monthStr);
    const day = Number(dayStr);

    const localDate =
      boundary === 'end'
        ? new Date(year, month - 1, day, 23, 59, 59, 999)
        : new Date(year, month - 1, day, 0, 0, 0, 0);

    if (
      Number.isNaN(localDate.getTime()) ||
      localDate.getFullYear() !== year ||
      localDate.getMonth() !== month - 1 ||
      localDate.getDate() !== day
    ) {
      return null;
    }

    return localDate.toISOString();
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function toNonNegativeNumber(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const numeric = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(numeric) || numeric < 0) {
    return null;
  }

  return numeric;
}

/**
 * Builds a clean query parameter object containing only valid supported search filters.
 * Preserves numeric 0 for prices and never mutates `filters`.
 * @param {object} [filters]
 * @returns {Record<string, string | number>}
 */
export function buildEventSearchParams(filters = {}) {
  if (!filters || typeof filters !== 'object') {
    return {};
  }

  const params = {};

  if (typeof filters.name === 'string' && filters.name.trim()) {
    params.name = filters.name.trim();
  }

  if (typeof filters.venue === 'string' && filters.venue.trim()) {
    params.venue = filters.venue.trim();
  }

  if (typeof filters.category === 'string' && filters.category.trim()) {
    params.category = filters.category.trim().toUpperCase();
  }

  const startDateIso = toIsoBoundaryDate(filters.startDate, 'start');
  if (startDateIso) {
    params.startDate = startDateIso;
  }

  const endDateIso = toIsoBoundaryDate(filters.endDate, 'end');
  if (endDateIso) {
    params.endDate = endDateIso;
  }

  const minPrice = toNonNegativeNumber(filters.minPrice);
  if (minPrice !== null) {
    params.minPrice = minPrice;
  }

  const maxPrice = toNonNegativeNumber(filters.maxPrice);
  if (maxPrice !== null) {
    params.maxPrice = maxPrice;
  }

  return params;
}

/**
 * Retrieves all publicly visible upcoming/ongoing events.
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Array<object>>}
 */
export async function listEvents({ signal } = {}) {
  const response = await axiosClient.get('/events', { signal });
  return Array.isArray(response.data?.data?.events) ? response.data.data.events : [];
}

/**
 * Searches publicly visible events using supported backend query parameters.
 * @param {object} [filters]
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Array<object>>}
 */
export async function searchEvents(filters = {}, { signal } = {}) {
  const params = buildEventSearchParams(filters);
  const response = await axiosClient.get('/events/search', {
    params,
    signal,
  });
  return Array.isArray(response.data?.data?.events) ? response.data.data.events : [];
}

/**
 * Retrieves a single event by its ID regardless of lifecycle state.
 * @param {string} id
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<object | null>}
 */
export async function getEventById(id, { signal } = {}) {
  const safeId = typeof id === 'string' ? encodeURIComponent(id.trim()) : '';
  const response = await axiosClient.get(`/events/${safeId}`, { signal });
  return response.data?.data?.event ?? null;
}

const eventService = {
  buildEventSearchParams,
  listEvents,
  searchEvents,
  getEventById,
};

export default eventService;
