# Video Player

A streaming-app video player for React Native. Every control, gesture and menu is drawn by the app on top of expo-video: a fading controls overlay, a scrubber with a live preview frame, double-tap seeking, swipe for brightness and volume, pinch to fill, speed, subtitle and quality menus read from the stream, a screen lock, skip intro, resume where you left off, and a "Next up" countdown into the next title. It ships as one `<VideoPlayer />` component plus a small catalogue app (OpenReel) that streams four Blender open movies.



https://github.com/user-attachments/assets/d4779f3d-f351-455b-bc34-a21236b9594a



_Demo recorded on the iOS Simulator: [docs/demo.mp4](docs/demo.mp4)._

## Run it

```bash
npm install
npx expo start
```

Expo SDK 58, React Native 0.88, expo-video, Reanimated 4, Gesture Handler 3, expo-brightness, expo-screen-orientation. Runs in Expo Go. Picture in picture and background audio need a development build (`npx expo run:ios`).

## Features

| Area | What it does |
|---|---|
| Controls | Back, title, picture in picture; seek back / play-pause / seek forward; scrubber with buffered range and time left. Fade out after 5 s of playback, stay up while a menu or scrub is open. |
| Scrubber | Drag or tap anywhere on the track. A muted, low-resolution second player on the same stream shows the frame under your thumb with its time. |
| Gestures | Tap toggles controls. Double tap the left or right third to seek; keep tapping to add up (+10 s, +20 s ...) with a ripple. Vertical swipe on the left half sets screen brightness, right half sets volume, with a level meter. Pinch out to fill, pinch in to fit. |
| Menus | Speed (0.5x to 2x), subtitles (every track in the HLS manifest), quality (Auto or a cap at each resolution the stream offers, showing what Auto picked). |
| Lock | Hides everything and ignores gestures; a tap shows "Tap to unlock". |
| Skip intro | Titles can declare an intro range; a button jumps past it. |
| Resume | Position saves every 5 s, on pause and on close. Reopening resumes with a "Resuming at 4:17" toast. "Continue watching" lists unfinished titles with time left; titles past 97 percent drop off. |
| Next up | In the last 12 s a card counts down and plays the next title (it can be cancelled). The screen stays in landscape between titles. |
| Settings | Accent colour, seek step (5 / 10 / 15 / 30 s), autoplay next, resume. Saved with AsyncStorage. |

## Use the component

```tsx
import { VideoPlayer } from './src/player/VideoPlayer';

<VideoPlayer
  source="https://example.com/movie/master.m3u8"
  title="Sintel"
  subtitle="2010 · Blender open movie"
  startAt={savedSeconds}
  intro={[0, 18]}
  accent="#E11D48"
  seekStep={10}
  next={{ name: 'Tears of Steel', art: require('./art.jpg'), onPlay: playNext }}
  onProgress={(position, duration) => save(position, duration)}
  onClose={close}
/>
```

| Prop | Type | Default | Notes |
|---|---|---|---|
| `source` | `string` | required | HLS or progressive URL. |
| `title`, `subtitle` | `string` | | Shown in the top bar. |
| `startAt` | `number` | | Resume position in seconds; ignored near the start or end. |
| `intro` | `[number, number]` | | Shows "Skip intro" inside this range. |
| `next` | `{ name, art, onPlay }` | | Enables the Next button and the "Next up" card. |
| `accent` | `string` | `#E11D48` | Scrubber, meters, buttons. |
| `seekStep` | `number` | `10` | Skip buttons and double tap. |
| `speeds` | `number[]` | `[0.5 … 2]` | Speed menu entries. |
| `autoplayNext` | `boolean` | `true` | Play `next` when the title ends. |
| `autoHideMs` | `number` | `5000` | How long the controls stay up while playing. |
| `onProgress` | `(position, duration) => void` | | Every 5 s, on pause and on close. |
| `onClose` | `() => void` | required | Back button. |

The host app locks orientation (landscape while a title plays, portrait otherwise), as `App.tsx` does.

## How it works

- `src/player/VideoPlayer.tsx` owns one `useVideoPlayer` and listens to `timeUpdate` (every 250 ms), `sourceLoad` (duration and the stream's video and subtitle tracks), `statusChange`, `playingChange` and `playToEnd`. Time and buffered position go into shared values so the scrubber moves on the UI thread without re-rendering the screen.
- Taps are read from raw touch events on a surface view that sits below the controls, so a tap on a button never also toggles the overlay, and they use native timestamps so a busy JS thread cannot turn two taps into a double tap. Brightness, volume and pinch are Gesture Handler 3 gestures on the same surface.
- `src/player/Scrubber.tsx` seeks a second, muted player (capped at 480x270 with `maxResolution`) at most ten times a second while dragging and shows it in a small `VideoView` above the thumb.
- Quality caps the stream with `player.maxResolution`; subtitles set `player.subtitleTrack` from `availableSubtitleTracks`.
- `src/storage.ts` keeps progress per title and the settings in AsyncStorage.

## Credits

Films by the Blender Foundation, used under Creative Commons: Sintel (CC BY 3.0, durian.blender.org), Tears of Steel (CC BY 3.0, mango.blender.org), Big Buck Bunny (CC BY 3.0, peach.blender.org), Elephants Dream (CC BY 2.5, orange.blender.org). Streams from public HLS test hosts (THEOplayer, Mux). Artwork is frames taken from the films.

## License

MIT © Asad Ali
