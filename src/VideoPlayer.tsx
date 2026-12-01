import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Brightness from 'expo-brightness';
import {
  VideoView,
  useVideoPlayer,
  type ContentType,
  type SubtitleTrack,
  type VideoContentFit,
  type VideoPlayerStatus,
  type VideoTrack,
} from 'expo-video';
import { MaterialIcons } from '@expo/vector-icons';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  FadeOut,
  runOnJS,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { clamp, formatTime, useLatest } from './util';
import { OptionsSheet, type Option } from './OptionsSheet';
import { LevelMeter, NextUp, Pill, SeekRipple, Toast } from './Overlays';
import { Scrubber } from './Scrubber';

/** Haptic moments the player reports. Wire them to expo-haptics or any other engine. */
export type VideoPlayerHapticEvent = 'lock' | 'unlock' | 'seek';

/** Quality cap: `'auto'` or the maximum video height in pixels (720, 1080 ...). */
export type VideoQuality = 'auto' | number;

/** The viewer's menu choices, reported by `onSettingsChange`. */
export interface VideoPlayerSettings {
  /** Playback rate, 1 is normal speed. */
  speed: number;
  /** Whether a subtitle track is on. */
  subtitles: boolean;
  /** Language of the subtitle track that is on, when the stream names one. */
  subtitleLanguage?: string;
  quality: VideoQuality;
}

/** The title offered in the "Next up" card and by the Next button. */
export interface VideoPlayerNextUp {
  title: string;
  /** Artwork drawn in the card (112 x 76). Any element, e.g. an expo-image `Image` with `absoluteFill`. */
  poster?: ReactNode;
}

export interface VideoPlayerProps {
  /** HLS (or progressive) URL. */
  source: string;
  /** How expo-video should read `source`. Defaults to `'auto'` (by file extension). */
  contentType?: ContentType;
  title: string;
  subtitle?: string;
  /** Full-screen element drawn until the stream has loaded, e.g. the title artwork. */
  poster?: ReactNode;
  /** Resume position in seconds. Ignored when within 5 s of the start or 20 s of the end. */
  startPosition?: number;
  /** Opening titles range in seconds; shows "Skip intro" inside it. */
  intro?: [number, number];
  /** Called when the viewer taps "Skip intro". */
  onSkipIntro?: () => void;
  /** Enables the Next button and the "Next up" card. */
  nextUp?: VideoPlayerNextUp;
  /** Called by the Next button, "Play now", and at the end when `autoplayNext` is on. */
  onNext?: () => void;
  /** The "Next up" card shows in the last this many seconds. */
  nextUpCountdown?: number;
  accent?: string;
  /** Seconds moved by the skip buttons and double taps. */
  seekStep?: number;
  speeds?: number[];
  autoplayNext?: boolean;
  /** How long the controls stay up after the last touch while playing. */
  autoHideMs?: number;
  /** Starting playback rate. */
  defaultSpeed?: number;
  /** Turn on the first subtitle track the stream offers. */
  defaultSubtitles?: boolean;
  /** Starting quality cap. */
  defaultQuality?: VideoQuality;
  /** Called when the viewer changes speed, subtitles or quality in the menus. */
  onSettingsChange?: (settings: VideoPlayerSettings) => void;
  /** Called for haptic moments: screen lock, unlock, double-tap seek. */
  haptics?: (event: VideoPlayerHapticEvent) => void;
  /** Back button and the error card's Close button. */
  onClose: () => void;
  /** Called every 5 s of playback, on pause and on close. */
  onProgress?: (position: number, duration: number) => void;
  /** Called when the title plays to the end. */
  onEnd?: () => void;
}

type Menu = 'speed' | 'subtitles' | 'quality';
type Ripple = { side: 'left' | 'right'; amount: number };
type Meter = { kind: 'brightness' | 'volume'; level: number };

const DOUBLE_TAP_MS = 260;
const DEFAULT_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

const STEP_ICONS: Record<
  number,
  [keyof typeof MaterialIcons.glyphMap, keyof typeof MaterialIcons.glyphMap]
> = {
  5: ['replay-5', 'forward-5'],
  10: ['replay-10', 'forward-10'],
  30: ['replay-30', 'forward-30'],
};

