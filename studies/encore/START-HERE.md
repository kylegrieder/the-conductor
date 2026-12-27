# Claude Code brief · The Conductor

## Paste this into Claude Code

> Work in kylegrieder/the-conductor. Fetch origin/main and origin/cartoon/claude-handoff. Read studies/encore/START-HERE.md and CLAUDE.md on the handoff branch. Follow the illustrated cel workflow for an independent full-body Mickey performance on a new branch from current main. Use the supplied project art. Inspect the contact sheet and actual SVGs before drawing. Produce a two-second, 24 fps “Ready … and down!” study, with transparent full-body cels and a fixed podium. Make the face and acting the priority. Review the drawings yourself at full size and at phone size, fix the weakest poses, then provide a looping preview, a proof sheet and editable timing. If the shot passes the checks in the brief, wire it into the site's conduct action behind an opt-in preview, leaving the other actions intact. Report what you actually ran and what still needs review. Leave main untouched. No external generation or paid calls are necessary.

## 1. Get the examples without importing the study into the app

From the repo root, use a new worktree or an unused directory. Preserve any local edits.

```sh
git fetch origin main cartoon/claude-handoff
git worktree add --detach ../encore-reference origin/cartoon/claude-handoff
git worktree add -b animation/claude-take ../conductor-take origin/main
cd ../conductor-take
npm ci
REF=../encore-reference/studies/encore
node "$REF/build.mjs" --viewer-only
```

Use fresh names if these already exist. The build script changes directory to its own folder. Open [review.html](review.html) locally. Scrub through [the loop](encore.gif) at quarter speed. See [the contact sheet](proof.png), [general workflow](CLAUDE.md), [exposures](timing.json), and [full-quality render](encore.mp4).

**What worked in Encore.** An AI assistant authored SVG path drawings, reused ink contours where possible, and baked 25 complete poses. Each of the 48 exposures selects one drawing. The image generator returned no usable sheet. No video model, film frames, paid services or joint interpolation were needed. The delivered study tests a close-up. Its cropped tuxedo, glove and stage should stay out of the full-body asset.

## 2. Establish the model before animating

Read page/scene/mickey/{index,attention,performer,acts,figure,head,hands,drawing,pose}.ts and inspect the current site. Check actual dimensions and events against current main. Make a small sheet of your own that shows a neutral stance, three-quarter turn, low anticipation, raised baton and downbeat. Compare it to the project at equal head size.

| Reference | Feature to inspect |
| --- | --- |
| [01](cels/01.svg) and [02](cels/02.svg) | A look changes before the head moves. Preserve the cheek and mouth corner. |
| [04](cels/04.svg), [06](cels/06.svg), [24](cels/24.svg) | The eyelids close during a turn. Draw the muzzle crossing the face. |
| [10](cels/10.svg) and [13](cels/13.svg) | Eye spacing, ear silhouette, jaw and smiling cheek during a wink. |
| [25](cels/25.svg) and [18](cels/18.svg) | Returning through a different breakdown gives the turn its own rhythm. |

Open the SVG as XML. The head group includes ears, skull, face, eyes, mouth and nose. Extract only the approved contours you need. The surrounding translate and scale align the close-up. Discard those when placing the head on the full figure. Keep ears circular, the far eye narrower in profile, the smile tucked under the muzzle and the baton grip readable. Use the site's shorts, gloves, buttons, tail and shoes. Make the new expressions and action yourself.

## 3. Draw the performance

The story is “He catches our eye, gathers the orchestra, then gives one decisive downbeat.” Use this exposure plan as a starting point, adapting it after playback.

| Frames, inclusive | Action and spacing |
| --- | --- |
| 1–4 | Rest with a warm smile. Register feet, pelvis and baton grip. |
| 5–7 | Eyes pick the cue. Hold the skull still for the first glance. |
| 8–12 | Knees compress, hips lead, free hand gathers. Brief blink at the bottom. |
| 13–19 | Rise in an arc. Wrist leads the stick upward. Let ear and glove silhouettes separate. |
| 20–24 | Hold the high cue with a tiny settle. Make the orchestra wait. |
| 25–29 | Fast downstroke on single exposures. Draw the curved tip path and maintain grip. |
| 30–34 | Knees absorb the impact, cheek lifts, tail trails. |
| 35–41 | Rebound with less travel. Acknowledge the viewer. |
| 42–48 | Relax and return to the exact opening drawing. Watch the seam twice. |

Draw the extremes first, then passing poses. Use longer holds to create contrast. Check a still strip before adding drawings. If timing looks mechanical, inspect whether every body part reverses on the same frame. Move a wrist, tail or head accent one or two exposures. If the drawing looks wrong at rest, change the contour. Avoid using a transform tween as a substitute for a new angle.

## 4. Build a portable review

Use a new study directory. Copy build.mjs, review.template, stage.svg and timing.json as examples. Replace the stage and accessible description. Create transparent cels/01.svg onward. The example renderer strips each SVG's outer tag. Make stage and cels share a viewBox, line joins and registration. For the site's 400 × 440 sheet use a matching 1200 × 1320 export. Adjust the square CSS aspect ratio, FFmpeg scale and proof dimensions in the example. Keep the podium on a fixed separate layer. Never bake the park or a colored background into production cels.

In timing.json each pair is [cel number, exposure count]. IDs start at 1, remain contiguous, and can play in any order. Sum to 48. Use the copied build script with Node 22+, Inkscape and FFmpeg. See [rebuild instructions](README.md). Keep large review files away from production imports. If you generate SVG using code, commit the generator or designate the baked SVGs as the editable source of truth. Avoid overwriting manual cleanup.

## 5. Site integration and acceptance

- Retain createMickey(spot), resize, move(step, direction, filmed) and dispose. Keep the existing sheet registration, device pixel cap, film filter and button dimensions.
- attention.ts owns action selection. Test opening, asking, greeting, a fact, returning to idle and hiding Mickey. Retain average-wait tempo control. Check developer speed and pause. A late image must never overwrite a newer action.
- Keep the first trial opt-in. Fall back to current drawings during loading or on failure. Drive exposure from elapsed time, skip redundant redraws, and avoid a second animation clock. Preserve the existing still pose for reduced motion. Clean up on disposal.
- Check every cel on light and dark backgrounds. Watch the feet for skating and baton for clipping. Check 150 px, 210 px and desktop height. Verify all four fingers, grip occlusion, eye cuts and contact shadows. Watch three normal loops and one slow loop. Review the real park with the HUD and speech bubble.
- Run npm run typecheck, npm run build, CHECK_BUILD=1 npm test -- test/build-size.test.ts and relevant Mickey, film and controls tests. Check extra asset bytes separately if the existing test omits them. Avoid changing limits to make a test pass.
- Deliver branch, baseline commit, reference sheet, loop, exposure list, reproduction commands, test results and an honest note on the weakest transition. Keep the live site unchanged until reviewed.
