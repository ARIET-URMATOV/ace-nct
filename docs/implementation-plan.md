# Implementation plan

Free, students-only platform that builds real subject skill. Exams (ОРТ, ОГЭ, ЕГЭ, later SAT)
are filters over one shared skill bank, not separate products.

## Decisions

- **Questions are tagged by skill, never by exam.** An exam profile is a list of skills plus a format.
- **Local-first, synced when signed in.** Content lives in TypeScript files in the repo; progress
  lives in the browser (`localStorage`) and, for signed-in students, is merged into Neon
  (see `docs/database.md`). The progress engine is pure functions, so the store is the only seam.
- **Content is localized** as `{ ru, ky? }`. Kyrgyz falls back to Russian until a native speaker
  writes it.
- **Mastery must be earned honestly**: a correct answer marked as a guess or solved with hints
  counts less than a confident unaided one.

## Slices

1. [x] Content model (`src/entities/content`) and a seed math skill graph with explanations.
2. [x] Progress engine (`src/entities/progress/model`): mastery, spaced-repetition reviews
       (1 → 3 → 7 days), weak-prerequisite detection, question ordering. Unit tested.
3. [x] Browser store for progress (`src/entities/progress/store`).
4. [x] Practice session: step-by-step hints, "sure / guessing", explanation of every wrong option,
       theory card. Route `/practice/[skillId]`.
5. [x] Subjects list and skill map with mastery levels: `/subjects`, `/subjects/[subjectId]`.
6. [x] Mistakes notebook (due reviews): `/review`.
7. [x] Landing copy: general exam preparation instead of a single exam.
8. [x] Course roadmap (React Flow, `@xyflow/react`) on `/subjects/[subjectId]`: topics as a
       clickable dependency map with mastery bars, solved tasks by difficulty, practice calendar
       and streaks (`src/features/roadmap`).
9. [x] Entrance test per subject, `/diagnostic/[subjectId]` (no signup): two easiest questions per
       topic, base topics first, dependants of a gap are skipped; "Не знаю" instead of guessing;
       recommends a starting topic. Answers count toward mastery but never enter the mistakes notebook.
10. [x] Daily plan on the course page: due reviews + one session on the next topic (first one not
       mastered whose base is solid), ticked off automatically; optional exam date with days left and
       topics per week needed. Streak freezes: every 7 days in a row earn one (2 at most), a missed day
       spends one instead of breaking the streak; derived from practice days, so devices agree.
11. [x] Russian / Kyrgyz language switch: cookie-based switch in the header; the whole interface and
       the ОРТ / ОГЭ generators are bilingual. Kyrgyz drafts still need a native teacher's review
       (`docs/kyrgyz-review.csv`).
12. [x] Grades after "Основа": Shodan (1-Dan, olympiad / ОРТ), Nidan (2-Dan, ОГЭ / ЕГЭ part 2, verified
       by sympy), Sandan (3-Dan, 11 olympiad types, verified by exhaustive search). Drawings for graphs,
       geometry figures and boards.
       Rank names and numbering always stay in English.
       Pages `/subjects/[subjectId]/grades/[gradeId]` and `/tasks/[taskTypeId]`.
13. [x] ЦООМО bank: all 72 olympiad tasks from `tsoomo-olympiad.json` as Shodan tasks, with answer keys
       (`data/tsoomoBank.ts`) and Kyrgyz drafts (`data/tsoomoKy*.ts`, need a native teacher's review).
       Explanations in four parts: Суть / Главный фокус / На что обратить внимание / Решение.
14. [x] A variant generator for every bank task (`generators/tsoomo/`): same algorithm, new names and
       numbers, Russian and Kyrgyz; each checked on 300 seeds and against an independent solution.
15. [x] Formulas with KaTeX; free answers evaluated as expressions (`4√13`, `1 + 3π/2`, `33 1/3`).
16. [x] Second subject: Russian language (`data/russian.ts`). Course "Основа": 8 topics (stress, vowels and
       consonants in the root, prefixes, НЕ, Н/НН, commas, participial and adverbial phrases), 40 questions
       with an explanation of every wrong option. Tasks stay in Russian in both interface languages; the
       Kyrgyz topic names are drafts in `docs/kyrgyz-review.csv`. No ranks yet: no exam task types.
17. [x] Question reports and answer statistics: "report an error" on every task (mailto, hidden for now by
       `SUPPORT_EMAIL_SHOWN` until the mailbox exists); each task
       page shows the share of students who solve it (first unaided tries, counted per task type in
       Neon, shown from 30 attempts).
18. [x] Accounts + server storage: email and password, rate-limited sign-in, progress merged across
       devices. Task bank in Neon behind read-only API routes.
19. [x] Sharing: progress cards (`/card`, a picture from `/api/card`, numbers in the link);
       1-on-1 duels without accounts (`/duel`: same seeded tasks, server clock and server-checked answers);
       a weekly league for students with an account who opt in (`/league`, points from synced progress).
20. [~] Exam profiles and mock exams in the real format. Done: timed ОРТ math (`/exam/ort-math`) and
       ОГЭ part 2 (`/exam/oge-math`: tasks 20–25 drawn from all Nidan types, free answers checked by
       value, the proof self-checked after the end) and ЕГЭ part 2 (`/exam/ege-math`: tasks 13–19).
       Not done yet: English for SAT.
21. [x] Telegram bot reminders: an evening message to students who have not practised that day
       (Vercel Cron + Bot API, both free). Turned on from the course page with a one-time link.
       Needs a bot from @BotFather and four environment variables, see `docs/telegram.md`.
22. [ ] Postponed (not now): PWA / offline mode.
