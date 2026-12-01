# rn-video-player

[![npm](https://img.shields.io/npm/v/@asaddevworld/video-player)](https://www.npmjs.com/package/@asaddevworld/video-player)

A streaming-app video player for React Native. Every control, gesture and menu is drawn on top of expo-video: a fading controls overlay, a scrubber with a live preview frame, double-tap seeking, swipe for brightness and volume, pinch to fill, speed, subtitle and quality menus read from the stream, a screen lock, skip intro, resume where you left off, and a "Next up" countdown into the next title. It ships as one `<VideoPlayer />` component; the example app (OpenReel) is a small catalogue that streams four Blender open movies.

<a href="https://github.com/asadDevWorld/rn-video-player/blob/main/docs/demo.mp4"><img src="https://raw.githubusercontent.com/asadDevWorld/rn-video-player/main/docs/demo.gif" width="400" alt="rn-video-player demo" /></a>

_Demo recorded on the iOS Simulator from the example app, shown at 3x speed. Full video: [docs/demo.mp4](docs/demo.mp4)._

## Install

```bash
npm install @asaddevworld/video-player expo-video expo-brightness expo-linear-gradient @expo/vector-icons react-native-reanimated react-native-worklets react-native-gesture-handler react-native-safe-area-context
```

With Expo:

```bash
npx expo install @asaddevworld/video-player expo-video expo-brightness expo-linear-gradient @expo/vector-icons react-native-reanimated react-native-worklets react-native-gesture-handler react-native-safe-area-context
```

Built and tested with Expo SDK 58 (React Native 0.88), expo-video, Reanimated 4 and Gesture Handler 3. Follow their installation guides once (Babel plugin for Worklets, `GestureHandlerRootView` at the root). Picture in picture and background audio need a development build and the `expo-video` config plugin (`supportsPictureInPicture`, `supportsBackgroundPlayback`); they do not work in Expo Go.

## Setup

The player reads safe-area insets and uses Gesture Handler, so wrap the app once:

```tsx
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Root />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
```

The player fills its parent. Locking the orientation is up to the host app (the example locks landscape while a title plays and portrait otherwise, with expo-screen-orientation).

## Usage

```tsx
import { VideoPlayer } from '@asaddevworld/video-player';

<VideoPlayer
  source="https://example.com/movie/master.m3u8"
  title="Sintel"
  subtitle="2010 · Blender open movie"
  startPosition={savedSeconds}
  onProgress={(position, duration) => save(movieId, position, duration)}
  onClose={close}
/>
```

Skip intro, next up, settings and haptics:

```tsx
import { StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { VideoPlayer } from '@asaddevworld/video-player';

<VideoPlayer
  source={movie.url}
  title={movie.name}
  intro={[0, 18]}
  accent="#E11D48"
  seekStep={10}
  nextUp={{
    title: next.name,
    poster: <Image source={next.art} style={StyleSheet.absoluteFill} contentFit="cover" />,
  }}
  onNext={() => play(next)}
  defaultSpeed={prefs.speed}
  defaultSubtitles={prefs.subtitles}
  onSettingsChange={(s) => savePrefs({ speed: s.speed, subtitles: s.subtitles })}
  haptics={(event) => {
    if (event === 'seek') {
      Haptics.selectionAsync();
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }}
  onEnd={() => markWatched(movie.id)}
  onClose={close}
/>
```

`formatTime(seconds)` is exported too (`75` → `"1:15"`, `3725` → `"1:02:05"`), handy for "12:04 left" labels next to saved positions.

## API

### `<VideoPlayer />`

| Prop | Type | Default | Description |
|---|---|---|---|
| `source` | `string` | required | HLS or progressive URL. |
| `contentType` | `'auto' \| 'hls' \| 'progressive' \| 'dash' \| 'smoothStreaming'` | `'auto'` | How expo-video reads `source`. Set `'hls'` when an HLS URL has no `.m3u8` extension. |
| `title` | `string` | required | Shown in the top bar. |
| `subtitle` | `string` | | Second line under the title. |
| `poster` | `ReactNode` | | Full-screen element drawn until the stream has loaded. |
| `startPosition` | `number` | | Resume position in seconds. Ignored within 5 s of the start or 20 s of the end; shows a "Resuming at 4:17" toast. |
| `onProgress` | `(position, duration) => void` | | Every 5 s of playback, on pause and on close. Save it to resume later. |
| `onEnd` | `() => void` | | The title played to the end. |
| `intro` | `[start, end]` | | Shows "Skip intro" inside this range (seconds). |
| `onSkipIntro` | `() => void` | | The viewer tapped "Skip intro". |
| `nextUp` | `{ title: string; poster?: ReactNode }` | | Enables the Next button and the "Next up" card. `poster` fills a 112 x 76 box in the card. |
| `onNext` | `() => void` | | Next button, "Play now", and the end of the title when `autoplayNext` is on. |
| `nextUpCountdown` | `number` | `12` | The "Next up" card shows in the last this many seconds. |
| `autoplayNext` | `boolean` | `true` | Call `onNext` when the title ends (unless the card was cancelled). |
| `accent` | `string` | `#E11D48` | Scrubber, meters, buttons. |
| `seekStep` | `number` | `10` | Seconds for the skip buttons and double tap. |
| `speeds` | `number[]` | `[0.5, 0.75, 1, 1.25, 1.5, 2]` | Speed menu entries. |
| `autoHideMs` | `number` | `5000` | How long the controls stay up while playing. |
| `defaultSpeed` | `number` | `1` | Starting playback rate. |
| `defaultSubtitles` | `boolean` | `false` | Turn on the first subtitle track the stream offers. |
| `defaultQuality` | `'auto' \| number` | `'auto'` | Starting quality cap, as a video height (720, 1080 ...). |
| `onSettingsChange` | `(settings: VideoPlayerSettings) => void` | | The viewer changed speed, subtitles or quality: `{ speed, subtitles, subtitleLanguage?, quality }`. |
| `haptics` | `(event: 'lock' \| 'unlock' \| 'seek') => void` | | Haptic moments: screen lock, unlock, double-tap seek. Wire to expo-haptics or anything else. |
| `onClose` | `() => void` | required | Back button and the error card's Close button. |

Types exported: `VideoPlayerProps`, `VideoPlayerSettings`, `VideoPlayerNextUp`, `VideoPlayerHapticEvent`, `VideoQuality`.

### `formatTime(seconds)`

`(seconds: number) => string`. `m:ss` under an hour, `h:mm:ss` above. Negative or non-finite values read as `0:00`.

## Features

| Area | What it does |
|---|---|
| Controls | Back, title, picture in picture; seek back / play-pause / seek forward; scrubber with buffered range and time left. Fade out after 5 s of playback, stay up while a menu or scrub is open. |
| Scrubber | Drag or tap anywhere on the track. A muted, low-resolution second player on the same stream shows the frame under your thumb with its time. |
| Gestures | Tap toggles controls. Double tap the left or right third to seek; keep tapping to add up (+10 s, +20 s ...) with a ripple. Vertical swipe on the left half sets screen brightness, right half sets volume, with a level meter. Pinch out to fill, pinch in to fit. |
| Menus | Speed (0.5x to 2x), subtitles (every track in the HLS manifest), quality (Auto or a cap at each resolution the stream offers, showing what Auto picked). |
| Lock | Hides everything and ignores gestures; a tap shows "Tap to unlock". |
| Skip intro | Titles can declare an intro range; a button jumps past it. |
| Resume | `onProgress` reports the position every 5 s, on pause and on close; pass it back as `startPosition` and the player resumes with a "Resuming at 4:17" toast. |
| Next up | In the last 12 s a card counts down and plays the next title (it can be cancelled). |

The example app adds the catalogue around it: "Continue watching" with time left (titles past 97 percent drop off), settings for accent colour, seek step, autoplay next and resume, all saved with AsyncStorage, and the orientation lock that keeps landscape between titles.

## How it works

- `src/VideoPlayer.tsx` owns one `useVideoPlayer` and listens to `timeUpdate` (every 250 ms), `sourceLoad` (duration and the stream's video and subtitle tracks), `statusChange`, `playingChange` and `playToEnd`. Time and buffered position go into shared values so the scrubber moves on the UI thread without re-rendering the screen.
- Taps are read from raw touch events on a surface view that sits below the controls, so a tap on a button never also toggles the overlay, and they use native timestamps so a busy JS thread cannot turn two taps into a double tap. Brightness, volume and pinch are Gesture Handler 3 gestures on the same surface.
- `src/Scrubber.tsx` seeks a second, muted player (capped at 480x270 with `maxResolution`) at most ten times a second while dragging and shows it in a small `VideoView` above the thumb.
- Quality caps the stream with `player.maxResolution`; subtitles set `player.subtitleTrack` from `availableSubtitleTracks`.
- Screen brightness set by the swipe is restored to the viewer's own level when the player closes.

## Run the example

```bash
yarn
yarn example ios
```

The example is OpenReel: a home screen with a featured title, "Continue watching" and "Open movies" rows, a settings sheet, and the player in landscape. Picture in picture and background audio need a development build (`yarn example expo run:ios`).

## Credits

Films by the Blender Foundation, used under Creative Commons: Sintel (CC BY 3.0, durian.blender.org), Tears of Steel (CC BY 3.0, mango.blender.org), Big Buck Bunny (CC BY 3.0, peach.blender.org), Elephants Dream (CC BY 2.5, orange.blender.org). Streams from public HLS test hosts (THEOplayer, Mux). Artwork is frames taken from the films.

## License

MIT © Asad Ali
