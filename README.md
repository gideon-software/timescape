# Timescape

Single-page printable year-at-a-glance and custom date-range calendar generator built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **pdf-lib**, **Drizzle ORM**, and **Neon Serverless Postgres**.

Designed for [timescape.gideonsoftware.com](https://timescape.gideonsoftware.com).

## Features

- **Single-source vector layout engine**: Computes exact geometry in PDF points (`72 pt = 1 in`) shared between the live SVG preview, native browser Print (`@media print`), and client-side vector PDF download.
- **Guaranteed one-page fit**: Supports US Letter, Legal, A4, and Tabloid (11×17) in portrait or landscape with smart auto-column and auto-orientation picking.
- **Flexible date ranges & presets**: This year, Next year, This academic year, Next academic year, Summer, Next 12 months, or any custom range (up to 2 years).
- **14 printable themes**: Starting with the original **Classic Blue** (`#4A86E8`, Open Sans), plus B&W-friendly Charcoal Minimal and 12 curated palettes.
- **Fine-grained layout controls**: Sunday or Monday start, dynamic weekday labels (`S` / `Su` / `Sun` or `M` / `Mo` / `Mon`), stepped/horizontal/none month dividers, day number placement, overflow days, fold lines with gutter ticks, ISO week numbers, US federal holidays, weekend shading, and alternating month tint.
- **Zero-login sharing & defaults**: Saves preferences to `localStorage` and generates compact shareable URLs with non-default options.
- **Passcode-protected `/admin` dashboard**: Tracks anonymous export/print/share analytics (with admin-run exclusion toggle) via Neon Postgres.

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the calendar studio or [http://localhost:3000/admin](http://localhost:3000/admin) for the admin dashboard.

## Checks

```bash
npm test
npm run lint
npm run build
```
