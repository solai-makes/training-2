# Delivery partner application

## Open it

- Existing staff workspace: http://localhost:5174
- Separate partner app: http://localhost:5175
- Both use the same Training 2 database and private API. Customer and staff screens are separate from the partner app.
- Select an existing driver or type their full name. The local training password is their full name (case-insensitive, whitespace normalized). Duplicate names must use the account selector/code.
- This name-based login is intentionally limited to the local Cognito training environment; it is not production authentication. Partner sessions are random, hashed in the database, expire in 12 hours and are revoked on logout. Staff/customer tokens are not reused.

## Features

- Duty changes are saved to the shared fleet table. The existing automatic dispatcher reserves matching on-duty partners at shipment. Drivers cannot turn off duty while an active reservation or delivery exists. Staff and partner requests enforce the same shared-lock check. Complete delivery or ask staff to release the assignment first.
- Driver-specific assignments, delivery instructions and history. Released assignments hide recipient details.
- Mark delivered works only for the assigned partner after dispatch. Repeated completion is safe. It releases the active assignment so the partner can be used again. It does not record COD cash collection.
- Automatic progress stays active: immediately confirmed, shipped after 1 hour, out for delivery after 5 hours, delivered after 15 hours from confirmation, subject to partner availability. These are training milestones, not live GPS.
- Support topics include customer unavailable, address problems, delivery assistance and vehicle issues. Requests appear in the separate staff Delivery support inbox with a Delivery/name prefix. Staff replies return to that driver's app. Drivers cannot view or reply to other drivers' tickets.
- Existing experience, staff rating and delivery areas are read from staff data. Vehicle type can be updated by the driver and appears in the staff fleet cards. Completed-order counts are calculated from delivered assignments, not prefilled example totals.
- Screens update every second. The backend automatic dispatcher runs every second.

## Running

Start the existing private API on port 3001 first. Inside the Dev Container run:

~~~bash
bash start-delivery-partner.sh
~~~

This applies only the additive 024 migration and starts the partner Vite server on 5175. Forward port 5175 in VS Code if needed. The main start-solaistore.sh also includes the partner app.

For direct Windows localhost access without reopening the existing Dev Container, a separate web container serves the built app and proxies to the existing API:

~~~bash
pnpm --filter @training2/partner-frontend build
docker compose --env-file infra/docker/compose-vars -f infra/docker/compose.partner.yml up -d --wait
~~~

Run the build inside the Dev Container; run the compose command on the Docker host. This local web container mounts the current checkout read-only and uses the existing training2_devcontainer_training2 network. It does not create or reset a database.

The published-image compose configuration also exposes a third app at port 5185, alongside its own customer/staff previews at 5183/5184, after rebuilding and publishing the updated image. Those previews retain their separate database; do not expect the 5174 store data in them.

## Validation

65 unit/rendering tests; full type check and build; isolated partner API integration (login/session expiry/logout, duty and vehicle reflection, assignment ownership, completion retry, customer address privacy, support round-trip, automated milestones and partner reuse); existing fleet regression. No customer/order records are created for these tests. Live staff GraphQL/catalog and partner-list checks are read-only. Browser automation was unavailable, so no manual visual verification is claimed.

Additional profile fields (hub, languages, shift, specialty, joining date and vehicle description) are illustrative training details. Existing staff ratings/experience are preserved. Local test order batch partner-activity-20261125 contains exactly 15 idempotent COD-due orders for the most recent signed-in customer, backdated to demonstrate the unchanged delivery milestones. Staff refreshes every 2 seconds.

The logged-out driver directory uses Vue Query. If the web sidecar starts before the private API, it retries twice and continues checking every three seconds until it receives the directory. A successful response clears the directory error automatically; login mutations are never retried automatically. The existing manual Reload driver list action remains available.
