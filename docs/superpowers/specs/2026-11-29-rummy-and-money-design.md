# Rummy and money in the app

Status: APPROVED by the owner 29 Nov 2026, with combined crest B1 and permission to push live. "Owner" marks what the owner said; everything else is a proposal.

## Intent
- Owner: add Rummy and a money switch inside the app, in the app's own styling. Logo and icons match the game being played. Rules customisable enough to fit any group's way of playing either game.
- First group (owner): mates, $100 each, first to 3,000 takes the pot. 2, 3 and 5, red or black, are 100 times their number (owner, confirmed 30 Nov), joker 50, ace 20, face cards 10, all others 5. People expect a Rummy game, so it isn't labelled May I?. Money also works for May I?. The choice between the games must be clear on a new table (owner). A demo game loads for each (owner).
- Success: the mates score a night of Rummy on one phone without a calculator. May I? tables behave exactly as today.

## Goals and limits
- Two games, chosen per table and fixed once the table has a game. A table with no type is May I?.
- Rules are a preset plus changes. Few choices up front, the rest under "More rules".
- The app records money and never holds, moves or links to payment. Off by default. No sign-in.
- Not now: gin and knock, Indian pool/deals, elimination and rebuys, teams, Persian bonuses, contracts each player stays on until made, per-point stakes, running tab settlement, store builds.
- Failure even if it works: a wrong winner, a lost or changed May I? table, a casino look, setup slower than today.

## Approaches
1. **One app, two game types on one definition (chosen).** Owner asked for it inside the app. Needs a safe refactor of May I? first.
2. Two switches on a May I? table. Set aside: owner found the games too different for one label.
3. A separate app. Set aside: every fix twice.

## The games

### One definition per game
`GAMES.mayi` and `GAMES.rummy` in `src/ClaudeApp.jsx` (the test harness reads that one file). Each holds: name, direction, rounds, last round, winners, who went out, card values and keys, score range, default rules, rule summary, late-join score, features and words. Stored on the group as `gameType` and copied with its rules onto each game. Missing means May I?.

### Rummy round
Same score screen as May I?, players in turn order, dealer moves on. Round screen shows standings against the target instead of buys. Score a round: who went out (or nobody), then each player's laid-down and left-in-hand piles by card keys or typed totals. Typed totals, negatives and zero are allowed; four digits. `scores` holds the total; `piles` holds detail. `out[round]` says who went out; May I? falls back to score 0. Only complete rounds count towards a win.

