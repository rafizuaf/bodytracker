<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Body Tracker — agent guide

Personal body-composition and girth tracker (single-user, password-gated). Prefer small, focused diffs that match existing patterns.

## Stack

- **Next.js 16** App Router (`app/`), React 19, TypeScript
- **MongoDB** for measurements + profile singleton
- **Vercel Blob** for private progress photos
- **shadcn base-sera** on **Base UI** (not Radix) + Tailwind v4
- **Recharts 3** via `components/ui/chart.tsx` (`ChartContainer`, `ChartTooltip`)
- Forms: native `<form action={serverAction}>` + `useActionState` — **not** react-hook-form
- Auth: shared `APP_PASSWORD` + HMAC cookie (`lib/auth/session.ts`)

## Next.js 16 conventions (this repo)

- Route handlers and layouts: `searchParams`, `params`, and `cookies()` are **async** — await them.
- Auth redirect middleware lives in **`proxy.ts`** at the repo root (not `middleware.ts`).
- App routes under `app/(app)/` use `dynamic = "force-dynamic"` in layout.
- **Never pass functions** from Server Components to Client Components. Pass serializable props (`metricKey`, `period`, etc.) and format inside the client module or in `lib/`.

## Environment

Copy `.env.example`. Required for full functionality:

- `MONGODB_URI`, `MONGODB_DB`
- `APP_PASSWORD`, `AUTH_SECRET`
- `BLOB_READ_WRITE_TOKEN` (photos)

Seed sample data: `npm run seed` (dev only UI in Settings).

## Architecture map

| Area | Location |
|------|----------|
| Metrics registry (labels, units, colors, aliases) | `lib/metrics/registry.ts` |
| Derived metrics (BMI, FFMI, WHR, …) | `lib/metrics/derive.ts` |
| Series / period deltas / `periodLabel` | `lib/metrics/series.ts` |
| Sex/age reference ranges + range evaluation | `lib/metrics/reference.ts` |
| Metric glossary + info tooltips | `lib/metrics/glossary.ts` |
| Body recomp insights | `lib/metrics/insights.ts` |
| Paste parser | `lib/metrics/parse-device-text.ts` |
| Zod schemas + FormData parsing | `lib/metrics/schemas.ts` |
| DB access (always `requireSession()`) | `lib/db/dal.ts` |
| Server actions | `lib/actions/measurements.ts`, `lib/actions/seed.ts` |
| App shell (nav, full-width main) | `components/layout/app-shell.tsx` |

## Metrics

- **Single source of truth:** `METRICS` in `registry.ts`. Add new metrics there (path, aliases, chartColor, better direction).
- **Resolve values** with `resolveMetric()` from `derive.ts` (stored device value, then derived).
- **Display dates** with `formatDisplayDate` / `formatShortDate` from `lib/format.ts` (UTC calendar day).
- **Do not** duplicate metric labels in UI — use `MetricLabel`, `formatMetricValue`, or registry lookups.

## Dashboard (`app/(app)/page.tsx`)

- Period toggle via `?period=` (`since_start` \| `30d` \| `90d` \| `180d` \| `1y`). **Charts and period summary both use `filterSeriesByPeriod`** — not `sparklineDays`.
- Metric cards: `xl:grid-cols-3` grid, large sparklines (`Sparkline variant="lg"`).
- Shows: profile context strip, period summary, recomposition insight, range badges, goal targets, stale-entry banner.
- `periodLabel()` lives in **`lib/metrics/series.ts`** (server-safe). `PeriodSelector` is client-only.

## Trends (`components/charts/trends-charts.tsx`)

- Range in URL: `?range=90d`. Default from `profile.preferences.defaultChartRange`.
- On range change, `router.replace` syncs URL.
- Mobile: scrollable range toggles, full-width selects, responsive chart heights, compact legend.
- Use `ChartContainer` with explicit height classes and `initialDimension` — avoid flex parents that make Recharts measure `-1`.

## Charts (Recharts)

- Prefer `ChartContainer` + fixed/min height; `min-w-0` on mobile chart wrappers.
- Small header sparklines: fixed pixel `AreaChart` (no `ResponsiveContainer` in flex headers).
- Large dashboard sparklines: `ChartContainer` + tooltip via `SparklineTooltip`.

## UI components (Base UI / shadcn)

- **Select:** pass `items={{ value: label }}` for display labels; use `bg-popover` theming.
- **Button + Link:** `nativeButton={false}` on `Button render={<Link href="..." />}`.
- **Info tooltips:** `MetricLabel`, `TermHint`, `InfoTooltip` — copy in `lib/metrics/glossary.ts`.
- **Card titles** default to uppercase in `CardTitle`; override with `normal-case` on mobile-heavy views (e.g. Trends `ChartCard`).
- Root layout wraps app in `TooltipProvider`.

## Profile & reference ranges

- `ProfileDoc`: `heightCm`, `sex`, `birthDate`, `goals`, `metricRanges`, `preferences`.
- Ranges merge: user `metricRanges` → goal target → sex/age defaults (`reference.ts`).
- Editable in Settings via `RangeEditor` + `saveMetricRangesAction`.
- `sparklineDays` / `defaultChartRange` in preferences — Trends uses `defaultChartRange`; dashboard period is URL-driven.

## Photos

- Client resize → WebP, upload via `/api/photos/upload`, attach with `attachPhotoAction`.
- Private blobs served through `/api/photos/proxy`.

## What to avoid

- Committing `.env`, `.next/`, or build artifacts.
- Editing `.cursor/plans/` unless the user asks.
- Radix-style APIs — this project uses Base UI primitives.
- Passing `formatValue` callbacks from server pages into client charts.
- Using `max-w-6xl mx-auto` on main content — layout is full-width beside sidebar.
- Creating markdown docs unless requested.

## Verification

```bash
npm run build
npm run verify:metrics
```

After metric/parser changes, run `verify:metrics`. After UI work, check mobile (~360px) and desktop (1440px).
