import { EVENT_CATEGORIES } from '../constants/events.js';
import { ROLES } from '../constants/roles.js';
import { getAdminConfig } from '../config/env.js';
import eventRepository from '../repositories/eventRepository.js';
import userRepository from '../repositories/userRepository.js';
import eventService from '../services/eventService.js';
import { isDirectExecution, runWithDatabase } from './scriptRunner.js';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const EVENT_TEMPLATES = [
  // CONCERT (3 events)
  {
    eventCode: 'EVT-CON-IND-001',
    name: 'Arijit Singh Live in Concert',
    description:
      'An unforgettable live musical evening featuring chart-topping Bollywood hits and acoustic unplugged renditions.',
    venue: 'DY Patil Stadium, Navi Mumbai, Maharashtra, India',
    category: EVENT_CATEGORIES.CONCERT,
    offsetDays: 7,
    durationHours: 4,
    ticketPrice: 2499,
    totalSeats: 150,
  },
  {
    eventCode: 'EVT-CON-IND-002',
    name: 'Sunburn Arena: Nucleya & Divine',
    description:
      'High-energy electronic bass and Indian hip-hop showcase with immersive stage visuals and live DJ sets.',
    venue: 'Palace Grounds, Bengaluru, Karnataka, India',
    category: EVENT_CATEGORIES.CONCERT,
    offsetDays: 10,
    durationHours: 5,
    ticketPrice: 1799,
    totalSeats: 140,
  },
  {
    eventCode: 'EVT-CON-IND-003',
    name: 'Sufi & Classical Nights by Shankar-Ehsaan-Loy',
    description:
      'A soulful fusion concert blending Hindustani classical melodies, Sufi rhythms, and contemporary orchestration.',
    venue: 'Jawaharlal Nehru Indoor Stadium, New Delhi, India',
    category: EVENT_CATEGORIES.CONCERT,
    offsetDays: 14,
    durationHours: 3,
    ticketPrice: 1999,
    totalSeats: 135,
  },

  // CONFERENCE (3 events)
  {
    eventCode: 'EVT-CNF-IND-001',
    name: 'India AI & Cloud Summit 2027',
    description:
      'Keynotes, engineering deep-dives, and enterprise architecture panels on generative AI and cloud-native scale.',
    venue: 'Hyderabad International Convention Centre (HICC), Hyderabad, Telangana, India',
    category: EVENT_CATEGORIES.CONFERENCE,
    offsetDays: 17,
    durationHours: 8,
    ticketPrice: 2999,
    totalSeats: 145,
  },
  {
    eventCode: 'EVT-CNF-IND-002',
    name: 'SaaSBoomi & Startup Founders Conclave',
    description:
      'Annual gathering of Indian SaaS builders, product leaders, and venture mentors sharing GTM playbooks.',
    venue: 'Chennai Trade Centre, Chennai, Tamil Nadu, India',
    category: EVENT_CATEGORIES.CONFERENCE,
    offsetDays: 21,
    durationHours: 7,
    ticketPrice: 1499,
    totalSeats: 130,
  },
  {
    eventCode: 'EVT-CNF-IND-003',
    name: 'FinTech Bharat Leadership Forum',
    description:
      'Industry conference exploring UPI innovation, digital lending, regulatory tech, and payments infrastructure.',
    venue: 'Jio World Convention Centre, Mumbai, Maharashtra, India',
    category: EVENT_CATEGORIES.CONFERENCE,
    offsetDays: 24,
    durationHours: 6,
    ticketPrice: 2499,
    totalSeats: 148,
  },

  // SPORTS (3 events)
  {
    eventCode: 'EVT-SPT-IND-001',
    name: 'Pro Kabaddi Championship Night',
    description:
      'Double-header prime-time kabaddi showdown featuring top franchise raiders and defensive powerhouses.',
    venue: 'Shree Shiv Chhatrapati Sports Complex, Balewadi, Pune, Maharashtra, India',
    category: EVENT_CATEGORIES.SPORTS,
    offsetDays: 27,
    durationHours: 4,
    ticketPrice: 799,
    totalSeats: 142,
  },
  {
    eventCode: 'EVT-SPT-IND-002',
    name: 'Indian Super League Kolkata Derby',
    description:
      'Iconic Indian football rivalry under the floodlights with packed stands and championship stakes.',
    venue: 'Salt Lake Stadium (Vivekananda Yuba Bharati Krirangan), Kolkata, West Bengal, India',
    category: EVENT_CATEGORIES.SPORTS,
    offsetDays: 30,
    durationHours: 3,
    ticketPrice: 999,
    totalSeats: 150,
  },
  {
    eventCode: 'EVT-SPT-IND-003',
    name: 'India Premier Badminton Masters',
    description:
      'International-caliber singles and doubles badminton quarterfinal clashes featuring top Indian shuttlers.',
    venue: 'EKA Arena by TransStadia, Ahmedabad, Gujarat, India',
    category: EVENT_CATEGORIES.SPORTS,
    offsetDays: 33,
    durationHours: 5,
    ticketPrice: 699,
    totalSeats: 136,
  },

  // THEATRE (3 events)
  {
    eventCode: 'EVT-THT-IND-001',
    name: 'Mughal-e-Azam: The Grand Musical',
    description:
      'Broadway-scale Indian theatrical production featuring live singing, classical kathak choreography, and opulent sets.',
    venue: 'Nita Mukesh Ambani Cultural Centre (NMACC), Mumbai, Maharashtra, India',
    category: EVENT_CATEGORIES.THEATRE,
    offsetDays: 36,
    durationHours: 3,
    ticketPrice: 1899,
    totalSeats: 138,
  },
  {
    eventCode: 'EVT-THT-IND-002',
    name: 'The Mahabharata Stage Epic',
    description:
      'Dramatic contemporary theatre adaptation bringing timeless Indian epic narratives to life on stage.',
    venue: 'Kamani Auditorium, Mandi House, New Delhi, India',
    category: EVENT_CATEGORIES.THEATRE,
    offsetDays: 39,
    durationHours: 3,
    ticketPrice: 1199,
    totalSeats: 132,
  },
  {
    eventCode: 'EVT-THT-IND-003',
    name: 'Ranga Shankara Contemporary Drama Festival',
    description:
      'Curated Hindi, Kannada, and English stage performances by acclaimed Indian repertory ensembles.',
    venue: 'Ranga Shankara Theatre, JP Nagar, Bengaluru, Karnataka, India',
    category: EVENT_CATEGORIES.THEATRE,
    offsetDays: 42,
    durationHours: 3,
    ticketPrice: 599,
    totalSeats: 144,
  },
];