/** A full-screen streaming player: custom controls, gestures and menus over expo-video. */
export function VideoPlayer({
  source,
  contentType = 'auto',
  title,
  subtitle,
  poster,
  startPosition,
  intro,
  onSkipIntro,
  nextUp,
  onNext,
  nextUpCountdown = 12,
  accent = '#E11D48',
  seekStep = 10,
  speeds = DEFAULT_SPEEDS,
  autoplayNext = true,
  autoHideMs = 5000,
  defaultSpeed = 1,
  defaultSubtitles = false,
  defaultQuality = 'auto',
  onSettingsChange,
  haptics,
  onClose,
  onProgress,
  onEnd,
}: VideoPlayerProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const side = Math.max(insets.left, insets.right, 20);
  const videoRef = useRef<VideoView>(null);
  const initialHeight = defaultQuality === 'auto' ? null : defaultQuality;

  const player = useVideoPlayer({ uri: source, contentType }, (p) => {
    p.timeUpdateEventInterval = 0.25;
    if (defaultSpeed !== 1) {
      p.playbackRate = defaultSpeed;
    }
    if (initialHeight) {
      p.maxResolution = {
        width: Math.round((initialHeight * 16) / 9),
        height: initialHeight,
      };
    }
    p.play();
  });
  // A second, muted, low-resolution player on the same stream draws the scrub preview frame.
  const preview = useVideoPlayer({ uri: source, contentType }, (p) => {
    p.muted = true;
    p.maxResolution = { width: 480, height: 270 };
  });

  const time = useSharedValue(0);
  const buffered = useSharedValue(0);
  const brightness = useSharedValue(0.5);
  const volume = useSharedValue(1);
  const [second, setSecond] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState<VideoPlayerStatus>('loading');
  const [controls, setControls] = useState(true);
  const [scrubbing, setScrubbing] = useState(false);
  const [locked, setLocked] = useState(false);
  const [unlockHint, setUnlockHint] = useState(false);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [rate, setRate] = useState(defaultSpeed);
  const [fit, setFit] = useState<VideoContentFit>('contain');
  const [subtitleTracks, setSubtitleTracks] = useState<SubtitleTrack[]>([]);
  const [subtitleIndex, setSubtitleIndex] = useState(-1);
  const [heights, setHeights] = useState<number[]>([]);
  const [maxHeight, setMaxHeight] = useState<number | null>(initialHeight);
  const [currentHeight, setCurrentHeight] = useState<number | null>(null);
  const [ripple, setRipple] = useState<Ripple | null>(null);
  const [meter, setMeter] = useState<Meter | null>(null);
  const [toast, setToast] = useState<{ text: string; id: number } | null>(null);
  const [nextCancelled, setNextCancelled] = useState(false);

  const lastTime = useRef(0);
  const lastSaved = useRef(0);
  const resumed = useRef(false);
  const originalBrightness = useRef<number | null>(null);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const later = (key: string, ms: number, fn: () => void) => {
    clearTimeout(timers.current[key]);
    timers.current[key] = setTimeout(fn, ms);
  };

  const showToast = useLatest((text: string) => {
    setToast({ text, id: Date.now() });
    later('toast', 1800, () => setToast(null));
  });

  // ---- progress and resume ----
  const save = useLatest(() => {
    if (duration > 0) {
      lastSaved.current = lastTime.current;
      onProgress?.(lastTime.current, duration);
    }
  });

  const resume = useLatest((d: number) => {
    if (resumed.current) {
      return;
    }
    resumed.current = true;
    if (startPosition && startPosition > 5 && startPosition < d - 20) {
      player.currentTime = startPosition;
      time.value = startPosition;
      lastTime.current = startPosition;
      setSecond(Math.floor(startPosition));
      showToast(`Resuming at ${formatTime(startPosition)}`);
    }
  });

  const readTracks = useLatest(
    (videoTracks: VideoTrack[], subtitles: SubtitleTrack[]) => {
      const hs = Array.from(
        new Set(videoTracks.map((t) => t.size.height).filter((h) => h > 0))
      ).sort((a, b) => b - a);
      setHeights(hs);
      setSubtitleTracks(subtitles);
    }
  );

  // Turns on the first subtitle track once, when `defaultSubtitles` asks for it.
  const subtitlesApplied = useRef(false);
  const applyDefaultSubtitles = useLatest((subtitles: SubtitleTrack[]) => {
    if (
      !defaultSubtitles ||
      subtitlesApplied.current ||
      subtitles.length === 0
    ) {
      return;
    }
    subtitlesApplied.current = true;
    player.subtitleTrack = subtitles[0] ?? null;
    setSubtitleIndex(0);
  });

  const ended = useLatest(() => {
    save();
    onEnd?.();
    if (nextUp && onNext && autoplayNext && !nextCancelled) {
      onNext();
    } else {
      setControls(true);
    }
  });

  useEffect(() => {
    const subs = [
      player.addListener('playingChange', ({ isPlaying }) => {
        setPlaying(isPlaying);
        if (!isPlaying) {
          save();
        }
      }),
      player.addListener('statusChange', ({ status: s }) => setStatus(s)),
      player.addListener('timeUpdate', ({ currentTime, bufferedPosition }) => {
        time.value = currentTime;
        buffered.value = bufferedPosition;
        lastTime.current = currentTime;
        const s = Math.floor(currentTime);
        setSecond((prev) => (prev === s ? prev : s));
        if (Math.abs(currentTime - lastSaved.current) >= 5) {
          save();
        }
      }),
      player.addListener('sourceLoad', (e) => {
        setDuration(e.duration);
        readTracks(e.availableVideoTracks, e.availableSubtitleTracks);
        applyDefaultSubtitles(e.availableSubtitleTracks);
        resume(e.duration);
      }),
      player.addListener(
        'availableSubtitleTracksChange',
        ({ availableSubtitleTracks }) => {
          setSubtitleTracks(availableSubtitleTracks);
          applyDefaultSubtitles(availableSubtitleTracks);
        }
      ),
      player.addListener('videoTrackChange', ({ videoTrack }) =>
        setCurrentHeight(videoTrack?.size.height ?? null)
      ),
      player.addListener('playToEnd', () => ended()),
    ];
    return () => subs.forEach((s) => s.remove());
  }, [
    player,
    time,
    buffered,
    save,
    resume,
    readTracks,
    applyDefaultSubtitles,
    ended,
  ]);

  // Save on close; restore the screen brightness the viewer had before.
  useEffect(() => {
    Brightness.getBrightnessAsync()
      .then((b) => {
        originalBrightness.current = b;
        brightness.value = b;
      })
      .catch(() => undefined);
    const t = timers.current;
    return () => {
      save();
      Object.values(t).forEach(clearTimeout);
      if (originalBrightness.current !== null) {
        Brightness.setBrightnessAsync(originalBrightness.current).catch(
          () => undefined
        );
      }
    };
    // brightness and save are stable (a shared value and a useLatest function), so this runs once.
  }, [brightness, save]);

  // ---- controls visibility ----
  useEffect(() => {
    clearTimeout(timers.current.hide);
    if (controls && playing && !menu && !scrubbing) {
      later('hide', autoHideMs, () => setControls(false));
    }
  }, [controls, playing, menu, scrubbing, autoHideMs]);

  const poke = useLatest(() => {
    setControls(true);
    if (playing && !menu && !scrubbing) {
      later('hide', autoHideMs, () => setControls(false));
    }
  });

  // ---- actions ----
  const togglePlay = useLatest(() => {
    if (player.playing) {
      player.pause();
    } else if (duration > 0 && lastTime.current >= duration - 0.5) {
      player.replay();
    } else {
      player.play();
    }
    poke();
  });

  const seekBy = useLatest((seconds: number) => {
    player.seekBy(seconds);
    time.value = clamp(
      time.value + seconds,
      0,
      duration || Number.MAX_SAFE_INTEGER
    );
    poke();
  });

  const seekTo = useLatest((seconds: number) => {
    player.currentTime = seconds;
    time.value = seconds;
    lastTime.current = seconds;
    setScrubbing(false);
    poke();
  });

  const startPip = useLatest(() => {
    const view = videoRef.current;
    if (!view) {
      return;
    }
    view
      .startPictureInPicture()
      .catch(() => showToast('Picture in picture is not available here'));
  });

  const lock = useLatest(() => {
    setLocked(true);
    setControls(false);
    setMenu(null);
    haptics?.('lock');
    showToast('Screen locked');
  });

  const unlock = useLatest(() => {
    setLocked(false);
    setUnlockHint(false);
    haptics?.('unlock');
    poke();
  });

  const openMenu = useLatest((m: Menu) => {
    if (m === 'subtitles') {
      setSubtitleTracks(player.availableSubtitleTracks);
    }
    if (m === 'quality') {
      readTracks(player.availableVideoTracks, player.availableSubtitleTracks);
      setCurrentHeight(player.videoTrack?.size.height ?? null);
    }
    setMenu(m);
  });

  // ---- gestures ----
  const lockedSv = useSharedValue(false);
  const widthSv = useSharedValue(width);
  const heightSv = useSharedValue(height);
  useEffect(() => {
    lockedSv.value = locked;
    widthSv.value = width;
    heightSv.value = height;
  }, [locked, width, height, lockedSv, widthSv, heightSv]);

  const onSingleTap = useLatest(() => {
    if (locked) {
      setUnlockHint(true);
      later('unlock', 4000, () => setUnlockHint(false));
    } else if (controls) {
      setControls(false);
    } else {
      poke();
    }
  });

  const onDoubleTap = useLatest((x: number) => {
    if (locked) {
      return;
    }
    if (x > width / 3 && x < (width * 2) / 3) {
      togglePlay();
      return;
    }
    const s: Ripple['side'] = x <= width / 3 ? 'left' : 'right';
    seekBy(s === 'left' ? -seekStep : seekStep);
    haptics?.('seek');
    setRipple((prev) => ({
      side: s,
      amount: prev && prev.side === s ? prev.amount + seekStep : seekStep,
    }));
    later('ripple', 750, () => setRipple(null));
  });

  const panSide = useSharedValue(0);
  const panStart = useSharedValue(0);
  const lastBrightnessWrite = useRef(0);
  const applyLevel = useLatest((kind: Meter['kind'], level: number) => {
    setMeter({ kind, level });
    clearTimeout(timers.current.meter);
    if (kind === 'volume') {
      player.volume = level;
      return;
    }
    const now = Date.now();
    if (now - lastBrightnessWrite.current > 40) {
      lastBrightnessWrite.current = now;
      Brightness.setBrightnessAsync(level).catch(() => undefined);
    }
  });
  const endLevel = useLatest(() => later('meter', 1200, () => setMeter(null)));

  const pinchScale = useSharedValue(1);
  const onPinchEnd = useLatest((scale: number) => {
    if (locked) {
      return;
    }
    if (scale > 1.08 && fit !== 'cover') {
      setFit('cover');
      showToast('Zoomed to fill');
    } else if (scale < 0.92 && fit !== 'contain') {
      setFit('contain');
      showToast('Fit to screen');
    }
  });

  // Taps are read from raw touch events on the surface rather than a tap gesture or a Pressable:
  // touches on the controls never reach this view (it is a sibling below them), and raw touch events
  // do not claim the JS responder, so the brightness / volume pan still runs. A first tap
  // waits DOUBLE_TAP_MS for a second; after a double tap on a side, further single taps on that side
  // keep seeking (like the big streaming apps) until the ripple fades.
  const lastTap = useRef<{ at: number; x: number } | null>(null);
  const touchStart = useRef<{ at: number; x: number; y: number } | null>(null);
  const onSurfaceTouchStart = (e: GestureResponderEvent) => {
    const t = e.nativeEvent;
    // Native timestamps, not Date.now(): if the JS thread is busy, two separate taps can be handled
    // back to back, and wall-clock timing would read them as a double tap.
    touchStart.current =
      t.touches.length === 1
        ? { at: t.timestamp, x: t.pageX, y: t.pageY }
        : null;
  };
  const onSurfaceTouchEnd = (e: GestureResponderEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    const t = e.nativeEvent;
    if (
      start &&
      t.timestamp - start.at < 300 &&
      Math.hypot(t.pageX - start.x, t.pageY - start.y) < 10
    ) {
      onSurfacePress(t.pageX, t.timestamp);
    }
  };
  const seekSideUntil = useRef<{ side: Ripple['side']; until: number } | null>(
    null
  );
  const onSurfacePress = (x: number, now: number) => {
    const sideOf: Ripple['side'] | null =
      x <= width / 3 ? 'left' : x >= (width * 2) / 3 ? 'right' : null;
    const streak = seekSideUntil.current;
    if (!locked && streak && now < streak.until && sideOf === streak.side) {
      onDoubleTap(x);
      seekSideUntil.current = { side: streak.side, until: now + 700 };
      return;
    }
    const prev = lastTap.current;
    if (
      prev &&
      now - prev.at < DOUBLE_TAP_MS &&
      Math.abs(prev.x - x) < width / 3
    ) {
      clearTimeout(timers.current.tap);
      lastTap.current = null;
      onDoubleTap(x);
      if (sideOf) {
        seekSideUntil.current = { side: sideOf, until: now + 700 };
      }
      return;
    }
    lastTap.current = { at: now, x };
    later('tap', DOUBLE_TAP_MS, () => {
      lastTap.current = null;
      onSingleTap();
    });
  };
  const levelPan = usePanGesture({
    activeOffsetY: [-12, 12],
    failOffsetX: [-24, 24],
    onBegin: (e) => {
      'worklet';
      panSide.value = e.x < widthSv.value / 2 ? 0 : 1;
      panStart.value = panSide.value === 0 ? brightness.value : volume.value;
    },
    onUpdate: (e) => {
      'worklet';
      if (lockedSv.value) {
        return;
      }
      const level = clamp(
        panStart.value - e.translationY / (heightSv.value * 0.6),
        0,
        1
      );
      if (panSide.value === 0) {
        brightness.value = level;
      } else {
        volume.value = level;
      }
      runOnJS(applyLevel)(
        panSide.value === 0 ? 'brightness' : 'volume',
        Math.round(level * 100) / 100
      );
    },
    onFinalize: () => {
      'worklet';
      runOnJS(endLevel)();
    },
  });
  const pinch = usePinchGesture({
    onUpdate: (e) => {
      'worklet';
      pinchScale.value = e.scale;
    },
    onFinalize: () => {
      'worklet';
      runOnJS(onPinchEnd)(pinchScale.value);
      pinchScale.value = 1;
    },
  });
  const surface = useSimultaneousGestures(pinch, levelPan);

  // ---- menus ----
  const speedOptions: Option[] = speeds.map((r) => ({
    key: String(r),
    label: r === 1 ? 'Normal' : `${r}x`,
  }));
  const subtitleOptions: Option[] = [
    { key: '-1', label: 'Off' },
    ...subtitleTracks.map((t, i) => ({
      key: String(i),
      label: t.label || t.language || `Track ${i + 1}`,
      detail: t.language,
    })),
  ];
  const qualityOptions: Option[] = [
    {
      key: 'auto',
      label: 'Auto',
      detail: currentHeight ? `now ${currentHeight}p` : undefined,
    },
    ...heights.map((h) => ({
      key: String(h),
      label: `${h}p`,
      detail: h >= 1080 ? 'Full HD' : h >= 720 ? 'HD' : undefined,
    })),
  ];

  const selectOption = (key: string) => {
    let speed = rate;
    let track = subtitleIndex;
    let quality = maxHeight;
    if (menu === 'speed') {
      speed = Number(key);
      player.playbackRate = speed;
      setRate(speed);
    } else if (menu === 'subtitles') {
      track = Number(key);
      player.subtitleTrack =
        track >= 0 ? (subtitleTracks[track] ?? null) : null;
      setSubtitleIndex(track);
    } else if (menu === 'quality') {
      quality = key === 'auto' ? null : Number(key);
      player.maxResolution = quality
        ? { width: Math.round((quality * 16) / 9), height: quality }
        : null;
      setMaxHeight(quality);
      showToast(
        quality ? `Quality capped at ${quality}p` : 'Quality set to Auto'
      );
    }
    setMenu(null);
    poke();
    onSettingsChange?.({
      speed,
      subtitles: track >= 0,
      subtitleLanguage:
        track >= 0 ? subtitleTracks[track]?.language || undefined : undefined,
      quality: quality ?? 'auto',
    });
  };

  const remaining = Math.max(0, duration - second);
  const inIntro = !!intro && second >= intro[0] && second < intro[1] - 1;
  const showNextUp =
    !!nextUp &&
    autoplayNext &&
    !nextCancelled &&
    duration > 0 &&
    second > 0 &&
    remaining <= nextUpCountdown &&
    !locked;
  const playNext = () => onNext?.();
  const [back, fwd] =
    STEP_ICONS[seekStep] ?? (['fast-rewind', 'fast-forward'] as const);

  return (
    <View style={styles.root}>
      <StatusBar hidden />
      <VideoView
        ref={videoRef}
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit={fit}
        nativeControls={false}
        allowsPictureInPicture
      />
      {poster && status === 'loading' && duration === 0 ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {poster}
        </View>
      ) : null}
      <GestureDetector gesture={surface}>
        <View
          style={StyleSheet.absoluteFill}
          collapsable={false}
          onTouchStart={onSurfaceTouchStart}
          onTouchEnd={onSurfaceTouchEnd}
        />
      </GestureDetector>

      {ripple ? <SeekRipple side={ripple.side} amount={ripple.amount} /> : null}
      {meter ? (
        <LevelMeter
          kind={meter.kind}
          level={meter.level}
          accent={accent}
          inset={side + 12}
        />
      ) : null}
      {status === 'loading' ? (
        <ActivityIndicator
          size="large"
          color="#fff"
          style={styles.spinner}
          pointerEvents="none"
        />
      ) : null}

      {controls && !locked ? (
        <Animated.View
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(220)}
          style={StyleSheet.absoluteFill}
          pointerEvents="box-none"
        >
          <View style={styles.dim} pointerEvents="none" />
          <LinearGradient
            colors={['rgba(0,0,0,0.75)', 'transparent']}
            style={styles.topShade}
            pointerEvents="none"
          />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.85)']}
            style={styles.bottomShade}
            pointerEvents="none"
          />

          <View style={[styles.top, { paddingHorizontal: side }]}>
            <IconButton icon="arrow-back" label="Back" onPress={onClose} />
            <View style={styles.titles}>
              <Text style={styles.title} numberOfLines={1}>
                {title}
              </Text>
              {subtitle ? (
                <Text style={styles.subtitle} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <IconButton
              icon="picture-in-picture-alt"
              label="Picture in picture"
              onPress={startPip}
            />
          </View>

          <View style={styles.center} pointerEvents="box-none">
            <IconButton
              icon={back}
              size={46}
              label={`Back ${seekStep} seconds`}
              onPress={() => seekBy(-seekStep)}
            />
            <Pressable
              onPress={togglePlay}
              style={styles.playButton}
              accessibilityRole="button"
              accessibilityLabel={playing ? 'Pause' : 'Play'}
            >
              <MaterialIcons
                name={playing ? 'pause' : 'play-arrow'}
                size={64}
                color="#fff"
              />
            </Pressable>
            <IconButton
              icon={fwd}
              size={46}
              label={`Forward ${seekStep} seconds`}
              onPress={() => seekBy(seekStep)}
            />
          </View>

          <View
            style={[
              styles.bottom,
              {
                paddingHorizontal: side,
                paddingBottom: Math.max(insets.bottom, 14),
              },
            ]}
          >
            <View style={styles.scrubRow}>
              <Scrubber
                time={time}
                buffered={buffered}
                duration={duration}
                accent={accent}
                preview={preview}
                onScrubStart={() => setScrubbing(true)}
                onSeek={seekTo}
              />
              <Text
                style={styles.remaining}
              >{`-${formatTime(remaining)}`}</Text>
            </View>
            <View style={styles.buttons}>
              <BarButton
                icon="speed"
                label={`Speed (${rate}x)`}
                onPress={() => openMenu('speed')}
              />
              <BarButton icon="lock-outline" label="Lock" onPress={lock} />
              <BarButton
                icon="subtitles"
                label={
                  subtitleIndex >= 0 ? 'Subtitles on' : 'Audio & Subtitles'
                }
                onPress={() => openMenu('subtitles')}
              />
              <BarButton
                icon="high-quality"
                label={maxHeight ? `${maxHeight}p` : 'Quality'}
                onPress={() => openMenu('quality')}
              />
              {nextUp ? (
                <BarButton icon="skip-next" label="Next" onPress={playNext} />
              ) : null}
            </View>
          </View>
        </Animated.View>
      ) : null}

      {inIntro && !locked && !menu ? (
        <View
          style={[
            styles.skip,
            { right: side + 16, bottom: controls ? 120 : 40 },
          ]}
        >
          <Pill
            icon="skip-next"
            label="Skip intro"
            onPress={() => {
              if (intro) {
                seekTo(intro[1]);
                onSkipIntro?.();
              }
            }}
          />
        </View>
      ) : null}

      {showNextUp && nextUp ? (
        <NextUp
          name={nextUp.title}
          poster={nextUp.poster}
          seconds={remaining}
          accent={accent}
          bottom={controls ? 96 : 36}
          onPlay={playNext}
          onCancel={() => setNextCancelled(true)}
        />
      ) : null}

      {locked && unlockHint ? (
        <View style={styles.unlock}>
          <Pill icon="lock-open" label="Tap to unlock" onPress={unlock} />
        </View>
      ) : null}

      {toast ? <Toast key={toast.id} text={toast.text} /> : null}

      {status === 'error' ? (
        <View style={styles.error}>
          <MaterialIcons name="wifi-off" size={36} color="#fff" />
          <Text style={styles.errorText}>This title could not be played.</Text>
          <View style={styles.errorButtons}>
            <Pressable
              onPress={() => {
                player.replace({ uri: source, contentType });
                player.play();
              }}
              style={[styles.errorButton, { backgroundColor: accent }]}
            >
              <Text style={styles.errorButtonText}>Try again</Text>
            </Pressable>
            <Pressable onPress={onClose} style={styles.errorButton}>
              <Text style={styles.errorButtonText}>Close</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {menu ? (
        <OptionsSheet
          title={
            menu === 'speed'
              ? 'Playback speed'
              : menu === 'subtitles'
                ? 'Subtitles'
                : 'Quality'
          }
          options={
            menu === 'speed'
              ? speedOptions
              : menu === 'subtitles'
                ? subtitleOptions
                : qualityOptions
          }
          selected={
            menu === 'speed'
              ? String(rate)
              : menu === 'subtitles'
                ? String(subtitleIndex)
                : maxHeight
                  ? String(maxHeight)
                  : 'auto'
          }
          empty={
            menu === 'subtitles' ? 'This title has no subtitles.' : undefined
          }
          accent={accent}
          onSelect={selectOption}
          onClose={() => {
            setMenu(null);
            poke();
          }}
        />
      ) : null}
    </View>
  );
}

function IconButton({
  icon,
  label,
  onPress,
  size = 28,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  onPress: () => void;
  size?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <MaterialIcons name={icon} size={size} color="#fff" />
    </Pressable>
  );
}

function BarButton({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.barButton, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <MaterialIcons name={icon} size={22} color="#fff" />
      <Text style={styles.barLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  spinner: { position: 'absolute', alignSelf: 'center', top: '45%' },
  dim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  topShade: { position: 'absolute', top: 0, left: 0, right: 0, height: 120 },
  bottomShade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 170,
  },
  top: { flexDirection: 'row', alignItems: 'center', paddingTop: 14, gap: 12 },
  titles: { flex: 1, alignItems: 'center' },
  title: { color: '#fff', fontSize: 17, fontWeight: '800' },
  subtitle: { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 2 },
  center: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 64,
  },
  playButton: {
    width: 84,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  scrubRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  remaining: {
    color: '#fff',
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
    minWidth: 56,
    textAlign: 'right',
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 28,
    marginTop: 6,
  },
  barButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  barLabel: { color: '#fff', fontWeight: '600', fontSize: 13 },
  iconButton: { padding: 6, borderRadius: 24 },
  pressed: { opacity: 0.6 },
  skip: { position: 'absolute' },
  unlock: { position: 'absolute', alignSelf: 'center', top: '42%' },
  error: {
    position: 'absolute',
    alignSelf: 'center',
    top: '30%',
    alignItems: 'center',
    padding: 24,
    borderRadius: 14,
    backgroundColor: 'rgba(20,20,24,0.95)',
    gap: 10,
  },
  errorText: { color: '#fff', fontWeight: '600' },
  errorButtons: { flexDirection: 'row', gap: 10, marginTop: 6 },
  errorButton: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  errorButtonText: { color: '#fff', fontWeight: '700' },
});
