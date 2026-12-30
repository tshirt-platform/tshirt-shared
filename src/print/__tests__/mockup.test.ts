import { describe, expect, it } from "vitest"
import { toMockupRect } from "../mockup"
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
