import type { DesignSide, ShirtType } from "./design.types"
import type { GroupSlots } from "./group.types"
import type { PrintMethod, PrintSetup } from "./print-setup.types"

export interface SizeChartRow {
  size: string
  /** Shoulder width, cm */
  shoulder: number
  /** Chest circumference, cm */
  chest: number
  /** Body length (HPS to hem), cm */
  length: number
  /** Recommended wearer, shown to customers (e.g. "58-65kg") */
  fit?: string
}

export interface GarmentColor {
  name: string
  /** Screen colour only; never used to order fabric */
  hex: string
  is_dark: boolean
  /** DTG needs a white underbase on every non-white garment */
  needs_underbase: boolean
  pantone_tcx?: string | null
  supplier_code?: string | null
}

/** Stored at product.metadata.print_config */
export interface PrintConfigMeta {
  shirt_type?: ShirtType
  size_chart: SizeChartRow[]
  neck_drop_front_cm: number
  neck_drop_back_cm: number
  colors: GarmentColor[]
  /** Render-service mockup ids per side, shown in this order. White shirts serve light colours, black ones dark */
  mockups?: Partial<Record<DesignSide, string[]>>
  /** Frames, print method and quality set in the admin. Products without it get frames worked out from their size chart */
  print?: PrintSetup
  /** Where the pictures of a group go. A side without one gets a slot worked out from the size chart */
  group_slots?: GroupSlots
}

export interface GarmentMeasurements {
  /** Decides how large a print may be; a T-shirt when absent */
  shirtType?: ShirtType
  sizeChart: SizeChartRow[]
  /** Collar depth below HPS, cm */
  neckDropFrontCm: number
  neckDropBackCm: number
  print?: PrintSetup
}

export interface PrintConfig {
  maxPrintWidthMm: number
  maxPrintHeightMm: number
  /** Share of the flat chest width that may be printed */
  chestUsage: number
  /** Empty space between the collar edge and the top of the print */
  gapBelowCollarMm: number
  /** Minimum clearance between the print bottom and the hem */
  hemMarginMm: number
  dpi: number
}

export interface PrintArea {
  side: DesignSide
  widthMm: number
  heightMm: number
  widthPx: number
  heightPx: number
  /** Distance from HPS down to the top edge of the print */
  topOffsetMm: number
  /** How far the middle of the print lies to the right of the middle of the garment, as seen in the picture */
  offsetXMm: number
  dpi: number
  /** Flat garment width the print was sized against (smallest size) */
  flatWidthMm: number
}

/** Where the garment sits inside a line-art image, measured in image pixels */
export interface ArtCalibration {
  bodyWidthPx: number
  centerX: number
  hpsY: number
}

export interface ArtRect {
  x: number
  y: number
  width: number
  height: number
}

// A type alias, not an interface, so it can be stored in a JSON column (Record<string, unknown>)
export type PrintPlacement = {
  side: DesignSide
  print_size_mm: { width: number; height: number }
  artwork_px: { width: number; height: number }
  dpi: number
  reference: "HPS"
  top_offset_mm: number
  horizontal_offset_mm: number
  /** Absent on orders placed before products had a print setup */
  method?: PrintMethod
  garment_type?: ShirtType
  /** From HPS to the collar edge at the centre; the print starts `top_offset_mm - collar_drop_mm` below the collar */
  collar_drop_mm?: number
  min_line_mm?: number
  max_colors?: number | null
}

export interface GarmentSnapshot {
  size: string
  color_name: string
  color_hex: string
  needs_underbase: boolean
  supplier_color_code: string | null
}

export interface DesignAsset {
  side: DesignSide
  png_url: string
  json_url: string
  preview_url?: string
  placement: PrintPlacement
}
