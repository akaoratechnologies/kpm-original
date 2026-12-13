# King Pizza Makers — redesigned storefront

## Deploy
Extract the release ZIP and replace the repository website files at its root, including the `assets/` folder. Keep the existing hosting and custom-domain settings. GitHub Pages or other HTTPS static hosting is sufficient; there is no server build or package install. The original CNAME, social preview, sitemap, and robots files are retained.

## Delivery location
- Restaurant coordinates: 28.2862031, 78.017361 (from the original restaurant map pin). Verify the pin before launch if the shop has moved.
- Radius: 10 km, measured by the Haversine straight-line distance, not driving distance.
- Customers can use browser GPS, choose a pin on the interactive OpenStreetMap map, or enter coordinates / a full Google Maps URL containing coordinates. GPS needs HTTPS and permission; the map needs internet access to Leaflet and OpenStreetMap.
- A valid location within the radius is required to prepare a delivery order request. Pickup is available without a location. The chosen delivery point expires after 30 minutes and is not persisted across reloads. The address, map link and distance accompany the WhatsApp delivery request.
- This is a static storefront: browser checks are not tamper-proof. Restaurant staff should verify the actual delivery address and map pin before accepting WhatsApp orders. No payments are taken by the website.

## Preserved information
Original 91 menu listings, menu prices, combo options, original restaurant images and contact details, 20% estimated advance policy, and WhatsApp ordering flow are retained. No new menu prices were invented. Existing custom-domain metadata is retained; the original CNAME/sitemap use www.kingpizzamakers.in while some original metadata references kpm.akaoratechnologies.in. Verify the production domain and align metadata if necessary.

## Verification
The redesigned UI and checkout were exercised in an isolated Chromium preview with local assets embedded for the test. All 91 listings loaded. Missing location blocked delivery checkout, an inside-radius coordinate (1.53 km) enabled it, an outside-radius coordinate (14.88 km) blocked it, and pickup remained available. The delivery map URL and distance appeared in the prepared order text. The 390px homepage had no horizontal overflow. Inline and external JavaScript passed syntax checks and referenced local assets were present. Live hosting, actual GPS permissions, map-tile availability and sending a real WhatsApp order were not exercised.

## Royal Edition redesign
- Restores the original black, golden yellow, red and cream brand palette.
- Redesigned homepage, food category navigation, menu grid, secondary page headers, responsive navigation and order panels. Menu images remain the existing illustrative promotional assets, not verified restaurant photographs.
- Adds single-tap basket entry for fixed-price non-pizza items; pizza size and add-on selection opens from the menu. The dedicated product pages and all six combo offers remain available.
- The existing 10 km delivery verification, WhatsApp confirmation flow, menu catalog and advance-payment policy are retained. The mobile dock replaces the floating WhatsApp shortcut on small screens; WhatsApp ordering remains available through checkout and contact links.
- Offline Chromium preview tests: 91 listings and 6 combos, pizza size selection, fixed-price item addition, basket count, missing and out-of-range delivery blocking, eligible location, pickup, and five routes at 320, 390, 768, 1024 and 1440 px. The environment blocks direct file/HTTP navigation, so a self-contained preview with an origin shim was used. Production routing was not modified for the test. Live GPS, external map tiles, WhatsApp sending and deployment were not verified.

## GitHub browser upload package
90 files total. Twenty small menu WebP images are embedded in index.html with unchanged image bytes; all other image assets and application code remain intact. See UPLOAD-INSTRUCTIONS.txt.
