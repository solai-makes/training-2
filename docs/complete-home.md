# Complete Home 3D

Route #home3d is a separate entry within Explore 3D spaces. The cutaway house contains kitchen, bathroom, main bedroom, second bedroom, living room and study. Room labels and menu buttons focus the camera; Whole home restores overview. Orbit, zoom, optional auto-rotation, day/night and fullscreen are supported. Selecting a modeled item updates the actual catalog/cart panel. The existing study planner is linked separately.

42 generic home products were added to the local database via seed-home-products.mjs, with inventory events and idempotent seed mappings. The script does not reset products, orders or stock and never updates existing seed products. It can be rerun in the local Dev Container. Product prices/stock come from the current catalog; room geometry and illustrations are conceptual, not exact SKU dimensions. No products were ordered or charged by creating the catalog.

Each room has independent wall, floor and accent preview colors. Hex colors are validated, saved only to this browser and can be reset per room. Changing colors does not change a product SKU, price or purchased finish. English, Tamil, Japanese and Chinese UI labels are included.

Validation includes model coverage for all six rooms and 42 items, selectable-object mapping, finite geometry, independent valid color saves, icon coverage, type checks and production builds. Browser automation was unavailable, so GPU appearance and interactions have not been visually verified in this session.

## House tour update

The initial view is now a furnished house exterior. Enter home opens the cutaway floor plan and room chooser. Choosing a space isolates its complete group, hiding all neighbouring rooms, the exterior shell, and the shared foundation; All rooms restores the floor plan. Hidden rooms are excluded from raycasting. The entrance is a seventh space with six catalog products (48 home products total).

Each selected product now has its own main-finish colour control and reset. Secondary details (handles, glass, etc.) retain their materials. Individual product finishes take precedence over the room accent, remain independent across items and are saved to a separate browser key. These are visual previews and do not add a purchasable finish option.

The colour dock sits above the 3D canvas and stays visible while scrolling through the viewer. It has a room-product selector, separate Product/Wall/Floor/Accent targets, nine one-click swatches, a custom picker, reset and save. The long sidebar colour form was removed. Status feedback reserves space inside the dock to avoid moving the viewer.

## Individual product inspection

All 48 home products can be opened individually using View in 3D on the product image/card or Inspect product in 3D beside the current selection. The viewer hides every other product, all room surfaces and the house shell, computes a bounding sphere from the actual product geometry, and frames that item with appropriate orbit/zoom limits. Fullscreen, rotation, finish colour controls, product details and cart actions stay available. The product selector contains all 48 home items while inspecting; Back to room restores the entire furnished room. Opening a card scrolls the viewer into view automatically. Entrance and selected tech thumbnails now depict their actual product type instead of unrelated placeholder objects.

Checks cover individual visibility and framing for all 48 items and restoration of every room after inspection. GPU appearance has not been visually verified with browser automation in this environment.

## Editable room bundles

Buy entire room opens an editable native dialog before any cart mutation. Selected lines can be removed, quantities changed, or supported products added via search. Subtotals use the current catalog and omit tax/delivery until checkout. The shared cart callback preflights stock, existing cart quantities and 50 distinct-product limits before mutation. Empty, missing, variant-parent and over-stock selections are blocked. No order is placed by this action.

Complete Home keeps independent drafts for each room during the visit. Removed products disappear from the isolated room preview. Products added from the 48 modeled home items are shown on an additional display area in that room; each product is modeled once and extra quantities remain in the review list. Added display areas are hidden on the overview to avoid crossing neighbouring rooms. Original model transforms remain intact. The review is also available in Shop the Room and the general, study and gaming planners; those planners keep their existing category-based previews and budget limits.

## Direct deletion and recovery

The viewer has Delete selected product, Add products, Restore room and Hide/Show walls controls beside the product selector. Deleting the last item clears the selection and shows an empty-room message with Add/Restore actions. Clear room and Restore room are also available beside Buy entire room in every room planner. Review dialogs retain an original baseline so a cleared planner can be restored. Removing products affects the room draft, not database products or existing cart lines.

