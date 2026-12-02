/**
 * Shared database enums and row/input types for the server-only PostgreSQL
 * foundation.
 *
 * PostgreSQL returns `timestamptz` values as JavaScript `Date` objects. Input
 * types accept either an ISO string or a `Date`, because both are valid query
 * parameters for `pg`.
 */

export const COMMUNITIES = ['sheridan-junia', 'wagnisshare', 'wogenau'] as const
export type Community = (typeof COMMUNITIES)[number]

export const POST_TYPES = ['angebot', 'gesuch', 'tausch'] as const
export type PostType = (typeof POST_TYPES)[number]

export const TRADE_TYPES = ['tausch', 'skill-angebot', 'skill-gesuch'] as const
export type TradeType = (typeof TRADE_TYPES)[number]

export const LEND_CATEGORIES = ['werkzeug', 'garten', 'haushalt', 'freizeit', 'sonstiges'] as const
export type LendCategory = (typeof LEND_CATEGORIES)[number]

export const USER_ROLES = ['resident', 'community_admin', 'superadmin'] as const
export type UserRole = (typeof USER_ROLES)[number]

export const BOOKING_STATUSES = ['pending', 'confirmed', 'cancelled'] as const
export type BookingStatus = (typeof BOOKING_STATUSES)[number]

export type TimestampInput = string | Date

// ---------------------------------------------------------------------------
// Posts (Schwarzes Brett)
// ---------------------------------------------------------------------------

export type PostRow = {
  id: string
  title: string
  description: string
  type: PostType
  category: string
  offer: string | null
  seek: string | null
  image_url: string | null
  community: Community
  contact_name: string
  contact_info: string
  expires_at: Date
  created_by: string | null
  creator_session_id: string | null
  created_at: Date
  updated_at: Date
}

export type PostCreateInput = {
  title: string
  description: string
  type: PostType
  category: string
  offer?: string | null
  seek?: string | null
  image_url?: string | null
  community: Community
  contact_name: string
  contact_info: string
  expires_at: TimestampInput
  created_by?: string | null
  /** Internal ownership is bound to the signed session id, not a client cookie. */
  creator_session_id: string
}

export type PostUpdateInput = {
  title?: string
  description?: string
  type?: PostType
  category?: string
  offer?: string | null
  seek?: string | null
  image_url?: string | null
  community?: Community
  contact_name?: string
  contact_info?: string
  expires_at?: TimestampInput
}

// ---------------------------------------------------------------------------
// Trades / Skills
// ---------------------------------------------------------------------------

export type TradeRow = {
  id: string
  title: string
  description: string
  type: TradeType
  offer: string | null
  seek: string | null
  image_url: string | null
  community: Community
  contact_name: string
  contact_info: string
  expires_at: Date
  created_by: string | null
  creator_session_id: string | null
  created_at: Date
  updated_at: Date
}

export type TradeCreateInput = {
  title: string
  description: string
  type: TradeType
  offer?: string | null
  seek?: string | null
  image_url?: string | null
  community: Community
  contact_name: string
  contact_info: string
  expires_at: TimestampInput
  created_by?: string | null
  /** Internal ownership is bound to the signed session id, not a client cookie. */
  creator_session_id: string
}

export type TradeUpdateInput = {
  title?: string
  description?: string
  type?: TradeType
  offer?: string | null
  seek?: string | null
  image_url?: string | null
  community?: Community
  contact_name?: string
  contact_info?: string
  expires_at?: TimestampInput
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------

export type EventRow = {
  id: string
  title: string
  description: string | null
  location: string | null
  starts_at: Date
  ends_at: Date | null
  community: Community
  created_by: string
  created_at: Date
  updated_at: Date
}

export type EventCreateInput = {
  title: string
  description?: string | null
  location?: string | null
  starts_at: TimestampInput
  ends_at?: TimestampInput | null
  community: Community
  created_by: string
}

export type EventUpdateInput = {
  title?: string
  description?: string | null
  location?: string | null
  starts_at?: TimestampInput
  ends_at?: TimestampInput | null
  community?: Community
}

// ---------------------------------------------------------------------------
// Blog
// ---------------------------------------------------------------------------

export type BlogPostRow = {
  id: string
  title: string
  slug: string
  content: string
  excerpt: string | null
  image_url: string | null
  published: boolean
  published_at: Date | null
  community: Community
  created_by: string
  created_at: Date
  updated_at: Date
}

export type BlogPostCreateInput = {
  title: string
  slug: string
  content: string
  excerpt?: string | null
  image_url?: string | null
  published?: boolean
  published_at?: TimestampInput | null
  community: Community
  created_by: string
}

export type BlogPostUpdateInput = {
  title?: string
  slug?: string
  content?: string
  excerpt?: string | null
  image_url?: string | null
  published?: boolean
  published_at?: TimestampInput | null
  community?: Community
}

// ---------------------------------------------------------------------------
// Lend items
// ---------------------------------------------------------------------------

export type LendItemRow = {
  id: string
  name: string
  description: string | null
  category: LendCategory
  image_url: string | null
  community: Community
  available: boolean
  contact: string | null
  created_by: string
  created_at: Date
  updated_at: Date
}

export type LendItemCreateInput = {
  name: string
  description?: string | null
  category: LendCategory
  image_url?: string | null
  community: Community
  available?: boolean
  contact?: string | null
  created_by: string
}

export type LendItemUpdateInput = {
  name?: string
  description?: string | null
  category?: LendCategory
  image_url?: string | null
  community?: Community
  available?: boolean
  contact?: string | null
}

// ---------------------------------------------------------------------------
// Application authorization profiles
// ---------------------------------------------------------------------------

export type UserProfileRow = {
  id: string
  role: UserRole
  community: Community | null
  display_name: string | null
  created_at: Date
  updated_at: Date
}

export type UserProfileCreateInput = {
  /** Neon Auth user id. */
  id: string
  role?: UserRole
  community?: Community | null
  display_name?: string | null
}

export type UserProfileUpdateInput = {
  role?: UserRole
  community?: Community | null
  display_name?: string | null
}

// ---------------------------------------------------------------------------
// Room bookings
// ---------------------------------------------------------------------------

export type RoomBookingRow = {
  id: string
  community: Community
  /** Stored immutable text representation maintained by a database trigger. */
  community_key: string
  resource: string
  /** Normalized resource key used by the exclusion constraint. */
  resource_key: string
  title: string | null
  contact_name: string | null
  contact_info: string | null
  status: BookingStatus
  starts_at: Date
  ends_at: Date
  created_by: string | null
  created_at: Date
  updated_at: Date
}

export type RoomBookingCreateInput = {
  community: Community
  resource: string
  title?: string | null
  contact_name?: string | null
  contact_info?: string | null
  /** New bookings may only start as pending or confirmed. */
  status?: Exclude<BookingStatus, 'cancelled'>
  starts_at: TimestampInput
  ends_at: TimestampInput
  created_by?: string | null
}
