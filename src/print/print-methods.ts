import type { PrintMethod, PrintMethodSpec } from "../types/print-setup.types"

// Starting values, not promises: every shop has its own limits, so the admin can change them per product
export const PRINT_METHODS: Record<PrintMethod, PrintMethodSpec> = {
  dtf: {
    method: "dtf",
    whiteLayer: true,
    lightClothOnly: false,
    mirrored: false,
    softEdges: false,
    defaults: { dpi: 300, min_image_dpi: 150, min_line_mm: 0.5, max_colors: null },
  },
  dtg: {
    method: "dtg",
    whiteLayer: true,
    lightClothOnly: false,
    mirrored: false,
    softEdges: true,
    defaults: { dpi: 300, min_image_dpi: 150, min_line_mm: 0.5, max_colors: null },
  },
  screen: {
    method: "screen",
    whiteLayer: true,
    lightClothOnly: false,
    mirrored: false,
    softEdges: false,
    defaults: { dpi: 300, min_image_dpi: 150, min_line_mm: 0.5, max_colors: 4 },
  },
  sublimation: {
    method: "sublimation",
    whiteLayer: false,
    lightClothOnly: true,
    mirrored: true,
    softEdges: true,
    defaults: { dpi: 300, min_image_dpi: 150, min_line_mm: 0.3, max_colors: null },
  },
  vinyl: {
    method: "vinyl",
    whiteLayer: false,
    lightClothOnly: false,
    mirrored: true,
    softEdges: false,
    defaults: { dpi: 300, min_image_dpi: 150, min_line_mm: 1.5, max_colors: 3 },
  },
}

export const PRINT_METHOD_IDS = Object.keys(PRINT_METHODS) as PrintMethod[]

export const isPrintMethod = (v: unknown): v is PrintMethod =>
  (PRINT_METHOD_IDS as unknown[]).includes(v)
