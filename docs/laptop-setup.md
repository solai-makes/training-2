# Run Solaistore on another computer

This branch includes the Customer, Staff, and Delivery Partner apps, Complete Home 3D,
the separate Walk inside option, room-set shopping, and the delivery earnings dashboard.

## 1. Get the source

Install Git, Docker Desktop, and VS Code with the **Dev Containers** extension.
Start Docker Desktop, then run in your laptop's terminal:

```sh
git clone --branch training3/solaistore-current https://github.com/solai-makes/training-2.git
cd training-2
code .
```

In VS Code, open the Command Palette and choose **Dev Containers: Reopen in Container**.
Wait for dependency installation to finish. The first build needs an internet connection.
Node.js, pnpm, and PostgreSQL run in containers; they do not need separate laptop installations.

## 2. Optional: transfer the current products and orders

Git carries the code, migrations, and bundled 3D/photo assets. It does not carry Docker's
database. A fresh checkout therefore starts with its migration seed data, rather than the
current computer's orders and catalog changes.

To retain those records, copy the private `solaistore-data-20261209.zip` backup from the
current computer to the laptop. Extract it so the SQL file is at:

```text
training-2/.local/laptop-transfer/solaistore-20261209.sql
```

**Restore before running the app for the first time.** The backup includes both the SQL
database and local Cognito accounts, so the customer IDs used by existing orders are retained.
Extract both files into `.local/laptop-transfer`.

On a Windows laptop, open **PowerShell on the laptop host** in the cloned project folder
(outside the Dev Container) and run:

```powershell
powershell -ExecutionPolicy Bypass -File tools/restore-laptop-data.ps1
```

The helper locates the Dev Container belonging to this exact checkout, restores the local
account volume, and restores SQL in one transaction. It refuses to restore if the target
database already has tables. It does not drop an existing database or delete a Docker volume.
For a read-only target check, add `-CheckOnly`.

Keep the backup private: it contains customer/account data and is deliberately excluded from Git.
The PowerShell helper is for Windows. On macOS/Linux, restore the SQL into the fresh development
database with psql and the account archive into its Cognito volume before starting the apps.

Browser-only state, such as cart contents, saved colours, furniture arrangements, and
weekly delivery goals, is stored on the original browser and is not included in this backup.

## 3. Start all three apps

In the VS Code **Dev Container terminal**:

```sh
pnpm dev
```

Leave that terminal running. Open:

| App | Address |
| --- | --- |
| Customer | http://localhost:5173/ |
| Staff | http://localhost:5174/ |
| Delivery Partner | http://localhost:5175/ |
| Complete Home 3D | http://localhost:5173/#home3d |

Staff local account: `admin@example.test` / `Training2-local!`.
For the local Delivery Partner app, select a driver and use their full name as the password.
Customer accounts/passwords are retained when the database backup is restored. These sign-in
settings and card/QR payments are for the local training app.

If a port is not opened automatically, use VS Code's **Ports** tab and forward 5173, 5174,
and 5175. If a terminal says a port is already in use, stop the earlier app terminal with
Ctrl+C before starting another copy. Stop apps with Ctrl+C; Docker volumes retain the data.

## 4. Get future updates

Stop the app terminal, then run inside the checkout:

```sh
git pull --ff-only origin training3/solaistore-current
pnpm install --frozen-lockfile
pnpm dev
```

These commands preserve existing database records. If Dev Container configuration changes,
choose **Dev Containers: Rebuild Container**; do not delete its database volume.

## Docker image alternative

The GitHub Actions workflow builds and publishes the image after successful checks.
For the published runtime (without editing code), from the cloned repository run:

```sh
docker compose --env-file infra/docker/compose-vars -f infra/docker/compose.training3.yml pull
docker compose --env-file infra/docker/compose-vars -f infra/docker/compose.training3.yml up -d --wait
```

That separate runtime uses Customer **5183**, Staff **5184**, and Delivery Partner **5185**,
and its own database. The Dev Container backup instructions above target the development
database, not this separate runtime. If the package requires authentication, sign in to
GHCR with your GitHub account before pulling.
