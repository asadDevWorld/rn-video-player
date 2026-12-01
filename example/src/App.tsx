import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ScreenOrientation from 'expo-screen-orientation';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  VideoPlayer,
  type VideoPlayerHapticEvent,
} from '@asaddevworld/video-player';
import { TITLES, nextTitle, type Title } from './data/titles';
import { Home } from './home/Home';
import { SettingsSheet } from './home/SettingsSheet';
import {
  DEFAULT_PREFS,
  isFinished,
  loadAllProgress,
  loadPrefs,
  savePrefs,
  saveProgress,
  type Prefs,
  type Progress,
} from './storage';

// The player reports haptic moments; the example plays them with expo-haptics.
function haptics(event: VideoPlayerHapticEvent) {
  if (event === 'lock') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
      () => undefined
    );
  } else if (event === 'unlock') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
      () => undefined
    );
  } else {
    Haptics.selectionAsync().catch(() => undefined);
  }
}

export default function App() {
  const [playing, setPlaying] = useState<Title | null>(null);
  const [progress, setProgress] = useState<Record<string, Progress>>({});
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    loadAllProgress(TITLES.map((t) => t.id)).then(setProgress);
    loadPrefs().then(setPrefs);
  }, []);

  // The player is landscape-only; the rest of the app stays portrait. Locked here, not in the player,
  // so moving from one title to the next does not flip the screen in between.
  const inPlayer = playing !== null;
  useEffect(() => {
    ScreenOrientation.lockAsync(
      inPlayer
        ? ScreenOrientation.OrientationLock.LANDSCAPE
        : ScreenOrientation.OrientationLock.PORTRAIT_UP
    ).catch(() => undefined);
  }, [inPlayer]);

  const onProgress = useCallback(
    (id: string, position: number, duration: number) => {
      const p: Progress = { position, duration, updatedAt: Date.now() };
      saveProgress(id, p);
      setProgress((prev) => ({ ...prev, [id]: p }));
    },
    []
  );

  const changePrefs = (next: Prefs) => {
    setPrefs(next);
    savePrefs(next);
  };

  const startAt = (t: Title) => {
    const p = progress[t.id];
    return prefs.resume && p && !isFinished(p) ? p.position : 0;
  };

  const upNext = playing ? nextTitle(playing.id) : undefined;

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        {playing ? (
          <VideoPlayer
            key={playing.id}
            source={playing.source}
            contentType="hls"
            title={playing.name}
            subtitle={`${playing.year}  ·  Blender open movie`}
            startPosition={startAt(playing)}
            intro={playing.intro}
            accent={prefs.accent}
            seekStep={prefs.seekStep}
            autoplayNext={prefs.autoplayNext}
            nextUp={
              upNext
                ? {
                    title: upNext.name,
                    poster: (
                      <Image
                        source={upNext.art}
                        style={StyleSheet.absoluteFill}
                        contentFit="cover"
                      />
                    ),
                  }
                : undefined
            }
            onNext={upNext ? () => setPlaying(upNext) : undefined}
            haptics={haptics}
            onProgress={(position, duration) =>
              onProgress(playing.id, position, duration)
            }
            onClose={() => setPlaying(null)}
          />
        ) : (
          <View style={styles.root}>
            <Home
              titles={TITLES}
              progress={progress}
              accent={prefs.accent}
              onPlay={setPlaying}
              onOpenSettings={() => setSettingsOpen(true)}
            />
            {settingsOpen ? (
              <SettingsSheet
                prefs={prefs}
                onChange={changePrefs}
                onClose={() => setSettingsOpen(false)}
              />
            ) : null}
          </View>
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B0B0E' },
});
