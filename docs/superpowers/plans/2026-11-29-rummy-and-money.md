# Rummy and Money Implementation Plan

> **For agentic workers:** Executed inline (superpowers:executing-plans). The owner said to go ahead and push live on 29 Nov 2026.

**Goal:** Rummy tables and an optional cash-pot record inside the app, without changing how a May I? table scores.
**Architecture:** One `GAMES` definition plus pure functions (`rm*` for Rummy, `pot*` for money) in `src/ClaudeApp.jsx`. Shared functions (`totalsOf`, `rankOf`, `winnersOf`, `roundsOf`) branch by game type once; screens ask them. Rummy has its own round, pad and table page; Results, menus and sheets are shared. Rummy and custom-goal tables are saved under `mayi:apart:v1`.
**Tech:** React 18 createElement, Vite 6, node:test, Playwright WebKit.
**Spec:** `docs/superpowers/specs/2026-11-29-rummy-and-money-design.md`

## Global Constraints
- Existing tests and the tap walk pass unedited (`tests/harness.js` gains exports only).
- A table with no `gameType` is May I?. Money in whole cents, off by default, behind `MONEY_ON`.
- Never odds, chips, house cut or payment links. Stats, Learn, Settings and guides stay Lagoon.
- Never commit `.impeccable/config.json`.

## Review Focus (each has a test in tests/rummy.test.js)
1. A pot that does not divide evenly: every cent is paid and net adds to zero.
2. A correction after settling: the difference is owed, nothing is lost.
3. Someone leaves and comes back: score, stake and chance to win return.
4. A round edited after card values changed: that round keeps its own values.
5. Saves from the two keys disagree, or one is damaged: the other still opens.

## Tasks
### 1. Tolerant, separate saves
- `splitStore(s) -> {main, apart}`, `joinStore(main, apart) -> store`, `isApart(group)`; once apart, always apart. Write `apart` first.
- `repairStore` keeps any round >= 0 for a game with a `gameType` or custom goals; unknown types are kept and shown read-only.
- Backup carries `apart`; older backups still load. Crash page saves both keys.
- Tests: classic store splits to itself byte for byte; round-trip; round 12 kept; damaged apart leaves main alone; backup without `apart`.
### 2. The seam
- `gameTypeOf(g)`, `roundsOf(game)`, `winnersOf(game)`, `directionOf(game)`; `totalsOf`, `rankOf`, `groupStats`, `stWinners`, `roundDone` go through them.
- Tests: every fixture gives the same answer as before.
### 3 and 5. Rummy
- `rmValue(rules, token)`, `rmPile(pile, rules)`, `rmRound(rules, players, row) -> {id: n}`, `rmTotal(game, id, upTo?)`, `rmResult(game) -> {over, winners, why}`.
- Screens: `RummyRound`, `RummyPad`, `RummyHand`, `RummyTable`, `RummyRules`, demo held in memory only.
- `FirstRun` gains the two game cards; May I? is chosen first, so today's flow is the same.
- Tests: owner's values; all four scoring modes; each floor; each tie and past rule; must go out; ends by rounds; bonus and adjustment order; late join; leavers.
### 4. Money
- `potOf(game)`, `potPlaces(game)`, `potResult(game) -> {pot, net, pays}`, `potOwed(game)` (settled differences), `upDown(store, groupId)`.
- Tests: winner takes all, top two and three, ties, spare cents, unpaid player, unpaid winner, leaver, refund, corrections, no result.
### 6. May I? rules
- `rules.contracts` ([{s, r, c}]) with presets; `buysBy` per round, 0 to 10; `penalty`; `numberFives`; `twoValue`; `outBonus`; `tie`; `lastDiscard`; reminders; `notes`.
- Non-classic games stay out of records, averages and round awards; wins and people still count.
### 7. Ship
- B1 crest, diamond icon, offline list, DESIGN.md and README, remove the trial page, commit, push, confirm version.json.
