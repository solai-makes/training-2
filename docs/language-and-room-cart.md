# Room cart feedback and four-language updates

- Added a local 2.4-second success notification for room product and setup cart actions. The notification is inside the room view so native fullscreen does not hide it. Failed stock checks do not show success.
- Customer cart add now returns a success boolean; normal existing callers remain compatible.
- Room builder budgets accept whole-yen values from zero to 3,000,000. After typing, suggestions update with a short debounce. Larger budgets recommend more distinct available simple products, up to 40 (five per room category). Variant products remain in the normal variant-selection flow.
- Extra items are included in the setup list and subtotal; the 3D preview shows one representative per category. No order is created until normal checkout.
- Shared English, Tamil, Japanese and Chinese translations cover room planning, 3D/fullscreen controls, cart feedback, delivery login/profile/status/support and staff delivery/analytics controls. A language selector was added to the driver app.
- The raw HTML room template now has source-aware DOM translation, skipping catalog names, prices and product data. Driver names/messages can explicitly preserve entered text; form option values and IDs are unchanged.
- Dates use the selected locale. Buttons wrap for longer labels. Fullscreen controls and in-view feedback update on language changes.
- Checked translation logic, dynamic labels, preserved form values, notification lifecycle, budget/stock recommendations, saved plans, types and production builds. Browser automation remains unavailable: this is not a claim of visual review of every screen or of translation of customer-entered/catalog data.
