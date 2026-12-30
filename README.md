# Listingrowth

Listingrowth is a SaaS workspace for managing a product's submissions to online directories. Clients create and maintain project profiles. Administrators manage clients, projects, the shared directory catalog, project assignments, listing statuses, and publication URLs.

This repository contains the Next.js web app and ordered Supabase SQL migrations. Supabase provides authentication, Postgres, Row Level Security (RLS), and Storage for project logos. Website analysis uses the DeepSeek API from a server action.

## Product areas

### Client workspace

- Sign up and sign in with Supabase email/password authentication.
- Create a project manually or prefill its profile by analyzing a public website with DeepSeek.
- View, edit, and delete owned projects.
- Choose directories when creating a project, then view listing counts, publication progress, statuses, and published links. Clients cannot edit listing statuses or publication data.

### Admin workspace

- Review platform, client, project, and listing data.
- Manage the global directory catalog, including single-record create/edit/delete and CSV import.
- Assign catalog directories to any project, edit listing status/publication data, or update many listing statuses at once.
- Internal listing notes are admin-only, including through direct Supabase queries.

## Tech stack

- Next.js 16 App Router, React 19, and TypeScript.
- Supabase Auth, Postgres, RLS, and Storage.
- `lucide-react` for interface icons.
- Node's built-in test runner (`node --test`). No separate UI component framework or CSV package is required.

## Local setup

Requirements: Node.js compatible with the installed Next.js version, npm, and a Supabase project.

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. With Supabase variables missing, public marketing pages can render, but authentication and protected workspaces cannot be used.

## Deploy to Cloudflare Workers

This app uses the OpenNext Cloudflare adapter to run the Next.js server features on Workers.

1. Connect this GitHub repository to Cloudflare Workers Builds, or deploy from a machine authenticated with Wrangler.
2. Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `DEEPSEEK_API_KEY` as Worker build variables/secrets. `DEEPSEEK_MODEL` is optional. The `NEXT_PUBLIC_` values must also be available during the build.
3. Preview the Worker build locally with `npm run preview`, or deploy it with `npm run deploy`.
4. Add the deployed site origin and `/auth/callback` URL to Supabase Authentication's allowed redirect URLs.

Cloudflare configuration lives in `wrangler.jsonc` and `open-next.config.ts`. Do not commit `.env.local` or production secrets.

### Environment variables

Set these in `.env.local`:

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL used by browser and server clients. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase publishable/anon key. RLS protects data access. |
| `DEEPSEEK_API_KEY` | For website analysis | Server-side key used by the project website analyzer. |
| `DEEPSEEK_MODEL` | No | Model for analysis. Defaults to `deepseek-flash`. |

Never put a Supabase service-role key in `.env.local`, client code, or browser configuration. Restart the dev server after changing environment variables.

## Supabase setup and migrations

Apply migrations in timestamp order. Use the Supabase SQL Editor or the Supabase CLI if the project is configured for it:

1. `supabase/migrations/202612290001_initial_schema.sql` — roles, profiles, projects, listings, status enum, triggers, and initial RLS policies.
2. `supabase/migrations/202612290002_project_details_and_logos.sql` — project `additional_info` and the project logo bucket/policies.
3. `supabase/migrations/202612290003_directories.sql` — global directory catalog and admin-only RLS.
4. `supabase/migrations/202612290004_project_listings_management.sql` — listing-to-directory relationship, listing write policies, and secure admin listing notes.
5. `supabase/migrations/202612290005_client_project_directory_selection.sql` — safe client catalog view and client listing selection during project creation.
6. `supabase/migrations/202612290006_listing_default_in_progress.sql` — default listing status and admin-managed status options.
7. `supabase/migrations/202612290007_soft_delete_projects.sql` — project soft deletion and RLS hiding for deleted projects and their listings.
8. `supabase/migrations/202612290008_soft_delete_project_function.sql` — permission-checked database function used by client and admin project deletion.
9. `supabase/migrations/202612290009_listing_admin_credentials.sql` — admin-only listing login/password storage and quick listing update function.
10. `supabase/migrations/202612290010_client_listing_credentials_read.sql` — lets a client read listing credentials only for their own active projects.

Apply all migrations in timestamp order. Migration 004 expects the `directories` table from migration 003, and migration 005 adds client project setup access. The migrations are intended to be applied once in order; if a migration was already applied manually, check the live schema before replaying it.

Projects use a `deleted` boolean for soft deletion. A client can delete their own project, and an admin can delete any active project. Deleted projects and their listings remain stored with `deleted = true` on the project and are hidden from both workspaces by RLS.

### Supabase Auth URLs

In Supabase Authentication URL settings:

