import { EVENT_ADMIN_STATUS } from '../constants/events.js';
import Event from '../models/Event.js';

/**
 * Finds all published events that have not completed as of the given UTC timestamp.
 * @param {Date} now
 */
export async function findVisibleEvents(now) {
  return Event.find({
    adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
    endTime: { $gt: now },
  });
}

export default {
  findVisibleEvents,
};
