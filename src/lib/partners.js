// Partner portal (centres, associations, hospital units, companies). Shared by the server,
// the main site (public directory) and the separate portal app (jnahat-pro).

export const ORG_TYPES = ['center', 'association', 'hospital', 'company']

/**
 * What each kind of organisation can do. Companies never take part in referrals and never
 * see availability: a survivor's employer must not be able to follow her case. For the same
 * reason they never receive women's messages.
 */
export const CAPABILITIES = {
  center: { directory: true, availability: true, referrals: true, content: true, messages: true },
  association: { directory: true, availability: true, referrals: true, content: true, messages: true },
  hospital: { directory: true, availability: true, referrals: true, content: true, messages: true },
  company: { directory: false, availability: false, referrals: false, content: true, messages: false },
}

export const PARTNER_ROLES = ['owner', 'manager', 'staff']
export const PARTNER_SERVICES = ['listening', 'shelter', 'psychological', 'legal', 'medical', 'social', 'economic']
export const PARTNER_LANGUAGES = ['ar', 'amz', 'fr', 'en']
export const ACCEPTING = ['yes', 'limited', 'no']

// Referrals carry no name, address, phone or story: only what the receiving service needs.
export const URGENCY = ['immediate', '48h', 'week']
export const SAFE_CONTACT = ['via_referrer', 'in_person', 'she_calls']
export const DECLINE_REASONS = ['no_capacity', 'out_of_scope', 'out_of_area', 'other']
export const CLOSE_OUTCOMES = ['supported', 'redirected', 'no_contact', 'she_declined']
export const REFERRAL_STATUSES = ['sent', 'accepted', 'declined', 'cancelled', 'closed']

/** Shelter places are only ever shown to verified partners, and as a band, never an exact count. */
export const placesBand = (n) => (n === null || n === undefined ? null : n === 0 ? '0' : n <= 2 ? '1-2' : n <= 5 ? '3-5' : '6+')

export const PARTNER_LIMITS = {
  name: 120,
  description: 600,
  hours: 200,
  address: 200,
  legalId: 80,
  verification: 600,
  note: 300,
  password: 12,
  displayName: 80,
}

/** Availability older than this is flagged as possibly outdated. */
export const AVAILABILITY_STALE_HOURS = 72
