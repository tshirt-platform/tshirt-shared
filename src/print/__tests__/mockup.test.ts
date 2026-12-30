import { describe, expect, it } from "vitest"
import { isDarkCloth, mockupsForColor, toMockupRect } from "../mockup"
import { derivePrintArea } from "../print-area"
import { DEFAULT_PRINT_CONFIG_META, toGarmentMeasurements } from "../print-config"

const tshirt = toGarmentMeasurements(DEFAULT_PRINT_CONFIG_META)

describe("toMockupRect", () => {
  it.each(["front", "back"] as const)("fills the mesh with a full T-shirt print (%s)", (side) => {
    const rect = toMockupRect(derivePrintArea(tshirt, side))
    expect(rect.x).toBeCloseTo(0, 6)
    expect(rect.y).toBeCloseTo(0, 6)
    expect(rect.width).toBeCloseTo(1, 6)
    expect(rect.height).toBeCloseTo(1, 6)
  })

  it("centres a smaller print and starts it lower", () => {
    const rect = toMockupRect(derivePrintArea({ ...tshirt, shirtType: "polo" }, "front"))
    expect(rect.width).toBeCloseTo(264 / 350, 3)
    expect(rect.x).toBeCloseTo((1 - rect.width) / 2, 6)
    expect(rect.y).toBeCloseTo(10 / 500, 6)
    expect(rect.height).toBeCloseTo(336 / 500, 2)
  })

  it("keeps the share of the body on a wider garment", () => {
    const wide = { ...tshirt, sizeChart: [{ size: "M", shoulder: 50, chest: 120, length: 80 }] }
    expect(toMockupRect(derivePrintArea(wide, "back")).width).toBeCloseTo(480 / 600, 6)
  })
})

describe("mockupsForColor", () => {
  const light = { id: "a", dark: false }
  const dark = { id: "b", dark: true }

  it("knows black and navy from everything else", () => {
    expect(["#1A1A1A", "#1B2A4A", "#000000"].map(isDarkCloth)).toEqual([true, true, true])
    expect(["#F4F4F0", "#C8102E", "#9A9A9A"].map(isDarkCloth)).toEqual([false, false, false])
  })

  it("picks photos of a matching shirt, or any when there is none", () => {
    expect(mockupsForColor([light, dark], "#1A1A1A")).toEqual([dark])
    expect(mockupsForColor([light, dark], "#F4F4F0")).toEqual([light])
    expect(mockupsForColor([light], "#1A1A1A")).toEqual([light])
  })
})
