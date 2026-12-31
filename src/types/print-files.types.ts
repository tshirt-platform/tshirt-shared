import type { PrintMethod } from "./print-setup.types"

/** Sent by the backend to tshirt-render with the customer's artwork: POST /print-files */
export type PrintFilesRequest = {
  method: PrintMethod
  dpi: number
  /** Size of the whole artwork file on the garment */
  frame_mm: { width: number; height: number }
  garment_hex: string | null
  /** False on white cloth, and for methods without a white layer */
  underbase: boolean
  min_line_mm: number
  max_colors: number | null
  /** Start of every file name, e.g. "1001-1-L-DEN-front" */
  name: string
}

export type PrintFileKind =
  /** The artwork cut to its ink, ready for the shop's software */
  | "artwork"
  /** Where white goes under the colours */
  | "underbase"
  /** One ink of a screen print */
  | "plate"
  /** Cutting lines for one colour of vinyl */
  | "cut"
  /** Every ink laid together, for checking */
  | "composite"

export type PrintFile = {
  name: string
  kind: PrintFileKind
  /** Ink colour of a plate or a cut */
  color_hex: string | null
}

export type PrintFilesWarning = {
  code: "empty" | "thin_lines" | "soft_edges" | "too_many_colors" | "dark_garment" | "size_mismatch"
  /** What was measured, e.g. the thinnest line in mm or the number of colours */
  value: number | null
}

/** `report.json` inside the zip that POST /print-files answers with */
export type PrintFilesReport = {
  /** The ink itself inside the frame, from the frame's top-left corner; null when there is none */
  ink_mm: { x: number; y: number; width: number; height: number } | null
  files: PrintFile[]
  colors: Array<{ hex: string; share: number }>
  warnings: PrintFilesWarning[]
}
