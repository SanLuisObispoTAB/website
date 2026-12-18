# Candid photo drive: informal shots of athletes and staff

Drafted 2026-12-16 (decisions #297, #298). Erik: *"We really need to build a
repository of photos to use — not just action ones, but informal shots of
athletes and staff."*

The site has plenty of game action and posed team portraits. What it lacks is
everything in between: the bus ride to State, the pasta feed, the coach's
pre-game talk, the trainer taping ankles. This doc is how SLOTAB asks for
those photos, what it does before one goes up, and where they live once they
do.

> **Open question, waiting on Erik:** where do submissions land? Nothing
> below builds an upload path until that's answered. See
> [§4 Where photos go](#4-where-photos-go-open-question).

---

## 1. What we're asking for

| Kind | Examples | Filename | On the site |
|---|---|---|---|
| **Candid** (athletes in it) | Warm-ups, stretching, the pre-game huddle, bus rides, team dinners and pasta feeds, senior night, bench reactions, the walk off after a win, practice, team bonding, community service | `gswim-candid-pool-float.jpg` | "Off the Field" on the team page |
| **Staff** (no athlete identifiable) | A coach at practice or at the State meet, the AD at an event, athletic trainers at work, team managers | `cXC-staff-state-2025.jpg`; the AD or trainers: `cathletics-staff-<moment>.jpg` | "Off the Field"; department-wide staff are available to other pages |
| Game action | Mostly covered; ask where `npm run photo-usage` says a side is short (winter 2026-27: girls' wrestling has none, girls' basketball one) | `gvball-ahopple.jpg` | Hero, "In Action" and Tiger News |
| Posed team photo | The official squad portrait | `bfball-varsity-team-2025.jpg` | "Meet the Team" |

The line between candid and staff is **whether any athlete can be
recognised**. A coach with the team around them is a candid, because the
students in it are what the consent check is about.

**Ask girls' and boys' teams evenly** (decision #303). Erik: *"do your
best to keep the number of girls vs boys photos balanced, at least over the
course of a season."* Tiger News already evens out the photos it shows, but
it can only pick from what team pages have. Before sending the request out
for a season, run `npm run photo-usage`: its *GIRLS AND BOYS* section counts
each season's action shots on each side and names the teams most in need.
Send the request to every team in season, and follow up with the short
side's teams first.

---

## 2. The request

Two versions: a short cover note for a coach or parent liaison, and the
message they forward to team families. Fill in `[WHERE TO SEND]` once Erik
picks the destination.

### Cover note (to a coach or liaison)

```text
Subject: Photos for the [TEAM] page on slotab.org

Hi [NAME],

We're building up the photo library on slotab.org, and the thing we're shortest
on is informal photos: the team off the field, and the coaching staff. Game
action and the team portrait we mostly have.

Could you forward the note below to your team's parents? Before anything goes
on the site, I'll send you the photos that came in so you can say which are OK
to post. You know which families have asked that their student not be
photographed, and we don't.

Thanks,
-Erik
```

### Forwardable note (to team families)

```text
Subject: Share your team photos with the Tiger Athletic Boosters

The Tiger Athletic Boosters (SLOTAB) run slotab.org, where every SLO High team
has its own page. We'd love your informal photos of the team this season: the
moments that aren't game action.

What we're looking for
- The team off the field: warm-ups, huddles, bus rides, team dinners, senior
  night, celebrations after the final whistle
- Practice and team-bonding moments
- Coaches and trainers at work

Please skip
- Anything in a locker room or changing area
- Injuries or anyone being treated
- Whiteboards, play diagrams or signal cards
- Anything a student would be embarrassed to see posted

How to send
- Send them to [WHERE TO SEND], with the team, the event and the date.
- Send the original photo, not a screenshot. Text messages shrink photos, so
  please use email or the shared folder. iPhone photos are fine as they are.
- Landscape or portrait both work. No filters, stickers or text on the photo.

Nothing goes up until the head coach has looked at it, and any photo comes
down on request, no questions asked. We don't put students' names on these
photos.

Thank you!
SLOTAB, the SLO High Tiger Athletic Boosters
```

---

## 3. Photos of minors: consent and policy

**Status: working rules, drafted 2026-12-16 for the board and the AD to
confirm.** They are what the site enforces until then. Nothing here is legal
advice.

### What is already decided

- **Names and grade only (#235).** AD Phil Angel cleared publishing
  athletes' names and grade levels (29 Sep 2026), and the board chose to
  publish exactly that. A candid's caption follows the same limit, and the
  default is tighter still: describe the moment, not the student.
- **Public vs No-Scout (#60)** is about who can watch *game film*, not about
  photos, and it is still a draft awaiting AD/coach validation. It applies
  to candids in one way. For the No-Scout teams (football, volleyball,
  basketball, soccer, water polo, baseball, softball, flag football, and
  wrestling by default), a candid must not show plays, whiteboards,
  signal cards or wristband call sheets.

### What is not decided, and needs the AD

1. **Whether a booster club's site may publish informal photos of students
   at all.** SLOTAB is a separate nonprofit, not the school. Rosters needed
   the AD's OK (#235); candids are a bigger step, since they put a face with
   the name.
2. **The school's photo opt-out list.** Schools usually keep a list of
   students whose families have said no to published photos. Ask the AD
   whether SLO High has one and whether it covers slotab.org. SLOTAB can't see
   it, which is why the coach clears each photo (rule 1 below).

### Working rules

1. **The head coach clears every candid before it is published.** The coach
   knows the opt-outs and the team, and will spot the photo that would
   embarrass someone. Record who cleared it and when in `candids.json`
   (`"cleared": "Coach Heptig, 2026-12-20"`). `npm run check-data` fails
   on any entry without one, and CI runs it on every push.
2. **Staff shots:** the staff member says yes, or the AD for department
   staff. Record it the same way.
3. **Clear it before it reaches `public/photos/`.** Every file in that
   folder is served at `slotab.org/photos/<name>` whether a page uses it or
   not. Importing a photo publishes it.
4. **No student names in filenames.** `-candid-bus-to-state`, never
   `-candid-jsmith`. A filename is public, and git history keeps it after
   the file is deleted.
5. **Captions describe the moment.** A student is named only as a roster
   would (name and grade, #235), and only when the clearance covers it.
   Never a jersey number, home town or schedule detail.
6. **Not published:** locker rooms or changing areas, injuries or medical
   treatment (a trainer photo shows the trainer, not the injured student),
   discipline, and anything from rule 5's list or the No-Scout list above.
7. **Takedown is same-day, no questions asked.** Delete the entry from
   `candids.json` (or at `/admin` → Candid Photos) *and* the file from
   `public/photos/`, then deploy. Be honest with whoever asks: the photo
   leaves the site and its URL, but it stays in git history, because the
   repo is public. That's why rule 1 comes first.

---

## 4. Where photos go (open question)

**Erik to decide.** The options:

- **A shared Google Drive folder per season** (like the sponsorship lead's
  logo folder, #236). Easiest for parents: one link, original files, no
  email size limits. Needs someone to own sharing.
- **A role-based email address** (a SLOTAB Gmail, never a personal one).
  Familiar, but phones shrink attachments unless "Actual Size" is chosen, and
  large batches bounce.
- **Both:** the folder for batches, the email for a stray photo or two.

`photo-inbox/` is **not** a submission path. It is a gitignored folder on
the webmaster's own machine and doesn't reach a cloud session (#230). It is
the processing step, after a photo is cleared.

No upload form on slotab.org is planned. A public upload path for photos of
minors would need moderation, storage and abuse handling, and Drive or email
already gives that.

---

## 5. Processing a batch (webmaster)

1. Submissions arrive at the destination above, outside the repo.
2. Send the batch to the head coach: "OK to post these?" Keep their reply.
3. Drop the cleared photos into `photo-inbox/` (HEIC is fine), then:
   ```
   npm run photo-intake -- --rename     # name each with -candid- or -staff-
   npm run photo-intake -- --process    # 1200px, 82% JPEG, metadata stripped
   npm run photo-usage                  # catches a re-export already in the library
   ```
   Stripping metadata matters here: a phone photo's EXIF can carry the GPS
   position it was taken at.
4. Add each to `src/app/data/candids.json`, or at `/admin` → Candid Photos:
   `photo`, `teams` (none for the AD or trainers), optional `caption`, and
   `cleared`.
   Place girls' and boys' candids at about the same rate over a season
   (#303); the *Candids placed* line in `npm run photo-usage` keeps count.
   If one side runs ahead, chase the other side's teams for photos before
   the season ends. Don't hold back cleared photos: a team page shows only
   its own team's candids, so holding one back evens nothing out.
5. `npm run check-data`, then `npm run team-audit -- --write` to update
   `docs/team-page-gaps.md`.

## 6. Already in the library, not yet placed

Renamed to the convention in #297, and waiting for a coach's OK under rule 1.
Each is publicly reachable by URL today, as it has been since it was imported.

| File | Team | Notes |
|---|---|---|
| `gswim-candid-pool-float.jpg` | girls-swim-dive | The team floating together in the pool. Was `gswim-old-1200x727.jpg`; an older season, so likely graduates. |
| `ggolf-candid-course-reaction.png` | girls-golf | A player's reaction on the course. Was `ggolf-admin-ajax.png`, from the old site. 600px wide. |
| `gbvball-candid-sunglasses.png` | beach-volleyball | The team in sunglasses on the sand. Was `gbvball-ruby-1200x675.png`. |

`cXC-staff-state-2025.jpg` (was `cXC-state-coaches-2025.jpg`) is the one staff
shot: cross country's coaches at the State meet. It is posed, so it stays in
that page's `teamPhotos`, where it already was.

## 7. For other features

`src/app/data/candids.ts` is the way in. Everything it returns has been
cleared:

- `candidsFor(slug)`: a team's candids, then its staff shots
- `candidsFor(slug, "candid" | "staff")`: one kind only
- `departmentStaffPhotos()`: the AD and trainers (staff tagged with no team)
- `photoKind(path)`: what any `/photos/` file is, read from its name

The Tiger News photo picker can draw on these alongside
`src/app/data/team-photos.ts`.
