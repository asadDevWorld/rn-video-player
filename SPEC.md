# video-player: behaviour spec

A streaming-app video player for React Native, written from what a modern streaming player needs.
Built on expo-video for decoding and playback; every control, gesture and menu is drawn by this app.

## Goal

A home screen of titles and a full-screen landscape player with the controls people expect from a
streaming service, packaged as one `<VideoPlayer />` component that a host app can configure.

## Home

- Hero banner for the featured title (artwork, title, tagline, Play and Info buttons).
- "Continue watching" row built from saved positions, each card with a progress bar and time left.
  Hidden when empty. Finished titles (within the last 3 percent) drop off the row.
- "Open movies" row with every title.
- A player settings sheet: accent colour, seek step (5, 10, 15, 30 s), autoplay next, remember
  position. Settings persist.

## Player

Opens in landscape (orientation locked) and restores portrait on close. Status bar hidden.

Controls overlay (fades in and out, hides 3.5 s after the last interaction while playing):
- Top: back, title and subtitle line, picture-in-picture button.
- Centre: seek back by the step, play / pause, seek forward by the step.
- Bottom: scrubber with buffered range, elapsed and remaining time; a row of buttons for speed,
  lock, audio & subtitles, quality, and next title.

Scrubber: drag anywhere on the track. While dragging, a preview frame (generated from the stream
with `generateThumbnailsAsync`, throttled) and the target time float above the thumb. Release seeks.

Gestures (on the video surface, not when locked):
- Single tap: toggle controls.
- Double tap on the left or right third: seek back or forward by the step. Repeated double taps add
  up ("+30 s") with a ripple on that side.
- Vertical pan on the left half: screen brightness. Right half: player volume. A side meter shows the
  level.
- Pinch: switch between fit and fill.

Menus (sheet over the video, pauses auto-hide):
- Speed: 0.5x, 0.75x, 1x, 1.25x, 1.5x, 2x.
- Audio & subtitles: Off plus every subtitle track the stream offers.
- Quality: Auto plus each resolution the stream offers (caps `maxResolution`).

Lock: hides all controls and ignores gestures; a small "tap to unlock" control appears on tap.

Skip intro: titles can declare an intro range; a "Skip intro" button shows inside it.

Resume: position saves every 5 s, on pause and on close. Opening a title resumes there with a short
"Resuming at 12:34" toast. Near the end, a "Next up" card counts down 10 s and plays the next title
(if autoplay next is on); it can be cancelled.

Errors and buffering: a spinner while loading or stalled; an error card with retry.

## Component API

`<VideoPlayer title subtitle source onClose nextUp? onNext? startPosition? intro? onSkipIntro? accent?
seekStep? speeds? autoplayNext? defaultSpeed? defaultSubtitles? defaultQuality? onSettingsChange?
haptics? onProgress? onEnd? />` from `@asaddevworld/video-player`. Persistence, haptics and the
orientation lock belong to the host app (see `example/`).

## Not in scope

Downloads, DRM, casting, multiple audio languages beyond what the stream provides.
