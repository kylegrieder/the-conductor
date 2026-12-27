# Claude handoff · Two-second acting tests

Use this workflow for an isolated animation study before adding anything to a project. Replace the references with material supplied for that project.

## Define the shot

Write one sentence describing what the audience should understand without sound. For Encore it is “He notices us, lets us in on the joke, and goes back to conducting.” Use a close-up to test likeness and a full figure to test weight transfer. Keep crop, timing and lighting constant for a fair A/B comparison.

Work on a separate branch. Record the base commit, the source of each character reference, which assets may be shared with outside tools, display size and budget. Keep the app build untouched until the shot earns approval.

## Lock the character

1. Arrange a neutral pose, a turn and the hardest expression in one row. For Encore compare [01](cels/01.svg), [24](cels/24.svg), [10](cels/10.svg) and [13](cels/13.svg).
2. Mark eye line, skull diameter, nose tip, glove size and a fixed registration point. Keep camera and canvas fixed. For a walk, mark the supporting foot on every contact.
3. Lock palette and line weight. Encore uses ink `#17151b`, cream `#fff4db`, red `#db382b` and a 2.6-unit main contour in a 280-unit square. Check light and dark backdrops.
4. Review the stills at actual display size and at full resolution. If the likeness is weak, correct it now. Keep the approved drawings for each angle.

## Draw and time the shot

- Budget 48 exposures at 24 fps. Start with six to eight storytelling poses. Give each a start frame. Preview the held drawings before adding in-betweens.
- Move the eyes first. Let the body lead a shift of weight and loose details settle later. A fast turn can pass through a blink. Use a distinct three-quarter drawing to bridge a long nose crossing the face.
- Draw a passing position along the intended arc. Favor one end when accelerating or braking. Preserve volume while changing contour. Check the silhouette of the hand wrapped around a prop.
- Try two exposures per drawing, one for a quick change and three or more for a readable pose. Use the timing sheet as the sole source of frame order.
- When a pose pops, compare three adjacent drawings. If the camera moved, register the whole drawing. If a feature changes size or a thumb switches sides, redraw that feature. If the motion is floaty, try changing timing first.
- For a new project copy this folder and replace the SVGs, stage, time sheet and viewer text. The builder assumes trusted standalone SVGs with a common coordinate system and exactly two seconds. Adjust the duration check and proof layout for a longer shot.

## Optional AI illustration test

The tested route here uses editable SVG cels. The image generation attempt for a full-body bow did not return artwork. Generative illustration and video remain unverified in this study.

Use an authorized service that accepts references. Start with one hard drawing. Give it the approved model sheet and neighboring poses. Save the prompt and output together.

> Use the attached project artwork. Draw one clean animation cel for [frame]. Keep [proportions], [camera], [palette] and [registration mark] fixed. The preceding pose is [A] and the next is [B]. At this instant [one action and its direction]. Show the change in perspective at [feature]. Preserve the hand gripping [prop]. Leave room on [side]. Transparent background. One drawing without labels, scenery or text.

Inspect for anatomy, identity, lettering and edge contamination. If the model drifts, return to the approved sheet. Respect tool refusals and record missing outputs. Keep the original raster in a raster workflow. This SVG builder cannot import a PNG by renaming it. A raster project can use the same exposure list with a PNG-aware player.

For optional video comparison check supported durations, frame inputs, aspect ratio and audio settings. Use an approved start drawing, locked camera, one action and silent output. Price the job first and respect confirmation prompts. Record the model, parameters, cost, run ID and export. Check status before launching another generation. Retries can incur another charge.

## Deliver

1. Rebuild with README.md. Watch three loops at speed and one at quarter speed. Check each eye closure, finger count, prop length, frame edge, lighting change and the last-to-first cut.
2. Confirm resolution, duration, frame count and streams with ffprobe. Test scrubbing, pause, wraparound and reduced motion. Include a still sheet for reviewers who avoid autoplay.
3. Deliver transparent sources, timing, editable background, viewer and exports together. Identify what was drawn, reused or generated and any remaining compromises.
4. For mobile deployment, test at the actual CSS size. Decoding 25 full 1200-square RGBA images may use 137 MiB before extra copies. At 320 square the estimate is 9.8 MiB. Pre-size assets, decode a small window of frames, pause when hidden, offer a still for reduced motion and measure on hardware before replacing a production renderer.