Known placeholder catalog entries now retain their concept models while unavailable purchase lines remain blocked; an explicitly empty selection still renders as empty. Hidden room products and walls are excluded from pointer selection.

## Dedicated home workspace

The #home3d route now uses its own page shell, with a compact Solaistore header, language/theme controls and shared cart. Shopping banners, category navigation, the main shopping toolbar, marketing footer and floating helper are omitted on this route. Other store pages retain their shell. Shared product dialogs and the same cart/account state remain available.

The viewer fills the remaining viewport. Product, Colours and Room contents tabs occupy a separate sidebar; the old sticky colour dock over the canvas and the lower duplicated product-card grid are removed. The purchase bar stays visible at the bottom and includes a room selector, current subtotal and Buy entire room. Opening it from the exterior/overview first selects the room. All existing 3D room planners retain their editable room-bundle entry. Longer sidebar content scrolls within its own bounded panel rather than overlapping the scene. Phone layouts stack these regions within the viewport.

The illustrated Shop the Room chair now has a connected back, padded seat, armrests, stem and wheeled base. The original short detached-looking stem is removed.


## Shared realistic rendering

Complete Home, individual product inspection, Shop the Room and all room planners now use the same physical material and rendering helpers in scene-realism.ts. Local deterministic textures add wood grain, floor planks, fabric weave, plaster and tiled stone without downloads. Materials retain their surface detail when colour previews change. Rounded edges, a connected five-caster office chair, sofa cushions/legs, bed framing and a hollow curved bath replace the simplest block forms.

ACES tone mapping, a locally generated room reflection environment, warm sunlight, cool fill and soft shadows provide depth. Night mode dims daylight and turns on practical lamps. Focused home rooms include full-height window walls, trim and skirting; the overview hides these taller walls to keep all seven spaces visible. Colour, selection, inspection, room editing and cart behavior are preserved. The models remain conceptual product previews, rather than measured scans.

Checks cover all 48 products, physical material profiles, texture cleanup, connected chair geometry, room isolation and day/night fallback without a GPU. Browser visual verification was unavailable because Chrome computer-use access was not approved; the production build and automated checks do not establish GPU appearance or frame rate.


## Lived-in interior update

The shared 3D preview now bundles photographic oak, wood flooring and linen maps, a 1K interior HDR environment, and an artist-modeled potted plant from Poly Haven. Assets are served from /room-assets with no runtime third-party requests. The full source URL, original checksum, derived-file processing and CC0 license are recorded in public/room-assets/sources.json and LICENSE.txt. Texture colour maps are neutralized for the existing tint controls and resized to 512px; normal maps remain in linear colour space.

Furniture geometry includes three separate sofa seat/back cushions, accent pillows, upholstery piping, folded and draped bedding, joinery, separate cabinet doors, a hollow wash basin and cookware. Styling is attached to its owning product, so deleting a table also removes its books/cup. These props are visualization details and do not add products, prices or cart quantities. Soft contact grounding and a small selection halo replace the box outline. Curtains have gentle motion, disabled for reduced-motion preferences.

The plant reference loads progressively and preserves the existing product group, catalog key, custom finish and cart actions. Pending callbacks discard their resources after unmount; failed photographic textures retain the lightweight surface fallback. Existing room and color saves continue to work. The existing original room and sector planners receive the shared photographic surfaces and HDR lighting as well. Models remain conceptual catalog illustrations; they are not measured replicas of a manufacturer's SKU.

Validation covers crafted furniture dimensions, kitchen counter/cooktop alignment, model normalization, finite positions in the actual downloaded glTF buffers, all local model dependencies, asset size/provenance, non-intercepting contact shadows, and the existing 48 product/room/customization checks. The user requested code checks only, so Chrome/GPU visual QA was not performed.

