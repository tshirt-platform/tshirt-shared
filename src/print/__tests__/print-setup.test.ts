import { describe, expect, it } from "vitest"
import type { PrintConfigMeta } from "../../types/print.types"
import type { PrintSetup } from "../../types/print-setup.types"
import { SHIRT_TYPES } from "../../constants/order.constants"
import { garmentDrawing } from "../garment-drawing"
import { toMockupRect } from "../mockup"
import { derivePrintArea, toArtRect, toPlacement } from "../print-area"
import { DEFAULT_PRINT_CONFIG_META, parsePrintConfig, toGarmentMeasurements } from "../print-config"
import { PRINT_METHOD_IDS } from "../print-methods"
import { panelRow, parsePrintSetup, printSetupProblems, printableSides, suggestPrintSetup } from "../print-setup"

const setup: PrintSetup = {
  method: "screen",
  dpi: 200,
  min_image_dpi: 120,
  min_line_mm: 0.4,
  max_colors: 3,
  frames: { front: { width_mm: 254, height_mm: 127, top_mm: 70, offset_x_mm: 10 } },
}
const meta: PrintConfigMeta = { ...DEFAULT_PRINT_CONFIG_META, shirt_type: "hoodie", print: setup }
const garment = toGarmentMeasurements(meta)
const tote = toGarmentMeasurements({
  ...DEFAULT_PRINT_CONFIG_META,
  shirt_type: "tote",
  size_chart: [panelRow("Một cỡ", 35, 40)],
  neck_drop_front_cm: 0,
  neck_drop_back_cm: 0,
})

describe("a product's own print setup", () => {
  it("decides the print area instead of the size chart", () => {
    const area = derivePrintArea(garment, "front")
    expect(area).toMatchObject({ widthMm: 254, heightMm: 127, widthPx: 2000, heightPx: 1000, dpi: 200, offsetXMm: 10 })
    expect(area.topOffsetMm).toBe(80 + 70)
  })

  it("refuses a side that is not printed", () => {
    expect(printableSides(meta)).toEqual(["front"])
    expect(() => derivePrintArea(garment, "back")).toThrow(RangeError)
    expect(printableSides({})).toEqual(["front", "back"])
  })

  it("moves the frame sideways on the drawing and on photos", () => {
    const area = derivePrintArea(garment, "front")
    const art = { bodyWidthPx: 480, centerX: 500, hpsY: 0 }
    expect(toArtRect(area, art).x).toBe(500 + 10 - 127)
    const rect = toMockupRect(area)
    expect(rect.x + rect.width / 2).toBeCloseTo(0.5 + 10 / 350)
  })

  it("is remembered by the order", () => {
    expect(toPlacement(derivePrintArea(garment, "front"), garment)).toMatchObject({
      method: "screen", garment_type: "hoodie", collar_drop_mm: 80, top_offset_mm: 150, dpi: 200, max_colors: 3, horizontal_offset_mm: 10,
    })
  })

  it("survives parsing, and a broken one makes the config unusable", () => {
    expect(parsePrintConfig(structuredClone(meta))?.print).toEqual(setup)
    expect(parsePrintConfig(DEFAULT_PRINT_CONFIG_META)).not.toHaveProperty("print")
    expect(parsePrintConfig({ ...meta, print: { ...setup, method: "magic" } })).toBeNull()
  })

  it.each([
    [{ method: "toString" }], [{ dpi: 72 }], [{ dpi: Number.NaN }], [{ max_colors: 1.5 }], [{ frames: {} }],
    [{ frames: { front: { width_mm: 5, height_mm: 100, top_mm: 0 } } }], [{ min_line_mm: -1 }], [{ min_line_mm: 1000 }], [{ max_colors: 1e15 }], [{ min_image_dpi: 5000 }],
    [{ frames: { front: { width_mm: 1e300, height_mm: 100, top_mm: 0 } } }],
    [{ frames: { front: { width_mm: 100, height_mm: 100, top_mm: 0, offset_x_mm: 1e9 } } }],
  ])("rejects %j", (over) => expect(parsePrintSetup({ ...setup, ...over })).toBeNull())
})

describe("suggestions and checks", () => {
  it("suggests today's print for a T-shirt", () => {
    const tee = toGarmentMeasurements(DEFAULT_PRINT_CONFIG_META)
    const old = derivePrintArea(tee, "front")
    const now = derivePrintArea({ ...tee, print: suggestPrintSetup(tee) }, "front")
    expect(now).toEqual(old)
  })

  it.each(PRINT_METHOD_IDS)("suggests a setup for a tote printed by %s that parses and fits", (method) => {
    const s = suggestPrintSetup(tote, method)
    expect(parsePrintSetup(s)).toEqual(s)
    expect(printSetupProblems(tote, s)).toEqual([])
    expect(s.frames.front!.width_mm).toBeLessThan(350)
  })

  it("keeps a hoodie's print above the pocket and a polo's beside the buttons", () => {
    const hoodie = suggestPrintSetup({ ...garment, print: undefined }).frames.front!
    expect(80 + hoodie.top_mm + hoodie.height_mm).toBeLessThan(680 * 0.68)
    const polo = { ...garment, print: undefined, shirtType: "polo" as const }
    const setup = suggestPrintSetup(polo)
    expect(setup.frames.front!.offset_x_mm - setup.frames.front!.width_mm / 2).toBeGreaterThan(16)
    expect(printSetupProblems(polo, setup)).toEqual([])
  })

  it("suggests nothing rather than a frame that cannot be stored", () => {
    const small = (shirtType: "hoodie" | "polo", chest: number, length: number, drop: number) =>
      ({ shirtType, sizeChart: [{ size: "1", shoulder: 20, chest, length }], neckDropFrontCm: drop, neckDropBackCm: 2 })
    expect(suggestPrintSetup(small("hoodie", 35.4, 33, 13.7)).frames.front).toBeUndefined()
    const polo = small("polo", 50, 36, 5)
    expect(printSetupProblems(polo, suggestPrintSetup(polo)).filter((p) => p.side === "front")).toEqual([])
    expect(suggestPrintSetup({ ...polo, sizeChart: [] }).frames).toEqual({})
  })

  it("names each way a frame can fail", () => {
    const codes = (frame: Partial<PrintSetup["frames"]["front"] & object>, dpi = 300) =>
      printSetupProblems(garment, { ...setup, dpi, frames: { front: { ...setup.frames.front!, ...frame } } }).map((p) => p.code)
    expect(codes({ width_mm: 500 })).toEqual(["too_wide"])
    expect(codes({ offset_x_mm: -120 })).toEqual(["off_garment"])
    expect(codes({ height_mm: 540 })).toEqual(["too_low"])
    expect(codes({ width_mm: 350, height_mm: 500, top_mm: 40, offset_x_mm: 0 }, 600)).toEqual(["too_many_pixels"])
    expect(printSetupProblems(garment, { ...setup, frames: {} }).map((p) => p.code)).toEqual(["no_side"])
  })
})

describe("garmentDrawing", () => {
  it.each(SHIRT_TYPES)("draws a %s with usable numbers on both sides", (shirtType) => {
    for (const side of ["front", "back"] as const) {
      const d = garmentDrawing({ ...(shirtType === "tote" ? tote : garment), shirtType }, side)
      expect([...d.cloth, ...d.seams].join()).not.toMatch(/NaN|undefined|Infinity/)
      expect(d.bounds.width).toBeGreaterThan(300)
      expect(d.cloth.every((path) => path.endsWith("Z"))).toBe(true)
    }
  })
})
