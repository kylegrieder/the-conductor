# Maestro Topper: "Ready … and down!"

An original character, a California quail in a teal tailcoat, drawn as 24 full-body cels for a two-second loop at 24 fps. He catches our eye, gathers the orchestra, gives one downbeat and winks. The workflow follows the Encore handoff on `cartoon/claude-handoff`; none of its art is used. Baseline: `8fe9676`.

- `review.html`: offline viewer with scrubbing, single steps and ½× or ¼× speed.
- `loop.png`: animated PNG of the loop. `proof.png`: every drawing on light and dark.
- `cels/`, `stage.svg`: transparent drawings and the fixed podium, sharing a 400 × 440 sheet.
- `timing.json`: `[cel, frames held]` pairs in playing order, adding up to 48.
- `poses.mjs`, `draw.mjs`: how each drawing is posed and inked.

## Changing it

- Timing: edit `timing.json`, then run `node studies/topper/build.mjs`.
- A drawing: edit `poses.mjs`, run `node studies/topper/bake.mjs`, then the build. Baking overwrites `cels/` and `timing.json`, so it discards edits made to those by hand.

The build needs Chrome and the repo's own packages. It does not need Inkscape or FFmpeg.

## On the site

Add `?conductor=topper` to the address. Mickey stays until every drawing has loaded, and for good if one fails.
