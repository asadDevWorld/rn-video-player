import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Title } from '../data/titles';
import { isFinished, type Progress } from '../storage';
import { formatTime } from '@asaddevworld/video-player';

interface Props {
  titles: Title[];
  progress: Record<string, Progress>;
  accent: string;
  onPlay: (title: Title) => void;
  onOpenSettings: () => void;
}

const CARD_W = 220;

export function Home({
  titles,
  progress,
  accent,
  onPlay,
  onOpenSettings,
}: Props) {
  const insets = useSafeAreaInsets();
  const featured = titles[0]!;
  const watching = titles
    .filter(
      (t) =>
        progress[t.id] &&
        !isFinished(progress[t.id]!) &&
        progress[t.id]!.position > 5
    )
    .sort((a, b) => progress[b.id]!.updatedAt - progress[a.id]!.updatedAt);
  const featuredProgress = progress[featured.id];
  const resumeLabel =
    featuredProgress &&
    !isFinished(featuredProgress) &&
    featuredProgress.position > 5
      ? 'Resume'
      : 'Play';

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
    >
      <View style={styles.hero}>
        <Image
          source={featured.hero ?? featured.art}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
        />
        <LinearGradient
          colors={[
            'rgba(11,11,14,0.6)',
            'transparent',
            'rgba(11,11,14,0.4)',
            '#0B0B0E',
          ]}
          locations={[0, 0.25, 0.6, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <Text style={styles.brand}>
            Open<Text style={{ color: accent }}>Reel</Text>
          </Text>
          <Pressable
            onPress={onOpenSettings}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Player settings"
          >
            <MaterialIcons name="tune" size={26} color="#fff" />
          </Pressable>
        </View>
        <View style={styles.heroBody}>
          <Text style={styles.heroTitle}>{featured.name}</Text>
          <Text
            style={styles.meta}
          >{`${featured.year}  ·  ${featured.minutes} min  ·  Open movie`}</Text>
          <Text style={styles.tagline}>{featured.tagline}</Text>
          <View style={styles.heroButtons}>
            <Pressable
              onPress={() => onPlay(featured)}
              style={({ pressed }) => [styles.play, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <MaterialIcons name="play-arrow" size={26} color="#0B0B0E" />
              <Text style={styles.playText}>{resumeLabel}</Text>
            </Pressable>
          </View>
          {featuredProgress && resumeLabel === 'Resume' ? (
            <ProgressBar progress={featuredProgress} accent={accent} wide />
          ) : null}
        </View>
      </View>

      {watching.length > 0 ? (
        <Row title="Continue watching">
          {watching.map((t) => (
            <Card
              key={t.id}
              title={t}
              progress={progress[t.id]}
              accent={accent}
              onPress={() => onPlay(t)}
            />
          ))}
        </Row>
      ) : null}

      <Row title="Open movies">
        {titles.map((t) => (
          <Card
            key={t.id}
            title={t}
            accent={accent}
            onPress={() => onPlay(t)}
          />
        ))}
      </Row>

      <View style={styles.about}>
        <Text style={styles.aboutTitle}>About these films</Text>
        {titles.map((t) => (
          <Text key={t.id} style={styles.aboutText}>
            <Text style={styles.aboutName}>{`${t.name}. `}</Text>
            {`${t.description} ${t.credit}.`}
          </Text>
        ))}
      </View>
    </ScrollView>
  );
}

function Row({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowTitle}>{title}</Text>
      {/* flexGrow 0: a horizontal ScrollView otherwise stretches to fill its parent. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.rowScroll}
        contentContainerStyle={styles.rowContent}
      >
        {children}
      </ScrollView>
    </View>
  );
}

function Card({
  title,
  progress,
  accent,
  onPress,
}: {
  title: Title;
  progress?: Progress;
  accent: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`Play ${title.name}`}
    >
      <View style={styles.cardArt}>
        <Image
          source={title.art}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
        />
        {progress ? (
          <View style={styles.cardPlay}>
            <MaterialIcons name="play-arrow" size={26} color="#fff" />
          </View>
        ) : null}
      </View>
      {progress ? <ProgressBar progress={progress} accent={accent} /> : null}
      <Text style={styles.cardTitle} numberOfLines={1}>
        {title.name}
      </Text>
      <Text style={styles.cardMeta} numberOfLines={1}>
        {progress
          ? `${formatTime(Math.max(0, progress.duration - progress.position))} left`
          : `${title.year}  ·  ${title.minutes} min`}
      </Text>
    </Pressable>
  );
}

function ProgressBar({
  progress,
  accent,
  wide,
}: {
  progress: Progress;
  accent: string;
  wide?: boolean;
}) {
  const f =
    progress.duration > 0
      ? Math.min(1, progress.position / progress.duration)
      : 0;
  return (
    <View style={[styles.bar, wide && styles.barWide]}>
      <View
        style={[
          styles.barFill,
          { width: `${f * 100}%`, backgroundColor: accent },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B0B0E' },
  hero: { height: 560, justifyContent: 'space-between' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  brand: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  heroBody: { paddingHorizontal: 20, paddingBottom: 8 },
  heroTitle: {
    color: '#fff',
    fontSize: 40,
    fontWeight: '900',
    letterSpacing: -1,
  },
  meta: { color: 'rgba(255,255,255,0.7)', marginTop: 6, fontWeight: '600' },
  tagline: {
    color: 'rgba(255,255,255,0.9)',
    marginTop: 8,
    fontSize: 15,
    lineHeight: 21,
  },
  heroButtons: { flexDirection: 'row', marginTop: 16, gap: 10 },
  play: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 8,
    gap: 4,
  },
  playText: { color: '#0B0B0E', fontWeight: '800', fontSize: 16 },
  pressed: { opacity: 0.75 },
  row: { marginTop: 26 },
  rowTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  rowScroll: { flexGrow: 0 },
  rowContent: { paddingHorizontal: 20, gap: 12 },
  card: { width: CARD_W },
  cardArt: {
    width: CARD_W,
    height: (CARD_W * 9) / 16,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#1A1A20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardPlay: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { color: '#fff', fontWeight: '700', marginTop: 8 },
  cardMeta: { color: 'rgba(255,255,255,0.55)', fontSize: 12, marginTop: 2 },
  bar: {
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 2,
    marginTop: 6,
    overflow: 'hidden',
  },
  barWide: { marginTop: 14, width: 200 },
  barFill: { height: '100%' },
  about: { paddingHorizontal: 20, marginTop: 32, gap: 10 },
  aboutTitle: { color: '#fff', fontSize: 16, fontWeight: '800' },
  aboutText: { color: 'rgba(255,255,255,0.6)', fontSize: 13, lineHeight: 19 },
  aboutName: { color: '#fff', fontWeight: '700' },
});
