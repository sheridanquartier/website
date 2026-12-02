import { CATEGORIES } from '@/lib/constants'
import { LEND_CATEGORIES, type LendCategory } from '@/lib/db/types'
import {
  isAllowedProtectedFileReference,
  PROTECTED_FILE_PATH_PREFIX,
  resolveSiteOrigin,
} from '@/lib/storage/fileUrl'
import type { JsonObject } from './errors'

type FieldResult<T> = { ok: true; value: T } | { ok: false; error: string }

export type ValidationResult<T> = FieldResult<T>

const POST_TYPE_VALUES = ['angebot', 'gesuch', 'tausch'] as const
const SKILL_TYPE_VALUES = ['skill-angebot', 'skill-gesuch'] as const
const CATEGORY_VALUES = new Set<string>(CATEGORIES as readonly string[])
const POST_TYPES = new Set<string>(POST_TYPE_VALUES)
const SKILL_TYPES = new Set<string>(SKILL_TYPE_VALUES)
const LEND_CATEGORY_VALUES = new Set<string>(LEND_CATEGORIES)

const MAX_IMAGE_URL_LENGTH = 500

export type PostType = (typeof POST_TYPE_VALUES)[number]
export type SkillType = (typeof SKILL_TYPE_VALUES)[number]

function has(raw: JsonObject, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(raw, key)
}

function requiredText(
  raw: JsonObject,
  key: string,
  label: string,
  maxLength: number,
): FieldResult<string> {
  const value = raw[key]

  if (typeof value !== 'string') {
    return { ok: false, error: `${label} ist ungültig` }
  }

  const normalized = value.replace(/\s+/g, ' ').trim()

  if (!normalized) {
    return { ok: false, error: `${label} ist erforderlich` }
  }

  if (normalized.length > maxLength) {
    return { ok: false, error: `${label} ist zu lang` }
  }

  return { ok: true, value: normalized }
}

function optionalText(
  raw: JsonObject,
  key: string,
  label: string,
  maxLength: number,
): FieldResult<string | null | undefined> {
  if (!has(raw, key)) {
    return { ok: true, value: undefined }
  }

  const value = raw[key]

  if (value == null || value === '') {
    return { ok: true, value: null }
  }

  if (typeof value !== 'string') {
    return { ok: false, error: `${label} ist ungültig` }
  }

  const normalized = value.replace(/\s+/g, ' ').trim()

  if (!normalized) {
    return { ok: true, value: null }
  }

  if (normalized.length > maxLength) {
    return { ok: false, error: `${label} ist zu lang` }
  }

  return { ok: true, value: normalized }
}

function optionalBoolean(
  raw: JsonObject,
  key: string,
  label: string,
): FieldResult<boolean | undefined> {
  if (!has(raw, key)) {
    return { ok: true, value: undefined }
  }

  const value = raw[key]

  if (typeof value !== 'boolean') {
    return { ok: false, error: `${label} ist ungültig` }
  }

  return { ok: true, value }
}

function requiredEnum<T extends string>(
  raw: JsonObject,
  key: string,
  label: string,
  allowed: Set<string>,
): FieldResult<T> {
  const value = raw[key]

  if (typeof value !== 'string' || !allowed.has(value)) {
    return { ok: false, error: `${label} ist ungültig` }
  }

  return { ok: true, value: value as T }
}

function optionalEnum<T extends string>(
  raw: JsonObject,
  key: string,
  label: string,
  allowed: Set<string>,
): FieldResult<T | undefined> {
  if (!has(raw, key)) {
    return { ok: true, value: undefined }
  }

  return requiredEnum<T>(raw, key, label, allowed)
}

function optionalCategory(raw: JsonObject): FieldResult<string | undefined> {
  if (!has(raw, 'category')) {
    return { ok: true, value: undefined }
  }

  const value = raw.category

  if (typeof value !== 'string' || !CATEGORY_VALUES.has(value)) {
    return { ok: false, error: 'Kategorie ist ungültig' }
  }

  return { ok: true, value }
}

function requiredDate(raw: JsonObject, key: string, label: string): FieldResult<string> {
  const value = raw[key]

  if (typeof value !== 'string') {
    return { ok: false, error: `${label} ist ungültig` }
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return { ok: false, error: `${label} ist ungültig` }
  }

  return { ok: true, value: date.toISOString() }
}

