# Run Stay Tuned Boutique in VS Code (Windows)

This takes about 20–30 minutes the first time. The commands are typed into VS Code's built-in terminal.

---

## 1. Install the tools (one time)

| Tool | Download | Notes |
|---|---|---|
| **Node.js 22 LTS** | https://nodejs.org | Choose the **LTS** installer and keep the default options. |
| **VS Code** | https://code.visualstudio.com | Tick **"Add to PATH"** and **"Open with Code"** during install. |
| **Git** *(optional)* | https://git-scm.com | Only needed if you push to GitHub for Railway. |

Check Node.js: open **PowerShell** and run

```powershell
node -v     # should show v22.x (v20.12 or newer also works)
npm -v
```

## 2. Get a database (pick one)

### Option A — Supabase (recommended; the same database the live site uses)
1. Sign in at https://supabase.com and click **New project**. Region: **Mumbai**. Save the database password.
2. Click **Connect** → **Session pooler** → copy the connection string. It looks like:
   `postgresql://postgres.abcd:YOUR-PASSWORD@aws-0-ap-south-1.pooler.supabase.com:5432/postgres`
3. Go to **Storage** → **New bucket** → name it `media` → turn on **Public bucket**.
4. Go to **Project Settings → API** and copy the **Project URL** and the **service_role** key (for image uploads).

### Option B — PostgreSQL on your PC (offline development)
1. Install PostgreSQL 16 from https://www.postgresql.org/download/windows/ and remember the password you set.
2. Open **pgAdmin**, right-click **Databases → Create → Database**, and name it `stb`.
3. Your connection string is: `postgresql://postgres:YOUR-PASSWORD@localhost:5432/stb`
4. Without Supabase, uploaded images are saved in the project's `public/uploads` folder. That's fine for local work.

## 3. Open the project

1. Unzip `stay-tuned-boutique.zip` to a short path, for example `C:\Projects\stay-tuned-boutique`.
   Avoid OneDrive folders: syncing slows `npm install` down.
2. Open VS Code → **File → Open Folder…** → pick the `stay-tuned-boutique` folder.
3. If VS Code asks **"Do you trust the authors?"**, choose **Yes**.
4. If VS Code suggests the recommended extensions (Tailwind CSS IntelliSense, Prettier), click **Install**.
5. Open the terminal: **View → Terminal** (or press <kbd>Ctrl</kbd> + <kbd>`</kbd>).

## 4. Install packages

```powershell
npm install
```

If PowerShell says *"running scripts is disabled on this system"*, run this once, then repeat `npm install`:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

## 5. Create your settings file

```powershell
copy .env.example .env.local
```

Open `.env.local` in VS Code and fill in at least these values:

```ini
DATABASE_URL=postgresql://...            # from step 2
AUTH_SECRET=any-random-text-at-least-32-characters-long
NEXT_PUBLIC_SITE_URL=http://localhost:3000
ADMIN_EMAIL=you@example.com              # your admin login
ADMIN_PASSWORD=ChooseAStrongPassword1    # at least 10 characters
```

Optional values:
- **Images on Supabase:** `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET=media`.
- **Payments:** `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Use **test** keys (`rzp_test_…`) on your PC.
- **Email notifications:** `RESEND_API_KEY`, `EMAIL_FROM`, `ORDER_NOTIFY_EMAIL`.

> Tip: to generate an `AUTH_SECRET`, run
> `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"`

## 6. Set up the database (one time)

```powershell
npm run setup
```

You should see `✓ migrations applied`, `✓ owner admin created`, `✓ categories` and a list of products. It's safe to run again; existing data is never overwritten.

## 7. Start the website

```powershell
npm run dev
```

- Website: http://localhost:3000
- Admin panel: http://localhost:3000/admin. Sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

Stop the server with <kbd>Ctrl</kbd> + <kbd>C</kbd>. Next time, only `npm run dev` is needed.

## 8. First things to do in the admin panel

1. **Website content → Contact & social:**
   - boutique **WhatsApp number**, which turns on the WhatsApp chat buttons;
   - phone, email and address;
   - links to the **new** Instagram and Facebook pages.
2. **Website content → Policies:** shipping, refund and exchange terms.
3. **Website content → Size chart:** default measurements. Products can also have their own chart (Products → edit → *Use a size chart for this product*).
4. **Products:**
   - Set prices for the 4 draft suit sets, then change Status to **Active**.
   - Add maxi dresses, with the **Padding** and **Zip** buttons under Customisation options.
5. **Categories:** Sarees and Blouses are **unpublished** until the client confirms them. Tick **Visible** to publish.

## 9. Test a production build (optional)

```powershell
npm run build
npm start
```

## Troubleshooting

| Problem | Fix |
|---|---|
| `DATABASE_URL is not set` | Make sure the file is named exactly `.env.local` (not `.env.local.txt`) and is in the project's top folder. |
| `password authentication failed` | Wrong password in `DATABASE_URL`. If the password has `@`, `#` or `/`, URL-encode it (`@` → `%40`, `#` → `%23`, `/` → `%2F`). |
| `ECONNREFUSED 127.0.0.1:5432` | Local PostgreSQL isn't running: open **Services** and start *postgresql-x64-16*. |
| `Port 3000 is already in use` | Close the other terminal running the site, or run `npx next dev -p 3001`. |
| Admin login says *Incorrect email or password* | The admin is created only once, from `.env.local`, during `npm run setup`. Check the email you used then. |
| Image upload fails | Add the Supabase keys, or run with `npm run dev` (local uploads are allowed in development). |
| Styles look broken after updating files | Stop the server, delete the `.next` folder, run `npm run dev` again. |
| `npm install` is very slow or fails | Move the project out of OneDrive, then delete `node_modules` and run `npm install` again. |

## Project map

```
src/app/(site)/     customer pages (home, shop, product, checkout, about, policies…)
src/app/admin/      admin panel
src/app/api/        checkout, Razorpay webhook, uploads, CSV export
src/components/     site/ and admin/ UI components
src/db/schema.ts    database tables
src/lib/            pricing, settings, auth, Razorpay, storage helpers
scripts/            migrate, seed and product import
public/products/    client product photos
drizzle/            database migrations
```