- Set the local Site URL to `http://localhost:3000`.
- Add `http://localhost:3000/auth/callback` to allowed redirect URLs.
- Add the production site origin and callback URL before deploying.

Signup confirmation and password reset return through `/auth/callback`.

### Bootstrap the first administrator

Public signup always creates a `client` profile. After creating the intended account, promote it from the trusted Supabase SQL Editor:

```sql
update public.profiles
set role = 'admin'::public.account_role
where email = 'admin@example.com';
```

Replace the email with the account that should administer the project. Admin authorization is checked server-side against `public.profiles` and by RLS policies. Never add a public signup option for the admin role.

## Routes

### Public and authentication

| Route | Purpose |
| --- | --- |
| `/` | Public marketing site. |
| `/signup` | Create a client account. |
| `/login` | Sign in. |
| `/forgot-password` | Request a password reset email. |
| `/update-password` | Set a new password after reset. |
| `/auth/callback` | Supabase auth callback handler. |

### Client

| Route | Purpose |
| --- | --- |
| `/dashboard` | Client overview. |
| `/dashboard/projects` | List the signed-in client's projects. |
| `/dashboard/projects/new` | Create a project manually or with AI-prefilled details. |
| `/dashboard/projects/[id]` | Owned project details and read-only listing progress. |
| `/dashboard/projects/[id]/edit` | Edit an owned project. |
| `/dashboard/settings` | Client account settings. |

The project query also filters by the authenticated user's ID; RLS independently enforces project ownership.

### Admin

| Route | Purpose |
| --- | --- |
| `/admin` | Platform overview. |
| `/admin/clients` | Search and review clients. |
| `/admin/clients/[id]` | Client profile and projects. |
| `/admin/projects` | Search all projects. |
| `/admin/projects/[id]` | Project overview and listing management. |
| `/admin/projects/[id]/listings/new` | Select and assign directories. |
| `/admin/projects/[id]/listings/[listingId]/edit` | Edit one listing's status and publication details. |
| `/admin/directories` | Search, filter, sort, and manage the directory catalog. |
| `/admin/directories/new` | Add one directory. |
| `/admin/directories/[id]/edit` | Edit a directory. |
| `/admin/directories/import` | Bulk import directories from CSV. |
| `/admin/settings` | Admin settings page. |

Admin routes are protected by `app/(admin)/admin/layout.tsx`. Server actions check the user's profile role again before mutations.

## Data model

The canonical schema is in `supabase/migrations/`. Important tables and behavior:

- `profiles`: one row per Supabase Auth user, with `full_name` and `role` (`admin` or `client`). New profiles default to `client`.
- `projects`: belongs to a profile through `user_id`. Project ownership uses `ON DELETE CASCADE` from profile.
- `directories`: shared catalog rows with website/submission URLs, domain rating, category, pricing, and admin notes. Only admins can read or manage this catalog through RLS.
- `listings`: belongs to a project and, for new listings, references a catalog directory. Stores status, URL/date snapshots, and publication URL. `(project_id, directory_id)` is unique; deleting a referenced directory is restricted.
- `listing_admin_notes`: internal notes in a separate admin-only table. Notes were moved out of the client-readable `listings` table by migration 004.
- `listing_admin_credentials`: listing submission login credentials in a separate protected table. Admins can manage all credentials; each client can read credentials only for listings in their own active projects.

Listing statuses are `in_progress` (default), `pending`, `published`, and `rejected`. Managers can set `pending`, `published`, or `rejected` in the admin workspace.

### Historical listing compatibility

Before the directory catalog existed, listings stored `directory_name`, `directory_url`, and `submission_url` as text. Migration 004 backfills `directory_id` where the match is reliable and creates catalog rows for legacy listings that have a website URL but no matching catalog entry. Some old rows without a reliable match can remain unlinked and continue to display from their text snapshots. New rows require a directory ID, and an existing linked ID cannot be cleared.

Migration 004 removes the old uniqueness rule on `(project_id, directory_name)` and replaces it with uniqueness on project/directory IDs. The text fields remain as listing snapshots so a catalog edit does not rewrite historical listing display data.

## Directory catalog and CSV import

Directory management is available to admins at `/admin/directories`. The catalog page supports search by name or website, category and pricing filters, DR sorting, and pagination. Deleting a directory with listing history is protected by the foreign key and an application-level history check.

The import page accepts UTF-8 CSV up to 2 MB and 500 data rows per import. It validates the complete file before one bulk insert. If a row is invalid, the page reports its CSV row number and imports nothing.

Required headers: `name`, `website_url`. Optional headers:

