import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Animated, {
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ACCENTS, SEEK_STEPS, type Prefs } from '../storage';

interface Props {
  prefs: Prefs;
  onChange: (prefs: Prefs) => void;
  onClose: () => void;
}

/** Bottom sheet with the player options a host app would expose. */
export function SettingsSheet({ prefs, onChange, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const set = <K extends keyof Prefs>(key: K, value: Prefs[K]) =>
    onChange({ ...prefs, [key]: value });
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View
        entering={FadeIn.duration(180)}
        exiting={FadeOut.duration(180)}
        style={StyleSheet.absoluteFill}
      >
        <Pressable
          style={[StyleSheet.absoluteFill, styles.backdrop]}
          onPress={onClose}
          accessibilityLabel="Close settings"
        />
      </Animated.View>
      <Animated.View
        entering={SlideInDown.springify().damping(22)}
        exiting={SlideOutDown.duration(200)}
        style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}
      >
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.title}>Player settings</Text>
          <Pressable
            onPress={onClose}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <MaterialIcons name="close" size={24} color="#fff" />
          </Pressable>
        </View>

        <Text style={styles.label}>Accent colour</Text>
        <View style={styles.swatches}>
          {ACCENTS.map((c) => (
            <Pressable
              key={c}
              onPress={() => set('accent', c)}
              style={[
                styles.swatch,
                { backgroundColor: c },
                prefs.accent === c && styles.swatchActive,
              ]}
              accessibilityRole="radio"
              accessibilityState={{ checked: prefs.accent === c }}
              accessibilityLabel={`Accent ${c}`}
            />
          ))}
        </View>

        <Text style={styles.label}>Skip and double-tap step</Text>
        <View style={styles.segments}>
          {SEEK_STEPS.map((s) => (
            <Pressable
              key={s}
              onPress={() => set('seekStep', s)}
              style={[
                styles.segment,
                prefs.seekStep === s && { backgroundColor: prefs.accent },
              ]}
              accessibilityRole="radio"
              accessibilityState={{ checked: prefs.seekStep === s }}
            >
              <Text style={styles.segmentText}>{`${s} s`}</Text>
            </Pressable>
          ))}
        </View>

        <ToggleRow
          label="Autoplay next title"
          value={prefs.autoplayNext}
          accent={prefs.accent}
          onChange={(v) => set('autoplayNext', v)}
        />
        <ToggleRow
          label="Resume where I left off"
          value={prefs.resume}
          accent={prefs.accent}
          onChange={(v) => set('resume', v)}
        />
      </Animated.View>
    </View>
  );
}

function ToggleRow({
  label,
  value,
  accent,
  onChange,
}: {
  label: string;
  value: boolean;
  accent: string;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.toggle}>
      <Text style={styles.toggleText}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: accent, false: '#3A3A44' }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#17171C',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { color: '#fff', fontSize: 20, fontWeight: '800' },
  label: {
    color: 'rgba(255,255,255,0.6)',
    marginTop: 22,
    marginBottom: 10,
    fontWeight: '600',
  },
  swatches: { flexDirection: 'row', gap: 14 },
  swatch: { width: 36, height: 36, borderRadius: 18 },
  swatchActive: { borderWidth: 3, borderColor: '#fff' },
  segments: { flexDirection: 'row', gap: 8 },
  segment: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  segmentText: { color: '#fff', fontWeight: '700' },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  toggleText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
