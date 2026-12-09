#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node apps/private-api/src/setup-partner-portal.ts
node apps/private-api/src/setup-partner-details.ts
node apps/private-api/src/setup-partner-career.ts
node apps/private-api/src/setup-partner-totals.ts
exec pnpm --filter @training2/partner-frontend dev
