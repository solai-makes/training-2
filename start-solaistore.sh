#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export SHOP_DEMO_PAYMENTS=1
echo 'Solaistore local demo: fictional card and QR payments; no money is charged.'
node apps/private-api/src/setup-restock.ts
node apps/private-api/src/setup-customer-activity.ts
node apps/private-api/src/setup-graphql.ts
node apps/private-api/src/setup-partner-portal.ts
node apps/private-api/src/setup-partner-details.ts
node apps/private-api/src/setup-partner-career.ts
node apps/private-api/src/setup-partner-totals.ts
# Parallel dev servers have their own process groups; terminal input can suspend them (SIGTTIN).
exec pnpm -r --parallel --filter './apps/*' run dev < /dev/null
