# SOLEDROP

A 5-screen sneaker shopping flow built for the Quickeee assignment: **Listing → Bag → Coupons → Checkout → Success**. It's web only, mobile-first and responsive from 360px to 1440px. There's no backend: products and coupons are mocked, and payments are fake.

**Live:** https://shopping-flow-assignment.vercel.app/

## Stack, and why

| Tool | Why |
| --- | --- |
| Vite + React + TypeScript | Fast dev server and build. Types catch mistakes in prices, coupons and payment details before they reach the screen. |
| react-router-dom | One URL per screen, so refresh and the Back button work as expected. |
| Zustand with `persist` | A small store for the bag and the applied coupon, saved to localStorage so the bag survives a refresh. |
| Vitest | Runs the tests with the same config as Vite. |
| Plain CSS with design tokens | Every colour, size, radius and timing is a CSS variable in `src/index.css`. No UI library, so the look is our own. |

## Setup

Needs Node 20.19+ or 22.12+.

```bash
npm install
npm run dev      # start the dev server
npm test         # run the tests once
npm run build    # type-check and build to dist/
npm run lint     # lint with oxlint
```

`vercel.json` sends every route to `index.html`, so refreshing `/bag` or `/checkout` works when deployed.

## Project structure

```
src/
  data/        mocked products, coupons, saved address and banks (JSON and TS)
  lib/         pure logic: prices, coupons, validators, formatting, payment, orders
  store/       the bag store (Zustand): items, applied coupon, messages
  pages/       one file per screen: Listing, Bag, Coupons, Checkout, Success
  components/  pieces the screens share: product card, size picker, price breakdown, ...
```

Logic, state and UI are kept apart:

- **`lib/`** holds plain functions with no React. They take inputs and return results, so they're easy to test, and every screen shares the same rules. The bag, coupon and checkout screens can never disagree about a price.
- **`store/`** holds what must be remembered: what's in the bag and which coupon is applied. It uses the `lib/` functions to work out totals and to check coupons.
- **`pages/` and `components/`** only display things and pass on what the shopper does.

## Pricing rules

Totals come from `getTotals` in `src/lib/pricing.ts`, in this order:

1. **Total MRP** = sum of MRP × quantity.
2. **Subtotal** = sum of selling price × quantity. The **discount on MRP** is total MRP − subtotal.
3. **Coupon discount**, worked out on the subtotal:
   - Flat coupons take off their value, e.g. ₹200.
   - Percent coupons take off a percentage of the subtotal, capped at their maximum. For example, 15% of ₹3,000 is ₹450, but DROP15 stops at ₹300.
   - It is never more than the subtotal.
   - It is rounded **down** to whole rupees.
4. **Delivery fee:** free when (subtotal − coupon discount) is ₹999 or more, otherwise ₹49. An empty bag has no fee.
5. **Amount payable** = subtotal − coupon discount + delivery fee.

Coupon rules (`src/lib/coupons.ts`):

- A coupon needs the subtotal to reach its minimum order, and must not have expired. Expiry is judged in India time.
- Only one coupon can be applied at a time.
- When the bag changes, the applied coupon is checked again. If it no longer qualifies, it's removed and the bag says why, e.g. "SAVE200 was removed: add ₹500 more to unlock".

Payment rule: **cash on delivery** is only offered when the amount payable is under ₹5,000.

## Trying the edge cases

| To see | Do this |
| --- | --- |
| A failed payment | At checkout choose UPI → UPI ID, enter `fail@upi` and pay. The payment fails with a Retry button. Any other valid UPI ID succeeds. |
| Card payments | Visa `4111 1111 1111 1111`, Mastercard `5555 5555 5555 4444`, RuPay `6522 1111 1111 1119`. Use any future expiry (e.g. `12/30`), any 3-digit CVV and any name. The network badge appears as you type. |
| An expired coupon | `FESTIVE25` ended on 12 Dec 2026. It's listed under Unavailable as "Expired on 12 Dec", and typing it shows the same reason. |
| A high minimum order | `SNEAKERHEAD` needs ₹7,999. Below that it shows "Add ₹X more to unlock". |
| The ₹49 delivery fee | Add only an accessory, e.g. Flat Laces (₹199). The bag shows the fee and "Add ₹800 more for free delivery". |
| A coupon removed automatically | Apply `SAVE200` (min ₹1,999), then lower the quantity until the subtotal drops below ₹1,999. |
| Cash on delivery turned off | Make the amount payable ₹5,000 or more, e.g. with Paint Hi (₹11,999). The option is disabled and says why. |
| The bag surviving a refresh | Add items and reload any page. |

The coupon expiry dates are fixed in `src/data/coupons.json`, so available coupons will also expire once their dates pass.

## Notes

- **Images** are free stock photos from Unsplash. Some show real brands' logos; the product and brand names are invented.
- **Payments are fully mocked.** `mockPay` waits about 2 seconds and answers; nothing leaves the browser.
- **Card details are never stored.** They live only in the checkout page's memory and are not saved to localStorage. The order keeps only the network and the last 4 digits, e.g. "Visa •••• 1111".
- The success page reads the order passed to it from checkout. Opened directly, it goes back to the listing.

## Testing

163 tests in 10 files, run with `npm test`. They cover the logic and the store:

| File | What it checks |
| --- | --- |
| `lib/pricing.test.ts` | Totals, MRP discount, coupon maths and caps, rounding down, the ₹999 delivery line (including exactly ₹999), an empty bag |
| `lib/coupons.test.ts` | Minimum order and expiry reasons, code lookup (trimmed, any case), available and unavailable lists, the best offer |
| `lib/validators.test.ts` | UPI IDs, card numbers (grouping, network, check digit), expiry dates, CVV, names, phone numbers and pincodes |
| `lib/payment.test.ts` | Card errors, what each payment method still needs, the cash on delivery limit, masked payment labels, the mock payment and `fail@upi` |
| `lib/order.test.ts` | Order IDs, the 3–5 day delivery window, the order summary |
| `lib/address.test.ts` | The new address form's validation |
| `lib/format.test.ts` | Rupee and date formatting in India time |
| `lib/catalogue.test.ts` | Sorting and filtering the listing |
| `store/bagStore.test.ts` | Adding, merging, quantity limits (1–10), changing size, applying and removing coupons, automatic coupon removal, saving to storage |
| `data/data.test.ts` | Every product and coupon has valid data: image URLs, price ≤ MRP, an in-stock size, unique IDs |

The screens themselves were checked by hand at 360px, 1280px and 1440px. There are no automated screen-level tests yet.
