export const INITIAL_EVENT_FILTERS = Object.freeze({
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
});

export const SORT_OPTIONS = Object.freeze({
  SOONEST: 'SOONEST',
  PRICE_ASC: 'PRICE_ASC',
  PRICE_DESC: 'PRICE_DESC',
  MOST_SEATS: 'MOST_SEATS',
});

export const SORT_OPTION_LABELS = Object.freeze({
  [SORT_OPTIONS.SOONEST]: 'Soonest',
  [SORT_OPTIONS.PRICE_ASC]: 'Price: Low–High',
  [SORT_OPTIONS.PRICE_DESC]: 'Price: High–Low',
  [SORT_OPTIONS.MOST_SEATS]: 'Most Seats',
});

function parsePriceInput(value) {
  if (value === '' || value === null || value === undefined) {
    return { empty: true, valid: true, value: null };
  }

  const parsed = Number(String(value).trim());
  if (!Number.isFinite(parsed) || parsed < 0) {
    return { empty: false, valid: false, value: null };
  }

  return { empty: false, valid: true, value: parsed };
}

/**
 * Validates current filter values before issuing a backend search request.
 * @param {object} filters
 * @returns {{ isValid: boolean, errors: Record<string, string> }}
 */
export function validateEventFilters(filters = {}) {
  const errors = {};
  const startDate = typeof filters.startDate === 'string' ? filters.startDate.trim() : '';
  const endDate = typeof filters.endDate === 'string' ? filters.endDate.trim() : '';

  if (startDate && endDate && startDate > endDate) {
    errors.dateRange = 'Start date cannot be later than end date.';
  }

  const minParsed = parsePriceInput(filters.minPrice);
  const maxParsed = parsePriceInput(filters.maxPrice);

  if (!minParsed.valid) {
    errors.minPrice = 'Minimum price must be a non-negative number.';
  }

  if (!maxParsed.valid) {
    errors.maxPrice = 'Maximum price must be a non-negative number.';
  }

  if (
    minParsed.valid &&
    maxParsed.valid &&
    !minParsed.empty &&
    !maxParsed.empty &&
    minParsed.value > maxParsed.value
  ) {
    errors.priceRange = 'Minimum price cannot exceed maximum price.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Checks whether any server-side filter is currently populated.
 * Preserves numeric 0 and string '0' for price inputs.
 * @param {object} filters
 * @returns {boolean}
 */
export function hasActiveServerFilters(filters = {}) {
  const hasName = typeof filters.name === 'string' && filters.name.trim().length > 0;
  const hasVenue = typeof filters.venue === 'string' && filters.venue.trim().length > 0;
  const hasCategory = typeof filters.category === 'string' && filters.category.trim().length > 0;
  const hasStartDate = typeof filters.startDate === 'string' && filters.startDate.trim().length > 0;
  const hasEndDate = typeof filters.endDate === 'string' && filters.endDate.trim().length > 0;
  const hasMinPrice =
    filters.minPrice !== '' && filters.minPrice !== null && filters.minPrice !== undefined;
  const hasMaxPrice =
    filters.maxPrice !== '' && filters.maxPrice !== null && filters.maxPrice !== undefined;

  return (
    hasName || hasVenue || hasCategory || hasStartDate || hasEndDate || hasMinPrice || hasMaxPrice
  );
}

function getNumericSortValue(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function getTimestampSortValue(value, fallback) {
  if (!value) {
    return fallback;
  }
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : fallback;
}

/**
 * Returns a new sorted array of events without mutating the source array.
 * @param {Array<object>} events
 * @param {string} sortBy
 * @returns {Array<object>}
 */
export function sortEvents(events, sortBy = SORT_OPTIONS.SOONEST) {
  if (!Array.isArray(events)) {
    return [];
  }

  const copy = [...events];

  switch (sortBy) {
    case SORT_OPTIONS.PRICE_ASC:
      return copy.sort(
        (a, b) =>
          getNumericSortValue(a?.ticketPrice, Number.POSITIVE_INFINITY) -
          getNumericSortValue(b?.ticketPrice, Number.POSITIVE_INFINITY)
      );

    case SORT_OPTIONS.PRICE_DESC:
      return copy.sort(
        (a, b) =>
          getNumericSortValue(b?.ticketPrice, Number.NEGATIVE_INFINITY) -
          getNumericSortValue(a?.ticketPrice, Number.NEGATIVE_INFINITY)
      );

    case SORT_OPTIONS.MOST_SEATS:
      return copy.sort(
        (a, b) =>
          getNumericSortValue(b?.availableSeats, Number.NEGATIVE_INFINITY) -
          getNumericSortValue(a?.availableSeats, Number.NEGATIVE_INFINITY)
      );

    case SORT_OPTIONS.SOONEST:
    default:
      return copy.sort(
        (a, b) =>
          getTimestampSortValue(a?.startTime, Number.POSITIVE_INFINITY) -
          getTimestampSortValue(b?.startTime, Number.POSITIVE_INFINITY)
      );
  }
}
