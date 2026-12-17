# BEYOND database setup

The uploaded code's database additions are included in `drizzle/migrations/0005_beyond_directory_community.sql` and have been applied to this project's Lovable Cloud database.

## Included additions

- Business storefront offerings: products, services and menu items.
- Youth-led business metadata, supervised youth opportunities and visitor expressions of interest.
- Custom passport-stamp appearance fields and optional business location coordinates.
- Public verified-business fields, grants, indexes and row-level access rules.

Existing accounts, roles, businesses, passport data and business photos remain in the same Lovable Cloud project. No separate SQL file or manual setup step is needed for this project.

## Environment variables

Lovable provides the connected backend configuration. For a separate local environment, use the variable names listed in `.env.example`; keep private credentials out of source control and never expose a service-role key in browser code.

The visitor-facing BEYOND Guide uses the connected Lovable AI Gateway. If it is unavailable, the Guide displays an unavailable response rather than inventing an answer.

## Applying to another environment

Review and apply the Drizzle migrations in order with the database tooling used by that environment. Do not edit migration files that have already run.
