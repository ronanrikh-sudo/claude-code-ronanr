# WAR FC × CAGECRAFT — Event Fight Shorts (final design)

Pitch to WAR Fighting Championships for official event fight shorts, built in the
`cagecraft-wholesale-process` format (see `.claude/skills/cagecraft-wholesale-process`).

## Brief
- Two cuts: **Fight Short** (loose, side splits) and **Compression Short** (tight, vale-tudo cut)
- Brand colours red / black / white. WAR Red **#ED1C24**, taken from the client's SVG
- Logos: WAR FC (client vector SVG from their Drive), AX Carpentry (presenting sponsor, client PDF converted to SVG, run in white), CAGECRAFT
- Inspiration: professional promotion uniforms (Eternal MMA, Venum UFC); logos integrated, on-brand pattern
- Commercial: in-kind sponsorship (CAGECRAFT on posters, venue access, social features)
- Sponsor added in round 12: **Your Automotive Centre** (raster PNG supplied; traced to vector)

## Production order (December 2026): tech pack + print files
68 pairs for two events: 14 bouts = 28 fighters per event, so 56, plus a buffer of one S, M and L in each of the 4 styles (12).
Every style gets the same split, **S 3 · M 8 · L 4 · XL 2 = 17** (two events S2 M7 L3 XL2 from the event 1 card weights + buffer); in total **S 12 · M 32 · L 16 · XL 8 = 68**.
- **Supplier templates, no custom sizing:** fight short = NON VELCRO SHORTER CUT (6" inseam, square corners, from Rev F; Rev E used the 7.5" NON VELCRO CURVED CUT, Revs A–D the 4.5" CURVED SHORTER CUT); compression = FRONT BACK 2 SEAM SHORTER CUT (7.4" inseam, chosen over the 8.6" 2-seam cut). Template image: `assets/src/supplier/`.
- **On the supplier cuts** (`BUILD.supplier` in `shorts.mjs`): legs scaled below the crotch to the template inseam (`LEGS`; the fight short to 80 % from Rev F), the sash raised, side logos shortened and centred higher where the leg is shorter; the compression short loses the vale-tudo centre/side flatlocks for the template's curved front/back panel seams, and its CAGECRAFT emblem is printed on the band (no waist panel). The pitch renders are unchanged (`BUILD.supplier = false` by default).
- **Rev B (client sketch):** Your Automotive Centre moved off the back hip to the **lower wearer's-right leg, front and back**, under the claw streaks (`MARKS_SUP` in `shorts.mjs`; streaks raised by `STREAK_UP`); fight short 11.1 cm wide, 2.8 cm above the hem; compression 8.5 cm, 3.4 cm above the hem. The side YAC is unchanged.
- **Rev C (WAR owner):** the **front** lower leg carries the **AX Carpentry wordmark** instead (presenting partner, spending the most): fight short 15.1 cm wide, compression 11.7 cm. Your Automotive Centre keeps the back lower leg and the right side. AX now appears on the front leg and the left side.
- **Rev D:** the front AX logo is now a **stacked, centred lockup** (AX monogram over CARPENTRY, `axStacked` in `brand.mjs`, weighted with a same-colour stroke) and bigger, centred on the leg: fight short 11.4 × 6.9 cm, compression 9.2 × 5.6 cm. The back YAC is centred on its leg to mirror it; claw streaks raised again (`STREAK_UP`). Bold lockup exported as `AX-Carpentry-Stacked-Bold_*` in the zip's 02_Logos.
- **Rev E:** fight short moved to the **NON VELCRO CURVED CUT, 7.5" inseam**: the cut the pitch was drawn on, so the leg art sits where it was designed (no leg scaling, sash and side logos back to the pitch positions). AX 11.4 × 6.9 cm and YAC 11.1 × 3.6 cm, both 3 cm above the hem, 13.3 cm from CF. Client spec added to the build notes: finishes 2–3" above the knee, anti-slip waistband (silicone gripper + internal drawcord), small side splits of about 3" (7.5 cm, `FS_SPLIT_SUP`), light 4-way stretch. The band gathers at the sides and back, so the band print is fitted to the supplier's strip. Preview: `out/production/WAR-FC-Fight-Short_Rev-E_7.5in-Curved-Cut.png`. Compression stays on the FRONT BACK 2 SEAM SHORTER CUT (back wordmark sits inside the back panel, no seam through it); its waistband is specified as the same printed fabric over elastic with a silicone gripper, not a woven elastic band (the band art can only be reproduced printed; a sponsored fighter's earlier CAGECRAFT pair used the same build).
- **Rev F (18 Dec 2026):** both clients' fight shorts move to the supplier's **NON VELCRO SHORTER CUT, 6" inseam** (square corners, no J-stitch, no side splits on the template). WAR FC legs scaled to 80 % below the crotch (`LEGS`); `FS_HALF_SUP` draws the side seam straight to a square hem corner, and a straight slit of `FS_SLIT_CM` = 7.5 cm (3", the client's "small cuts in the side") is added up each side seam as a marked "change to your template" (tech pack box with the supplier's template image and a slit drawing). Lower-leg art re-placed between Rev D and Rev E: AX 704/1617 and YAC 1296/1656 (both 3.0 cm above the hem, 13.2 cm from CF), streaks raised 105 px, sash 75 px; side logos stay at the pitch positions (clear of the slit). Compression unchanged. Also fixed: the sash pin (#7) in the tech pack had floated to the page corner since the vector re-issue (outlined lettering has no `<text>`; the lettering now carries `data-label`).
- **Flags for the supplier (in the tech pack):** no J-stitch on the fight short (it would cut the crest); the fight short crest crosses CF and the compression crest crosses both front panel seams, so those prints line up across the seams (±3 mm). Your Automotive Centre is still a trace of their PNG.
- **Style codes:** `WFC-FS-BLK`, `WFC-FS-WHT`, `WFC-CP-BLK`, `WFC-CP-WHT`. Views: Front, Back, Side-Right (wearer's right, YAC), Side-Left (wearer's left, AX + sash).
- **Vector re-issue (17 Dec 2026, design unchanged):** the supplier asked for vectors. The Rev E `_ART.pdf` files were full-page bitmaps inside a PDF, because Chromium flattens anything under an SVG `mask` to an image. The bleed is now a `clipPath` on the outline offset by the bleed (`scripts/bleed_offset.py`, shapely), and the sash lettering is outlined (`scripts/outline_text.mjs` lays it out in Chromium, `scripts/glyph_paths.py` draws the Saira 900 glyphs there, into `assets/sash_text.json`). Every `_ART.pdf`, the new `_ART.svg` files and every logo now have no images and no fonts (check with `pdfimages -list` / `pdffonts`). The previews ship as `_ART-preview.jpg` (zip 28 MB). Sources searched: WAR FC and AX Carpentry are their own vectors (copied untouched into `02_Logos/Originals-as-supplied`). Your Automotive Centre was only ever sent as a PNG (Benny's "SPONSOR LOGOS" email has the same 1280 × 416 PNG), so it stays our vector redraw. The designer's CAGECRAFT `.ai` files in Drive are other lockups (BACK LOGO: single-line wordmark with swoosh; tee EPS: arched wordmark), so the emblem and wordmark stay our vector redraws. Build needs `pip install shapely svg.path fonttools brotli`.
- **Files:** `out/production/WAR-FC-Fight-Shorts-Tech-Pack.pdf` (Rev F, 4 pages A4: order and sizes; one page per cut with pinned print views, logo sizes and positions in cm measured from the artwork, and build notes; colours and notes. Rev A ran to 16 pages and the client found it far too detailed) and `out/production/WAR-FC-Fight-Shorts_Production-Files_WFC-2026-12.zip` (tech pack, print artwork per style as `_ART.pdf` + `_ART.svg` (pure vector) / `_GUIDE.pdf` / `_ART-preview.jpg` at 1:1 size M with bleed, logos as PDF + SVG, mockups, README). Cyan lines in the `_GUIDE` files are guides, not print.

## Final (December 2026): centre crest + Your Automotive Centre
WAR FC chose the round-8 front: the **full WAR crest big across the front centre** (fight short 800 px, compression 560 px wide), with round 8's lower hip swipe and lower-left streaks. It is front option `D` and `REC = 'D'` in `shorts.mjs`; options A / B / C are kept in the code for reference.
- Back wordmark back to its round-8 supporting size (560 / 420 px), with Your Automotive Centre in one colour on the open back leg (round 12).
- Sides: Your Automotive Centre runs up the **wearer's right side** in one colour (fight short 600 px long, off the side seam and split; compression 560 px, between the flatlocks), in place of the second AX wordmark. AX Carpentry keeps the **left (sash) side**, framed by the sash's spear tips. `SIDE_SPONSOR = false` in `shorts.mjs` puts AX back on both sides (round 9).
- The sponsor now appears twice (right side + back leg) and AX once; `BACK_SPONSOR = false` returns the back leg to the WAR crown if AX should stay the larger presence.
- Deck: the front-options slides are gone; 11 slides, `out/deck/WAR-FC-Fight-Shorts-Proposal-Final.pdf`. Next steps open with sign-off (WAR FC on the design, sponsors on their logos).
- Before production: the sponsor's vector logo (the kit uses a trace of their PNG).

## Round 12: Your Automotive Centre added
- New sponsor logo on the **open back leg**, in the slot the WAR crown had (the back already carries WAR twice: wordmark + sash). Fight short 330 px wide, compression 244 px, both smaller than the WAR back wordmark so the hierarchy holds.
- Run in **one colour** like AX Carpentry: white on the Black Corner, near-black on the White Corner. The supplied gold / yellow / blue logo is shown as-is on the logo-system slide for posters and socials.
- Vectorised from the PNG by `scripts/trace_sponsor.py` (car from the alpha mask, letters from the yellow fills, blue outline dropped) → `assets/yac_paths.json`; `yacLogo()` in `brand.mjs`. Fine for mockups; ask the sponsor for their vector before production.
- The crown can come back on the back leg with `BACK_SPONSOR = false` in `shorts.mjs`.
- Deck: logo system gains a sponsor row (as supplied, one colour on each corner); placement map item 3 is the sponsor; partnership card and next steps mention it.
- Front direction was still `REC = 'A'` pending Benny's pick; see Final.

## Round 11: three front directions
Benny rejected the diagonal WAR band, so the front is now presented as three options; the back, sides, sash and waistband are unchanged:
- **A · Fight Night** (recommended): full WAR crest, big and level on the lower left leg, with claw streaks above
- **B · Vertical**: long WAR wordmark up the outer edge of the left leg, red crown beside it
- **C · Back-matched**: long wordmark on the upper left leg, crown lower, claw streaks, mirroring the approved back
Renders: `*_front-{A,B,C}.png`; `*_front.png` = the recommended option (`REC` in `shorts.mjs`). Side bands removed from the right side; the back wordmark is set at 470 / 330 px so the front stays the hero.

## Round 10: WAR band (rejected)
- The front hero is now the long WAR FC wordmark running diagonally in a band on the left leg, mirroring the PROVE YOU BELONG sash so the front reads as a V (replaces the angled crest and the repeat stripe). White Corner uses a black band so the logo keeps its true colours.
- Both bands wrap round to the sides and stop in spear tips either side of the AX wordmarks.
- Back wordmark restored to its full supporting size (fight short 560 px, compression 420 px).

## Round 9: Benny's notes
- WAR FC crest moved off the crotch: angled across the left front leg (hero; back wide wordmark trimmed to keep it supporting)
- Plain left leg now carries the crest plus a **repeat stripe**: a slimmer echo of the sash, forming a V with it and ending in a WAR spear tip
- AX Carpentry: the **same wordmark on both sides**; on the sash side the sash stops in spear tips either side of the wordmark
- Compression front side seam moved toward the edge so the crest clears it; fight-short side wordmark offset off the side seam

## Round 8: logo hierarchy
- Front WAR FC crest is the hero: about 33 % larger (fight short 800 px, compression 560 px wide). The back wide wordmark is supporting: about 30 % smaller (560 / 420 px). Hip swipe and compression sash nudged to clear the bigger crest.

## Round 7: side views
- New **turned side views** for both cuts: wearer's right side carries the **AX Carpentry wordmark** running the full height of the side; wearer's left side shows the **sash wrapping round** with the **AX emblem** below it on the side panel.
- Front is now just the WAR FC crest, sash and swipes; back unchanged.
- Product boards show four views (front, back, both sides); the placement map covers all four.

## Round 6: decluttered
- Front: WAR FC crest; AX **wordmark up the outer side** of one leg; AX **emblem** (house + monogram, no text) on the other leg beside the PROVE YOU BELONG sash. The stacked AX logo was removed from the front.
- Swipe rebuilt as one diagonal gesture: red brush at the sash-side hip, white streaks coming off the opposite side near the hem. The back drops the red swipe so nothing crosses the sash.
- Back: wide WAR FC wordmark below the waistband, crown on the open leg (raised), white streaks off the lower outer side.

## Round 5: logo variations
- Researched AX Carpentry: axcarpentry.com.au ("AX Carpentry Constructions") is an unfinished site template with no logo or fonts, so all AX variations are built from the supplied logo's own vector parts.
- **AX Carpentry**: stacked logo on the lower front leg; new **horizontal wordmark** (AX monogram + CARPENTRY) running up the outer side of the same leg (`axWordmark` in `brand.mjs`; needs AX's sign-off)
- **WAR FC**: full crest on the front; **wide wordmark** (WAR + FIGHTING CHAMPIONSHIPS, no crown) across the back below the waistband; **crown emblem** on the open back leg
- New deck slide: Logo system (primary and secondary lockups per brand)

## Round 4: War Streaks, Black Corner and White Corner
- Front waistband emblem made smaller so it sits inside the flat panel with even margins
- Back: CAGECRAFT wordmark reduced; WAR FC crest and AX Carpentry (presenting sponsor) enlarged as a large pair
- Red Corner replaced by a **White Corner**: white base, soft grey streaks, dark red (#8E0B13) brushes and sash, black marks; light-fabric shading and seams

## Round 3: War Streaks, Black Corner and Red Corner
Round 1 (monogram) and round 2 (Smoke & Stone vs War Streaks) led here. The client chose War Streaks; this round adds an inverted Red Corner and these fixes:
- CAGECRAFT emblem re-traced **level** (the source photo was ~8° off), with clean italic letters
- **Flat** waistband logo panel (like Rival's) with the emblem; no external drawstring
- On-brand **crest bar** waistband pattern (WAR crown and spear bars between red rules) instead of the Greek key
- Back waistband: large, wide CAGECRAFT wordmark, no box
- PROVE YOU BELONG sash in **Saira Black Italic** (OFL, `assets/fonts`), flanked by spear bars, kept inside one panel
- White splash replaced by slim tapered streaks that stop short of every logo
- Layout: big WAR FC crest across the upper front with AX on the lower leg; the back carries a matched WAR FC + AX pair on the hips

## Event collateral: All Access pass + lanyard (Dec 2026)
Lanyard credential in the WAR FC poster look: black ground, smoke and light rays behind the logo, faint cage mesh, tall condensed white type (Bebas Neue / Oswald), red spear rules and a red outline box.
- **Reusable:** no event number, date or venue, so one print run covers every WAR FC show. The red box reads OFFICIAL CREDENTIAL.
- **Two looks:** Option 1 red (the client's pick from v1: red smoke and rays) and Option 2 dark (blacked out: tight red glow, charcoal smoke, white stadium lights). Same layout; only the atmosphere changes (`TONES` in `scripts/pass.mjs`).
- **Pass size:** A6 portrait, 105 × 148 mm trim + 3 mm bleed. The printer punches a 15 × 3 mm slot centred 4.5 mm below the top edge and rounds the corners 3 mm (not in the print file; shown on the previews and mockups).
- **Front:** PRESENTED BY AX CARPENTRY, the full WAR FC logo as the hero, ALL ACCESS / PASS, OFFICIAL CREDENTIAL, sponsor strip in one-colour white (AX Carpentry, Your Automotive Centre, RAB Trades, CAGECRAFT). **Back:** crown, ALL ACCESS PASS, conditions of access, WAR FIGHTING CHAMPIONSHIPS + PROVE YOU BELONG banner, sponsor strip.
- **Lanyard:** 25 × 900 mm strap, one-colour print on black with red edge rules and quiet tonal streaks. The WAR FC logo is the hero (44 mm), placed just above the clip so it sits on the chest; Your Automotive Centre is the biggest sponsor (36 mm; the WAR owner also owns YAC); then small emblems (AX monogram, RAB TRADES wordmark, CAGECRAFT emblem) between red crowns and dots. The two 450 mm halves are rotated 180° against each other so both sides read from the neck down whichever way the ends are crimped; the last 15 mm at each end is kept clear for the crimp.
- RAB Trades logo from Benny's SPONSOR LOGOS email (`assets/src/rab-trades.png`): full badge on the pass, the RAB TRADES wordmark alone on the lanyard (the ring text would be unreadable at 25 mm).
- Rerun `node scripts/pass.mjs`. Outputs in `out/pass/`: `WAR-FC-All-Access-Pass-Option-{1,2}-Print.pdf` (2 pages each, vector type and logos over a 400 dpi background), `-Option-{1,2}-{Front,Back}.png` (300 dpi previews), `WAR-FC-Lanyard-Print.pdf` (900 × 25 mm vector), `WAR-FC-Lanyard-Preview.png`, `WAR-FC-All-Access-Pass-Options-Mockup.png`, `WAR-FC-Lanyard-Mockup.png`, `WAR-FC-All-Access-Pass-Option-2-Mockup-9x16.png` (portrait, Option 2 with the whole lanyard laid out as a loop).

## Outputs
- `out/deck/WAR-FC-Fight-Shorts-Proposal-Final.pdf`: 11 slides (cover, two corners, logo system, logo placement, 4 product boards, details, full set, partnership)
- `out/products/{fight-short,compression}_{black,white}_{front,back,side-wordmark,side-sash}.png`: 2000×2500 mockups
- `out/production/`: tech pack PDF + supplier zip (committed); `mockups/`, `print/`, `preview/`, `logos/`, `thumbs/` are regenerated by the production scripts

## Build
```bash
cd war-fc-kit
node scripts/measure_logos.mjs
node scripts/build.mjs out/products   # or: node scripts/build.mjs out/products _back (filter)
python3 scripts/crop_cutouts.py
node scripts/boards.mjs
# production (supplier cuts): mockups + print files, tech pack, logos + zip
node scripts/production.mjs           # --print-only to skip the mockups; optional filter e.g. WFC-CP
node scripts/techpack.mjs
node scripts/pack.mjs
```
Scripts: `brand.mjs` (logo groups, recolouring, CAGECRAFT emblem), `kit.mjs` (shared rendering kit from the Rival pipeline), `shorts.mjs` (both cuts, both corners, waistband panel, crest bar, sash, streaks, logo slots); `textures.py` (round-2 smoke and stone, kept for reference), `boards.mjs` (deck), `trace_emblem.py` (emblem vectorising), `trace_sponsor.py` (Your Automotive Centre vectorising), `pass.mjs` (All Access pass options and lanyard), `production.mjs` / `techpack.mjs` / `pack.mjs` (supplier print files, tech pack, logo exports and zip; order ref in `techpack-ref.mjs`).