function buildEventPayload(template, baseTimestamp) {
  const startMs = baseTimestamp + template.offsetDays * DAY_MS;
  const endMs = startMs + template.durationHours * HOUR_MS;

  return {
    eventCode: template.eventCode,
    name: template.name,
    description: template.description,
    venue: template.venue,
    category: template.category,
    startTime: new Date(startMs).toISOString(),
    endTime: new Date(endMs).toISOString(),
    ticketPrice: template.ticketPrice,
    totalSeats: template.totalSeats,
  };
}

async function resolveVerifiedAdmin(adminId) {
  if (!adminId) {
    throw new Error('adminId is required to seed events. Seed the admin account first.');
  }

  const admin = await userRepository.findById(adminId);
  if (!admin || admin.role !== ROLES.ADMIN || !admin.isActive) {
    throw new Error(`No active ADMIN found for adminId=${adminId}. Seed the admin account first.`);
  }

  return admin;
}

/**
 * Idempotently seeds 12 Indian events (3 per category) after verifying the ADMIN user ID.
 * @param {string | import('mongoose').Types.ObjectId} adminId
 */
export async function seedEvents(adminId) {
  const admin = await resolveVerifiedAdmin(adminId);
  const baseTimestamp = Date.now();
  const events = [];
  let created = 0;
  let skipped = 0;

  for (const template of EVENT_TEMPLATES) {
    const existing = await eventRepository.findByEventCode(template.eventCode);
    if (existing) {
      skipped += 1;
      events.push(existing);
      continue;
    }

    const payload = buildEventPayload(template, baseTimestamp);

    try {
      const createdEvent = await eventService.createEvent(payload);
      created += 1;
      events.push(createdEvent);
    } catch (error) {
      if (error.statusCode === 409 || error.code === 11000) {
        const racedExisting = await eventRepository.findByEventCode(template.eventCode);
        if (racedExisting) {
          skipped += 1;
          events.push(racedExisting);
          continue;
        }
      }
      throw error;
    }
  }

  return {
    adminId: admin._id.toString(),
    total: EVENT_TEMPLATES.length,
    created,
    skipped,
    events,
  };
}

export { EVENT_TEMPLATES };

if (isDirectExecution(import.meta.url)) {
  runWithDatabase(async () => {
    const adminEmail = getAdminConfig().email;
    const admin = adminEmail ? await userRepository.findByEmail(adminEmail) : null;
    if (!admin) {
      throw new Error('Seeded ADMIN account not found. Run seedAdmin first.');
    }

    const result = await seedEvents(admin._id);
    console.log(
      `Events seed complete (adminId=${result.adminId}): total=${result.total}, created=${result.created}, skipped=${result.skipped}`
    );
  }).catch((error) => {
    console.error('Failed to seed events:', error.message);
    process.exitCode = 1;
  });
}
