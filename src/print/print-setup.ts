import type { DesignSide, ShirtType } from "../types/design.types"
import type { GarmentMeasurements, PrintConfigMeta, SizeChartRow } from "../types/print.types"
import type { PrintFrame, PrintMethod, PrintSetup, PrintSetupProblem } from "../types/print-setup.types"
import { DESIGN_SIDES } from "../constants/order.constants"
import { PRINT_METHODS, isPrintMethod } from "./print-methods"
import { HOODIE_POCKET_TOP } from "./garment-drawing"
import { derivePrintArea, mmToPx } from "./print-area"

/** Phones run out of memory on larger print files. A 350 x 500 mm print at 300 DPI is 24.4 */
export const MAX_ARTWORK_MEGAPIXELS = 40
export const PRINT_DPI_RANGE = { min: 150, max: 600 } as const
const MIN_FRAME_MM = 20
/** Nothing sold here is larger; the renderer refuses more than this too */
const MAX_FRAME_MM = 2000
const MAX_LINE_MM = 20
const MAX_COLORS = 100

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)
const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v)

function parseFrame(raw: unknown): PrintFrame | null {
  if (!isRecord(raw)) return null
  const { width_mm, height_mm, top_mm, offset_x_mm } = raw
  if (!isNumber(width_mm) || !isNumber(height_mm) || width_mm < MIN_FRAME_MM || height_mm < MIN_FRAME_MM) return null
  if (width_mm > MAX_FRAME_MM || height_mm > MAX_FRAME_MM) return null
  if (!isNumber(top_mm) || top_mm < 0 || top_mm > MAX_FRAME_MM) return null
  if (offset_x_mm !== undefined && !(isNumber(offset_x_mm) && Math.abs(offset_x_mm) <= MAX_FRAME_MM)) return null
  return { width_mm, height_mm, top_mm, offset_x_mm: offset_x_mm ?? 0 }
}

/** Validates an untrusted print setup; null when any part of it is unusable */
export function parsePrintSetup(raw: unknown): PrintSetup | null {
  if (!isRecord(raw) || !isRecord(raw.frames)) return null
  const { method, dpi, min_image_dpi, min_line_mm, max_colors } = raw
  if (!isPrintMethod(method)) return null
  if (!isNumber(dpi) || dpi < PRINT_DPI_RANGE.min || dpi > PRINT_DPI_RANGE.max) return null
  if (!isNumber(min_image_dpi) || min_image_dpi <= 0 || min_image_dpi > PRINT_DPI_RANGE.max || !isNumber(min_line_mm) || min_line_mm < 0 || min_line_mm > MAX_LINE_MM) return null
  if (max_colors !== null && !(isNumber(max_colors) && Number.isInteger(max_colors) && max_colors >= 1 && max_colors <= MAX_COLORS)) return null

  const frames: PrintSetup["frames"] = {}
  for (const side of DESIGN_SIDES) {
    const value = raw.frames[side]
    if (value === undefined || value === null) continue
    const frame = parseFrame(value)
    if (!frame) return null
    frames[side] = frame
  }
  if (Object.keys(frames).length === 0) return null
  return { method, dpi, min_image_dpi, min_line_mm, max_colors, frames }
}

/** A logo on the wearer's left chest, clear of a polo's buttons */
const CHEST_LOGO: PrintFrame = { width_mm: 90, height_mm: 90, top_mm: 60, offset_x_mm: 100 }
const GAP_ABOVE_POCKET_MM = 20

