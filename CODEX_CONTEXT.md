# Codex handoff: Hardcase Studios website task bundle

This file preserves the working context for a new chat. Read it before continuing. The work described below is already complete and committed locally; nothing was pushed to GitHub.

## Repositories and status

### Hardcase Studios Website

Path: `C:\Dev\Hardcase Studios Website`

The requested image-quality and home-slideshow work is committed:

- `c698899cb68b6b73a801d4b037b37e505d7a87f9` — `Fix press screenshot WebP quality`
- `9482c9c` — `Replace home screenshot grid with slideshow`

The working tree was clean at final check. Do not push.

### War_2D_Game encyclopedia

Path: `C:\Dev\War_2D_Game`

Encyclopedia edits were committed as `1e205d7f` — `Tidy encyclopedia unit cards and status notes`. The authorized encyclopedia/docs paths were clean at final check. Unrelated existing work in that repository was left alone.

Review images were moved out of the web-published encyclopedia folder to `C:\Dev\Game_Tools\review_screenshots`:

- `units.png`
- `pzb39-open.png`

### S1 research

Path: `C:\Dev\Game_Research\tank_turning.md`

This folder has its own Git repository. The report covers all 11 vehicles, includes a found/missing table, quoted source text and translations, and notes unresolved values. It was checkpointed after each vehicle. Latest commit: `98303ff` — `Clarify Renault R35 turning radius context`. Research working tree was clean. Do not push.

The report notes five URLs that returned fetch errors in the final reopen pass. KV-1 turret speed conflict remains unresolved; other missing values are marked NOT FOUND. The StuG turn figure is from an early specimen and not confirmed for Ausf. G. The R35 4 m radius appears under initial project characteristics, not as a verified production measurement.

## Hardcase image conversion results

`tools/build-shots.js` now passes `-q:v 85 -compression_level 6` to ffmpeg's libwebp encoder. The build regenerated all 18 WebPs. `ffprobe` confirmed each 1920 file is 1920x1080 and each 960 file is 960x540.

Sizes in KiB (1,024-byte units), paired as 1920 / 960:

| Picture | 1920 | 960 |
|---|---:|---:|
| 01-wounded-squad | 250.7 | 68.5 |
| 02-bombers | 226.8 | 52.9 |
| 03-burning-street | 213.4 | 56.0 |
| 04-tiger-fires | 285.8 | 71.1 |
| 05-field-shelling | 260.5 | 67.8 |
| 06-street-fight | 238.1 | 66.0 |
| 07-dead-cattle | 333.8 | 85.5 |
| 08-sun-haze | 169.9 | 37.8 |
| 09-broken-roof | 126.4 | 33.9 |

All 1920 files exceed 100 KiB. `09-broken-roof-1920.webp` is 126.4 KiB, below the requested “well over 150 KB” goal despite using the requested encoder flags. Do not claim every 1920 image exceeds 150 KB. If changing the encoding settings, check the exact requested requirements and keep changes within this repository.

## Home slideshow verification

The home section uses a generated nine-slide slideshow, sorted by filename; press page was unchanged. First image eager-loads; remaining images lazy-load. Browser check results at 1280 and 390 CSS pixels:

- slides: 9; dots: 9; failed picture loads: 0
- after 4-second wait: `02 / 09`
- after right arrow: `03 / 09`
- after fifth dot: `05 / 09`

Controls include arrows, dots, keyboard arrows when focused, swipe, autoplay every four seconds, pause on hover/hidden tab, and reduced-motion behavior. Images open their 1920 version. The builder was run and the generated page checked.

Screenshots are saved outside the project at:

- `C:\Users\stefa\.codex\visualizations\2026\12\14\01a27235-1d8b-7593-8559-602e535cd5ac\hardcase-1280.png`
- `C:\Users\stefa\.codex\visualizations\2026\12\14\01a27235-1d8b-7593-8559-602e535cd5ac\hardcase-390.png`

## Next-chat note

Starting a new chat does not automatically load this file. If the new chat is opened on this website project, ask it to read `CODEX_CONTEXT.md` first; this file is the handoff so the user does not need to restate the tasks.
