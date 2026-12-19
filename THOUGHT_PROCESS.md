# Thought process

## Design direction

I wanted SOLEDROP to feel like a streetwear drop while you browse, then calm down once you're paying. The listing is loud: a huge headline, orange discount badges, black pill buttons. From the bag onwards it's quieter: white panels, little colour, the prices and the next step in focus. Someone about to pay should feel sure, not excited.

I used Space Grotesk for headings and prices, because its squared shapes suit sneakers and make numbers stand out. Inter handles everything else because it stays readable at small sizes. The palette is a warm off-white background, near-black text and one orange accent (#FF5A1F). Every colour, size and timing is a CSS variable.

Checking contrast changed a few colours. Orange text on the off-white background didn't reach 4.5:1. So I kept the bright orange for fills with black text on top, and added a darker orange (#C2410C) for links, orange text and the focus ring. I also darkened the success green to #157A3A and the error red to #C5221F so small text passes.

## Key decisions and trade-offs

- **One pricing module for every screen.** `getTotals` is a plain function used by the bag, coupons and checkout, so they can never disagree about a price. It's tested on its own, including an empty bag, exactly ₹999 and a percent coupon hitting its cap.
- **Maths and rules are kept apart.** `getTotals` only does arithmetic. Whether a coupon may be used (minimum order, expiry) is checked by the store. That makes each piece small enough to explain, at the cost of one more place to look.
- **Coupons are removed out loud.** If lowering a quantity drops the bag below a coupon's minimum, the store removes the coupon and says why ("SAVE200 was removed: add ₹500 more to unlock"). A total that quietly changes feels like a bug; a message explains it.
- **Free delivery is judged after the coupon.** The ₹999 line applies to what the shopper actually pays. So a coupon can occasionally add the ₹49 fee back, but the bag always says how much more to add.
- **I added accessories to the catalogue.** Every sneaker cost over ₹999, so the delivery fee could never appear. Four accessories from ₹199 to ₹799 make that path reachable.
- **Card details are never stored.** They exist only while the checkout page is open. The bag is saved to localStorage, but payment details aren't, and the order keeps just "Visa •••• 1111".
- **Focus goes somewhere sensible.** Keyboard and screen reader users shouldn't be dropped at the top of the page when something changes. Removing a bag item, saving an address, a failed payment and arriving on the success page each move focus to the next useful place.

## What I'd improve with more time

- Screen-level tests with React Testing Library and Playwright; today the screens are checked by hand.
- An automated accessibility check in those tests, such as axe.
- A wishlist, and saved cards using a real payment provider's tokens rather than card numbers.
- Real product photos without other brands' logos.
- A delivery slot picker instead of a fixed 3–5 day estimate.

## How I used AI tools

I used an AI coding assistant as a pair programmer. I set the requirements, rules and design direction, and broke the work into small steps. The assistant wrote code for each step and I reviewed every change. Nothing was committed until the tests, build and lint passed, and I checked the screens in the browser myself. The tests let me confirm each change did what I intended, rather than taking it on trust.
