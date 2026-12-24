# S3 Buddy: guide for AI agents

S3 Buddy is a web file manager for a user's own Amazon S3 bucket. Next.js App Router on Vercel, Clerk for login, Neon Postgres through Drizzle, AWS SDK v3. Live at https://s3buddy.vercel.app.

Read [PRODUCT.md](PRODUCT.md) before changing features, page text or security claims. It holds the audience, known limits and open decisions. README.md is promotional: where it disagrees with the code, trust the code.

## Keep this file current

Update this file in the same change, without being asked, when the work does any of these:

- changes the architecture, a main flow, the database schema, the vault format, an API route, or an environment variable
- adds, removes or replaces a main dependency or outside service, or upgrades one across a major version
- uncovers a trap that cost real debugging time and that the code does not make obvious
- settles a product or security decision (update PRODUCT.md too)

How: correct the section that is now wrong, then add one line at the top of [Major changes](#major-changes). Styling, copy edits, small fixes and minor version bumps stay out. This repository is public, so keep secrets, user data and database details out as well.

## Commands

Use `bun` for every install and script.

| Task | Command |
|---|---|
| Develop | `bun run dev` (keep port 3000, see [Traps](#traps)) |
| Check types | `bunx tsc --noEmit` |
| Lint | `bun run lint` |
| Test | `bun test` |
| Build | `bun run build` (runs the tests first) |
| Apply the schema | `bun run db:push` |

A code change is done when types, lint and tests pass. There are no browser tests, so look at UI changes in a browser, in light and dark themes and at phone width.

- A push to `main` deploys to the live site. Commit or push only when the user asks.
- `db:push` changes whichever database `DATABASE_URL` names, and there are no migration files to roll back with. Treat that database as holding real users' vaults: show the user the change and get a yes first.

## How it works

**Two separate locks.** Clerk login says who the user is. The *vault* holds their AWS keys, and a 4-digit *PIN* opens it. Login alone gives no access to files.

**Setup.** `hooks/use-credential-setup.ts` encrypts the AWS keys in the browser (`lib/crypto-client.ts`) and posts the encrypted text to `/api/user/setup`. The database stores that text, its salt, the region and the bucket name. It then calls `/api/cors-setup` so the bucket accepts browser uploads.

**Unlock.** `hooks/use-vault-state.ts` owns all vault state, shared through `useVault()`. It loads the vault, decrypts it with the PIN, and keeps the PIN in `sessionStorage` so a reload in the same tab stays unlocked. `VaultUnlocker` shows the PIN screen while the vault is locked.

**S3 requests.** The browser sends the unlocked keys to the API as headers on each request. `withS3` in `lib/s3-client.ts` checks the login, reads the region and bucket from the database, builds an S3 client for that one request, and turns failures into readable JSON errors.

**File transfers.** `/api/upload` and `/api/download` only return signed links. File bytes travel directly between the browser and S3.

**Access.** `proxy.ts` (the Next.js 16 name for middleware) protects `/dashboard` and sends logged-in visitors from `/` to `/dashboard`, which lets the landing page stay static. It does not protect API routes. Each route checks the login itself.

## Where things are

| Area | Place |
|---|---|
| Login, signup, password reset | `app/(auth)/`: steps in `flow.ts`, React state in `use-auth-flow.ts`, one shared `auth-form.tsx` |
| Dashboard data and actions | `components/file-explorer/FileExplorer.tsx` |
| Dashboard display | `components/file-explorer/dashboard/DashboardExplorer.tsx`; sorting, filtering and folder sizes in `listing.ts` |
| Landing page | `components/blocks/`. Its demo reuses `DashboardExplorer` with sample data, so check both after changing it |
| Database tables | `lib/db/schema.ts` |
| Route paths, site address | `lib/routes.ts`, `lib/site.ts` |
| Colors and shared styles | `app/globals.css` |

## Rules that protect users

- **Saved vaults must always open.** There is no plaintext copy, so a failed decrypt locks the user out for good. When changing the encryption, raise `BLOB_VERSION` and keep reading every older version. `tests/vault.test.mjs` holds frozen vaults in each saved format: add to them, never edit them.
- **Only a 404 means "no vault yet".** Any other load failure must show a retry. Showing setup instead would let the user overwrite a good vault.
- **Wrap every S3 route in `withS3`**, and pass object keys through `validateKey`.
- **Send `x-s3-bucket` with explorer requests.** It stops a stale tab from acting on a newly connected bucket (409).
- **Merge CORS rules with `mergeCorsRules`.** S3 replaces the whole list on write, so a plain write deletes the user's other rules.
- **Log only an error's name and message.** AWS error objects also carry the access key ID.
- **The PIN and the security claims are the owner's open decision** (see PRODUCT.md). Leave the PIN length, key derivation and wording such as "enterprise-grade" as they are unless the user asks.

## Conventions

- Colors come from the tokens in `app/globals.css`, defined for light (`:root`) and dark (`.dark`). A new color needs both. The design is grayscale on purpose, including `destructive`.
- Reuse `components/ui/` and the `panel`, `stamp`, `heading` and `page-width` utilities. Dialogs use `Modal`, messages use `toast` from `sonner`.
- lucide-react has no brand logos. They live in `components/ui/brand-icons.tsx`.
- User-facing errors use plain words and say what to do next. Map new AWS errors in `lib/s3-error.ts`.
- Tests use `bun:test` in `tests/*.test.mjs`. Add one for logic that could lose data, lock a user out, or break login.

## Traps

- **Uploads work only from `http://localhost:3000` and the live site.** Those are the origins in the CORS rule. After changing `siteUrl`, every user must run CORS setup again.
- **Keep `scroll-padding-top` off `html`.** With it, Next.js scrolls to the footer whenever the user moves to the home page. Offsets for the sticky header use `scroll-margin-top` on `main *`.
- **The theme is the `dark` class on `<html>`**, set by an inline script in `app/layout.tsx` before the first paint. That is why `<html>` has `suppressHydrationWarning`.
- **TypeScript stays on 6.** typescript-eslint failed on 7 when tried in December 2026.
- **The auth flow uses Clerk's older hooks** from `@clerk/nextjs/legacy`. The current hooks with the same names have a different API.
- **Always pass `userId` when inserting a vault.** The column is `serial`, so Postgres fills a missing value with a counter instead of failing.
- **Listings arrive in pages.** `nextToken` means S3 has more entries, so counts and folder sizes may be incomplete.

## Major changes

Newest first, one line each: date, what changed, and why if it is not obvious. Keep about 15 lines and drop the oldest; git has the rest.

- 2026-12-24: Fixed page changes landing on the footer (see Traps).
- 2026-12-24: Added a dark theme and an animated toggle. The first visit follows the system setting.
- 2026-12-24: Added bucket disconnect, which is also the way out after a forgotten PIN. Uploads run four at a time, and long listings load in pages.
- 2026-12-24: Dropped the `email` and `is_active` columns, made `user_id` unique so each user has one vault, and removed migration files in favor of `db:push`.
- 2026-12-24: Upgraded to Next.js 16 and current major versions of the other packages.
- 2026-12-24: Replaced Clerk's ready-made login screens with custom ones in `app/(auth)/`.
- 2026-08-31: Downloads moved to signed links, so files no longer pass through the server.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