The exterior also has 320 instanced slate roof courses in four material batches, gutters, window sills, porch lights, steps and a stone path. The study desk/chair heights, desktop products, light positions and marker anchors were aligned together.


## Product photography, Complete Home only

The Complete Home product sidebar and room-contents list now display photographic images rather than SVG illustrations. A valid uploaded catalog image is preferred; otherwise a bundled reference photograph is selected by the home item's model type. The 38 reviewed images cover all 48 home items. The main shopping catalog, original room planner, staff and partner sites keep their current image rendering and data. No database product image was replaced.

Reference photographs are labeled in English, Japanese, Tamil and Chinese and link to the photographer/source and license. Their appearance may differ from the conceptual SKU and custom 3D colours. Sources and licenses are in public/home-photos/sources.json and credits.html. All files are bundled locally as WebP, with no image CDN dependency at runtime. Failed uploaded images fall back to a home reference; failed references display an accessible unavailable message. Existing 3D models, selection, room edits and cart actions are retained.


## Clickable product close-ups (house only)

The remaining 27 home model types now use detailed geometry in home-product-models.ts. Hardware includes burner grates and jets, curved kettle handles/spouts, fridge gaskets/vents, shaped dinner plates, knife slots/rivets, a cutting board handle hole, hollow utensil holders, soap pump fittings, rolled/hemmed towels, an open toilet bowl and seat, curved coat hooks, umbrella stand bars, joinery and drawer fronts. The house chair, lamps, keyboard and headphones include controls, fixtures, open shades, labelled keycaps and cushioned ear pads. Existing detailed soft furniture and the artist-modeled plant remain in use.

Main colour targets are explicitly marked so custom finishes preserve handles, controls, glazing and small details. Repeated hardware is merged into material batches. The house-only material wrapper adds brushed steel, powder-coated dark metal and glazed ceramics. Canvas atlas markings use system fonts locally and are batched per product. No extra asset service, database change or dependency is required.

Individual inspection uses a separate lighting/shadow stage which follows the existing product group and is hidden on return to the room. The initial angle respects the product's room rotation, faces chairs/TVs from their fronts and tilts down for flat items. Television feet now sit on the cabinet top. All interaction, colour saves, product photos, room-bundle editing and cart callbacks retain the same catalog keys.

These modules are imported only by Complete Home; the other room planners and shopping/staff/partner pages keep their prior models. Validation covers all 48 home products, finite geometry/normals, colour targets, hardware batching, inspection directions, studio visibility, materials and import boundaries. A software geometry diagnostic was reviewed for 30 close-ups; it is not a WebGL/material screenshot. Browser/GPU checks remain excluded as requested.


## Shoppable porch and small garden

The original porch and front-garden set contains six separately stocked catalog products: porch wall lights (two displayed), ceramic planters with plants (two), a garden bench (one), solar path lights (four), raised flower planters (two) and a watering can (one). The garden sits beside the front entrance and does not collide with the doorway/path. Exterior catalog metadata is separate from the original seven rooms and 48 indoor home products.

Exterior meshes and keyboard-accessible markers select an outdoor product. The panel supports real catalog price/stock, Add to cart, details, isolated 360-degree inspection, finish previews and saved/reset colours. Explore garden moves the camera closer; marker density is reduced from the whole-house view. A separate lighting control turns only porch/path lights on or fully off. Plant loading keeps each exterior catalog key and its independent saved finish. Indoor plant finishes remain separate.

The persistent exterior footer opens a reviewable porch/garden bundle using the same stock validation and shared cart callback as indoor bundles. The original front-garden selection has 12 pieces across six SKUs; the expanded outdoor collection is described below. The shopper can remove items, change quantities and add outdoor products before confirming Add to cart; removing a SKU hides its displayed instances and restoring the set brings them back. No checkout/order/payment is triggered by selection or opening the review. Indoor drafts and controls retain their separate editor.

