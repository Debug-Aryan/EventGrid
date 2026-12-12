import axios from 'axios';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AlertBanner from '../../components/common/AlertBanner';
import EventCard from '../../components/events/EventCard';
import EventFilterBar from '../../components/events/EventFilterBar';
import { useDebounce } from '../../hooks/useDebounce';
import eventService from '../../services/eventService';
import { EVENT_CATEGORIES, getCategoryMeta } from '../../utils/categoryAssets';
import { parseApiError } from '../../utils/errorParser';
import {
  hasActiveServerFilters,
  INITIAL_EVENT_FILTERS,
  SORT_OPTIONS,
  sortEvents,
  validateEventFilters,
} from '../../utils/eventFilters';

const CATEGORY_PILLS = Object.values(EVENT_CATEGORIES);
const SKELETON_COUNT = 6;

function EventGridSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading events"
      className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
        <div key={index} className="eg-card overflow-hidden">
          <div className="aspect-[16/9] w-full animate-pulse bg-[var(--color-surface-muted)]" />
          <div className="space-y-3 p-5">
            <div className="flex justify-between">
              <div className="h-5 w-20 animate-pulse rounded-full bg-[var(--color-surface-muted)]" />
              <div className="h-4 w-24 animate-pulse rounded bg-[var(--color-surface-muted)]" />
            </div>
            <div className="h-5 w-3/4 animate-pulse rounded bg-[var(--color-surface-muted)]" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-[var(--color-surface-muted)]" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-[var(--color-surface-muted)]" />
            <div className="pt-2">
              <div className="h-2 w-full animate-pulse rounded-full bg-[var(--color-surface-muted)]" />
            </div>
            <div className="h-9 w-full animate-pulse rounded-lg bg-[var(--color-surface-muted)]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function EventsPage() {
  const [filters, setFilters] = useState(INITIAL_EVENT_FILTERS);
  const [sortBy, setSortBy] = useState(SORT_OPTIONS.SOONEST);
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  const requestIdRef = useRef(0);

  const debouncedName = useDebounce(filters.name, 350);
  const debouncedVenue = useDebounce(filters.venue, 350);
  const debouncedMinPrice = useDebounce(filters.minPrice, 350);
  const debouncedMaxPrice = useDebounce(filters.maxPrice, 350);

  // Immediately reflect empty values so Clear Filters reloads without debounce lag
  const effectiveName = filters.name === '' ? '' : debouncedName;
  const effectiveVenue = filters.venue === '' ? '' : debouncedVenue;
  const effectiveMinPrice = filters.minPrice === '' ? '' : debouncedMinPrice;
  const effectiveMaxPrice = filters.maxPrice === '' ? '' : debouncedMaxPrice;

  const effectiveFilters = useMemo(
    () => ({
      name: effectiveName,
      venue: effectiveVenue,
      category: filters.category,
      startDate: filters.startDate,
      endDate: filters.endDate,
      minPrice: effectiveMinPrice,
      maxPrice: effectiveMaxPrice,
    }),
    [
      effectiveName,
      effectiveVenue,
      filters.category,
      filters.startDate,
      filters.endDate,
      effectiveMinPrice,
      effectiveMaxPrice,
    ]
  );

  const immediateValidation = useMemo(() => validateEventFilters(filters), [filters]);
  const effectiveValidation = useMemo(
    () => validateEventFilters(effectiveFilters),
    [effectiveFilters]
  );

  const hasFilters = useMemo(() => hasActiveServerFilters(filters), [filters]);
  const sortedEvents = useMemo(() => sortEvents(events, sortBy), [events, sortBy]);

  useEffect(() => {
    if (!immediateValidation.isValid || !effectiveValidation.isValid) {
      return undefined;
    }

    const controller = new AbortController();
    requestIdRef.current += 1;
    const currentRequestId = requestIdRef.current;

    async function fetchEvents() {
      setIsLoading(true);
      setError(null);

      try {
        const useSearch = hasActiveServerFilters(effectiveFilters);
        const result = useSearch
          ? await eventService.searchEvents(effectiveFilters, { signal: controller.signal })
          : await eventService.listEvents({ signal: controller.signal });

        if (currentRequestId !== requestIdRef.current) {
          return;
        }

        setEvents(result);
      } catch (err) {
        if (
          axios.isCancel(err) ||
          err?.name === 'CanceledError' ||
          err?.name === 'AbortError' ||
          err?.code === 'ERR_CANCELED' ||
          currentRequestId !== requestIdRef.current
        ) {
          return;
        }

        setError(parseApiError(err));
      } finally {
        if (currentRequestId === requestIdRef.current) {
          setIsLoading(false);
        }
      }
    }

    fetchEvents();

    return () => {
      controller.abort();
    };
  }, [effectiveFilters, effectiveValidation.isValid, immediateValidation.isValid, retryCount]);

  const handleFilterChange = useCallback((field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters(INITIAL_EVENT_FILTERS);
    setSortBy(SORT_OPTIONS.SOONEST);
  }, []);

  const handleRetry = useCallback(() => {
    setRetryCount((prev) => prev + 1);
  }, []);

  return (
    <div>
      {/* Hero section */}
      <section className="border-b border-[var(--color-border)] bg-gradient-to-b from-indigo-50/75 via-white to-[var(--color-bg)]">
        <div className="mx-auto max-w-7xl px-4 pt-10 pb-8 sm:px-6 lg:px-8 lg:pt-14 lg:pb-10">
          <div className="mx-auto max-w-2xl text-center">
            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--color-text-primary)] sm:text-4xl lg:text-5xl">
              Discover Experiences Worth Remembering.
            </h1>
            <p className="mt-3 text-base text-[var(--color-text-secondary)] sm:text-lg">
              Find your next concert, conference, sporting event, or theatre experience.
            </p>
          </div>

          <div className="mt-8">
            <EventFilterBar
              filters={filters}
              sortBy={sortBy}
              validationErrors={immediateValidation.errors}
              hasActiveFilters={hasFilters}
              onFilterChange={handleFilterChange}
              onSortChange={setSortBy}
              onClearFilters={handleClearFilters}
            />
          </div>
        </div>
      </section>

      {/* Results section */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-2xl">
              Explore Upcoming Events
            </h2>
            {!isLoading && !error && (
              <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                Showing {sortedEvents.length} {sortedEvents.length === 1 ? 'event' : 'events'}
                {hasFilters ? ' matching your filters' : ''}
              </p>
            )}
          </div>

          {/* Quick category pills */}
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter by category"
          >
            <button
              type="button"
              onClick={() => handleFilterChange('category', '')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filters.category === ''
                  ? 'bg-[var(--color-primary)] text-white shadow-2xs'
                  : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)]'
              }`}
            >
              All Events
            </button>
            {CATEGORY_PILLS.map((category) => {
              const meta = getCategoryMeta(category);
              const isSelected = filters.category === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleFilterChange('category', isSelected ? '' : category)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'bg-[var(--color-primary)] text-white shadow-2xs'
                      : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)]'
                  }`}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>
        </div>

        {isLoading && <EventGridSkeleton />}

        {!isLoading && error && (
          <div className="eg-card p-6 sm:p-8">
            <AlertBanner variant="error" title="Failed to load events" message={error.message} />
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" onClick={handleRetry} className="eg-btn-primary">
                Retry
              </button>
              {hasFilters && (
                <button type="button" onClick={handleClearFilters} className="eg-btn-secondary">
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        )}

        {!isLoading && !error && sortedEvents.length === 0 && (
          <div className="eg-card px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-text-muted)]">
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
                />
              </svg>
            </div>
            <h3 className="mt-4 text-base font-semibold text-[var(--color-text-primary)]">
              No events found
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--color-text-secondary)]">
              {hasFilters
                ? 'No published events match your current search criteria. Try adjusting or clearing your filters.'
                : 'There are currently no upcoming or ongoing published events available.'}
            </p>
            {hasFilters && (
              <button type="button" onClick={handleClearFilters} className="eg-btn-primary mt-5">
                Clear Filters
              </button>
            )}
          </div>
        )}

        {!isLoading && !error && sortedEvents.length > 0 && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {sortedEvents.map((event) => (
              <EventCard key={event.id || event._id || event.eventCode} event={event} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