function optionalDate(
  raw: JsonObject,
  key: string,
  label: string,
): FieldResult<string | null | undefined> {
  if (!has(raw, key)) {
    return { ok: true, value: undefined }
  }

  if (raw[key] == null || raw[key] === '') {
    return { ok: true, value: null }
  }

  return requiredDate(raw, key, label)
}

function optionalImageUrl(raw: JsonObject): FieldResult<string | null | undefined> {
  if (!has(raw, 'image_url')) {
    return { ok: true, value: undefined }
  }

  const value = raw.image_url

  if (value == null || value === '') {
    return { ok: true, value: null }
  }

  if (
    typeof value !== 'string' ||
    value.length > MAX_IMAGE_URL_LENGTH ||
    value.includes('\\')
  ) {
    return { ok: false, error: 'Bild-URL ist ungültig' }
  }

  const allowedOrigin = resolveSiteOrigin(process.env.NEXT_PUBLIC_SITE_URL)

  if (value.startsWith('/')) {
    if (value.startsWith('//')) {
      return { ok: false, error: 'Bild-URL ist ungültig' }
    }

    if (value.startsWith(PROTECTED_FILE_PATH_PREFIX)) {
      return isAllowedProtectedFileReference(value, allowedOrigin)
        ? { ok: true, value }
        : { ok: false, error: 'Bild-URL ist ungültig' }
    }

    return { ok: true, value }
  }

  try {
    const url = new URL(value)

    if (url.protocol !== 'https:') {
      return { ok: false, error: 'Bild-URL ist ungültig' }
    }

    // Protected absolute URLs must use the configured site origin. Arbitrary
    // foreign authorities are never accepted for the private file route.
    if (url.pathname.startsWith(PROTECTED_FILE_PATH_PREFIX)) {
      return isAllowedProtectedFileReference(value, allowedOrigin)
        ? { ok: true, value }
        : { ok: false, error: 'Bild-URL ist ungültig' }
    }

    return { ok: true, value }
  } catch {
    return { ok: false, error: 'Bild-URL ist ungültig' }
  }
}

export interface BlogCreatePayload {
  title: string
  content: string
  excerpt: string | null
  image_url: string | null
  published: boolean
}

export interface BlogUpdatePayload {
  title?: string
  content?: string
  excerpt?: string | null
  image_url?: string | null
  published?: boolean
}

export function validateBlogCreate(raw: JsonObject): ValidationResult<BlogCreatePayload> {
  const title = requiredText(raw, 'title', 'Titel', 200)
  if (!title.ok) return title
  const content = requiredText(raw, 'content', 'Inhalt', 100_000)
  if (!content.ok) return content
  const excerpt = optionalText(raw, 'excerpt', 'Kurzbeschreibung', 500)
  if (!excerpt.ok) return excerpt
  const imageUrl = optionalImageUrl(raw)
  if (!imageUrl.ok) return imageUrl
  const published = optionalBoolean(raw, 'published', 'Veröffentlichungsstatus')
  if (!published.ok) return published

  return {
    ok: true,
    value: {
      title: title.value,
      content: content.value,
      excerpt: excerpt.value ?? null,
      image_url: imageUrl.value ?? null,
      published: published.value ?? false,
    },
  }
}

export function validateBlogUpdate(raw: JsonObject): ValidationResult<BlogUpdatePayload> {
  const payload: BlogUpdatePayload = {}

  if (has(raw, 'title')) {
    const title = requiredText(raw, 'title', 'Titel', 200)
    if (!title.ok) return title
    payload.title = title.value
  }

  if (has(raw, 'content')) {
    const content = requiredText(raw, 'content', 'Inhalt', 100_000)
    if (!content.ok) return content
    payload.content = content.value
  }

  const excerpt = optionalText(raw, 'excerpt', 'Kurzbeschreibung', 500)
  if (!excerpt.ok) return excerpt
  if (excerpt.value !== undefined) payload.excerpt = excerpt.value

  const imageUrl = optionalImageUrl(raw)
  if (!imageUrl.ok) return imageUrl
  if (imageUrl.value !== undefined) payload.image_url = imageUrl.value

  const published = optionalBoolean(raw, 'published', 'Veröffentlichungsstatus')
  if (!published.ok) return published
  if (published.value !== undefined) payload.published = published.value

  return { ok: true, value: payload }
}

export interface EventCreatePayload {
  title: string
  description: string | null
  location: string | null
  starts_at: string
  ends_at: string | null
}

export interface EventUpdatePayload {
  title?: string
  description?: string | null
  location?: string | null
  starts_at?: string
  ends_at?: string | null
}

