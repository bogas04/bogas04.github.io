# Moving sale

`/yard-sale/` is a simple, readable, searchable catalog of items for sale; each
item has a shareable `/yard-sale/<slug>/` page. Inventory and price references
live in `src/data/yard-sale.json`. Prices are per item and provisional. An explicit `askingPrice` takes precedence;
otherwise apply 40% off the purchase price or new retail reference, then subtract 10% of the discounted price per completed year since purchase (capped at 80%). If only the purchase year is known, the age is approximate; if the date is unknown, depreciation is pending. Calculations use the build date. Purchase price and date are optional and must reflect the author’s information; elapsed time is described as time since purchase, not an assertion of item condition, and updates in the browser.
new retail references are labelled separately. Totals follow the active category and search and include quantities. A disclosure explains the calculation and comparison coverage. The selling total covers priced, unsold matching listings; the original-price comparison covers only listings with both a selling price and a purchase or new retail reference. `priceNote` explains
rough estimates and comparable references when the exact item is unknown. Leave prices unset when the model or retail
price is uncertain; reference comparable products explicitly when used.

These pages are publicly accessible to anyone with the URL. They are unlinked
from normal navigation, marked `noindex, nofollow`, and excluded from the sitemap
and feeds. This is not access control; do not add private information. Keep item
slugs stable once shared. Search, category, and availability pills filter in the browser, and price sorting applies to the filtered listings; all listings remain
available without JavaScript. The selected category is shareable via `?category=electronics`, `furniture`, `kitchen`, `home-appliances`, `bedroom-decor`, `vehicles`, or `other`; unknown values show all categories, and other query parameters are preserved. `?availability=now` selects available-now items and combines with category filtering; other values show all. Browser history restores these selections. Availability sorting puts earliest confirmed dates first; an empty available-now view offers the next date and a control to show all matching items. `availableFrom` records a tentative earliest handover date in the seller’s Asia/Kolkata calendar. Available-now excludes sold and tentative items, updates in the browser as the date changes, and includes only dates reached; missing dates remain unconfirmed. Each item has one category and an availability field in the JSON inventory;
availability and quantities are displayed on unsold covers, and items marked tentative display an availability notice on the shelf. Mark an
item as `sold` in its availability field to include it in the sold listing count. Sold listings are muted and show only SOLD in place of prices and contact; a recorded sale price stays in the inventory but is excluded from available-item totals.

The visual direction evokes the Red Dead Redemption 2 general-store catalogue: warm tobacco-coloured paper, condensed ink-black headlines, dark teal accents, red price accents, and densely ruled entries. Shelf photos use a monochrome ink treatment; detail photos retain colour with a paper blend and reference labels. Dark mode keeps the paper readable against a dark surround. Product URLs and remote reference
photos are optional JSON fields. Item details appear as an open book with an image
on the left page and details on the right; on narrow screens the pages stack.
Product pages lead with the asking price and keep the purchase and calculation breakdown in an expandable section. Product navigation is immediate; a brief entrance animates the detail page. Reduced-motion preferences disable the animation. Label references as possible matches when the
model is uncertain, and never imply a stock photo shows the actual item. The Contact button shares a prepared interest message and the current item URL through the native share sheet; when sharing is unavailable or fails, it offers WhatsApp without a preset recipient.
