# BEYOND | بيوند

A bilingual tourism, local-business discovery and community-engagement platform, initially focused on Al Dhafra and Liwa.

## Technology

- React 19 + TypeScript
- TanStack Start / Router
- Vite
- Supabase authentication, database and storage
- Drizzle schema tooling
- Tailwind CSS and Radix UI
- Lovable AI Gateway for the visitor guide and business insight features

## Start

1. Install dependencies with the package manager used by this repository (`npm install` or `bun install`).
2. Configure the environment variables listed in `.env.example` in your local environment / Lovable secrets.
3. Apply the Drizzle migrations in order when using a separate database environment; this project's Lovable Cloud database already includes them. See `DATABASE_SETUP.md`.
4. Run `npm run dev` (or the equivalent script for your package manager).

## Main visitor features

- Business directory with search, categories, nearby sorting when location is allowed, storefront pages and map directions.
- Digital passport with individually selectable stamps and experience memories.
- Community area for youth-led businesses and supervised youth opportunities.
- BEYOND Guide grounded in the platform's published catalogue.
- Feedback and business insight workflows from the existing application.

## Main business features

- Business profile management and verification flow.
- Products, services and menu item management.
- Experience and passport-stamp customization.
- Youth opportunity publishing for verified businesses.
- Visitor feedback and insight summaries.

## Database and credentials

The new database additions are included in the Drizzle migrations and are already applied to this project's Lovable Cloud database. Do not commit `.env` or expose `SUPABASE_SERVICE_ROLE_KEY`.

## Build and test

- `npm run build`
- `npm run test`
- `npm run lint`

TanStack's file-route tooling regenerates `src/routeTree.gen.ts` when the development/build tooling runs; do not hand-edit that generated file.