export function validateEventCreate(raw: JsonObject): ValidationResult<EventCreatePayload> {
  const title = requiredText(raw, 'title', 'Titel', 200)
  if (!title.ok) return title
  const description = optionalText(raw, 'description', 'Beschreibung', 5_000)
  if (!description.ok) return description
  const location = optionalText(raw, 'location', 'Ort', 200)
  if (!location.ok) return location
  const startsAt = requiredDate(raw, 'starts_at', 'Startzeit')
  if (!startsAt.ok) return startsAt
  const endsAt = optionalDate(raw, 'ends_at', 'Endzeit')
  if (!endsAt.ok) return endsAt

  const rangeError = validateEventRange(startsAt.value, endsAt.value ?? null)
  if (rangeError) {
    return { ok: false, error: rangeError }
  }

  return {
    ok: true,
    value: {
      title: title.value,
      description: description.value ?? null,
      location: location.value ?? null,
      starts_at: startsAt.value,
      ends_at: endsAt.value ?? null,
    },
  }
}

export function validateEventUpdate(raw: JsonObject): ValidationResult<EventUpdatePayload> {
  const payload: EventUpdatePayload = {}

  if (has(raw, 'title')) {
    const title = requiredText(raw, 'title', 'Titel', 200)
    if (!title.ok) return title
    payload.title = title.value
  }

  const description = optionalText(raw, 'description', 'Beschreibung', 5_000)
  if (!description.ok) return description
  if (description.value !== undefined) payload.description = description.value

  const location = optionalText(raw, 'location', 'Ort', 200)
  if (!location.ok) return location
  if (location.value !== undefined) payload.location = location.value

  if (has(raw, 'starts_at')) {
    const startsAt = requiredDate(raw, 'starts_at', 'Startzeit')
    if (!startsAt.ok) return startsAt
    payload.starts_at = startsAt.value
  }

  const endsAt = optionalDate(raw, 'ends_at', 'Endzeit')
  if (!endsAt.ok) return endsAt
  if (endsAt.value !== undefined) payload.ends_at = endsAt.value

  return { ok: true, value: payload }
}

export function validateEventRange(start: string, end: string | null): string | null {
  if (!end) {
    return null
  }

  const startTime = new Date(start).getTime()
  const endTime = new Date(end).getTime()

  if (Number.isNaN(startTime) || Number.isNaN(endTime)) {
    return 'Zeitraum ist ungültig'
  }

  if (endTime < startTime) {
    return 'Die Endzeit darf nicht vor der Startzeit liegen'
  }

  return null
}

export interface PostUpdatePayload {
  title?: string
  description?: string
  type?: PostType
  category?: string
  offer?: string | null
  seek?: string | null
  contact_name?: string
  contact_info?: string
}

export function validatePostUpdate(raw: JsonObject): ValidationResult<PostUpdatePayload> {
  const payload: PostUpdatePayload = {}

  if (has(raw, 'title')) {
    const title = requiredText(raw, 'title', 'Titel', 120)
    if (!title.ok) return title
    payload.title = title.value
  }

  if (has(raw, 'description')) {
    const description = requiredText(raw, 'description', 'Beschreibung', 3_000)
    if (!description.ok) return description
    payload.description = description.value
  }

  const type = optionalEnum<PostType>(raw, 'type', 'Typ', POST_TYPES)
  if (!type.ok) return type
  if (type.value !== undefined) payload.type = type.value

  const category = optionalCategory(raw)
  if (!category.ok) return category
  if (category.value !== undefined) payload.category = category.value

  const offer = optionalText(raw, 'offer', 'Tauschdetail', 120)
  if (!offer.ok) return offer
  if (offer.value !== undefined) payload.offer = offer.value

  const seek = optionalText(raw, 'seek', 'Tauschdetail', 120)
  if (!seek.ok) return seek
  if (seek.value !== undefined) payload.seek = seek.value

  if (has(raw, 'contact_name')) {
    const contactName = requiredText(raw, 'contact_name', 'Kontaktname', 80)
    if (!contactName.ok) return contactName
    payload.contact_name = contactName.value
  }

  if (has(raw, 'contact_info')) {
    const contactInfo = requiredText(raw, 'contact_info', 'Kontaktinfo', 160)
    if (!contactInfo.ok) return contactInfo
    payload.contact_info = contactInfo.value
  }

  return { ok: true, value: payload }
}

export interface SkillUpdatePayload {
  title?: string
  description?: string
  type?: SkillType
  offer?: string | null
  seek?: string | null
  contact_name?: string
  contact_info?: string
}

