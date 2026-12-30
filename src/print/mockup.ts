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
    x: (1 - width) / 2,
    y: (area.topOffsetMm * scale - MOCKUP_AREA.topOffsetMm[area.side]) / MOCKUP_AREA.heightMm,
    width,
    height: (area.heightMm * scale) / MOCKUP_AREA.heightMm,
  }
}
