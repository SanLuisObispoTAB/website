# photo-inbox/

Staging folder for new photos. **Drop raw photos here** — not into
`public/photos/` directly.

Everything in this folder except this README is gitignored, so raws never get
committed or deployed by accident. (That accidental pile-up is exactly what
decisions #74–#76 cleaned up.)

> **This folder does NOT reach a Claude session running in the cloud** (#230).
> A web or remote session works on a *fresh clone in its own container*, and
> because this folder is gitignored, a photo dropped into a local checkout
> never appears there — the agent sees an empty inbox and there is nothing in
> the repo to tell it a file was meant to exist. This has now cost two rounds
> on one photo. **Attach the file to the chat message instead**, which puts it
> in the session's upload directory; the inbox workflow below is for a Claude
> running on the same machine as the files.

## Hall of Fame inductee portraits — use the other script

The school's Hall of Fame page publishes each inductee as a **side-by-side
pair**: their playing-days photo beside a current one. Those do NOT go through
`photo-intake` — it would resize the pair as one wide photo and leave the
inconsistent left/right order alone.

Drop them here and run:

```
pip install pillow
python3 scripts/hof-portraits.py              # audit, writes nothing
python3 scripts/hof-portraits.py --process    # write into public/photos/
```

It converts to B&W, denoises, downsizes, and rebuilds every pair
**older-left / current-right**. A pair it cannot confidently order is reported
and left untouched — check those by eye, because printing somebody's photos in
the wrong order is a factual error about a person. Output is named
`hof-<slug>.jpg`, outside the `<b|g|c><sport>-` convention below.

## Workflow

1. Drop image files (`.jpg` / `.jpeg` / `.png`, or iPhone `.heic`, which is
   converted to `.jpg`) into this folder.
2. Audit them:
   ```
   npm run photo-intake
   ```
   For each drop it reports dimensions + size and flags:
   - **DUPLICATE** — identical content already lives in `public/photos/` (just delete it here).
   - **RENAME** — the filename doesn't match the `<b|g|c><sport>-<descriptor>` convention.
   - **NAME EXISTS** — a different photo already uses that published name.
   - **READY** — passes all checks.
3. Fix any flagged names. Let the helper suggest them interactively — it
   infers the sport + gender (boys/girls/co-ed) from the original filename and
   you accept or edit each:
   ```
   npm run photo-intake -- --rename
   ```
   (Or rename by hand to `<b|g|c><sport>-<descriptor>.jpg`; `b`/`g`/`c` =
   boys/girls/co-ed — see `CLAUDE.md`.) Then process the ready ones:
   ```
   npm run photo-intake -- --process
   ```
   This resizes each into `public/photos/` at 1200px wide / 82% JPEG /
   metadata stripped — the house convention.
4. `git status public/photos/`, eyeball the results, then commit. Wire a photo
   into the site via `src/app/data/team-photos.ts` (index/carousel) or a team
   JSON's `teamPhoto` / `heroPhoto` (`src/app/data/teams/<slug>.json`).
   Candids and staff shots go in `src/app/data/candids.json` instead, with
   who cleared them (see below).
5. `npm run photo-usage` to catch a re-export of a photo already in the
   library under a new name.

## Candids and staff shots (#297)

Informal photos get a marker word right after the sport, so the name says
what kind of photo it is:

| Kind | Name | Goes in |
|---|---|---|
| Game action | `gvball-ahopple.jpg` (no marker) | `heroPhoto`, `gallery` |
| Posed squad portrait | `bfball-varsity-team-2025.jpg` | `teamPhoto(s)` |
| Candid: informal, any athlete in frame | `gswim-candid-pool-float.jpg` | `candids.json` |
| Staff: coaches, AD, trainers, no athlete identifiable | `cXC-staff-state-2025.jpg` | `candids.json` (or `teamPhotos` if posed) |
| Department-wide staff (AD, athletic trainers) | `cathletics-staff-<moment>.jpg` | `candids.json`, no team |

Describe the moment, not the athlete: `-candid-bus-to-state`, never a
student's name. A filename is public, and git keeps it forever. Before a
candid goes on the site, read `docs/candid-photo-drive.md`: it needs a
recorded clearance.

## Flags

- `--rename` — interactively rename misnamed (non-duplicate) drops; suggests a
  convention name from the original filename, you accept (Enter), override
  (type one), or skip (`s`).
- `--process` — resize READY files into `public/photos/`.
- `--keep-originals` — also archive each full-res source to
  `public/photos/originals/<stem>-original.<ext>`. Off by default to keep the
  repo lean (decision #66); use it when a hi-res source is worth preserving in-repo.
- `--force` — allow overwriting an existing `public/photos/` file of the same
  name but different content (use when intentionally replacing a photo).

The inbox copies are left in place after processing (they're gitignored);
delete them once you're happy with the results.
