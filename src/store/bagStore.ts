import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { useShallow } from 'zustand/react/shallow'
import { coupons, findProduct } from '../data'
import type { Coupon } from '../data/types'
import { findCouponByCode } from '../lib/coupons'
import { getTotals, type PricedItem, type Totals } from '../lib/pricing'

export const MIN_QTY = 1
export const MAX_QTY = 10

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
  add: (productId: string, variant: string) => void
  remove: (productId: string, variant: string) => void
  setQty: (productId: string, variant: string, qty: number) => void
  changeVariant: (productId: string, fromVariant: string, toVariant: string) => void
  applyCoupon: (code: string) => string | null // returns an error message, or null on success
  removeCoupon: () => void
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

export const useBagStore = create<BagState>()(
  // persist saves the state to localStorage and loads it back on page load,
  // which is what makes the bag survive a refresh
  persist(
    (set, get) => {
      // Every action that changes the items goes through here,
      // so rules about the whole bag live in one place
      function setItems(items: BagItem[]) {
        set({ items })
      }

      return {
        items: [],
        appliedCouponCode: null,

        // Adds one. If this product + variant is already in the bag, its quantity goes up instead.
        add: (productId, variant) => {
          if (!isInStock(productId, variant)) return
          const items = get().items
          const existing = items.find((item) => isSameLine(item, productId, variant))
          if (existing) {
            setItems(items.map((item) => (item === existing ? { ...item, qty: clampQty(item.qty + 1) } : item)))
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
            setItems(
              items
                .filter((item) => item !== moving)
                .map((item) => (item === existing ? { ...item, qty: clampQty(item.qty + moving.qty) } : item)),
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
          set({ appliedCouponCode: result.coupon.code })
          return null
        },

        removeCoupon: () => set({ appliedCouponCode: null }),

        // Empties the bag, e.g. after an order is placed
        clear: () => set({ items: [], appliedCouponCode: null }),
      }
    },
    {
      name: 'soledrop-bag', // the localStorage key
      storage: createJSONStorage(() => localStorage),
      // Save only the data; actions are recreated by the code on every load
      partialize: (state) => ({ items: state.items, appliedCouponCode: state.appliedCouponCode }),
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
