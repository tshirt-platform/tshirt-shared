import { describe, expect, it } from "vitest"
import type { GarmentMeasurements, GroupSlot, ShirtType } from "../../index"
import {
  alignSlots, DEFAULT_PRINT_CONFIG_META, findGarmentColor, fitInSlot, groupSlot, parseGroupMember, parsePrintConfig,
  scaleSlot, suggestGroupSlot, suggestPrintSetup, toGarmentMeasurements,
} from "../../index"

const adult = toGarmentMeasurements(DEFAULT_PRINT_CONFIG_META)
const child = (chest: number, length: number): GarmentMeasurements => ({
  ...adult, neckDropFrontCm: 6, sizeChart: [{ size: "1", shoulder: 25, chest, length }],
})
const as = (shirtType: ShirtType): GarmentMeasurements => {
  const garment = { ...adult, shirtType }
  return { ...garment, print: suggestPrintSetup(garment) }
}
const slot = (width_mm: number, height_mm: number, top_mm: number): GroupSlot => ({ width_mm, height_mm, top_mm })
const must = <T,>(v: T | null): T => {
  if (v === null) throw new Error("expected a value")
  return v
}

describe("the slot of a product", () => {
  it("is in proportion to the smallest size", () => {
    expect(suggestGroupSlot(adult, "front")).toEqual(slot(270, 320, 60))
    expect(suggestGroupSlot(child(78, 52), "front")).toEqual(slot(220, 260, 50))
    expect(suggestGroupSlot(child(60, 42), "front")).toEqual(slot(170, 200, 40))
  })

  it("stays inside the print frame", () => {
    const hoodie = must(suggestGroupSlot(as("hoodie"), "front"))
    expect(hoodie.top_mm).toBe(60)
    expect(hoodie.width_mm).toBeLessThanOrEqual(264)
    expect(groupSlot(adult, "front", { front: slot(900, 900, 0) })).toEqual(slot(350, 500, 40))
  })

  it("does not exist beside the buttons of a polo, on a side that is not printed, or where it gets too small", () => {
    expect(suggestGroupSlot(as("polo"), "front")).toBeNull()
    const frontOnly = as("tshirt")
    delete frontOnly.print?.frames.back
    expect(suggestGroupSlot(frontOnly, "back")).toBeNull()
    expect(groupSlot(adult, "front", { front: slot(100, 300, 60) })).toBeNull()
  })
})

describe("products worn together", () => {
  it("share a slot when they are of about the same size", () => {
    const [shirt, hoodie] = [slot(270, 320, 60), slot(264, 282, 70)]
    expect(alignSlots([shirt, hoodie])).toEqual([slot(264, 282, 70), slot(264, 282, 70)])
  })

  it("leaves a child's shirt its own, in the order given", () => {
    const slots = [slot(170, 200, 40), slot(270, 320, 60), slot(220, 260, 50)]
    expect(alignSlots(slots)).toEqual(slots)
  })

  it("says so when they have no place in common", () => {
    expect(alignSlots([slot(270, 100, 60), slot(270, 320, 170)])).toBeNull()
    expect(alignSlots([])).toEqual([])
  })
})

describe("a picture in its slot", () => {
  it("has its top edge in the same place whatever its shape", () => {
    expect(fitInSlot({ width: 3, height: 4 }, slot(270, 320, 60))).toEqual({ width_mm: 240, height_mm: 320, top_mm: 60 })
    const wide = fitInSlot({ width: 16, height: 9 }, slot(270, 320, 60))
    expect(wide).toMatchObject({ width_mm: 270, top_mm: 60 })
    expect(wide.height_mm).toBeCloseTo(151.9, 1)
    expect(scaleSlot(slot(270, 320, 60), 0.5)).toEqual(slot(135, 160, 60))
  })
})

describe("the group of a line item", () => {
  const raw = { id: "3f0c", kind: "names", no: 2, label: " Lớp  12A ", member: "", print_name: "PHƯƠNG\nTHẢO".normalize("NFD"), print_number: "07" }

  it("is read with its words tidied", () => {
    expect(parseGroupMember(raw)).toEqual({
      id: "3f0c", kind: "names", no: 2, label: "Lớp 12A", member: null, print_name: "PHƯƠNG THẢO", print_number: "07",
    })
    expect(parseGroupMember({ ...raw, slots: { front: slot(135, 160, 60) } })?.slots).toEqual({ front: slot(135, 160, 60) })
  })

  it.each([
    ["no id", { id: "" }], ["a path for an id", { id: "../x" }], ["an unknown kind", { kind: "other" }], ["no place", { no: 0 }],
    ["a number that lost its zero", { print_number: 7 }], ["a long name", { print_name: "A".repeat(31) }],
    ["a broken slot", { slots: { front: { width_mm: 1e9 } } }],
  ])("is refused with %s", (_, change) => {
    expect(parseGroupMember({ ...raw, ...change })).toBeNull()
  })
})

describe("the print setup of a product", () => {
  it("keeps the slots a shop set, and refuses broken ones", () => {
    const group_slots = { front: slot(250, 300, 70) }
    expect(parsePrintConfig({ ...DEFAULT_PRINT_CONFIG_META, group_slots })?.group_slots).toEqual(group_slots)
    expect(parsePrintConfig(DEFAULT_PRINT_CONFIG_META)).not.toHaveProperty("group_slots")
    expect(parsePrintConfig({ ...DEFAULT_PRINT_CONFIG_META, group_slots: { front: "wide" } })).toBeNull()
  })

  it("finds a colour however its accents are written", () => {
    expect(findGarmentColor("Trắng".normalize("NFD"))?.name).toBe("Trắng")
  })
})
