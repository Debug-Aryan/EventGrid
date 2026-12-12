import { useId, useMemo } from 'react';
import CustomSelect from '../common/CustomSelect';
import { EVENT_CATEGORIES, getCategoryMeta } from '../../utils/categoryAssets';
import { SORT_OPTION_LABELS, SORT_OPTIONS } from '../../utils/eventFilters';

const CATEGORY_LIST = Object.values(EVENT_CATEGORIES);
const SORT_LIST = Object.values(SORT_OPTIONS);

/**
 * Search, filter, and client-side sort toolbar for public event discovery.
 */
export default function EventFilterBar({
  filters,
  sortBy,
  validationErrors = {},
  hasActiveFilters = false,
  onFilterChange,
  onSortChange,
  onClearFilters,
}) {
  const nameId = useId();
  const venueId = useId();
  const categoryId = useId();
  const startDateId = useId();
  const endDateId = useId();
  const minPriceId = useId();
  const maxPriceId = useId();
  const sortId = useId();

  const categoryOptions = useMemo(
    () => [
      { value: '', label: 'All Categories' },
      ...CATEGORY_LIST.map((category) => ({
        value: category,
        label: getCategoryMeta(category).label,
      })),
    ],
    []
  );

  const sortOptions = useMemo(
    () =>
      SORT_LIST.map((option) => ({
        value: option,
        label: SORT_OPTION_LABELS[option],
      })),
    []
  );

  const errorMessages = Object.values(validationErrors).filter(Boolean);

  return (
    <section
      aria-label="Event search and filters"
      className="eg-card rounded-2xl p-4 shadow-sm sm:p-6"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
        {/* Event Name */}
        <div className="xl:col-span-2">
          <label
            htmlFor={nameId}
            className="eg-label text-xs uppercase tracking-wide text-[var(--color-text-secondary)]"
          >
            Event Name
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[var(--color-text-muted)]">
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
                  clipRule="evenodd"
                />
              </svg>
            </span>
            <input
              id={nameId}
              name="name"
              type="text"
              value={filters.name}
              onChange={(event) => onFilterChange('name', event.target.value)}
              placeholder="Search artist, event, keynote..."
              className="eg-input pl-9"
            />
          </div>
        </div>

        {/* Venue */}
        <div>
          <label
            htmlFor={venueId}
            className="eg-label text-xs uppercase tracking-wide text-[var(--color-text-secondary)]"
          >
            Venue
          </label>
          <input
            id={venueId}
            name="venue"
            type="text"
            value={filters.venue}
            onChange={(event) => onFilterChange('venue', event.target.value)}
            placeholder="City or venue"
            className="eg-input"
          />
        </div>

        {/* Category */}
        <div>
          <label
            htmlFor={categoryId}
            className="eg-label text-xs uppercase tracking-wide text-[var(--color-text-secondary)]"
          >
            Category
          </label>
          <CustomSelect
            id={categoryId}
            name="category"
            value={filters.category}
            options={categoryOptions}
            onChange={(nextValue) => onFilterChange('category', nextValue)}
            ariaLabel="Filter by category"
          />
        </div>

        {/* Date Range */}
        <div className="sm:col-span-2 lg:col-span-2">
          <span className="eg-label text-xs uppercase tracking-wide text-[var(--color-text-secondary)]">
            Date Range
          </span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label htmlFor={startDateId} className="sr-only">
                Start date
              </label>
              <input
                id={startDateId}
                name="startDate"
                type="date"
                value={filters.startDate}
                onChange={(event) => onFilterChange('startDate', event.target.value)}
                aria-invalid={Boolean(validationErrors.dateRange)}
                className={`eg-input ${
                  validationErrors.dateRange ? 'border-[var(--color-error)]' : ''
                }`.trim()}
              />
            </div>
            <div>
              <label htmlFor={endDateId} className="sr-only">
                End date
              </label>
              <input
                id={endDateId}
                name="endDate"
                type="date"
                value={filters.endDate}
                onChange={(event) => onFilterChange('endDate', event.target.value)}
                aria-invalid={Boolean(validationErrors.dateRange)}
                className={`eg-input ${
                  validationErrors.dateRange ? 'border-[var(--color-error)]' : ''
                }`.trim()}
              />
            </div>
          </div>
        </div>

        {/* Price Range */}
        <div className="sm:col-span-2 lg:col-span-2 xl:col-span-3">
          <span className="eg-label text-xs uppercase tracking-wide text-[var(--color-text-secondary)]">
            Price Range (INR)
          </span>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor={minPriceId} className="sr-only">
                Minimum price
              </label>
              <input
                id={minPriceId}
                name="minPrice"
                type="number"
                min="0"
                step="1"
                value={filters.minPrice}
                onChange={(event) => onFilterChange('minPrice', event.target.value)}
                placeholder="Min ₹0"
                aria-invalid={Boolean(validationErrors.minPrice || validationErrors.priceRange)}
                className={`eg-input ${
                  validationErrors.minPrice || validationErrors.priceRange
                    ? 'border-[var(--color-error)]'
                    : ''
                }`.trim()}
              />
            </div>
            <div>
              <label htmlFor={maxPriceId} className="sr-only">
                Maximum price
              </label>
              <input
                id={maxPriceId}
                name="maxPrice"
                type="number"
                min="0"
                step="1"
                value={filters.maxPrice}
                onChange={(event) => onFilterChange('maxPrice', event.target.value)}
                placeholder="Max ₹"
                aria-invalid={Boolean(validationErrors.maxPrice || validationErrors.priceRange)}
                className={`eg-input ${
                  validationErrors.maxPrice || validationErrors.priceRange
                    ? 'border-[var(--color-error)]'
                    : ''
                }`.trim()}
              />
            </div>
          </div>
        </div>

        {/* Sort By */}
        <div className="xl:col-span-2">
          <label
            htmlFor={sortId}
            className="eg-label text-xs uppercase tracking-wide text-[var(--color-text-secondary)]"
          >
            Sort By
          </label>
          <CustomSelect
            id={sortId}
            name="sortBy"
            value={sortBy}
            options={sortOptions}
            onChange={(nextValue) => onSortChange(nextValue)}
            ariaLabel="Sort events by"
          />
        </div>

        {/* Clear Filters */}
        <div className="flex items-end">
          <button
            type="button"
            onClick={onClearFilters}
            disabled={!hasActiveFilters && sortBy === SORT_OPTIONS.SOONEST}
            className="eg-btn-secondary w-full"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {errorMessages.length > 0 && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-[var(--color-error-border)] bg-[var(--color-error-bg)] px-3.5 py-2 text-xs font-medium text-[var(--color-error)]"
        >
          {errorMessages.join(' ')}
        </div>
      )}
    </section>
  );
}
