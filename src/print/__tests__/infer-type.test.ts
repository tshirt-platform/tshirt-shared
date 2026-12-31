import { describe, expect, it } from "vitest"
import { inferShirtType } from "../infer-type"

describe("inferShirtType", () => {
  it.each([
    ["hoodie", "hoodie"], ["polo-classic", "polo"], ["tshirt-basic", "tshirt"], [null, "tshirt"],
    ["ao-dai-tay", "longsleeve"], ["áo-tay-dài", "longsleeve"], ["long-sleeve-tee", "longsleeve"],
    ["tote-canvas", "tote"], ["tui-vai", "tote"], ["túi-đeo-chéo", "tote"],
    ["ao-thun-co-tui", "tshirt"], ["áo-thun-túi-ngực", "tshirt"], ["tuition-tee", "tshirt"],
  ])("takes %s for a %s", (handle, type) => expect(inferShirtType(handle)).toBe(type))
})
