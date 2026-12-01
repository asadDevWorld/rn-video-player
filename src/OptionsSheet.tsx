import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Animated, {
  FadeIn,
  FadeOut,
  SlideInRight,
  SlideOutRight,
} from 'react-native-reanimated';

export interface Option {
  key: string;
  label: string;
  detail?: string;
}

interface Props {
  title: string;
  options: Option[];
  selected: string;
  accent: string;
  empty?: string;
  onSelect: (key: string) => void;
  onClose: () => void;
}

/** A panel that slides in from the right over a dimmed video. Used for speed, subtitles and quality. */
export function OptionsSheet({
  title,
  options,
  selected,
  accent,
  empty,
  onSelect,
  onClose,
}: Props) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View
        entering={FadeIn.duration(160)}
        exiting={FadeOut.duration(160)}
        style={StyleSheet.absoluteFill}
      >
        <Pressable
          style={[StyleSheet.absoluteFill, styles.backdrop]}
          onPress={onClose}
          accessibilityLabel="Close menu"
        />
      </Animated.View>
      <Animated.View
        entering={SlideInRight.springify().damping(22)}
        exiting={SlideOutRight.duration(180)}
        style={styles.panel}
      >
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          <Pressable
            onPress={onClose}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <MaterialIcons name="close" size={24} color="#fff" />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.list}>
          {options.length === 0 && empty ? (
            <Text style={styles.empty}>{empty}</Text>
          ) : null}
          {options.map((o) => {
            const active = o.key === selected;
            return (
              <Pressable
                key={o.key}
                onPress={() => onSelect(o.key)}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
              >
                <View style={styles.check}>
                  {active ? (
                    <MaterialIcons name="check" size={22} color={accent} />
                  ) : null}
                </View>
                <Text style={[styles.label, active && styles.labelActive]}>
                  {o.label}
                </Text>
                {o.detail ? (
                  <Text style={styles.detail}>{o.detail}</Text>
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0,0,0,0.55)' },
  panel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: 320,
    maxWidth: '60%',
    backgroundColor: 'rgba(20,20,24,0.97)',
    paddingTop: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    marginBottom: 6,
  },
  title: { color: '#fff', fontSize: 18, fontWeight: '800' },
  list: { paddingBottom: 24 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 18,
  },
  pressed: { backgroundColor: 'rgba(255,255,255,0.06)' },
  check: { width: 30 },
  label: { color: 'rgba(255,255,255,0.75)', fontSize: 16, flex: 1 },
  labelActive: { color: '#fff', fontWeight: '700' },
  detail: { color: 'rgba(255,255,255,0.45)', fontSize: 13 },
  empty: {
    color: 'rgba(255,255,255,0.6)',
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
});
