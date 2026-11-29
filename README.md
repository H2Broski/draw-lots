# DrawLots

A simple online gift-exchange draw app for Christmas parties and group events. Organizers can create an event, add participants, set exclusions, run a random draw, and share private reveal links.

## Features

- **No accounts required** - admin and participant access use secret links
- **Reusable events** - create multiple events for different groups/occasions
- **Private reveal links** - each participant sees only their own assignment
- **Configurable privacy** - keep pairings secret from organizer, or allow organizer to view
- **Budget & notes** - set event budget/currency and event notes
- **Wishlists** - participants can edit their own wishlist from their reveal link
- **Exclusions** - prevent specific pairings (e.g., spouses/households)
- **Redraw support** - redraw with confirmation; participant/exclusion changes reset stale draws

## Tech Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS
- Drizzle ORM + PostgreSQL (Supabase/Neon/local Postgres)
- Vercel-ready deployment

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment**

   Copy `.env.example` to `.env.local` and fill in values:

   ```bash
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/draw_lots"
   NEXT_PUBLIC_APP_URL="http://localhost:3000"
   ```

3. **Push database schema**

   ```bash
   npm run db:push
   ```

4. **Start development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` - start dev server
- `npm run build` - production build
- `npm run start` - run production server
- `npm run lint` - run ESLint
- `npm run db:push` - push Drizzle schema to database
- `npm run db:generate` - generate SQL migrations
- `npm run db:migrate` - run migrations
- `npm run db:studio` - open Drizzle Studio

## How It Works

1. **Create event** - organizer fills event details and gets a one-time admin link.
2. **Add participants** - add names individually or bulk paste.
3. **Set exclusions** - optional rules like "A cannot draw B".
4. **Draw names** - generates valid assignments (no self-draws, exclusions respected).
5. **Share links** - copy each participant's private reveal link from the admin dashboard.
6. **Reveal** - participants open their link to see who they drew and update their wishlist.

## Privacy Notes

- Admin and reveal links are high-entropy secret tokens.
- Admin token is stored hashed in the database; reveal tokens are stored to allow admin link copying.
- `secret` privacy mode hides pairings from the admin UI/API. This is application-level privacy; protect database access appropriately.
- Token pages send `Referrer-Policy: no-referrer`.

## Deployment

1. Create a Postgres database (Supabase or Neon recommended).
2. Set `DATABASE_URL` and `NEXT_PUBLIC_APP_URL` in Vercel project settings.
   For Supabase on serverless deployments, use the transaction pooler connection string (port 6543), not session mode.
3. Run `npm run db:push` against the production database (or use migrations).
4. Deploy the Next.js app to Vercel.