/** Where a new product is usually printed: the starting point in the admin. Null when nothing fits */
export function suggestFrame(garment: GarmentMeasurements, side: DesignSide): PrintFrame | null {
  if (garment.sizeChart.length === 0) return null
  if (garment.shirtType === "polo" && side === "front") {
    // On a child's polo the logo moves towards the buttons rather than off the shirt
    const flatWidth = Math.min(...garment.sizeChart.map((r) => r.chest)) * 5
    if (!(flatWidth > 0)) return null
    const furthest = Math.floor((flatWidth - CHEST_LOGO.width_mm) / 2) - 10
    return { ...CHEST_LOGO, offset_x_mm: Math.min(CHEST_LOGO.offset_x_mm, furthest) }
  }
  try {
    const area = derivePrintArea({ ...garment, print: undefined }, side)
    const drop = side === "front" ? garment.neckDropFrontCm : garment.neckDropBackCm
    const pocketMm = Math.min(...garment.sizeChart.map((r) => r.length)) * 10 * HOODIE_POCKET_TOP
    const room = garment.shirtType === "hoodie" && side === "front" ? pocketMm - GAP_ABOVE_POCKET_MM - area.topOffsetMm : Infinity
    const [width_mm, height_mm] = [Math.floor(area.widthMm), Math.floor(Math.min(area.heightMm, room))]
    if (width_mm < MIN_FRAME_MM || height_mm < MIN_FRAME_MM) return null
    return {
      width_mm,
      height_mm,
      top_mm: Math.round(area.topOffsetMm - drop * 10),
      offset_x_mm: 0,
    }
  } catch {
    return null
  }
}

/** `frames` is empty when nothing fits, and parsePrintSetup refuses that */
export function suggestPrintSetup(garment: GarmentMeasurements, method: PrintMethod = "dtf"): PrintSetup {
  const frames: PrintSetup["frames"] = {}
  for (const side of DESIGN_SIDES) {
    const frame = suggestFrame(garment, side)
    if (frame) frames[side] = frame
  }
  return { method, ...PRINT_METHODS[method].defaults, frames }
}

/** The sides a customer may design. Products without a setup are printed on both */
export function printableSides(meta: Pick<PrintConfigMeta, "print">): DesignSide[] {
  const { print } = meta
  return print ? DESIGN_SIDES.filter((side) => print.frames[side]) : [...DESIGN_SIDES]
}

/** What stops this setup from being printed on the smallest size; empty when it fits */
export function printSetupProblems(garment: GarmentMeasurements, setup: PrintSetup): PrintSetupProblem[] {
  const problems: PrintSetupProblem[] = []
  const flatWidth = Math.min(...garment.sizeChart.map((r) => r.chest)) * 5
  const length = Math.min(...garment.sizeChart.map((r) => r.length)) * 10
  let sides = 0
  for (const side of DESIGN_SIDES) {
    const frame = setup.frames[side]
    if (!frame) continue
    sides++
    const drop = (side === "front" ? garment.neckDropFrontCm : garment.neckDropBackCm) * 10
    if (frame.width_mm > flatWidth) problems.push({ code: "too_wide", side, limit: flatWidth })
    else if (Math.abs(frame.offset_x_mm) + frame.width_mm / 2 > flatWidth / 2) {
      problems.push({ code: "off_garment", side, limit: (flatWidth - frame.width_mm) / 2 })
    }
    const room = length - drop - frame.top_mm
    if (frame.height_mm > room) problems.push({ code: "too_low", side, limit: Math.max(0, room) })
    const megapixels = (mmToPx(frame.width_mm, setup.dpi) * mmToPx(frame.height_mm, setup.dpi)) / 1e6
    if (megapixels > MAX_ARTWORK_MEGAPIXELS) problems.push({ code: "too_many_pixels", side, limit: MAX_ARTWORK_MEGAPIXELS })
  }
  if (sides === 0) problems.push({ code: "no_side", side: null, limit: null })
  return problems
}

/** Bags and panels have a width and a height; the size chart holds them as if they were a garment lying flat */
export const isFlatPanel = (type: ShirtType | undefined): boolean => type === "tote" || type === "other"

export const panelRow = (size: string, widthCm: number, heightCm: number): SizeChartRow => ({
  size,
  shoulder: widthCm,
  chest: widthCm * 2,
  length: heightCm,
})
