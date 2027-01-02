import type { DesignSide } from "../types/design.types"
import type { GroupSlot, GroupSlots } from "../types/group.types"
import type { GarmentMeasurements } from "../types/print.types"
import { DESIGN_SIDES } from "../constants/order.constants"
import { derivePrintArea } from "./print-area"

/** A narrower slot would make the pictures too small to sell */
export const MIN_SLOT_MM = { width: 150, height: 100 } as const
const MAX_SLOT_MM = 2000

// On an adult's T-shirt, 48 cm across: 270 x 320 mm, 60 mm below the collar. Children's shirts get the same proportions
const WIDTH_SHARE = 270 / 480
const TOP_SHARE = 60 / 480
const SHAPE = 320 / 270

/** Products whose slots are closer than this use one in common; a child's shirt next to an adult's keeps its own */
const SAME_BUILD = 0.85

const toTens = (mm: number): number => Math.round(mm / 10) * 10
const toTenths = (mm: number): number => Math.round(mm * 10) / 10

type Bounds = { width: number; top: number; bottom: number }

/** Where this product is printed on a side, measured from the collar. Null where a centred picture has no place */
function printBounds(garment: GarmentMeasurements, side: DesignSide): (Bounds & { flatWidth: number }) | null {
  try {
    const area = derivePrintArea(garment, side)
    // A logo on the chest is beside the middle, and so are all pictures in such a frame
    const half = area.widthMm / 2 - Math.abs(area.offsetXMm)
    const top = area.topOffsetMm - (side === "front" ? garment.neckDropFrontCm : garment.neckDropBackCm) * 10
    return { width: half * 2, top, bottom: top + area.heightMm, flatWidth: area.flatWidthMm }
  } catch {
    return null
  }
}

const boundsOf = (slot: GroupSlot): Bounds => ({ width: slot.width_mm, top: slot.top_mm, bottom: slot.top_mm + slot.height_mm })

/** What two places on a garment have in common, or null when that is too small for a picture */
function common(a: Bounds, b: Bounds): GroupSlot | null {
  const top = Math.max(a.top, b.top)
  const width = Math.min(a.width, b.width)
  const height = Math.min(a.bottom, b.bottom) - top
  if (width < MIN_SLOT_MM.width || height < MIN_SLOT_MM.height) return null
  return { width_mm: toTenths(width), height_mm: toTenths(height), top_mm: toTenths(top) }
}

/** The slot of a product nobody set one for, in proportion to its smallest size */
export function suggestGroupSlot(garment: GarmentMeasurements, side: DesignSide): GroupSlot | null {
  const bounds = printBounds(garment, side)
  if (!bounds) return null
  const width_mm = toTens(bounds.flatWidth * WIDTH_SHARE)
  return common(boundsOf({ width_mm, height_mm: toTens(width_mm * SHAPE), top_mm: toTens(bounds.flatWidth * TOP_SHARE) }), bounds)
}

/** The slot of a product: what the shop set, held inside the print frame, or the suggested one. Null: no groups on this side */
export function groupSlot(garment: GarmentMeasurements, side: DesignSide, set?: GroupSlots): GroupSlot | null {
  const own = set?.[side]
  if (!own) return suggestGroupSlot(garment, side)
  const bounds = printBounds(garment, side)
  return bounds && common(boundsOf(own), bounds)
}

/**
 * Slots for products worn together, in the order given. Those of about the same size share what they have in common, so
 * that a T-shirt and a hoodie line up; the others keep their own. Null when products that should line up cannot.
 */
export function alignSlots(slots: GroupSlot[]): GroupSlot[] | null {
  const aligned: GroupSlot[] = [...slots]
  const waiting = slots.map((_, i) => i).sort((a, b) => slots[b].width_mm - slots[a].width_mm)
  while (waiting.length > 0) {
    const widest = slots[waiting[0]].width_mm
    const alike = waiting.filter((i) => slots[i].width_mm >= widest * SAME_BUILD)
    waiting.splice(0, alike.length)
    const shared = alike.map((i) => slots[i]).reduce<GroupSlot | null>((a, b) => a && common(boundsOf(a), boundsOf(b)), slots[alike[0]])
    if (!shared) return null
    for (const i of alike) aligned[i] = shared
  }
  return aligned
}

/** All pictures of a group smaller at once. They stay as far below the collar */
export const scaleSlot = (slot: GroupSlot, scale: number): GroupSlot => ({
  ...slot,
  width_mm: toTenths(slot.width_mm * scale),
  height_mm: toTenths(slot.height_mm * scale),
})

/** A picture in its slot: as large as fits, never stretched, its top edge on the top of the slot */
export function fitInSlot(ink: { width: number; height: number }, slot: GroupSlot): { width_mm: number; height_mm: number; top_mm: number } {
  const scale = Math.min(slot.width_mm / ink.width, slot.height_mm / ink.height)
  return { width_mm: ink.width * scale, height_mm: ink.height * scale, top_mm: slot.top_mm }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)
const inRange = (v: unknown, min: number): v is number => typeof v === "number" && v >= min && v <= MAX_SLOT_MM

/** Validates untrusted slots; null when any of them is unusable */
export function parseGroupSlots(raw: unknown): GroupSlots | null {
  if (!isRecord(raw)) return null
  const slots: GroupSlots = {}
  for (const side of DESIGN_SIDES) {
    const value = raw[side]
    if (value === undefined || value === null) continue
    if (!isRecord(value)) return null
    const { width_mm, height_mm, top_mm } = value
    // A customer may have made all pictures smaller, so these only have to be real
    if (!inRange(width_mm, 1) || !inRange(height_mm, 1) || !inRange(top_mm, 0)) return null
    slots[side] = { width_mm, height_mm, top_mm }
  }
  return slots
}
