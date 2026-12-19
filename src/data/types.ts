// Shapes of the mock data in this folder

export type Category = 'Running' | 'Lifestyle' | 'Basketball' | 'Skate'

// One size option of a product (UK sizes)
export type Variant = {
  size: number
  inStock: boolean
}

export type Product = {
  id: string
  brand: string
  name: string
  category: Category
  image: string
  price: number // selling price, whole rupees
  mrp: number // maximum retail price before discount, whole rupees
  variants: Variant[]
}

export type CouponType = 'flat' | 'percent'

export type Coupon = {
  code: string
  title: string
  description: string
  type: CouponType
  value: number // flat: rupees off; percent: percentage off
  maxDiscount?: number // percent coupons only: the most it can take off, in rupees
  minOrder: number // smallest subtotal the coupon works on, in rupees
  expiry: string // ISO date-time; the coupon works until this moment
}

export type Address = {
  label: string // e.g. "Home"
  name: string
  phone: string
  line1: string
  line2: string
  city: string
  state: string
  pincode: string // text, not a number: it's a code, never used in maths
}
