import type { ShirtType } from "../types/design.types"

/**
 * A guess from the product's address, for products whose settings do not say what they are. Medusa keeps
 * accents in addresses. "Túi" is a bag only at the start: "ao-thun-co-tui" is a T-shirt with a pocket.
 */
export function inferShirtType(handle: string | null | undefined): ShirtType {
  const h = (handle ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  if (h.includes("hoodie")) return "hoodie"
  if (h.includes("polo")) return "polo"
  if (/long-?sleeve|dai-tay|tay-dai/.test(h)) return "longsleeve"
  if (/tote|^tui(-|$)/.test(h)) return "tote"
  return "tshirt"
}
