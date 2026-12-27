# "Ready … and down!" with the 1928 Mickey

A two-second conducting performance at 24 fps in 24 full-body cels: he catches our eye, gathers the orchestra, gives one downbeat and winks. The workflow follows the Encore handoff on `cartoon/claude-handoff`; none of its art is used. Baseline: `8fe9676`.

## The design

He is modelled only on Mickey as he appeared in _Steamboat Willie_ (1928), which entered the US public domain on 1 January 2024: black and white, solid oval eyes, bare hands, long snout, two-button shorts and pilot's cap. The drawings and acting are new, with no film frames traced. Keep later features out, such as white gloves, red shorts, eyes with pupils or a conductor's costume. Disney still holds Mickey trademarks, and copyright terms differ outside the US.

## Files

- `review.html`: offline viewer with scrubbing, single steps and ½× or ¼× speed.
- `loop.png`: animated PNG of the loop. `proof.png`: every drawing on light and dark.
- `cels/`, `stage.svg`: transparent drawings and the fixed podium, sharing a 400 × 440 sheet.
- `timing.json`: `[cel, frames held]` pairs in playing order, adding up to 48.
- `poses.mjs`, `draw.mjs`: how each drawing is posed and inked.

## Changing it

- Timing: edit `timing.json`, then run `node studies/willie/build.mjs`.
- A drawing: edit `poses.mjs`, run `node studies/willie/bake.mjs`, then the build. Baking overwrites `cels/` and `timing.json`, so it discards edits made to those by hand.

The build needs Chrome and the repo's own packages. It does not need Inkscape or FFmpeg.

## On the site

Add `?conductor=willie` to the address. The present Mickey stays until every drawing has loaded, and for good if one fails.
