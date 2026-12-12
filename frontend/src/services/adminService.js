import axiosClient from '../api/axiosClient';

function encodeId(id) {
  return typeof id === 'string' ? encodeURIComponent(id.trim()) : '';
}

/**
 * Creates a new published event (ADMIN only).
 * @param {object} payload
 * @returns {Promise<object | null>}
 */
export async function createEvent(payload) {
  const response = await axiosClient.post('/events', payload);
  return response.data?.data?.event ?? null;
}

/**
 * Partially updates an existing editable event (ADMIN only).
 * @param {string} id
 * @param {object} payload
 * @returns {Promise<object | null>}
 */
export async function updateEvent(id, payload) {
  const response = await axiosClient.put(`/events/${encodeId(id)}`, payload);
  return response.data?.data?.event ?? null;
}

/**
 * Atomically increments totalSeats and availableSeats for an active event (ADMIN only).
 * @param {string} id
 * @param {number} additionalSeats
 * @returns {Promise<object | null>}
 */
export async function addSeats(id, additionalSeats) {
  const response = await axiosClient.post(`/events/${encodeId(id)}/add-seats`, {
    additionalSeats,
  });
  return response.data?.data?.event ?? null;
}

/**
 * Cancels an active event and triggers backend booking cancellations/refunds (ADMIN only).
 * @param {string} id
 * @param {string} cancellationReason
 * @returns {Promise<object | null>}
 */
export async function cancelEvent(id, cancellationReason) {
  const response = await axiosClient.post(`/events/${encodeId(id)}/cancel`, {
    cancellationReason,
  });
  return response.data?.data?.event ?? null;
}

/**
 * Permanently deletes an event that has zero lifetime bookings (ADMIN only).
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteEvent(id) {
  await axiosClient.delete(`/events/${encodeId(id)}`);
}

/**
 * Retrieves all events across all lifecycle states including past and cancelled events (ADMIN only).
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Array<object>>}
 */
export async function listAllEvents({ signal } = {}) {
  const response = await axiosClient.get('/admin/events', { signal });
  return Array.isArray(response.data?.data?.events) ? response.data.data.events : [];
}

/**
 * Retrieves all booking records (CONFIRMED & CANCELLED) with attendee summaries for an event (ADMIN only).
 * @param {string} id
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Array<object>>}
 */
export async function getEventBookings(id, { signal } = {}) {
  const response = await axiosClient.get(`/admin/events/${encodeId(id)}/bookings`, { signal });
  return Array.isArray(response.data?.data?.bookings) ? response.data.data.bookings : [];
}

const adminService = {
  listAllEvents,
  createEvent,
  updateEvent,
  addSeats,
  cancelEvent,
  deleteEvent,
  getEventBookings,
};

export default adminService;
