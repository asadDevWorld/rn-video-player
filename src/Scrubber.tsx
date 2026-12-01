import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { VideoView, type VideoPlayer } from 'expo-video';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { clamp, formatTime, useLatest } from './util';

const PREVIEW_W = 176;
const PREVIEW_H = 99;

interface Props {
  time: SharedValue<number>;
  buffered: SharedValue<number>;
  duration: number;
  accent: string;
  /** A muted, low-resolution player on the same stream, seeked while dragging to show the frame. */
  preview: VideoPlayer;
  onScrubStart: () => void;
  onSeek: (seconds: number) => void;
}

/** Track, buffered range and thumb. Drag (or tap) anywhere on it; a preview frame follows the thumb. */
export function Scrubber({
  time,
  buffered,
  duration,
  accent,
  preview,
  onScrubStart,
  onSeek,
}: Props) {
  const width = useSharedValue(1);
  const dragging = useSharedValue(0);
  const fraction = useSharedValue(0);
  const durationSv = useSharedValue(duration);
  useEffect(() => {
    durationSv.value = duration;
  }, [duration, durationSv]);
  const [previewTime, setPreviewTime] = useState(0);
  const lastSeek = useRef(0);

  const start = useLatest(() => onScrubStart());
  const scrubTo = useLatest((f: number) => {
    const t = f * duration;
    setPreviewTime(t);
    // Seeking the preview player on every frame floods it; ten times a second is plenty.
    const now = Date.now();
    if (now - lastSeek.current > 100) {
      lastSeek.current = now;
      preview.currentTime = t;
    }
  });
  const commit = useLatest((f: number) => {
    preview.currentTime = f * duration;
    onSeek(f * duration);
  });

  const pan = usePanGesture({
    activeOffsetX: [-2, 2],
    hitSlop: { top: 18, bottom: 18 },
    onBegin: (e) => {
      'worklet';
      dragging.value = withTiming(1, { duration: 120 });
      fraction.value = clamp(e.x / width.value, 0, 1);
      runOnJS(start)();
      runOnJS(scrubTo)(fraction.value);
    },
    onUpdate: (e) => {
      'worklet';
      fraction.value = clamp(e.x / width.value, 0, 1);
      runOnJS(scrubTo)(fraction.value);
    },
    onFinalize: () => {
      'worklet';
      runOnJS(commit)(fraction.value);
      dragging.value = withTiming(0, { duration: 160 });
    },
  });

  const shown = useAnimatedStyle(() => {
    const d = durationSv.value || 1;
    return {
      width:
        (dragging.value > 0 ? fraction.value : Math.min(1, time.value / d)) *
        width.value,
    };
  });
  const bufferedStyle = useAnimatedStyle(() => ({
    width: Math.min(1, buffered.value / (durationSv.value || 1)) * width.value,
  }));
  const thumb = useAnimatedStyle(() => {
    const d = durationSv.value || 1;
    const f = dragging.value > 0 ? fraction.value : Math.min(1, time.value / d);
    return {
      transform: [
        { translateX: f * width.value - 8 },
        { scale: 1 + dragging.value * 0.5 },
      ],
    };
  });
  const previewStyle = useAnimatedStyle(() => ({
    opacity: dragging.value,
    transform: [
      {
        translateX: clamp(
          fraction.value * width.value - PREVIEW_W / 2,
          0,
          width.value - PREVIEW_W
        ),
      },
      { translateY: (1 - dragging.value) * 8 },
    ],
  }));

  const onLayout = (e: LayoutChangeEvent) => {
    width.value = e.nativeEvent.layout.width;
  };

  return (
    <View style={styles.root}>
      <Animated.View
        style={[styles.preview, previewStyle]}
        pointerEvents="none"
      >
        <View style={styles.previewFrame}>
          <VideoView
            player={preview}
            nativeControls={false}
            contentFit="cover"
            style={StyleSheet.absoluteFill}
          />
        </View>
        <Text style={styles.previewTime}>{formatTime(previewTime)}</Text>
      </Animated.View>
      <GestureDetector gesture={pan}>
        <View
          style={styles.hit}
          onLayout={onLayout}
          accessibilityRole="adjustable"
          accessibilityLabel="Seek"
        >
          <View style={styles.track} />
          <Animated.View style={[styles.buffered, bufferedStyle]} />
          <Animated.View
            style={[styles.fill, { backgroundColor: accent }, shown]}
          />
          <Animated.View
            style={[styles.thumb, { backgroundColor: accent }, thumb]}
          />
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hit: { height: 24, justifyContent: 'center' },
  track: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  buffered: {
    position: 'absolute',
    left: 0,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  fill: { position: 'absolute', left: 0, height: 4, borderRadius: 2 },
  thumb: {
    position: 'absolute',
    left: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  preview: {
    position: 'absolute',
    bottom: 30,
    left: 0,
    width: PREVIEW_W,
    alignItems: 'center',
  },
  previewFrame: {
    width: PREVIEW_W,
    height: PREVIEW_H,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#000',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.9)',
  },
  previewTime: {
    color: '#fff',
    fontWeight: '700',
    marginTop: 6,
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowRadius: 4,
  },
});
