import { useEffect } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { useShallow } from 'zustand/react/shallow'
import { coupons, findProduct } from '../data'
import type { Coupon, Product } from '../data/types'
import { checkCoupon, findCouponByCode } from '../lib/coupons'
import { getTotals, type PricedItem, type Totals } from '../lib/pricing'

export const MIN_QTY = 1
export const MAX_QTY = 10
export const LIMIT_MESSAGE = `Max ${MAX_QTY} per item`

// One line in the bag. A line is identified by product + variant,
// so the same shoe in two sizes is two lines. Prices are not stored here:
// they are always read from the catalogue, so they can't go stale.
export type BagItem = {
  productId: string
  variant: string // the variant's label, e.g. "UK 8"
  qty: number
}

export type BagState = {
  items: BagItem[]
  appliedCouponCode: string | null
  // Set when a bag change removes the coupon, for the UI to show; not saved
  couponMessage: string | null
  // Set when an action asked for more than MAX_QTY of one line; not saved
  limitMessage: string | null
  add: (productId: string, variant: string) => void
  remove: (productId: string, variant: string) => void
  setQty: (productId: string, variant: string, qty: number) => void
  changeVariant: (productId: string, fromVariant: string, toVariant: string) => void
  applyCoupon: (code: string) => string | null // returns an error message, or null on success
  removeCoupon: () => void
  recheckCoupon: () => void
  clearCouponMessage: () => void
  clearLimitMessage: () => void
  clear: () => void
}

function isSameLine(item: BagItem, productId: string, variant: string): boolean {
  return item.productId === productId && item.variant === variant
}

// Keeps a quantity whole and between 1 and 10
function clampQty(qty: number): number {
  return Math.min(MAX_QTY, Math.max(MIN_QTY, Math.round(qty)))
}

// True only if the product exists and that variant can be bought
function isInStock(productId: string, variant: string): boolean {
  const product = findProduct(productId)
  return product?.variants.some((v) => v.label === variant && v.inStock) ?? false
}

// "Add ₹500 more" -> "add ₹500 more", to fit in the middle of a sentence
function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1)
}

function findCoupon(code: string | null): Coupon | null {
  return coupons.find((coupon) => coupon.code === code) ?? null
}

// Adds each line's catalogue price, ready for getTotals.
// A line whose product no longer exists (e.g. in an old saved bag) is skipped.
function toPricedItems(items: BagItem[]): PricedItem[] {
  const priced: PricedItem[] = []
  for (const item of items) {
    const product = findProduct(item.productId)
    if (product) priced.push({ price: product.price, mrp: product.mrp, qty: item.qty })
  }
  return priced
}

// Checks the applied coupon against a bag and returns the state change needed:
// nothing if the coupon still works, otherwise no coupon and a message saying why.
function couponChangesFor(items: BagItem[], appliedCouponCode: string | null): Partial<BagState> {
  if (appliedCouponCode === null) return {}
  const coupon = findCoupon(appliedCouponCode)
  if (!coupon) return { appliedCouponCode: null } // the code is no longer in coupons.json

  const { subtotal } = getTotals(toPricedItems(items), null)
  const check = checkCoupon(coupon, subtotal, new Date())
  if (check.valid) return {}
  return {
    appliedCouponCode: null,
    // An emptied bag drops the coupon quietly: there's nothing left to warn about.
    // Otherwise: "SAVE200 was removed: add ₹500 more to unlock"
    couponMessage: items.length === 0 ? null : `${coupon.code} was removed: ${lowerFirst(check.reason)}`,
  }
}

