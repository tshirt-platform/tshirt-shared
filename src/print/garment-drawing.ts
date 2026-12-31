import type { DesignSide, ShirtType } from "../types/design.types"
import type { GarmentMeasurements } from "../types/print.types"

/** A flat drawing in millimetres: x = 0 is the middle, y = 0 the highest shoulder point (or a bag's top edge) */
export interface GarmentDrawing {
  /** Closed shapes filled with the cloth colour, back to front */
  cloth: string[]
  /** Seams and edges, drawn as lines only */
  seams: string[]
  bounds: { left: number; top: number; width: number; height: number }
}

/** Where a hoodie's front pocket starts, as a share of its length */
export const HOODIE_POCKET_TOP = 0.68

/** Rounded, and without the "-0" that would make equal drawings differ */
const n = (v: number): number => Math.round(v * 10) / 10 + 0
const p = (x: number, y: number): string => `${n(x)} ${n(y)}`

/** The same outline on both halves: right side from top to bottom, then back up the left */
const mirrored = (right: Array<[number, number]>): string =>
  `M${[...right, ...[...right].reverse().map(([x, y]): [number, number] => [-x, y])].map(([x, y]) => p(x, y)).join("L")}Z`

function panel(type: ShirtType, width: number, length: number): GarmentDrawing {
  const half = width / 2
  const body = `M${p(-half, 0)}H${n(half)}V${n(length)}H${n(-half)}Z`
  if (type !== "tote") return { cloth: [body], seams: [], bounds: { left: -half, top: 0, width, height: length } }
  const [grip, rise] = [width * 0.2, width * 0.75]
  const strap = (inset: number) =>
    `M${p(-grip + inset, 40)}V0C${p(-grip + inset, -rise + inset)} ${p(grip - inset, -rise + inset)} ${p(grip - inset, 0)}V40`
  const outer = strap(-12)
  const inner = `M${p(grip - 12, 40)}V0C${p(grip - 12, -rise + 12)} ${p(-grip + 12, -rise + 12)} ${p(-grip + 12, 0)}V40`
  return {
    cloth: [`${outer}L${inner.slice(1)}Z`, body],
    seams: [`M${p(-half, 25)}H${n(half)}`],
    bounds: { left: -half, top: -rise, width, height: length + rise },
  }
}

/** The smallest size of a garment, front or back, lying flat. Drawn from its measurements, so frames land true to scale */
export function garmentDrawing(garment: GarmentMeasurements, side: DesignSide): GarmentDrawing {
  const type = garment.shirtType ?? "tshirt"
  const min = (pick: (r: GarmentMeasurements["sizeChart"][number]) => number) => Math.min(...garment.sizeChart.map(pick))
  const width = min((r) => r.chest) * 5
  const length = min((r) => r.length) * 10
  if (type === "tote" || type === "other") return panel(type, width, length)

  const half = width / 2
  const shoulder = Math.max(min((r) => r.shoulder) * 5, half * 0.6)
  const drop = (side === "front" ? garment.neckDropFrontCm : garment.neckDropBackCm) * 10
  const neck = shoulder * 0.42
  const armpit = length * 0.32
  const long = type === "hoodie" || type === "longsleeve"
  // Hanging sleeves: long ones run down beside the body, short ones stand off it
  const cuffOut = long ? half + length * 0.34 : half + length * 0.22
  const cuffY = long ? length * 0.86 : length * 0.33
  const cuffIn: [number, number] = long ? [cuffOut - 85, cuffY + 35] : [cuffOut - length * 0.1, cuffY + length * 0.09]

  const torso = `M${p(neck, 0)}L${p(shoulder, shoulder * 0.2)}Q${p(shoulder - 12, armpit * 0.6)} ${p(half, armpit)}V${n(length)}H${n(-half)}V${n(armpit)}Q${p(-shoulder + 12, armpit * 0.6)} ${p(-shoulder, shoulder * 0.2)}L${p(-neck, 0)}Q${p(-neck * 0.8, drop)} ${p(0, drop)}Q${p(neck * 0.8, drop)} ${p(neck, 0)}Z`
  const sleeve = (s: 1 | -1) =>
    `M${p(s * shoulder, shoulder * 0.2)}L${p(s * cuffOut, cuffY)}L${p(s * cuffIn[0], cuffIn[1])}L${p(s * half, armpit)}Q${p(s * (shoulder - 12), armpit * 0.6)} ${p(s * shoulder, shoulder * 0.2)}Z`

  const cloth = [sleeve(-1), sleeve(1), torso]
  const seams: string[] = []
  let top = 0
  if (type === "hoodie") {
    top = -neck * 1.5
    const [wide, base] = [neck * 1.3, drop + 12]
    cloth.push(
      `M${p(-wide, 22)}C${p(-wide * 1.15, top * 0.7)} ${p(-neck * 0.7, top)} ${p(0, top)}C${p(neck * 0.7, top)} ${p(wide * 1.15, top * 0.7)} ${p(wide, 22)}` +
        `Q${p(neck * 0.9, base)} ${p(0, base)}Q${p(-neck * 0.9, base)} ${p(-wide, 22)}Z`
    )
    // The opening in front, the middle seam behind
    seams.push(
      side === "front"
        ? `M${p(0, base)}C${p(-neck * 1.2, drop * 0.5)} ${p(-neck * 0.95, top * 0.75)} ${p(0, top * 0.75)}C${p(neck * 0.95, top * 0.75)} ${p(neck * 1.2, drop * 0.5)} ${p(0, base)}Z`
        : `M${p(0, top)}V${n(base)}`
    )
    seams.push(`M${p(-half, length - 60)}H${n(half)}`)
    if (side === "front") {
      const [pocket, high] = [half * 0.62, length * HOODIE_POCKET_TOP]
      seams.push(mirrored([[pocket * 0.65, high], [pocket, high + length * 0.12], [pocket, length - 60]]))
    }
  } else if (type === "polo") {
    top = -20
    // Two points in front, a plain band behind
    const edge: Array<[number, number]> = side === "front" ? [[neck * 0.62, drop + 28], [0, drop]] : [[neck * 1.05, 34], [0, drop + 30]]
    cloth.push(mirrored([[neck * 0.75, -20], [neck * 1.12, 8], ...edge]))
    if (side === "front") seams.push(`M${p(-16, drop)}V${n(drop + 140)}H16V${n(drop)}`)
  } else {
    seams.push(`M${p(-neck - 16, 5)}Q${p(-neck * 0.85, drop + 18)} ${p(0, drop + 18)}Q${p(neck * 0.85, drop + 18)} ${p(neck + 16, 5)}`)
  }
  return { cloth, seams, bounds: { left: n(-cuffOut), top: n(top), width: n(cuffOut * 2), height: n(length - top) } }
}
