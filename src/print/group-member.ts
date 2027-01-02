import type { GroupKind, GroupMember } from "../types/group.types"
import { parseGroupSlots } from "./group-slot"

export const GROUP_KINDS: readonly GroupKind[] = ["sizes", "pictures", "names"]

/** Most characters of what a customer types */
export const GROUP_TEXT = { label: 60, member: 40, print_name: 30, print_number: 4 } as const

const ID = /^[A-Za-z0-9_-]{1,64}$/
/** Places a list could have; how many pieces a group may hold is a setting of the shop */
const MAX_NO = 10_000

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)

/** Composed letters, single spaces, no line breaks or other control characters */
export const tidyText = (value: string): string =>
  value.normalize("NFC").replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, " ").trim()

/** Undefined when it is not text, or too long */
function text(value: unknown, most: number): string | null | undefined {
  if (value === undefined || value === null) return null
  if (typeof value !== "string") return undefined
  const tidy = tidyText(value)
  return [...tidy].length > most ? undefined : tidy || null
}

/** Reads `metadata.group` of a line item; null when it is absent or not usable */
export function parseGroupMember(raw: unknown): GroupMember | null {
  if (!isRecord(raw)) return null
  const { id, kind, no } = raw
  if (typeof id !== "string" || !ID.test(id)) return null
  if (!(GROUP_KINDS as readonly unknown[]).includes(kind)) return null
  if (typeof no !== "number" || !Number.isInteger(no) || no < 1 || no > MAX_NO) return null

  const label = text(raw.label, GROUP_TEXT.label)
  const member = text(raw.member, GROUP_TEXT.member)
  const print_name = text(raw.print_name, GROUP_TEXT.print_name)
  const print_number = text(raw.print_number, GROUP_TEXT.print_number)
  if (label === undefined || member === undefined || print_name === undefined || print_number === undefined) return null

  const slots = raw.slots === undefined || raw.slots === null ? undefined : parseGroupSlots(raw.slots)
  if (slots === null) return null
  return { id, kind: kind as GroupKind, label, no, member, print_name, print_number, ...(slots ? { slots } : {}) }
}
