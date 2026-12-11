# Handrail Wizard — handoff

Last updated: 2026-12-10

## What it is
A step-by-step phone app the Ridgeway Aluminum crew uses to measure stair handrails. It exports JSON for the **handrail builder generator**. It replaces the busier Handrail Field Sheet. No accounts and no server of its own.

- Live: https://mlieuwen-code.github.io/handrail-wizard/ (GitHub Pages, repo `mlieuwen-code/handrail-wizard`, branch `main`)
- Owner: Matt (Railing Operations Manager). Matt is a fabricator, not a developer, so explain things in shop terms, not code terms.

## Files
| File | What |
|---|---|
| `index.html` | The whole app: HTML, CSS and JS in one file |
| `sw.js` | Service worker; offline copy (cache name is stamped by release.py) |
| `version.json` | The updater compares against this, then shows "Update ready · Refresh" |
| `manifest.webmanifest`, `icon-192/512.png` | Home-screen install: name "Handrail Wizard", RA icon with HANDRAIL/WIZARD |
| `ra-dark.png`, `ra-light.png` | Ridgeway logo for the header and splash |
| `release.py` | **Run before every push.** Stamps the version into index.html, sw.js and version.json |
| `tests/` | jsdom tests and fuzz tester (see Testing). Not used by the app |

## Ship a change
```
python3 release.py
git add -A && git commit -m "..." && git push
```
Pages goes live in about a minute. Installed phones then show the update bar.

## Data and storage (all on the phone)
localStorage keys:
- `handrailWizard.v1` holds the rails
- `.outbox`
- `.sent` (hashes of what was sent)
- `.replaceOk`
- `.alias`
- `.theme`
- `.openJobs`

Keys shared with Rail Measure (same github.io origin):
- `ridgeway-crew-pin`
- `ridgeway-board-jobs` (Crew Board job list cache)

Photos are kept in IndexedDB `handrailWizardPhotos` (store `photos`, index `rail`). They are shrunk to 1600px JPEG at quality 0.75.

**Rail model:** `{id, job, name, hand (LHU/RHU), kind (inside | inout | outside), both, standoff, w, free, rows, mp, out}`
- Guided mode uses `w`: start, pipes (flights), end legs.
- "Outside/Freehand" (kind `outside`) uses `free = {start, rows:[{to,len,rise,angle,stud,mount…}]}`.
- `derive()` builds `rows` from either one.

## Export: do not change the shape
`toV3` / `rowOut` / `postOut` give `{format:"handrail-capture", version:3, rails:[…]}`. This **must stay identical** to the Handrail Field Sheet's export, because the builder reads both. The fuzz tester compares the output against `tests/orig.js`, which is the Field Sheet's export code.

## Codes (crew shorthand; the UI shows plain words)
| Code | Meaning |
|---|---|
| WR | wall return |
| BP | base plate |
| CP | coped post |
| O | open |
| g | ground under the nose of the bottom stair |
| bn | bottom nose |
| tn | top nose |
| rt / lt | right / left turn (wall) |

Common measurements:
- rt→g: wall to the bottom tread under the nose
- g→bn: height of the bottom tread
- tn→rt: top nose to the wall
- rt→rt or lt→lt: often the wall thickness on a switchback
- Rise: straight up, from bottom nose to top nose
- Standoff ("distance between wall and handrail"): standard is 2 1/8"

**Freehand rules (`allowedNext`).** Only legal buttons are shown, and changing a code that would break the rail gives a warning:
- after an end code: g, rt, lt
- after g: bn
- after bn: tn
- after tn or a turn: rt, lt, g, WR, BP, CP, O

Flights flatter than 25° are normal (ramps), so there is no warning for them.

## Sending to the office
"Send to office" posts to Rail Measure's Apps Script (`API_URL` in index.html), using the crew PIN. Files land in Google Drive under **Ridgeway › Departments › Railings › JSON Files** (folder id `1hWd2UtmUsh12kk8UNr8_qTNnGmw2aXpo`).

Ways to send:
- **Send** on a stair sends `Job (Stair).json`
- **Send all** on a job sends one combined `Job.json`
- Photos are named `Job (Stair) photo N.jpg`

File name rules:
- Each part of a name is capped at 70 characters, because the script refuses long names.
- If a name already exists in the folder, the app asks before replacing it.

