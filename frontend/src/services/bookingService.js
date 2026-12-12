import axiosClient from '../api/axiosClient';

/**
 * Books tickets for an event using a caller-supplied Idempotency-Key header.
 * @param {string} eventId
 * @param {number} tickets
 * @param {string} idempotencyKey
 * @returns {Promise<object>}
 */
export async function bookTickets(eventId, tickets, idempotencyKey) {
  const safeId = typeof eventId === 'string' ? encodeURIComponent(eventId.trim()) : '';
  const response = await axiosClient.post(
    `/events/${safeId}/book`,
    { tickets },
    {
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
    }
  );

  return response.data?.data?.booking ?? null;
}

/**
 * Retrieves the authenticated USER's booking history (newest first).
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Array<object>>}
 */
export async function getMyBookings({ signal } = {}) {
  const response = await axiosClient.get('/bookings/me', { signal });
  return Array.isArray(response.data?.data?.bookings) ? response.data.data.bookings : [];
}

/**
 * Cancels a confirmed booking before the event start time.
 * @param {string} bookingId
 * @returns {Promise<object>}
 */
export async function cancelBooking(bookingId) {
  const safeId = typeof bookingId === 'string' ? encodeURIComponent(bookingId.trim()) : '';
  const response = await axiosClient.post(`/bookings/${safeId}/cancel`);
  return response.data?.data?.booking ?? null;
}

const bookingService = {
  bookTickets,
  getMyBookings,
  cancelBooking,
};

export default bookingService;
