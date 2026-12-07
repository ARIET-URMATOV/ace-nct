# Database: Neon + Vercel, free tier

The site runs without a database: task generators live in the code. The database holds the task
bank for the API and for what comes next (accounts, progress on the server).

## What is stored

| Table | What |
| --- | --- |
| `task_types` | every task type of every rank, as defined in the code |
| `tasks` | the bank task of each type and generated variants; a Nidan variant is stored only after `scripts/verify` re-solved it with sympy and got the generator's answer |
| `source_tasks` | ФИПИ part 2 tasks the types are modelled on, internal reference only |

## Set up once

1. Create a free project at [neon.tech](https://neon.tech). Region: Frankfurt (closest to Bishkek).
2. In the Neon console open **Connect**, turn on **Connection pooling**, copy the connection string
   (its host contains `-pooler`).
3. Put it into `.env.local` (never commit this file):
   ```
   DATABASE_URL=postgresql://…-pooler…/neondb?sslmode=require
   ```
4. In Vercel → Project → Settings → Environment Variables add the same `DATABASE_URL`.
5. Python for the verifier:
   ```sh
   python3 -m venv .venv && .venv/bin/pip install -r scripts/verify/requirements.txt
   ```
6. Fill the database (applies migrations, then writes types, verified variants and ФИПИ references):
   ```sh
   bun bank:fipi    # only the first time or to refresh the ФИПИ references
   bun bank:build   # --variants 30 by default
   ```

To try it without Neon: `PGLITE_DIR=.pglite bun bank:build` writes to a local PGlite folder.

## API

All answers are JSON, cached by the CDN for an hour; 503 when `DATABASE_URL` is not set.

| Route | Returns |
| --- | --- |
| `GET /api/bank/health` | counts of types, tasks and references |
| `GET /api/bank/task-types?grade=nidan&exam=oge` | task types with counts |
| `GET /api/bank/task-types/:id` | one task type |
| `GET /api/bank/task-types/:id/tasks?limit=20&offset=0` | its stored tasks |
| `GET /api/bank/tasks/:id` | one task, e.g. `gen:oge21-river:97` |

The routes use Neon's HTTP driver: every query is one stateless request, so serverless functions
never hold connections open.

## Changing the schema

Edit `src/shared/db/schema.ts`, run `bun db:generate` and commit the new file in `drizzle/`.
`bun bank:build` applies migrations before writing.
