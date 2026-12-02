# Tasks

## 1. Data model

- [ ] 1.1 Add lifecycle columns to `CardMapping` and the `CardEvent` model with migration `0005_card_lifecycle` (backfill `created` events) and update `docs/db_schema.md`; verify the migration guard tests pass and an existing DB from change 9 upgrades with its cards kept

## 2. Lifecycle logic

- [ ] 2.1 Implement event logging and the visit judgement (card/also-fine/book move -> correct; otherwise staged evaluation vs. card move) as a processing hook; verify tests: third correct game -> learned, also-fine counts, other book move counts, unknown good move (loss 12) counts, loss 40 resets, dismissed cards ignored
- [ ] 2.2 Implement relapse (learned + wrong -> active, relapse_count + 1) and the lifecycle figures in the run summary; verify tests incl. event order `created, repeated, correct x3, learned`
- [ ] 2.3 Implement dismiss/restore (status, timestamps, events, note-exists flag, restore makes never-pushed cards pending again) and linking of repeated dismissed identities; verify tests for dismiss/restore and a repeated dismissed mistake

## 3. Anki

- [ ] 3.1 Restrict `push_pending` to active cards and implement the suspension reconcile (`findCards` + `suspend` / `unsuspend`, `anki_suspended`, events); verify mocked tests: learned -> suspend once, relapse -> unsuspend, Anki closed -> applied next run, dismissed and learned pending cards never sent
