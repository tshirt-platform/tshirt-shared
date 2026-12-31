import type { DesignSide } from "../types/design.types"
import type { PrintArea } from "../types/print.types"
import { PRINT_CONFIGS } from "./print-area"

/** The part of a shirt a mockup's mesh covers: a full T-shirt print on the smallest size */
export const MOCKUP_AREA = {
  widthMm: PRINT_CONFIGS.tshirt.maxPrintWidthMm,
  heightMm: PRINT_CONFIGS.tshirt.maxPrintHeightMm,
  bodyWidthMm: 480,
  topOffsetMm: { front: 120, back: 65 } satisfies Record<DesignSide, number>,
} as const

export interface MockupRect {
  /** Shares of the mockup area, 0..1 when the print lies fully inside it */
  x: number
  y: number
  width: number
  height: number
}

/**
 * Where a product's own print lies on a mockup's mesh. One photo serves products with different size
 * charts, so the print keeps its share of the body rather than its millimetres.
 */
export function toMockupRect(area: PrintArea): MockupRect {
  const scale = MOCKUP_AREA.bodyWidthMm / area.flatWidthMm
  const width = (area.widthMm * scale) / MOCKUP_AREA.widthMm
  return {
    x: (1 - width) / 2 + (area.offsetXMm * scale) / MOCKUP_AREA.widthMm,
    y: (area.topOffsetMm * scale - MOCKUP_AREA.topOffsetMm[area.side]) / MOCKUP_AREA.heightMm,
    width,
    height: (area.heightMm * scale) / MOCKUP_AREA.heightMm,
  }
}

const DARK_CLOTH_LUMINANCE = 0.075

/** Black, navy, charcoal: a photo of a black shirt carries these, a dyed white one looks flat */
export function isDarkCloth(hex: string): boolean {
  const n = Number.parseInt(hex.replace("#", ""), 16)
  const linear = [n >> 16, (n >> 8) & 255, n & 255].map((c) => {
    const v = c / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2] < DARK_CLOTH_LUMINANCE
}

/** The photos that suit a fabric colour; all of them when none was taken for it */
export function mockupsForColor<T extends { dark: boolean }>(mockups: T[], hex: string): T[] {
  const fitting = mockups.filter((m) => m.dark === isDarkCloth(hex))
  return fitting.length > 0 ? fitting : mockups
}