Offline behaviour:
- With no signal, a send goes into the **Outbox** and goes out by itself later.
- One refused file doesn't block the rest.
- Sent jobs move to the **Sent** tab. If a sent rail is edited, its job returns to Jobs.
- Status labels (`jobStatus`, `stairStatus`) on every job and stair: Not sent yet / ◐ X of Y stairs sent / ⏳ Waiting for signal / ✓ Sent + time / ✎ Changed since sent. When a whole-job file is sent, `markSent` also records each stair as `~Job (Stair).json`, so an edit shows on just that stair.
- After a send, `sendSheet` shows the **same full-screen card as Rail Measure** (`sendCard` in rail-measure-source live/app.js; same colours, icons, CSS and wording): green "Sent to the office" + where + time, amber "Not sent yet · Saved on this phone only" with "See the outbox", red "Not saved". It stays until OK. The wizard step line has a pill with the same words as Rail Measure's header pill: "Saved on this phone · not sent" (amber tint), "✓ Sent to the office · time" (green), "Not sent yet · waiting for signal" (amber). **Keep the two apps in step: change one, change the other.**

The server side (`savejson`, `jsonlist`, `savephoto`) is in **Code.gs inside the private repo `rail-measure-source` (build.py)**, currently deployed as v22. Keep the PIN out of this public repo. The tests use a dummy PIN, `0000`.

The Crew Board job picker reads `BOARD_API` and offers "Select from Crew Board" plus type-ahead suggestions. The full list is not shown by default.

## UI map
- **Home:**
  - greeting and date
  - New Handrail card with faint stars
  - Jobs / Outbox / Sent number tiles
  - collapsible job cards with a progress bar, Send all, and stairs with Send
  - swipe left to delete, with Undo
  - Clear all
  - Settings: themes (Auto, Ridgeway, Ridgeway Night, Sunlight, Hi-Vis, Wizard and more), What the codes mean, crew PIN, check for updates
- **Wizard:**
  - Home, Back, progress, Review
  - numbered steps, with a sketch that can be tapped for a bigger view
  - questions in plain language
  - number keypad: whole inches plus a fraction grid with "None" first, sized to fit a phone without scrolling (short phones hide the sketch and help line)
  - Codes button at the bottom
  - "No obstruction" is a button
  - Base plate step: right after "How is the post mounted?" (top mount only, BP/CP end posts), a 3×3 top-down picker (`postSteps`, `plateCell`). Sets `plateAlong` (uphill/downhill, blank = centred) and `plateCross` (toward/away from the stair, blank = centred), the same fields as the Field Sheet. The stair side flips with LH/RH up. Mid posts are not asked in the wizard
  - LH + RH matching ("both")
  - photos
  - number warnings (`warnings`, `sanityRow`, `standoffWarn`)
- **Splash** on first open (`#hw-splash`). The logo viewBox `-20 -20 1320 610` keeps the RA from being clipped on phones.
- Crash screens offer Copy error, Copy backup and Start page.

## Testing
From `tests/` (needs `npm i jsdom fake-indexeddb`):

| Test | Checks |
|---|---|
| `node t5.js` | full wizard walk and the export JSON |
| `node t7.js` | freehand rules and conversion |
| `node t9.js` | send / send all / tabs / replace prompts |
| `node tp.js` | photos and offline outbox |
| `node fuzz.js` | random taps through the real app with invariant checks; compares export to `orig.js`. Expect `fails:0` |
| `snapkp.js`, `snaphome.js` | dump a static page to /tmp for headless Chrome screenshots, e.g. `google-chrome --headless=new --window-size=390,844 --screenshot=…` |

jsdom has no `matchMedia` or `URL.revokeObjectURL`, so the tests stub them.

## Ideas offered but not started
- Duplicate a stair, with "how many copies?"
- Drive draft backup that syncs when signal returns
- Turning off the mixed-slope warning when a rail is part ramp, part stair
- "Who measured it" in the JSON (the builder would need to read it)

## Related apps (same look, same origin)
- **Rail Measure / cut sheets:** public `mlieuwen-code/cut-sheets` is built from the private `rail-measure-source` (`python3 build.py`; see its HANDOFF.md). Only copy built files into cut-sheets.
- **Crew Board:** source of the job list.
- **Handrail Field Sheet:** the older inputter. Its export is the reference shape.
