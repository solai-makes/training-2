# Build my room

Separate customer route: #room-builder, accessible through Build my room. Existing #room illustration, fullscreen and product interactions remain available.

The planner suggests available products per matching category using only in-stock simple products (variant parents/children require their normal selection flow and are excluded). Suggestions use the lowest prices and never exceed the entered whole-yen budget. Customers can swap or remove pieces, find a cheaper choice, and see current subtotal and remaining budget. Totals exclude checkout taxes/delivery.

The 3D concept preview supports product selection, included-piece visibility, day/night lighting and orbit rotation. It does not claim accurate SKU dimensions or finishes. Browser-only save/load stores product IDs and the budget; loaded plans always use current prices and stock. Unavailable pieces are flagged and block adding the setup.

Adding a setup performs a preflight for the entire selection against existing cart quantities and available stock before changing the cart. Normal checkout still performs authoritative server validation. No order is created by planning or saving.

Type checks, budget/stock/save tests, 3D tests and production build were checked. Browser automation was unavailable in this session.
