import type { DesignSide } from "./design.types"

export type PrintMethod = "dtf" | "dtg" | "screen" | "sublimation" | "vinyl"

/** Where a product is printed on one side. The same frame serves every size of the product */
export type PrintFrame = {
  width_mm: number
  height_mm: number
  /** From the collar edge at the centre (the top edge of a bag or panel) down to the frame */
  top_mm: number
  /** Middle of the frame to the right of the middle of the garment, as seen in the picture */
  offset_x_mm: number
}

/** Stored at product.metadata.print_config.print */
export type PrintSetup = {
  method: PrintMethod
  /** Resolution of the print file */
  dpi: number
  /** Customers are warned when a picture is stretched below this */
  min_image_dpi: number
  /** Thinnest line this method holds on this cloth */
  min_line_mm: number
  /** Most ink colours in one design; null when it does not matter */
  max_colors: number | null
  /** A side that is absent is not printed */
  frames: Partial<Record<DesignSide, PrintFrame>>
}

/** What is true of a way of printing, whatever the product */
export type PrintMethodSpec = {
  method: PrintMethod
  /** Prints white under the colours on a coloured garment */
  whiteLayer: boolean
  /** Shows only on light cloth: there is no white, and the cloth colour comes through */
  lightClothOnly: boolean
  /** The file is handed over as a mirror image */
  mirrored: boolean
  /** Can carry half-transparent ink; the others need solid shapes or halftone dots */
  softEdges: boolean
  /** Starting values for a new product; the admin changes them to what the shop says */
  defaults: Pick<PrintSetup, "dpi" | "min_image_dpi" | "min_line_mm" | "max_colors">
}

export type PrintSetupProblem = {
  code: "no_side" | "too_wide" | "too_low" | "off_garment" | "too_many_pixels"
  side: DesignSide | null
  /** The largest value that would do, in millimetres (megapixels for too_many_pixels) */
  limit: number | null
}