| Header | Value |
| --- | --- |
| `submission_url` | HTTP or HTTPS submission page URL. |
| `domain_rating` | Number from 0 to 100. |
| `category` | Category text. |
| `pricing_type` | `free` or `paid`; blank values default to `free`. |
| `price` | Nonnegative number; required for `paid`. |
| `notes` | Private admin notes. |

Recognized aliases include `Directory Name`, `Website`, `Submission URL`, and `DR`. Quoted values can contain commas, double quotes, or line breaks. A sample file is checked in at [`public/directory-import-template.csv`](public/directory-import-template.csv) and linked from the import page.

## Project creation and website analysis

The project form supports two paths: manual entry or AI analysis of a public website. The server action:

1. Verifies the authenticated Supabase user.
2. Fetches website content using the configured DeepSeek API key and requests structured project fields from the configured model.
3. Validates and limits model output before returning it to the form for user review.
4. Saves the project with the authenticated user's ID. The user ID is never accepted from the form.

AI analysis can fail when the key, model access, billing, target site, or provider is unavailable. Manual project entry remains available. Project analysis credentials stay on the server.

### Project logos

Migration 002 creates the `listingrowth-project-logos` public Storage bucket, limited to PNG, JPEG, and WebP files up to 2 MB. Upload paths are scoped to the authenticated user's ID. Project creation also uses a website favicon URL as the initial logo when available. An upload failure does not prevent project creation; users can still create a project without an uploaded logo.

## Listing workflow

1. A client can select directories during the third step of project creation. An admin can also open a project and select **Add listings**.
2. The directory picker supports search, category/pricing filters, DR sorting, individual selection, and select-all-visible. Already assigned directories are disabled.
3. The server verifies admin role, project existence, and directory IDs, then bulk upserts listings with `in_progress` status. The database unique constraint prevents duplicate project/directory pairs. A single request can include up to 1,000 IDs; the picker currently loads up to 5,000 catalog entries.
4. An admin can edit status, published URL, submitted date, published date, and internal notes. Marking one listing as `published` requires a valid HTTP(S) URL.
5. Bulk status updates change only the selected listings' status. They leave URLs, dates, and notes unchanged.
6. The client project page reads live listings for projects allowed by RLS. Clients can select directories for a new project, while listing status and publication data remain admin-managed.

## Security model

- Browser and server Supabase clients use only the public anon/publishable key.
- Server-rendered protected layouts call `auth.getUser()` and check `profiles.role`.
- Mutating server actions repeat authentication/role checks. They do not trust IDs or roles from form fields.
- RLS restricts projects and listing reads to the owning client, with admins allowed to read all relevant records.
- RLS allows clients to insert `in_progress` listings for their own projects and only admins to update or delete listings. A database trigger fills client-selected listing snapshots from the catalog and resets admin-managed fields. Internal notes, listing credentials, and directory catalog administration remain admin-only; clients read a safe catalog view without private notes.
- RLS protects listing notes in an admin-only table and saved login credentials in a separate table readable by admins and the owning client.
- Client self-profile updates cannot change the account role.
- The `admin_update_listing` database function is `SECURITY DEFINER`, checks `public.is_admin()`, and updates listing fields plus internal notes atomically. Execution is granted to authenticated users, but the function rejects non-admins.
- The directory foreign key uses `ON DELETE RESTRICT`; projects retain their existing listing cascade behavior.

## Project structure

```text
app/
  (auth)/                 Sign-in, sign-up, and password flows
  (dashboard)/dashboard/  Client workspace and project pages
  (admin)/admin/          Admin workspace, catalog, and listing pages
  auth/callback/          Supabase callback route
components/               Shared forms, tables, navigation, and menus
lib/                      Supabase clients, domain types, and validators
public/                   Static assets and CSV import template
supabase/migrations/      Ordered database schema and RLS changes
tests/                    Node tests for validation and CSV parsing
```

Most route-specific server actions live next to their routes. Shared client-facing components live in `components/`. Database-backed pages use the server Supabase client in `lib/supabase/server.ts`; browser auth uses `lib/supabase/client.ts`.

## Verification

```bash
npm test
npm run typecheck
npm run build
```

Tests cover project/directory/listing validation and CSV parsing. These commands do not apply Supabase migrations or verify policies against a live Supabase project. After applying migrations, manually verify admin assignment and edits, client read-only access, and that one client cannot read another client's project listings.

## Current boundaries

- Directory assignment, status management, and publication links are implemented; automated submissions to external directories are not.
- Listing pagination is not currently included on the per-project admin table. The Supabase page response limits large result sets; the current picker loads up to 5,000 directories.
- Existing unmatched legacy listings can remain without `directory_id`; they are preserved as text snapshots rather than being assigned a fabricated catalog record.
- Payments, listing analytics, automated directory submission, and published URL monitoring are outside the current implementation.
