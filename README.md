# Mahadev Travels

A trip book for Mahadev Travels. The owner adds a driver with a name and contact number. The driver signs in with that name and contact number, sees only their own trips, enters the trip the owner gave them, and adds expenses with remarks. Only the owner sees the overall profit and loss. The driver stays signed in until they tap Logout.

## Run it here

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and add the project URL and publishable key, then open http://localhost:5173

In the Supabase SQL Editor, run these files one at a time:

1. `supabase/sql/01_is_admin.sql`
2. `supabase/sql/02_drivers.sql`
3. `supabase/sql/03_trips.sql`
4. `supabase/sql/04_expenses.sql`

## Production

```bash
npm run build
npm start
```

In Chrome or Edge, use **Install app** or the install icon in the address bar. On iPhone, use Share, then Add to Home Screen.
