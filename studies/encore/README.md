# Encore

[Animation](encore.svg) · [Claude handoff](CLAUDE.md) · [Editable cels](cels/) · [Offline viewer](review.html)

![A conductor turns to the audience, winks, then turns back](encore.svg)

**Watch the eyes first.** The glance should start before the head dips. The audience gets one wink, then the baton goes back to work. This is a close-up acting test. It doesn't establish how a full-body dance will read on the map.

If GitHub shows a still, download [encore.svg](encore.svg) and open it in a browser. Reduced motion keeps the first drawing still. For manual control download [review.html](review.html) with **Download raw file**. Open the single file in a browser, scrub or step one frame at a time, and toggle the backdrop to check the silhouette against blue.

## What was tested

Based on `aca7a60`, using the supplied project character art as reference, including the earlier reel and the second-pass study. An image generation attempt for a full-body bow returned no usable sheet. For this different shot I authored SVG paths, reused common contours and drew changes in expression and head angle. Several cels share costume, hand or face contours with different placements. There are no extracted film frames, AI video samples or runtime joint calculations. No ElevenLabs credits were spent.

The original local render and viewer passed playback checks before the workspace disconnected. The files here were reconstructed from the source. The animated SVG is an additional export. This handoff restores the original [MP4](encore.mp4), [GIF](encore.gif), [proof sheet](proof.png) and matching sleeve contours. This review package is outside the production build.

## Edit and rebuild

- Edit the numbered SVG drawings with a vector editor. Preserve the 280-unit square viewBox and 1200 × 1200 output dimensions. Use self-contained paths, no scripts or external assets. Keep IDs unique across files if adding definitions.
- Edit [timing.json](timing.json) to change order or duration. Each pair is a cel number and the number of 24 fps frames to hold it. Follow the list, not alphabetical order. Cels 24 and 25 were inserted during cleanup. Keep IDs contiguous starting at 1.
- Edit [stage.svg](stage.svg) for the backdrop and [review.template](review.template) for the viewer. The HTML and animated SVG are generated.
- From the repo root with Node 22 or newer, rebuild both browser files without installing packages.

```sh
node studies/encore/build.mjs --viewer-only
```

For MP4, GIF and a still contact sheet use Linux or macOS with Inkscape and FFmpeg including libx264 on PATH. The build uses temporary symbolic links for held drawings. Outputs go beside this file.

```sh
node studies/encore/build.mjs
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration,r_frame_rate -of csv studies/encore/encore.mp4
```

Expected output is one silent H.264 video stream, 1200 × 1200, 24 fps, 48 frames, 2 seconds. GIF timing rounds to hundredths of a second. Use the MP4 or viewer for judging the acting. The video and GIF include the backdrop. The individual SVG cels retain transparency.

## Exposure notes

| Frames | What to inspect |
| --- | --- |
| 1–7 | Smile and eye shift. The baton stays steady. |
| 8–14 | Dip and turn. Check the muzzle crossing the face. |
| 15–22 | Lift, overshoot and settle toward the audience. |
| 23–30 | Wink. Watch cuff and baton. |
| 31–40 | Recovery, three-quarter view and blink. |
| 41–48 | Return to the opening pose. Check the seam twice. |

If the head turn feels abrupt, give cels 24 and 25 another frame each. Take the time from a hold so the total stays at 48.