Install missing fictional local catalog entries with node apps/private-api/src/seed-outdoor-products.mjs inside the Dev Container. The local-only script inserts missing products, initial inventory events and unique seed mappings under a transaction/advisory lock. It does not reset existing products, orders or stock. The script was rerun to verify it adds zero duplicates.

Checks cover instance selection, finite geometry, isolation and restoration, independent lighting, four-language labels, finish validation, current-price/stock bundle quoting and actual Vue button callbacks. Browser/GPU checks remain excluded by the user's preference.


## Parking, backyard, side passage and entrance journey

The Complete Home exterior now has four shopping areas. A paved parking court to the right of the front path contains an unbranded midnight-blue display car with open wheel arches, tires, five-spoke wheels, glazing, pillars, mirrors, LED lamps and material-batched bodywork. Clicking it opens the parking camera; the car is scenery and is not added to cart. New buyable accessories are an EV stand, garage cabinet, car-care bucket and two wheel stops.

The rear terrace contains two patio chairs, a round table, a barbecue and an outdoor rug. The side passage has a hose reel and two recycling bins. Rear sliding doors/windows, side windows, paving and a low fence complete these elevations. The existing front porch and garden retain their products. All sixteen outdoor SKUs (twenty-five displayed instances) have independent catalog price/stock, selection, 360-degree inspection, visual colour saves and shared-cart actions. Area shortcuts and markers use English, Japanese, Tamil and Chinese. Camera approaches for rear/side products stay outside the building.

The Japanese entry action reads 部屋の中へ, with a prominent blue button and a matching doorway marker. Entering approaches the front door, briefly covers the scene swap with a light veil, then reveals the room chooser in about 1.6 seconds. A skip action, reduced-motion immediate entry, cancellable timers, restored orbit controls and focus on the room chooser keep navigation usable. Existing room editing and purchase controls stay in their prior layout.

The seed script inserts only the ten newly missing products; a second run adds zero. The outdoor collection uses current prices and quantities when quoted (initial reference subtotal ¥366,100), and still requires review before adding anything to cart. No order, payment, stock reset or deployment is performed by the house interaction.

Validation includes the entrance timer lifecycle, actual Vue callbacks for all ten new products, zone bounds, car material batching, selection/isolation/restoration, lighting, current-price bundle totals and the four-language labels. A six-view software geometry diagnostic was inspected; it is not a browser/WebGL screenshot.


## Walk inside

The Complete Home toolbar has a separate **Walk inside** option (家の中を歩く in Japanese).
It opens a full-window modal. The original renderer pauses while the modal is open, and resumes
at its previous camera position on exit. No layout, price, inventory, or room-bundle data is changed.

- WASD or arrow keys move at eye level; dragging looks around; Q/R turn; E selects the product under the crosshair.
- Touch buttons support held movement and turning. Keyboard activation also makes a single step.
- Room buttons move to a collision-free standing point. Doorways connect all seven default furnished rooms.
- Furniture and walls block movement. Floor bounds stop walking outside the house; small movement steps prevent tunnelling.
- Clicking a nearby visible product opens the existing catalog-backed product panel. Add to cart uses the existing cart callback
  and displays its success toast inside the modal, including when the browser is already in fullscreen mode.
- Saved colours, arrangements, and room selections are copied into the walk scene. It has its own day/night preview.
- Escape or Exit closes the modal, releases movement, disposes the extra renderer, and returns focus to the launch button.
- English, Japanese, Tamil, and Chinese labels are supported. No pointer lock, camera permission, or live GPS is required.

Implementation: home-walk.ts (modal/shop), home-walk-view.ts (camera/rendering), home-walk-scene.ts
(separate scene/doorways), home-walk-motion.ts (collision), and home-walk-input.ts (scoped input).
Regression checks cover floor/obstacle bounds, diagonal speed, all-room reachability, saved-data isolation,
pointer cancellation, keyboard focus, translations, in-modal cart feedback, and cleanup. Browser visual checks
were not performed, following the requested code-only verification preference.