### Rummy rules
Shown first: play to (3,000), money in, card values, number of cards dealt (reminder).
More rules, each with one line on what it does:
- **What scores:** laid down minus hand (default); laid down only; whoever goes out collects the other hands; hands count against you, lowest wins. The last sets the direction; "lowest with laid-down cards" cannot be picked.
- **Card values:** every rank, with a separate red and black value. Presets: Mates (owner's values), 500 Rummy, Face value. Separate value when held: later.
- **Below zero:** allowed (default); round stops at zero; total stops at zero.
- **Ends:** target (default); number of rounds; when we stop.
- **Two past the target:** highest (default); whoever went out; play on. Exact tie: play on (default); share. If "whoever went out" doesn't name someone past the target, highest wins.
- **Going-out bonus** (0). **Must go out to win** (off; target games only).
- **Round adjustment:** plus or minus any amount for a player, with a reason. Covers doubles and special hands.
- **Reminders, never computed:** wild cards, ace position, pile pickup, opening minimum, floating, final discard, laying off.
- **Late join:** the lowest total (default), zero or the average. **Leaving:** score frozen, cannot win.

### May I? rules added
Today's options stay, with today's values for existing tables.
- **Contracts:** presets May I? classic (today's seven) and Shanghai-style; add, remove, reorder, and edit sets, runs and cards dealt. 1 to 15 rounds. Warn when a goal needs more cards than dealt plus one.
- **Buys:** 0 to 10, no limit, and a different limit per round. Penalty cards 0 to 3. Priority. Whether a player who is down may buy.
- **Values:** number cards at face value or 5s; 2s separate when wild; joker and ace as now.
- **Final round:** no discard (default) or as normal. **Going-out bonus.** **Tie:** share (default) or most rounds won.
- **Reminders:** joker swaps, wild limits, longer melds, when you may lay off, floating, decks.
- Guides and tips only show for goals the app has copy for; others show the goal and reminders.

Both games: **Our other rules**, one free-text note. Rules are copied onto a game at its start. See the settled rules below for changes mid-game.

Copy to correct: "Only jokers are wild" with jokers off; "Joker points" when only 2s are wild; unsupported claims that 3 buys or aces low is *the* classic rule.

## Money (either game)
- Switch on the table, off by default; copied to each game with the buy-in and currency label. Stored in whole cents.
- Each player ticked paid; the pot shows what is collected, with owed shown apart. A game can start with someone unpaid, marked as owing. A rematch asks again.
- Pays: winner takes all (default); top two or three, percentages totalling 100.
- Shared win splits evenly; spare cents go one each in seating order. Tied paid places share those places' prizes.
- Result: who is up and down, and who pays whom. Each payment can be marked settled and undone.
- Called off: collected stakes go back. Finishing early: settled rule 5.
- Joining late pays in full, until the first round is complete. Leaving: the stake stays unless the table agrees a refund.
- Correcting a finished game whose payments are settled keeps them and shows the difference owed.
- Who's up and down is worked out from finished games, never stored.
- Money never appears on the share picture, home cards, tablet score display or spoken scores unless "Show money" is on for that table.
- When first switched on: "This app only keeps a record. It never holds or moves money. Rules on playing for money vary by place, so check yours."
- Never: odds, chips, house cut, payment links. DESIGN.md's ban on betting styling stays; its wording gains a plain-record exception.
- Kept behind one build flag, so a store build can leave it out. Google and Apple's treatment of a tracker is unclear.

## Settled rules (calls made after the builder check)
1. **The pot is cash already in** (owner: "put 100 dollars down each"). It pays out only what was collected, and the result shows the payout. Someone unpaid owes the winner(s) their stake directly. An unpaid winner takes the collected pot and simply doesn't owe. That is the whole of who pays whom. A correction after settling shows the difference between old and new payouts.
2. **Lowest wins:** the game ends after the round in which anyone passes the target, then the lowest total wins; exact ties follow the tie rule. "Two past the target" and "must go out to win" are hidden. Late join there defaults to the highest total.
3. **Scoring.** Minus hand: laid minus hand for everyone. Laid only: laid for everyone. Collects: the player out scores every other hand and everyone else scores 0; laid cards don't count; nobody out scores 0 for all. Hands against: each scores their own hand. **Must go out to win:** after any complete round, a player at or above the target who went out that round wins; otherwise play on.
4. **Order:** piles, then going-out bonus, then adjustment, then the round floor. `scores` stores that result. The total floor is worked out round by round when totals are read, never written into rows.
5. **Finishing early:** May I? keeps today's behaviour, money or not. Rummy "when we stop" crowns the leader, by the game's direction. A target game stopped early asks: leader wins, or no result. No result counts in no stats and refunds the stakes.
6. **Leavers** take no prize place. Coming back restores their score, stake and chance to win.
7. **Mid-game:** Money switch, buy-in and payout lock once round 1 is saved. Ending, direction and what scores lock too. Card values, bonus and reminders can change and apply from the next round only. No rescoring.
8. **Changed May I? contracts:** lowest-total records, averages and round-specific awards only count games with the classic seven contracts, deal and values. Wins and people count from all.
9. **Crest gate:** stage 3 ships with the Rummy crest, the combined crest and the diamond icon (direction B).
10. **Old saved copies:** Rummy tables and games live under their own storage key and their own section of the backup file. Older copies never read or rewrite either, so they can't damage a Rummy game. Stage 1's tolerant reads still ship first as a second guard. Custom May I? contracts past seven rounds live there too.

## Look and identity
- Same kit, components and four looks. Rummy adds no second design system. Stats, Learn and Settings stay Lagoon.
- New table: two large cards, crest, name, "Highest score wins" / "Lowest score wins", New table, Demo.
- Each game has a crest. A table, its games, results and share picture use its own. Play, splash and the desktop rail show one combined May I? and Rummy crest (owner, 29 Nov: "you can play either"); the share picture says the right name.
- The installed icon cannot change per game, so it must suit both. Owner picked direction B: the diamond icon (`2026-11-29-identity-options.png`). Combined crest: B1, half and half (owner picked) (`2026-11-29-combined-crest.png`; sources in `crest-source/`). The app is still called May I? unless the owner renames it.
- The tab icons (Play, Learn, Stats, Settings) already suit both and stay.

## Stats, Learn, demo
- Learn has a May I? / Rummy switch; Rummy's page is built from that table's rules or the defaults.
- Wins and people pool across games; averages, records and awards never mix types.
- Rummy awards v1: none of the 24 scored for May I?; the trophy room says so plainly. A Rummy set is separate work.
- Scanner and hand coach: May I? only at first.
- Demo: six rounds played, held in memory only, clearly marked, never in the store, backup, stats or money.

## Safety and order
Each stage ships alone and passes all existing tests unedited, the tap walk, and old-save fixtures.
1. **Tolerant saves.** `repairStore` resets any round past 7 to 1 and older code crashes there. Fix and release first, so phones with a saved older copy can't damage a Rummy game. Unknown game types are kept and shown read-only.
2. **The seam.** Move May I? onto its definition with no visible change.
3. **Rummy** with the Mates rules, picker, demo and crest.
4. **Money** for both.
5. **Rummy rules** in full.
6. **May I? rules** in full.
Backup and restore keep every new field. Merge keeps `out`, `piles` and money from both sides. Remove the trial page after stage 4.

## Builder's to decide
Function names, file order, CSS, exact wording within PRODUCT.md's plain style, test layout.
