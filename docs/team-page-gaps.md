# Team page gaps

**Generated — do not edit by hand.** Re-run `npm run team-audit -- --write` after adding photos or coach info.

`/teams/cross-country` is the reference page (decisions #108, #109): head coaches with roles and bios, assistants listed, a labelled squad portrait, and action shots only in the action slots. Everything below is content the board supplies — no code change is needed for any of it.

**Rosters are name + grade only** (AD approval 2026-09-29, decision #235). Strip jersey numbers, positions and student IDs at intake; the audit flags any that reach a team file.

**Candids and staff shots** (decision #297) are informal photos: athletes off the field, and coaches, the AD and trainers. They live in `src/app/data/candids.json`, and each needs a recorded clearance before it goes up (`docs/candid-photo-drive.md`). The two † columns track that collection drive and do not count toward *Fully complete*.

## Standard teams (21)

| Team | action hero | action gallery | squad portrait | head coach | coach bio | coach email | liaison | roster | captains | wishlist | candids † | staff shot † |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `baseball` | ❌ | ❌ | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `boys-basketball` | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| `boys-soccer` | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `boys-swim-dive` | ❌ | ✅ | ❌ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `boys-water-polo` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ |
| `boys-wrestling` | ✅ | ❌ | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `cheer` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| `competitive-cheer` | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ |
| `cross-country` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ✅ |
| `dance` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| `flag-football` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ❌ | ✅ | ❌ | ❌ |
| `girls-basketball` | ✅ | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| `girls-golf` | ✅ | ❌ | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `girls-soccer` | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `girls-swim-dive` | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `girls-tennis` | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `girls-volleyball` | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `girls-water-polo` | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `girls-wrestling` | ❌ | ❌ | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `stunt` | ✅ | ❌ | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `winter-cheer` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |

† Candid photo drive (#297): tracked, not required for *Fully complete*.

### What's missing, by count

- **candids** † — missing on 21 of 21 teams
- **staff shot** † — missing on 20 of 21 teams
- **roster** — missing on 17 of 21 teams
- **captains** — missing on 15 of 21 teams
- **wishlist** — missing on 15 of 21 teams
- **coach bio** — missing on 13 of 21 teams
- **action gallery** — missing on 7 of 21 teams
- **liaison** — missing on 7 of 21 teams
- **action hero** — missing on 4 of 21 teams
- **squad portrait** — missing on 1 of 21 teams
- **coach email** — missing on 1 of 21 teams
- **head coach** — missing on 0 of 21 teams ✅

Fully complete: `cheer`

### Per team

- `baseball` — needs **action hero**, **action gallery**, **coach bio**, **roster**, **captains**, **wishlist** · photo drive: no candids, no staff shot _(1 head coach, 0 assistants, 0 action shots, 1 portrait, 0 candids, 0 staff shots, 0 on roster)_
- `boys-basketball` — needs **coach bio**, **coach email** · photo drive: no candids, no staff shot _(2 head coaches, 0 assistants, 7 action shots, 1 portrait, 0 candids, 0 staff shots, 16 on roster)_
- `boys-soccer` — needs **coach bio**, **liaison**, **roster**, **captains**, **wishlist** · photo drive: no candids, no staff shot _(1 head coach, 0 assistants, 2 action shots, 1 portrait, 0 candids, 0 staff shots, 0 on roster)_
- `boys-swim-dive` — needs **action hero**, **squad portrait**, **coach bio**, **liaison**, **roster**, **captains**, **wishlist** · photo drive: no candids, no staff shot _(1 head coach, 0 assistants, 1 action shot, 0 portraits, 0 candids, 0 staff shots, 0 on roster)_
- `boys-water-polo` — needs **roster** · photo drive: no candids, no staff shot _(1 head coach, 0 assistants, 1 action shot, 1 portrait, 0 candids, 0 staff shots, 0 on roster)_
- `boys-wrestling` — needs **action gallery**, **coach bio**, **liaison**, **roster**, **captains**, **wishlist** · photo drive: no candids, no staff shot _(1 head coach, 0 assistants, 0 action shots, 1 portrait, 0 candids, 0 staff shots, 0 on roster)_
- `cheer` — complete ✅ · photo drive: no candids, no staff shot _(1 head coach, 7 assistants, 4 action shots, 3 portraits, 0 candids, 0 staff shots, 48 on roster)_
- `competitive-cheer` — needs **action hero**, **action gallery**, **roster**, **captains** · photo drive: no candids, no staff shot _(1 head coach, 0 assistants, 0 action shots, 1 portrait, 0 candids, 0 staff shots, 0 on roster)_
- `cross-country` — needs **roster**, **wishlist** · photo drive: no candids _(2 head coaches, 4 assistants, 18 action shots, 3 portraits, 0 candids, 1 staff shot, 0 on roster)_
- `dance` — needs **roster**, **wishlist** · photo drive: no candids, no staff shot _(1 head coach, 0 assistants, 2 action shots, 2 portraits, 0 candids, 0 staff shots, 0 on roster)_
- `flag-football` — needs **liaison**, **captains** · photo drive: no candids, no staff shot _(1 head coach, 5 assistants, 4 action shots, 1 portrait, 0 candids, 0 staff shots, 39 on roster)_
- `girls-basketball` — needs **action gallery** · photo drive: no candids, no staff shot _(1 head coach, 6 assistants, 0 action shots, 2 portraits, 0 candids, 0 staff shots, 28 on roster)_
- `girls-golf` — needs **action gallery**, **coach bio**, **roster**, **captains**, **wishlist** · photo drive: no candids, no staff shot _(1 head coach, 0 assistants, 0 action shots, 1 portrait, 0 candids, 0 staff shots, 0 on roster)_
- `girls-soccer` — needs **coach bio**, **roster**, **captains**, **wishlist** · photo drive: no candids, no staff shot _(1 head coach, 0 assistants, 3 action shots, 1 portrait, 0 candids, 0 staff shots, 0 on roster)_
- `girls-swim-dive` — needs **coach bio**, **roster**, **captains**, **wishlist** · photo drive: no candids, no staff shot _(1 head coach, 0 assistants, 1 action shot, 1 portrait, 0 candids, 0 staff shots, 0 on roster)_
- `girls-tennis` — needs **coach bio**, **liaison**, **roster**, **captains**, **wishlist** · photo drive: no candids, no staff shot _(1 head coach, 0 assistants, 3 action shots, 1 portrait, 0 candids, 0 staff shots, 0 on roster)_
- `girls-volleyball` — needs **coach bio**, **roster**, **captains**, **wishlist** · photo drive: no candids, no staff shot _(1 head coach, 0 assistants, 1 action shot, 2 portraits, 0 candids, 0 staff shots, 0 on roster)_
- `girls-water-polo` — needs **coach bio**, **roster**, **captains**, **wishlist** · photo drive: no candids, no staff shot _(1 head coach, 0 assistants, 4 action shots, 1 portrait, 0 candids, 0 staff shots, 0 on roster)_
- `girls-wrestling` — needs **action hero**, **action gallery**, **coach bio**, **liaison**, **roster**, **captains**, **wishlist** · photo drive: no candids, no staff shot _(1 head coach, 0 assistants, 0 action shots, 1 portrait, 0 candids, 0 staff shots, 0 on roster)_
- `stunt` — needs **action gallery**, **coach bio**, **liaison**, **roster**, **captains**, **wishlist** · photo drive: no candids, no staff shot _(1 head coach, 0 assistants, 0 action shots, 1 portrait, 0 candids, 0 staff shots, 0 on roster)_
- `winter-cheer` — needs **roster**, **captains**, **wishlist** · photo drive: no candids, no staff shot _(1 head coach, 0 assistants, 2 action shots, 1 portrait, 0 candids, 0 staff shots, 0 on roster)_

## Large programs (2) — held to a lower bar

Football is a three-level program and track & field spans ~18 events with a large staff, so neither fits the single-squad template. Listed for visibility only; not counted above.

| Team | action hero | action gallery | squad portrait | head coach | coach bio | coach email | liaison | roster | captains | wishlist | candids † | staff shot † |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `football` | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `track-field` | ✅ | ❌ | ❌ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |

## Department-wide staff shots

None yet. The AD and the athletic trainers serve every team, so their photos are named `cathletics-staff-<moment>.jpg` and go in `candids.json` with no team.

## Missing squad photos

Multi-squad programs show one captioned portrait per squad. These squads have no photo in `public/photos` yet — drop them through `photo-inbox/` and add a `teamPhotos` entry:

- `girls-volleyball` — missing **Varsity** _(has 2)_
- `track-field` — missing **Boys**, **Girls** _(has 0)_

## Rule violations

None. No posed portrait, candid or staff shot is sitting in an action slot, no page shows the same photo twice, and every roster is name + grade only.

