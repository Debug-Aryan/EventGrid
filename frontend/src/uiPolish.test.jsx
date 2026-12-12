import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CustomSelect from './components/common/CustomSelect';
import { ToastProvider } from './context/ToastContext';
import { useToast } from './hooks/useToast';
import AuthLayout from './layouts/AuthLayout';
import AdminEventsPage from './pages/admin/AdminEventsPage';
import adminService from './services/adminService';
import { EVENT_CATEGORIES, getCategoryMeta, getEventCategoryMeta } from './utils/categoryAssets';

function ToastTrigger() {
  const { success } = useToast();
  return (
    <button type="button" onClick={() => success('Saved!')}>
      Trigger Toast
    </button>
  );
}

describe('UI polishing changes', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('uses all three SVG category images across distinct events', () => {
    for (const category of Object.values(EVENT_CATEGORIES)) {
      const resolvedImages = [
        getEventCategoryMeta({ category, id: `${category}-1` }).image,
        getEventCategoryMeta({ category, id: `${category}-2` }).image,
        getEventCategoryMeta({ category, id: `${category}-3` }).image,
      ];

      expect(new Set(resolvedImages).size).toBe(3);
      expect(getCategoryMeta(category).images).toHaveLength(3);
      for (const imgPath of resolvedImages) {
        expect(imgPath).toMatch(/\.svg($|\?)/i);
      }
    }
  });

  it('renders and updates CustomSelect via click and keyboard', () => {
    const handleChange = vi.fn();
    render(
      <CustomSelect
        id="category-select"
        value=""
        onChange={handleChange}
        ariaLabel="Category"
        options={[
          { value: '', label: 'All Categories' },
          { value: 'SPORTS', label: 'Sports' },
          { value: 'CONCERT', label: 'Concert' },
        ]}
      />
    );

    const trigger = screen.getByRole('combobox', { name: 'Category' });
    expect(trigger).toHaveTextContent('All Categories');

    fireEvent.click(trigger);
    const listbox = screen.getByRole('listbox');
    expect(listbox).toBeInTheDocument();

    const sportsOption = screen.getByRole('option', { name: 'Sports' });
    fireEvent.mouseDown(sportsOption);
    expect(handleChange).toHaveBeenCalledWith('SPORTS');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(handleChange).toHaveBeenCalledWith('SPORTS');
  });

  it('renders toast alerts at top-middle with enter/exit animations and timer bar', () => {
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Trigger Toast' }));

    const region = screen.getByLabelText('Notifications');
    expect(region.className).toContain('top-4');
    expect(region.className).toContain('inset-x-0');
    expect(region.className).toContain('mx-auto');
    expect(region.className).not.toContain('right-4');

    const toast = screen.getByRole('status');
    expect(toast.className).toContain('eg-toast-enter');
    expect(toast.querySelector('.eg-toast-progress')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(toast.className).toContain('eg-toast-exit');

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('renders AuthLayout non-scrollable with navbar brand/back link and image-only left panel', () => {
    const { container } = render(
      <MemoryRouter>
        <AuthLayout>
          <div>Auth Form Content</div>
        </AuthLayout>
      </MemoryRouter>
    );

    const wrapper = container.firstElementChild;
    expect(wrapper.className).toContain('h-dvh');
    expect(wrapper.className).toContain('overflow-hidden');

    expect(screen.getByText('EventGrid')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to events/i })).toHaveAttribute('href', '/');

    const leftAside = container.querySelector('aside');
    expect(leftAside).toBeInTheDocument();
    expect(leftAside.textContent).toBe('');
    expect(leftAside.querySelector('img')).toBeInTheDocument();
  });

  it('renders AdminEventsPage with 28-char truncated names, End Date, centered headers, Past filter, icon actions, and no ID lookup or Venue/Bookings', async () => {
    vi.useRealTimers();
    const listAllSpy = vi.spyOn(adminService, 'listAllEvents').mockResolvedValue([
      {
        id: '67a1b2c3d4e5f60000000001',
        eventCode: 'EVT-LONG-1',
        name: 'International Symphony Orchestra Gala Performance 2027',
        venue: 'Grand Hall',
        category: 'CONCERT',
        startTime: '2027-05-10T18:00:00.000Z',
        endTime: '2027-05-10T21:00:00.000Z',
        ticketPrice: 1500,
        totalSeats: 200,
        availableSeats: 150,
        adminStatus: 'PUBLISHED',
      },
      {
        id: '67a1b2c3d4e5f60000000002',
        eventCode: 'EVT-PAST-1',
        name: 'Historic Tech Summit 2024',
        venue: 'Old Center',
        category: 'CONFERENCE',
        startTime: '2024-05-10T10:00:00.000Z',
        endTime: '2024-05-10T14:00:00.000Z',
        ticketPrice: 0,
        totalSeats: 100,
        availableSeats: 20,
        adminStatus: 'PUBLISHED',
      },
    ]);

    render(
      <MemoryRouter>
        <ToastProvider>
          <AdminEventsPage />
        </ToastProvider>
      </MemoryRouter>
    );

    const truncatedLink = await screen.findByText('International Symphony Orche...');
    expect(truncatedLink).toBeInTheDocument();
    expect(truncatedLink).toHaveAttribute(
      'title',
      'International Symphony Orchestra Gala Performance 2027'
    );

    expect(screen.queryByText(/lookup event by id/i)).not.toBeInTheDocument();

    const headers = screen.getAllByRole('columnheader');
    expect(headers.map((th) => th.textContent)).toEqual([
      'Event',
      'Start Date',
      'End Date',
      'Price',
      'Capacity',
      'Available',
      'Status',
      'Actions',
    ]);
    for (const th of headers) {
      expect(th.className).toContain('text-center');
    }

    expect(screen.queryByText('Grand Hall')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^bookings$/i })).not.toBeInTheDocument();

    expect(
      screen.getByRole('link', {
        name: 'Edit International Symphony Orchestra Gala Performance 2027',
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'Add seats to International Symphony Orchestra Gala Performance 2027',
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'Cancel International Symphony Orchestra Gala Performance 2027',
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'Delete International Symphony Orchestra Gala Performance 2027',
      })
    ).toBeInTheDocument();

    const statusTrigger = screen.getByRole('combobox', { name: 'Filter by status' });
    fireEvent.click(statusTrigger);
    fireEvent.mouseDown(screen.getByRole('option', { name: 'Past' }));

    expect(screen.getByText('Historic Tech Summit 2024')).toBeInTheDocument();
    expect(screen.queryByText('International Symphony Orche...')).not.toBeInTheDocument();

    listAllSpy.mockRestore();
  });
});
