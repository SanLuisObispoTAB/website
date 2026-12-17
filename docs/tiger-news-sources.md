# Tiger News: other sources to combine with the newsletter

Researched 2026-12-16 (decision #302). Erik asked: Tiger News comes from the
Sunday SLOHS newsletter. What else could feed it? The school's own site,
team-run sites, the Tribune and KSBY, CIF?

Every feed and terms clause below was fetched on 2026-12-16. Sites change,
so each source carries a **check now** line. Treat the rest as dated.

> **Update, same day (#299–#301):** Erik said yes. Built as "Also in the
> news" on `/news` and team pages, with a Monday GitHub issue for a person
> to approve links (§5's idea, as an issue instead of a pull request), two
> photos a week, and **TNN back on the site** as a link (Erik reopened
> #17). See `docs/project-status.md` for what shipped and what is still open.

## 1. Short answer

**The newsletter stays the backbone.** No other source covers every team,
every week, in the school's own words. The rest can add a second layer:
**links to other people's coverage**, chosen by a person, next to the
recaps.

| Source | What it adds | Can it be pulled automatically? | Verdict |
|---|---|---|---|
| **ParentSquare** public page | The newsletter itself, without Gmail | Technically yes, but robots.txt and terms say ask first | **Ask the school** (§6, question 1) |
| **Expressions** (student paper) | Sports features on teams the press ignores | Yes, an RSS feed | **Add**, as links |
| **KSBY** Friday Night Highlights | Weekly football roundup with video, free | Yes, an RSS feed | **Add**, as links (fall only) |
| **CIF Central Section** | Section titles, academic team awards, records | No; PDFs, and scraping is barred | **Check by hand** once a season |
| **The Tribune** | The most SLO High coverage of any outlet | No; blocks bots, paywalled | **Add** headlines found through Google News, by hand |
| **Santa Maria Times** | Rival-school stories that mention SLO | Yes, an RSS search feed | Optional |
| Team Instagram accounts | Results graphics, photos (about 12 active) | No; captions need a login, API needs each owner | Link from team pages, not news |
| Team Google Sites | Rosters, records, history | No feed | Reference only |
| Hudl "Game Recap" videos | Auto-made video recaps, several a week | No; terms bar bots | A "watch" link, by hand |
| School website | Tryouts, Hall of Fame; no dated news | No; Cloudflare blocks it | Skip |
| MaxPreps, SI, Athletic.net | Scores and stats | No; terms bar it | **Link only** from team pages |
| Instagram `@slohsathletics` | Official athletics account | No; needs login or Meta API | A "follow us" link at most |

**Two rules for anything added:**

1. **A person approves every outside link.** This fall, broad searches for
   "SLO High" were dominated by coverage of a student's death. A booster
   page that surfaced that automatically would be a serious mistake. The
   newsletter import can merge on its own because the school wrote every
   word; press links can't.
2. **Store a headline, outlet, date and link, never article text.** Press
   stories are copyrighted. The KSBY and KEYT feeds carry the full article
   body, so the importer must discard it.

## 2. What Tiger News promises today

These were settled before this research, and any new source has to fit
them:

- **The school's words, quoted and credited** (#255). Recaps are verbatim
  from the newsletter's Athletics section.
- **Not a scoreboard** (#131, #193, #255). There is no score field, and a
  team the newsletter skips has no entry.
- **Deterministic copying** (architecture review §3.3). A script copies the
  text; a model doesn't retype it.
- **Athlete names: name and grade only** for anything we publish ourselves
  (#235). A press headline naming a student is the outlet's publication;
  linking to it is fine.

## 3. Source by source

### 3.1 The school and district

- **ParentSquare: the newsletter itself, without Gmail. Technically the best
  find, but not usable yet.**
  - `https://www.parentsquare.com/schools/1903/rss_widget` is an HTML page
    (not RSS) that anyone can open without signing in.
  - It shows the school's 10 newest public posts. On 2026-12-16 those
    included the 11.8 to 12.13 newsletters with the **whole Athletics
    section**.
  - The weekly import could read it instead of Gmail. That would remove the
    Gmail dependency blocking the cloud task, which as of 2026-12-15 had no
    Gmail access (#288; not re-checked today).
  - **Two things stop us using it now:**
    - ParentSquare's robots.txt disallows `/schools/` for every crawler.
    - Its terms say users may not "copy, reproduce, or otherwise share any
      text … on a public or password-protected ParentSquare page, without
      prior express written consent of the owner".
  - The owner of the newsletter is the school. **That clause applies to the
    newsletter quotes we already publish (#255), not just to this widget.
    The status doc records no OK from the school.** See §6, question 1.
  - **Check now:** open the widget URL in a browser; `curl -s
    https://www.parentsquare.com/robots.txt`;
    `https://www.parentsquare.com/terms`.
- **Expressions, the student newspaper: add it.**
  - `https://slohsexpressions.com`, a school-sponsored WordPress (SNO)
    site.
  - **Feed:** `https://slohsexpressions.com/category/health-and-sports/feed/`
    (10 newest). `/category/sports/feed/` is empty.
  - **Recency:** about 27 Health & Sports posts since August. Seven since
    Dec 2 are about SLOHS teams: girls wrestling, freshman basketball, boys
    soccer, girls basketball, water polo, cross country and dance.
  - They are features, not results, and the category has some off-topic
    pieces (a motorcycle-culture essay is filed under sports). So a person
    picks.
  - It is the only school source with sports stories beyond the newsletter.
    It is also the source most likely to cover the teams no newspaper
    covers.
  - **Check now:** `curl -s
    https://slohsexpressions.com/category/health-and-sports/feed/ | grep
    '<title>'`.
- **Tiger News Network (TNN), the student broadcast: not proposed.**
  - YouTube `@TNNSLOHS` is current. It posts daily shows and full games
    labelled "Hudl Focus Livestream" (girls basketball vs Righetti,
    Dec 16).
  - The board removed TNN from the site in April (#17), and Hudl is the
    sole video source (#59). Linking TNN would reopen #17, which is the
    board's call.
- **slohs.slcusd.org and slcusd.org (Finalsite): skip.**
  - Every page returns a Cloudflare challenge to scripts.
  - The old `rss.cfm?news=0` feed is valid but empty.
  - The athletics pages hold evergreen material (tryouts, livestream link,
    Hall of Fame), not dated news.
  - The district carries SLOHS sports only now and then, inside family
    letters.
- **Home Campus: not a news source.**
  - The AD pointed to its schedule widget (Nipomo uses one at
    nipomoathletics.com). It can show results.
  - But SLOHS coaches enter results **only into MaxPreps** (Adam Basch,
    2026-08-27), so the widget would have no SLOHS scores to show.
- **The weekly schedule sheet** has no result column, and past weeks' tabs
  are deleted.
- **Hazard:** `sites.google.com/view/slohs-athletics`, the old athletics
  Google Site, **now shows gambling spam.** Never link it. The repo doesn't.
  Worth telling the AD. (A research pass said Wikipedia still cites it; on
  re-checking, the live article and Wikipedia's link search show no link to
  it, so that part was wrong.)

### 3.2 Team-run sites

See §4.

### 3.3 Press

- **KSBY (free, Scripps): add the Friday Night Highlights feed.**
  - **Feed:** `https://www.ksby.com/sports/friday-night-highlights.rss`, 42
    items.
  - **9 of the 11 weekly roundups** from Sep 12 to Nov 21 name SLO High,
    usually in the score list, e.g. "FNH Week 4: Righetti, San Luis Obispo,
    and Arroyo Grande all win big on the road" (Sep 21). Each post has a
    video.
  - **Football only**, so the feed goes quiet after November.
  - KSBY also runs the odd non-football SLOHS story. Search turned up a
    signing day and a boys volleyball section title, both undated.
  - Its `https://www.ksby.com/san-luis-obispo.rss` feed mixes stories like
    those with general city news, so filter hard.
  - `sports.rss` is mostly national wire stories.
  - **Check now:** `curl -s
    https://www.ksby.com/sports/friday-night-highlights.rss | grep -c
    'San Luis Obispo'`.
- **The Tribune (sanluisobispo.com): the best coverage, the hardest to
  reach.**
  - Google News shows about 15 high-school items naming SLO High from
    August to December:
    weekly county football roundups, game photo galleries, playoff
    round-ups and the season-end all-county teams.
  - The site blocks scripts (curl and fetch tools fail), so **no feed could
    be verified**.
  - It is a paid subscription, though many stories reappear free on Yahoo
    and AOL.
  - The Tribune emails Erik receives are general news alerts and
    headlines; none of those seen was a sports edition.
  - **Workable route:** a Google News query, `site:sanluisobispo.com high
    school sports`. Keep only titles naming San Luis Obispo, SLO or Tigers
    plus a sports word, then have a person approve them.
  - Google News links are redirects, so store the publisher's URL.
  - **Check now:** open `https://www.sanluisobispo.com/sports/high-school/`
    in a browser.
- **Santa Maria Times (Lee): optional.**
  - **Feed:**
    `santamariatimes.com/search/?f=rss&t=article&c=sports/local/high-school&l=50&s=start_time&sd=desc`.
    Adding `&q=` makes it a keyword search.
  - It covers Mountain League rivals (Righetti, Pioneer Valley), so SLO
    turns up in their game stories, including non-football. Only 1 of its
    50 latest items mentioned SLO.
- **Skip:**
  - KEYT/KCOY (Santa Barbara-centric; SLO appears in score lists only).
  - Noozhawk, New Times SLO, Paso Robles Daily News and Mustang News
    (little or no SLOHS sports).
  - KMPH and KCBX (no working feed).
  - No SLO-County prep-sports newsletter or Substack exists.

### 3.4 CIF and results sites

- **CIF Central Section (cifcs.org): check by hand, once a season.**
  - The real news is in PDFs: each sport's section results, the **Academic
    Team Awards**, the scholar-athlete list, and "Bob Barnett's Milestones"
    (section records).
  - **Example that no other source carried:** the Fall 2026-27 Academic
    Team Awards rank **SLO flag football 2nd in the section (3.69 team
    GPA)**, behind Santa Ynez. The newsletter never mentioned it.
  - The cross country Division 3 double title is in the section PDF too,
    but the 11.29 newsletter had already reported it (#276).
  - Team-sport brackets are MaxPreps pages.
  - **Feeds:** `cifcs.org/landing/headlines-featured?feed=rss_2.0` is valid
    RSS but mostly permanent menu links. The per-sport news feeds return
    HTML.
  - **Terms** (`https://www.cifcs.org/terms-of-use`) bar any "robot, spider,
    or other automatic device". So a person checks, Claude helps read the
    PDF, and the post links the official PDF.
  - **When:** late Nov (fall), early Mar (winter), late May (spring).
- **CIF State (cifstate.org):** a valid feed at
  `/landing/headlines-featured?feed=rss_2.0`, but it rarely names SLOHS.
  Look at it only when a team reaches state.
- **MaxPreps: link only, and note a terms issue.**
  - The AD says almost every game's result is entered here; tennis comes
    from the coaches (2026-08-24). That makes it the fullest results record.
  - MaxPreps support confirmed on 2026-08-27 that pulling scores
    automatically breaks its terms. The only widget it offers is a
    tournament bracket.
  - robots.txt blocks AI crawlers.
  - **The terms also bar deep linking:** "directly linking to any portion
    of the Platform other than the main homepage". Three team pages
    deep-link MaxPreps: `football.json`, `baseball.json` and
    `girls-volleyball.json`. Enforcement against a booster club is
    unlikely and schools link there everywhere, but the board should know.
- **SI High School / SBLive:** scores, auto-generated recaps and photo
  galleries at `si.com/high-school/stats/california/schools/13017-san-luis-obispo`.
  It has no feed, and its terms need written permission to reproduce
  content. Link only.
- **Athletic.net, MileSplit, SwimCloud, TrackWrestling, Hudl:** each blocks
  bots, bars scraping in its terms, or both. Keep the existing links
  (Athletic.net on track and cross country, Hudl on `/watch`) and add
  nothing automated.

## 4. Team-run sites

**No team-run channel posts written recaps.** They split into reference
sites, social accounts and Hudl. Instagram showed post dates without a
login, but not captions.

**Google Sites:** reference material, no feeds.

- Football `sites.google.com/slcusd.org/tigerfootball`: stale, last edited
  Oct 2023.
- Girls volleyball `sites.google.com/view/slohs-girls-volleyball`: current
  rosters and records. It says ParentSquare is the team's main way to
  reach families.
- Boys water polo `sites.google.com/slcusd.org/slohsbwp`: edited
  Nov 18, 2026.
- Girls basketball `sites.google.com/slcusd.org/slohsgirlsbasketball`: still
  shows the 2025-26 schedule.
- Track & field and cross country: the site already linked from the team
  pages.
- `slohighcheer.com` (Squarespace): has an RSS feed, but it holds only a
  2019 fundraiser.

**Instagram accounts that say they are SLOHS teams and posted in 2026**
(last post in brackets):

| Account | Team | Last post |
|---|---|---|
| `@slohsfb` | Football | Dec 9 |
| `@slovolleyball` | Girls volleyball | Dec 3 |
| `@slohsboyswaterpolo` | Boys water polo | Dec 2 |
| `@slohsgirlswaterpolo` | Girls water polo | Dec 7 |
| `@slohsbasketball` | Boys basketball | Dec 10 |
| `@slohsbaseball` | Baseball | Dec 2 |
| `@slohs.softball` | Softball | May 29 |
| `@slohs.xc` | Girls cross country | Nov 27 |
| `@slohs_tf` | Track & field | May 25 |
| `@slohighstunt` | STUNT | Oct 5 |
| `@slohsboysswim` | Boys swim | Jun 5 |
| `@slohsmenstennis` | Boys tennis | Mar 24 |
| `@slohighcheer`, `@slohs_danceteam`, `@slohsdance` | Cheer, dance (already linked) | Dec 6, Dec 6, Dec 13 |

- `@slovolleyball` keeps "'26 game result" and "player of the game" story
  highlights, the closest any team comes to recaps.
- Others post scoreboard graphics, posters and photos.
- **Not official, so never link:**
  - `@sloboysxc` says it is a fan page.
  - `@slohighbaseball` says it is unofficial.
- **Stale (2017–2023):** `@slohsgirlsbasketball`, `@slohsgirlstennis`,
  `@slohs_wrestling`, `@slohsmenssoccer`, `@slohsxc`, `@slobaseball`,
  `@slotigerssoftball`.
- **Nothing found:** girls soccer, boys volleyball, beach volleyball, girls
  swim & dive, both golf teams, girls wrestling and flag football.
- **School-level accounts:**
  - `@slohsathletics` (official; reposts team content; Dec 12).
  - `@slohsdigitalmedia`, the Digital Media Pathway class, which posts
    frequent game clips (Dec 16).

Instagram's API only reads an account whose owner grants access, so
automating any of these would need each coach's cooperation. **Use them as
links from team pages, the way cheer and dance already do, not as a news
feed.** Confirm each account with the coach first, since several have
unofficial look-alikes.

**Hudl** (`fan.hudl.com/slotigers`, the school's page):

- It is the only channel with frequent recaps: auto-generated "Game Recap"
  videos, several a week in December (newest: girls basketball vs
  Righetti, posted Dec 16).
- Hudl is already the site's video source (#59), so a hand-added "watch the
  recap" link next to a newsletter recap fits.
- Its terms bar bots, so nothing should collect these automatically.

## 5. Recommended shape

Nothing here is built. This is the proposal for Erik to accept, trim or
drop.

1. **Keep the newsletter import exactly as it is.**
2. **Add an "Also in the news" layer**: a list of outside links,
   separate from the quoted recaps so the two kinds of text never blur.
   - **Data:** `src/app/data/press-links.json`. Each entry holds `date`,
     `outlet`, `headline`, `url` and `teams[]`, with no body text. It gets a
     Decap collection so the board can add a link it spots.
   - **Shown:** under each week on `/news` ("Also in the news this week"),
     and in a team page's Latest News when it is tagged for that team. Not
     on the home page or in the ticker.
   - **Gathered:** the weekly task also reads the feeds marked **Add** in
     §1. It keeps items that name San Luis Obispo, SLO or Tigers with a
     sports word, and drops:
     - other schools sharing the city name (SLO Classical Academy, Mission
       College Prep, Cal Poly, Cuesta);
     - anything with words like *died, death, arrest, police, lawsuit,
       investigation*;
     - duplicates by normalized headline;
     - slotab.org itself.
   - **Approved:** the candidates go in a **separate pull request that
     never auto-merges.** A person deletes what doesn't belong and merges.
     This is the opposite of the newsletter import, on purpose (§1, rule 1).
3. **Do a seasonal CIF check** (late Nov, early Mar, late May): the
   section results, Academic Team Awards and Milestones PDFs for each SLOHS
   sport. Findings are posted as SLOTAB's own words, linking the official
   PDF, like the fall wrap-up (#268). This fall's first item would be the
   flag football academic award.
4. **Don't scrape any score site**, and don't add a score field. Scores
   stay a link to MaxPreps or SI.

## 6. Questions for Erik

1. **Ask the school for a written OK to quote the newsletter?**
   - ParentSquare's terms ask for the owner's written consent, and nothing
     on file shows we have it.
   - The owner is the school: the principal posts the newsletter, and the
     AD works with the club, so the ask is easy.
   - One email to the principal or the AD covers the existing #255 feature.
   - The same email could ask whether they mind the import reading the
     public post instead of Erik's inbox, given ParentSquare's robots.txt.
2. **Build the "Also in the news" layer (§5.2)?** If yes, which sources to
   start with: Expressions and KSBY are the two with clean feeds.
3. **Who does the seasonal CIF check (§5.3)?** It could be a Claude task
   that drafts and a board member who approves.
4. **Keep the MaxPreps deep links** on three team pages, given the terms
   (§3.4)?
5. **Link the active team Instagram accounts from team pages (§4)?** This
   would happen once each coach confirms the account is theirs, and it
   could go in the winter coach outreach.

## 7. Sources

Fetched 2026-12-16 unless noted.

- ParentSquare widget `https://www.parentsquare.com/schools/1903/rss_widget`;
  terms `https://www.parentsquare.com/terms`; robots
  `https://www.parentsquare.com/robots.txt`
- Expressions feed `https://slohsexpressions.com/category/health-and-sports/feed/`
- TNN `https://www.youtube.com/feeds/videos.xml?channel_id=UCXaQ-dg8puLPODUU5szes8Q`
- KSBY `https://www.ksby.com/sports/friday-night-highlights.rss`,
  `https://www.ksby.com/san-luis-obispo.rss`
- Santa Maria Times high-school search feed (URL in §3.3)
- CIF Central Section `https://www.cifcs.org` (terms `/terms-of-use`, Fall
  2026-27 Academic Team Awards PDF, 2026 cross country section results PDF)
- CIF State `https://www.cifstate.org/landing/headlines-featured?feed=rss_2.0`
- MaxPreps terms `https://www.maxpreps.com/terms-of-use/`; MaxPreps support
  reply, 2026-08-27 (Erik's Gmail)
- The AD and Adam Basch on where results are entered, 2026-08-24 to 09-02
  (Erik's Gmail, "Game results tabulation/page?")
- Nipomo Athletics (Home Campus) `https://www.nipomoathletics.com/schedule/`
- Team Google Sites and Instagram accounts: URLs and handles in §4
