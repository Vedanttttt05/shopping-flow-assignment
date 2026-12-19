import type { Address, Product } from '../data/types'

// What the success screen shows. Built once the payment goes through, and
// passed to that screen; it holds no card details beyond the masked label.
export type Order = {
  id: string
  placedAt: string // ISO date and time
  amount: number
  paymentLabel: string // e.g. "Visa •••• 1111"
  cashOnDelivery: boolean // the amount is paid when the order arrives
  items: OrderItem[]
  itemCount: number
  address: Address
  deliveryFrom: string // ISO dates: the order arrives between these two days
  deliveryTo: string
}

export type OrderItem = {
  productId: string
  name: string
  brand: string
  variant: string
  qty: number
  lineTotal: number
  image: string
}

// A bag line with its product (the store's ProductLine has this shape)
type LineInput = { item: { variant: string; qty: number }; product: Product }

const DAY_MS = 24 * 60 * 60 * 1000

// Delivery takes 3 to 5 days from the order
export function getDeliveryWindow(now: Date): { from: Date; to: Date } {
  return {
    from: new Date(now.getTime() + 3 * DAY_MS),
    to: new Date(now.getTime() + 5 * DAY_MS),
  }
}

// The date in India as "YYMMDD", e.g. "261219". en-CA is used only because it
// writes dates as year-month-day, which is easy to take apart.
const idDateFormatter = new Intl.DateTimeFormat('en-CA', {
  year: '2-digit',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Asia/Kolkata',
})

// "SD-261219-4821": the shop, the order date, then 4 random digits.
// `random` can be replaced in tests to get a known ID.
export function makeOrderId(now: Date, random: () => number = Math.random): string {
  const date = idDateFormatter.format(now).replace(/-/g, '')
  const digits = String(Math.floor(random() * 10000)).padStart(4, '0')
  return `SD-${date}-${digits}`
}

type OrderInput = {
  lines: LineInput[]
  amount: number
  paymentLabel: string
  cashOnDelivery: boolean
  address: Address
  now: Date
  random?: () => number
}

export function createOrder({ lines, amount, paymentLabel, cashOnDelivery, address, now, random }: OrderInput): Order {
  const items = lines.map(({ item, product }) => ({
    productId: product.id,
    name: product.name,
    brand: product.brand,
    variant: item.variant,
    qty: item.qty,
    lineTotal: product.price * item.qty,
    image: product.image,
  }))
  const delivery = getDeliveryWindow(now)

  return {
    id: makeOrderId(now, random),
    placedAt: now.toISOString(),
    amount,
    paymentLabel,
    cashOnDelivery,
    items,
    itemCount: items.reduce((count, item) => count + item.qty, 0),
    address,
    deliveryFrom: delivery.from.toISOString(),
    deliveryTo: delivery.to.toISOString(),
  }
}