export function validateSkillUpdate(raw: JsonObject): ValidationResult<SkillUpdatePayload> {
  const payload: SkillUpdatePayload = {}

  if (has(raw, 'title')) {
    const title = requiredText(raw, 'title', 'Titel', 120)
    if (!title.ok) return title
    payload.title = title.value
  }

  if (has(raw, 'description')) {
    const description = requiredText(raw, 'description', 'Beschreibung', 3_000)
    if (!description.ok) return description
    payload.description = description.value
  }

  const type = optionalEnum<SkillType>(raw, 'type', 'Typ', SKILL_TYPES)
  if (!type.ok) return type
  if (type.value !== undefined) payload.type = type.value

  const offer = optionalText(raw, 'offer', 'Skill-Detail', 120)
  if (!offer.ok) return offer
  if (offer.value !== undefined) payload.offer = offer.value

  const seek = optionalText(raw, 'seek', 'Skill-Detail', 120)
  if (!seek.ok) return seek
  if (seek.value !== undefined) payload.seek = seek.value

  if (has(raw, 'contact_name')) {
    const contactName = requiredText(raw, 'contact_name', 'Kontaktname', 80)
    if (!contactName.ok) return contactName
    payload.contact_name = contactName.value
  }

  if (has(raw, 'contact_info')) {
    const contactInfo = requiredText(raw, 'contact_info', 'Kontaktinfo', 160)
    if (!contactInfo.ok) return contactInfo
    payload.contact_info = contactInfo.value
  }

  return { ok: true, value: payload }
}

export interface LendCreatePayload {
  name: string
  description: string | null
  category: LendCategory
  image_url: string | null
  available: boolean
  contact: string | null
}

export interface LendUpdatePayload {
  name?: string
  description?: string | null
  category?: LendCategory
  image_url?: string | null
  available?: boolean
  contact?: string | null
}

function requiredLendCategory(raw: JsonObject): FieldResult<LendCategory> {
  const value = raw.category

  if (typeof value !== 'string' || !LEND_CATEGORY_VALUES.has(value)) {
    return { ok: false, error: 'Kategorie ist ungültig' }
  }

  return { ok: true, value: value as LendCategory }
}

function optionalLendCategory(raw: JsonObject): FieldResult<LendCategory | undefined> {
  if (!has(raw, 'category')) {
    return { ok: true, value: undefined }
  }

  return requiredLendCategory(raw)
}

export function validateLendCreate(raw: JsonObject): ValidationResult<LendCreatePayload> {
  const name = requiredText(raw, 'name', 'Name', 120)
  if (!name.ok) return name
  const description = optionalText(raw, 'description', 'Beschreibung', 3_000)
  if (!description.ok) return description
  const category = requiredLendCategory(raw)
  if (!category.ok) return category
  const imageUrl = optionalImageUrl(raw)
  if (!imageUrl.ok) return imageUrl
  const available = optionalBoolean(raw, 'available', 'Verfügbarkeit')
  if (!available.ok) return available
  const contact = optionalText(raw, 'contact', 'Kontaktinfo', 160)
  if (!contact.ok) return contact

  return {
    ok: true,
    value: {
      name: name.value,
      description: description.value ?? null,
      category: category.value,
      image_url: imageUrl.value ?? null,
      available: available.value ?? true,
      contact: contact.value ?? null,
    },
  }
}

export function validateLendUpdate(raw: JsonObject): ValidationResult<LendUpdatePayload> {
  const payload: LendUpdatePayload = {}

  if (has(raw, 'name')) {
    const name = requiredText(raw, 'name', 'Name', 120)
    if (!name.ok) return name
    payload.name = name.value
  }

  const description = optionalText(raw, 'description', 'Beschreibung', 3_000)
  if (!description.ok) return description
  if (description.value !== undefined) payload.description = description.value

  const category = optionalLendCategory(raw)
  if (!category.ok) return category
  if (category.value !== undefined) payload.category = category.value

  const imageUrl = optionalImageUrl(raw)
  if (!imageUrl.ok) return imageUrl
  if (imageUrl.value !== undefined) payload.image_url = imageUrl.value

  const available = optionalBoolean(raw, 'available', 'Verfügbarkeit')
  if (!available.ok) return available
  if (available.value !== undefined) payload.available = available.value

  const contact = optionalText(raw, 'contact', 'Kontaktinfo', 160)
  if (!contact.ok) return contact
  if (contact.value !== undefined) payload.contact = contact.value

  return { ok: true, value: payload }
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
}
