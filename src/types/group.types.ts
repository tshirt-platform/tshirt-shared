import type { DesignSide } from "./design.types"

/** One design in many sizes, a picture per person in the same place, or one design with everyone's name and number */
export type GroupKind = "sizes" | "pictures" | "names"

/** Where every picture of a group goes on one product: centred on the garment, its top edge on the top of the slot */
export type GroupSlot = {
  width_mm: number
  height_mm: number
  /** From the collar edge at the centre down to the slot, like a print frame */
  top_mm: number
}

export type GroupSlots = Partial<Record<DesignSide, GroupSlot>>

/** Stored at `group` in the metadata of a line item: which group a piece belongs to, and whose it is */
export type GroupMember = {
  /** The same for every piece of the group */
  id: string
  kind: GroupKind
  /** What the customer calls the group */
  label: string | null
  /** Place in the group, from 1. Never given to another piece: a cancelled one leaves a gap */
  no: number
  /** Who wears it */
  member: string | null
  /** Printed on the garment. The number is text, so that "07" stays "07" */
  print_name: string | null
  print_number: string | null
  /** The slots when it was ordered, to check the print files against. Absent where the customer placed the design freely */
  slots?: GroupSlots
}
