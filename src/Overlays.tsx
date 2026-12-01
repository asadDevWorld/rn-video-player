import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
  ZoomIn,
} from 'react-native-reanimated';

/** Half-moon ripple on the side that was double tapped, with the running total ("+30 s"). */
export function SeekRipple({
  side,
  amount,
}: {
  side: 'left' | 'right';
  amount: number;
}) {
  return (
    <Animated.View
      entering={FadeIn.duration(120)}
      exiting={FadeOut.duration(250)}
      pointerEvents="none"
      style={[
        styles.ripple,
        side === 'left' ? styles.rippleLeft : styles.rippleRight,
      ]}
    >
      <Animated.View
        key={amount}
        entering={ZoomIn.duration(180)}
        style={styles.rippleInner}
      >
        <MaterialIcons
          name={side === 'left' ? 'fast-rewind' : 'fast-forward'}
          size={34}
          color="#fff"
        />
        <Text
          style={styles.rippleText}
        >{`${side === 'left' ? '-' : '+'}${amount} s`}</Text>
      </Animated.View>
    </Animated.View>
  );
}

/** Vertical meter for brightness (left edge) or volume (right edge). */
export function LevelMeter({
  kind,
  level,
  accent,
  inset = 40,
}: {
  kind: 'brightness' | 'volume';
  level: number;
  accent: string;
  inset?: number;
}) {
  const icon =
    kind === 'brightness'
      ? 'brightness-6'
      : level === 0
        ? 'volume-off'
        : level < 0.5
          ? 'volume-down'
          : 'volume-up';
  return (
    <Animated.View
      entering={FadeIn.duration(120)}
      exiting={FadeOut.duration(300)}
      pointerEvents="none"
      style={[
        styles.meter,
        kind === 'brightness' ? { left: inset } : { right: inset },
      ]}
    >
      <MaterialIcons name={icon} size={22} color="#fff" />
      <View style={styles.meterTrack}>
        <View
          style={[
            styles.meterFill,
            { height: `${Math.round(level * 100)}%`, backgroundColor: accent },
          ]}
        />
      </View>
      <Text style={styles.meterText}>{Math.round(level * 100)}</Text>
    </Animated.View>
  );
}

/** Short message in the upper middle: "Resuming at 4:12", "Zoomed to fill". */
export function Toast({ text }: { text: string }) {
  return (
    <Animated.View
      entering={FadeInDown.duration(180)}
      exiting={FadeOut.duration(250)}
      pointerEvents="none"
      style={styles.toast}
    >
      <Text style={styles.toastText}>{text}</Text>
    </Animated.View>
  );
}

interface NextUpProps {
  name: string;
  /** Artwork for the next title, drawn in a 112 x 76 box. */
  poster?: ReactNode;
  seconds: number;
  accent: string;
  /** Distance from the bottom edge; raised above the scrubber while the controls are showing. */
  bottom: number;
  onPlay: () => void;
  onCancel: () => void;
}

/** "Next up" card in the last seconds of a title. */
export function NextUp({
  name,
  poster,
  seconds,
  accent,
  bottom,
  onPlay,
  onCancel,
}: NextUpProps) {
  return (
    <Animated.View
      entering={FadeInDown.springify().damping(20)}
      exiting={FadeOutDown.duration(200)}
      style={[styles.next, { bottom }]}
    >
      {poster ? <View style={styles.nextArt}>{poster}</View> : null}
      <View style={styles.nextBody}>
        <Text
          style={styles.nextLabel}
        >{`Next up in ${Math.max(0, Math.ceil(seconds))} s`}</Text>
        <Text style={styles.nextName} numberOfLines={1}>
          {name}
        </Text>
        <View style={styles.nextButtons}>
          <Pressable
            onPress={onPlay}
            style={[styles.nextPlay, { backgroundColor: accent }]}
            accessibilityRole="button"
          >
            <MaterialIcons name="play-arrow" size={20} color="#fff" />
            <Text style={styles.nextPlayText}>Play now</Text>
          </Pressable>
          <Pressable
            onPress={onCancel}
            style={styles.nextCancel}
            accessibilityRole="button"
          >
            <Text style={styles.nextCancelText}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}

/** Rounded pill button used for "Skip intro" and "Unlock". */
export function Pill({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Animated.View
      entering={FadeIn.duration(180)}
      exiting={FadeOut.duration(180)}
    >
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.pill, pressed && styles.pillPressed]}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <MaterialIcons name={icon} size={20} color="#fff" />
        <Text style={styles.pillText}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ripple: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '38%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  rippleLeft: {
    left: 0,
    borderTopRightRadius: 9999,
    borderBottomRightRadius: 9999,
  },
  rippleRight: {
    right: 0,
    borderTopLeftRadius: 9999,
    borderBottomLeftRadius: 9999,
  },
  rippleInner: { alignItems: 'center' },
  rippleText: { color: '#fff', fontWeight: '800', fontSize: 16, marginTop: 4 },
  meter: {
    position: 'absolute',
    top: '22%',
    bottom: '22%',
    width: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 8,
  },
  meterTrack: {
    flex: 1,
    width: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  meterFill: { width: '100%', borderRadius: 3 },
  meterText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  toast: {
    position: 'absolute',
    top: 70,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  toastText: { color: '#fff', fontWeight: '600' },
  next: {
    position: 'absolute',
    right: 36,
    width: 320,
    flexDirection: 'row',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(20,20,24,0.95)',
  },
  nextArt: { width: 112, height: 76, overflow: 'hidden' },
  nextBody: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
    justifyContent: 'space-between',
  },
  nextLabel: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 12,
    fontWeight: '600',
  },
  nextName: { color: '#fff', fontWeight: '800', fontSize: 15 },
  nextButtons: { flexDirection: 'row', gap: 8 },
  nextPlay: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 2,
  },
  nextPlayText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  nextCancel: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  nextCancelText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.8)',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  pillPressed: { backgroundColor: 'rgba(255,255,255,0.2)' },
  pillText: { color: '#fff', fontWeight: '700' },
});
