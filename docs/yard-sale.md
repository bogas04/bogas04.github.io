# Moving sale

`/yard-sale/` is a simple, readable, searchable catalog of items for sale; each
item has a shareable `/yard-sale/<slug>/` page. Inventory and price references
live in `src/data/yard-sale.json`. Prices are per item and provisional. An explicit `askingPrice` takes precedence;
otherwise apply 40% off the purchase price or new retail reference, then subtract 10% of the discounted price per completed year since purchase (capped at 80%). If only the purchase year is known, the age is approximate; if the date is unknown, depreciation is pending. Calculations use the build date. Purchase price and date are optional and must reflect the author’s information;
new retail references are labelled separately. Totals follow the active category and search and include quantities. The selling total covers priced, unsold matching listings; the original-price comparison covers only listings with both a selling price and a purchase or new retail reference. `priceNote` explains
rough estimates and comparable references when the exact item is unknown. Leave prices unset when the model or retail
price is uncertain; reference comparable products explicitly when used.

These pages are publicly accessible to anyone with the URL. They are unlinked
from normal navigation, marked `noindex, nofollow`, and excluded from the sitemap
and feeds. This is not access control; do not add private information. Keep item
slugs stable once shared. Search and category pills filter in the browser, and price sorting applies to the filtered listings; all listings remain
available without JavaScript. The selected category is shareable via `?category=electronics`, `furniture`, `kitchen`, `home-appliances`, `bedroom-decor`, `vehicles`, or `other`; unknown values show all categories, and other query parameters are preserved. Browser history restores category selections. Each item has one category and an availability field in the JSON inventory;
quantities are displayed on every cover, and items marked tentative display an availability notice on the shelf. Mark an
item as `sold` in its availability field to include it in the sold listing count. Sold listings are muted and show only SOLD in place of prices and contact; a recorded sale price stays in the inventory but is excluded from available-item totals.

The visual direction evokes the early Apple Books wooden bookshelf: wood shelves,
simple book-like item covers, softly rounded image areas, serif headings and a dark-mode room. Product URLs and remote reference
photos are optional JSON fields. Item details appear as an open book with an image
on the left page and details on the right; on narrow screens the pages stack.
Product navigation is immediate; a short directional entrance animates the image
and title on the open book. Reduced-motion preferences disable the animation. Label references as possible matches when the
model is uncertain, and never imply a stock photo shows the actual item. The Contact button shares a prepared interest message and the current item URL through the native share sheet; when sharing is unavailable or fails, it offers WhatsApp without a preset recipient.