export const useBagStore = create<BagState>()(
  // persist saves the state to localStorage and loads it back on page load,
  // which is what makes the bag survive a refresh
  persist(
    (set, get) => {
      // Every action that changes the items goes through here,
      // so rules about the whole bag live in one place:
      // - hitLimit: the action asked for more than MAX_QTY, so say so (otherwise clear the message)
      // - if the new bag no longer qualifies for the applied coupon, remove it
      function setItems(items: BagItem[], hitLimit = false) {
        set({
          items,
          limitMessage: hitLimit ? LIMIT_MESSAGE : null,
          ...couponChangesFor(items, get().appliedCouponCode),
        })
      }

      return {
        items: [],
        appliedCouponCode: null,
        couponMessage: null,
        limitMessage: null,

        // Adds one. If this product + variant is already in the bag, its quantity goes up instead.
        add: (productId, variant) => {
          if (!isInStock(productId, variant)) return
          const items = get().items
          const existing = items.find((item) => isSameLine(item, productId, variant))
          if (existing) {
            const wanted = existing.qty + 1
            setItems(
              items.map((item) => (item === existing ? { ...item, qty: clampQty(wanted) } : item)),
              wanted > MAX_QTY,
            )
          } else {
            setItems([...items, { productId, variant, qty: 1 }])
          }
        },

        remove: (productId, variant) => {
          setItems(get().items.filter((item) => !isSameLine(item, productId, variant)))
        },

        setQty: (productId, variant, qty) => {
          setItems(
            get().items.map((item) => (isSameLine(item, productId, variant) ? { ...item, qty: clampQty(qty) } : item)),
            qty > MAX_QTY,
          )
        },

        // E.g. UK 8 -> UK 9 from the bag screen
        changeVariant: (productId, fromVariant, toVariant) => {
          if (fromVariant === toVariant || !isInStock(productId, toVariant)) return
          const items = get().items
          const moving = items.find((item) => isSameLine(item, productId, fromVariant))
          if (!moving) return

          const existing = items.find((item) => isSameLine(item, productId, toVariant))
          if (existing) {
            // That variant is already in the bag: merge the quantities into it and drop the old line
            const wanted = existing.qty + moving.qty
            setItems(
              items
                .filter((item) => item !== moving)
                .map((item) => (item === existing ? { ...item, qty: clampQty(wanted) } : item)),
              wanted > MAX_QTY,
            )
          } else {
            // Otherwise relabel the line, keeping its place in the bag
            setItems(items.map((item) => (item === moving ? { ...item, variant: toVariant } : item)))
          }
        },

        // Used for both a tapped coupon and a typed code. Only a coupon that
        // works for the current bag is applied; otherwise the reason is returned.
        applyCoupon: (code) => {
          const { subtotal } = selectTotals(get())
          const result = findCouponByCode(code, subtotal, new Date())
          if (result.error !== null) return result.error
          set({ appliedCouponCode: result.coupon.code, couponMessage: null })
          return null
        },

        removeCoupon: () => set({ appliedCouponCode: null, couponMessage: null }),

        // A coupon can expire while the bag sits untouched, so this runs when the
        // bag and checkout screens open, and after a saved bag is loaded
        recheckCoupon: () => {
          const { items, appliedCouponCode } = get()
          set(couponChangesFor(items, appliedCouponCode))
        },

        // For the UI to dismiss a message once shown
        clearCouponMessage: () => set({ couponMessage: null }),
        clearLimitMessage: () => set({ limitMessage: null }),

        // Empties the bag, e.g. after an order is placed. Goes around setItems
        // on purpose: emptying the bag after an order isn't worth a coupon warning.
        clear: () => set({ items: [], appliedCouponCode: null, couponMessage: null, limitMessage: null }),
      }
    },
    {
      name: 'soledrop-bag', // the localStorage key
      storage: createJSONStorage(() => localStorage),
      // Save only the data; actions are recreated by the code on every load
      partialize: (state) => ({ items: state.items, appliedCouponCode: state.appliedCouponCode }),
      // Runs after a saved bag is loaded: its coupon may have expired since
      onRehydrateStorage: () => (state) => state?.recheckCoupon(),
    },
  ),
)

// ---- Selectors: values worked out from the state ----

// Total pieces in the bag, for the header badge (2 pairs of one shoe count as 2)
export function selectItemCount(state: BagState): number {
  return state.items.reduce((count, item) => count + item.qty, 0)
}

export function selectTotals(state: BagState): Totals {
  return getTotals(toPricedItems(state.items), findCoupon(state.appliedCouponCode))
}

// For components: use this, not useBagStore(selectTotals). selectTotals builds a
// new object on every call, which Zustand would see as a change every time;
// useShallow re-renders only when one of the numbers inside actually changes.
export function useBagTotals(): Totals {
  return useBagStore(useShallow(selectTotals))
}

// A bag line together with its product, for screens that show names and pictures
export type ProductLine = { item: BagItem; product: Product }

// Pairs each bag line with its product. A line whose product is no longer sold is left out.
export function withProducts(items: BagItem[]): ProductLine[] {
  const lines: ProductLine[] = []
  for (const item of items) {
    const product = findProduct(item.productId)
    if (product) lines.push({ item, product })
  }
  return lines
}

// For screens that show the coupon (bag, checkout): re-checks it once when the screen opens
export function useCouponRecheck(): void {
  const recheckCoupon = useBagStore((state) => state.recheckCoupon)
  useEffect(() => {
    recheckCoupon()
  }, [recheckCoupon])
}
