# Database: Neon + Vercel, free tier

The site runs without a database: task generators live in the code. The database holds the task
bank for the API and for what comes next (accounts, progress on the server).

## What is stored

| Table | What |
| --- | --- |
| `task_types` | every task type of every rank, as defined in the code |
| `tasks` | the bank task of each type and generated variants; a Nidan variant is stored only after `scripts/verify` re-solved it with sympy and got the generator's answer |
| `source_tasks` | ФИПИ part 2 tasks the types are modelled on, internal reference only |
| `users` | accounts: email (lower-cased), name, scrypt password hash |
| `sessions` | SHA-256 of each session token (the cookie holds the token itself), 30-day expiry |
| `login_attempts` | failed sign-ins per email: five in a row lock the email for 15 minutes |
| `progress` | each student's progress, the same structure the site keeps in the browser |
| `answer_stats` | per task type: how many first, unaided answers and how many of them correct; no user ids or IPs |
| `league_members`, `league_points` | who joined the weekly league, and each member's points per week |
| `telegram_links`, `telegram_codes` | students' linked Telegram chats for reminders, and one-time link codes (hashed, 15 minutes); see `docs/telegram.md` |
| `duels`, `duel_players` | duels: format, seed, a week's expiry; each player's name, SHA-256 of their token, server start time, answers and checked score |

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

To try it without Neon: `PGLITE_DIR=.pglite bun bank:build` writes to a local PGlite folder, and
`PGLITE_DIR=.pglite bun dev` runs the site with accounts on that folder (development only; never
used in production).

## Accounts

Email and password, no paid services: passwords are hashed with scrypt, the session cookie is
httpOnly, `SameSite=Lax` and `Secure` in production, and every request that changes something must
come from the site's own origin. Progress made before signing up is merged into the account; after
that, changes are saved a few seconds after they happen. Two devices are merged by replaying all
answers in time order, so nothing is lost. Signing out clears the progress from that browser
(it stays in the account).

| Route | What it does |
| --- | --- |
| `POST /api/auth/signup` | `{name, email, password}` → creates the account and signs in |
| `POST /api/auth/login` | `{email, password}` → signs in; 429 while the email is locked |
| `POST /api/auth/logout` | ends the session |
| `GET /api/auth/me` | the signed-in student, or `null` |
| `GET /api/progress` | the saved progress |
| `PUT /api/progress` | merges the browser's progress into the saved one, returns the result |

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

## Answer statistics

Every task page shows how often students solve the task, e.g. "Решают верно 38% учеников · 1 240
попыток", once a type has at least 30 attempts. Only the first try at a variant without hints
counts; retries, mistake reviews, questions skipped in a mock exam and self-checked proofs do not.
The browser batches answers and sends them a few seconds later or when the page is hidden
(`src/entities/stats/client.ts`). No sign-in is needed. Limits count answers, not requests, so one
person cannot skew a task: 300 answers per IP per 10 minutes, 40 per IP per task type per hour, and
at most 10 answers for one task type in a batch.

| Route | What it does |
| --- | --- |
| `POST /api/stats` | `[{taskTypeId, correct}]`, up to 50 → adds them to the counters; 429 over the IP limit (over the per-type limit those answers are dropped) |
| `GET /api/stats/:taskTypeId` | `{attempts, correct}`, or `{attempts}` alone below 30; CDN-cached for 10 minutes |

## Duels

Two students solve the same generated tasks (`src/features/duel`). No accounts: each player gets a
random token kept in the browser, and the database stores only its hash. The seed is told to a player
only when they start, the clock is the server's, and the server rebuilds the tasks from the seed and
checks every answer itself, so a result cannot be made up in the browser. Scores stay hidden until both
players have one (or the other can no longer get one). Creating and accepting duels is limited to 30 an
hour per IP; duels are deleted a week after they expire.

| Route | What it does |
| --- | --- |
| `POST /api/duels` | `{format, name}` → `{id, token, slot}` |
| `GET /api/duels/:id` | the duel; the player's token goes in the `X-Duel-Token` header |
| `POST /api/duels/:id` | `{action: "join", name}`, `{action: "start", token}` → seed, `{action: "finish", token, answers}` → score |

## Weekly league

Students with an account may join (`src/entities/league`); only members appear, under their account
name, the table is shown only to signed-in students, and leaving deletes their rows from every week. Points are recomputed from the saved progress on
every `PUT /api/progress`: 10 for a question's first correct answer of the week made with confidence and
no hints, 5 otherwise, at most 300 a day; only questions that exist count. Weeks run Monday to Sunday
in Bishkek time. Progress comes from the browser, so league points can be faked by editing one's own
progress; the caps keep that small. The league nudges daily practice; duels are the contest that cannot be faked.

| Route | What it does |
| --- | --- |
| `GET /api/league` | signed-in only: this week's table (top 50 and the student's own row), last week's top three, whether the student is a member |
| `POST /api/league` | `{join: true}` joins, `{join: false}` leaves |

## Changing the schema

Edit `src/shared/db/schema.ts`, run `bun db:generate` and commit the new file in `drizzle/`.
`bun bank:build` applies migrations before writing. To apply only the migrations, without rewriting
the task bank, run `bun db:migrate`.
