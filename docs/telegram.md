# Telegram reminders

Every evening (19:00–19:59 Bishkek time; Vercel's free plan runs a daily cron some time within the
scheduled hour) students who turned reminders on and have not practised that day get a message from
the bot: their streak, how many mistakes wait for review, and a link to the course. A student who has
not practised for two weeks gets no more reminders until they come back. Everything is free: the
Telegram Bot API and one daily Vercel Cron job.

Until the variables below are set, the site does not offer reminders at all.

## Set up once

1. In Telegram, open [@BotFather](https://t.me/BotFather), send `/newbot`, choose a name (e.g. "AceNCT")
   and a username ending in `bot` (e.g. `acenct_bot`). BotFather replies with a token.
2. Make up a webhook secret, e.g. `openssl rand -hex 32`, and a cron secret the same way.
3. In Vercel → Project → Settings → Environment Variables add:

   ```
   TELEGRAM_BOT_TOKEN=123456:ABC…          # from BotFather
   TELEGRAM_BOT_USERNAME=acenct_bot        # without "@"
   TELEGRAM_WEBHOOK_SECRET=…               # step 2
   CRON_SECRET=…                           # step 2; Vercel sends it to the cron route
   ```

   and put the first three into `.env.local` too.
4. Apply the database migrations: `bun db:migrate`.
5. Redeploy, then point the bot at the site:

   ```
   bun scripts/telegram-setup.ts https://acenct.com
   ```

## How it works

- **Linking** (`POST /api/telegram/link`, signed-in students): the site makes a one-time code (valid
  15 minutes, only its SHA-256 stored) and opens `t.me/<bot>?start=<code>`. When the student presses
  "Start", Telegram sends `/start <code>` to `POST /api/telegram/webhook`, which links the chat to the
  account. The webhook refuses requests without the secret header Telegram adds.
- **Turning off**: `/stop` in the bot, or "Выключить" on the course page (`DELETE /api/telegram/link`).
  A student who blocks the bot is unlinked at the next reminder.
- **Sending** (`GET /api/cron/reminders`, scheduled in `vercel.json`, only with `CRON_SECRET`): each
  student is claimed for the day in the database before the message goes out, so a retried run never
  sends twice. Reminders are in the language the student used on the site when they linked.

Code: `src/entities/telegram` (messages, linking, sending), `src/features/telegram` (the card on the
course page).
