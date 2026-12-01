import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Progress {
  position: number;
  duration: number;
  updatedAt: number;
}

export interface Prefs {
  accent: string;
  seekStep: number;
  autoplayNext: boolean;
  resume: boolean;
}

export const ACCENTS = ['#E11D48', '#F59E0B', '#22C55E', '#3B82F6', '#A855F7'];
export const SEEK_STEPS = [5, 10, 15, 30];
export const DEFAULT_PREFS: Prefs = {
  accent: ACCENTS[0]!,
  seekStep: 10,
  autoplayNext: true,
  resume: true,
};

const PROGRESS = 'video.progress.';
const PREFS = 'video.prefs';

export async function loadAllProgress(
  ids: string[]
): Promise<Record<string, Progress>> {
  try {
    const pairs = await AsyncStorage.multiGet(ids.map((id) => PROGRESS + id));
    const out: Record<string, Progress> = {};
    for (const [key, raw] of pairs) {
      if (raw) {
        out[key.slice(PROGRESS.length)] = JSON.parse(raw) as Progress;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveProgress(id: string, progress: Progress): void {
  AsyncStorage.setItem(PROGRESS + id, JSON.stringify(progress)).catch(
    () => undefined
  );
}

export function clearProgress(id: string): void {
  AsyncStorage.removeItem(PROGRESS + id).catch(() => undefined);
}

export async function loadPrefs(): Promise<Prefs> {
  try {
    const raw = await AsyncStorage.getItem(PREFS);
    return raw
      ? { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<Prefs>) }
      : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs: Prefs): void {
  AsyncStorage.setItem(PREFS, JSON.stringify(prefs)).catch(() => undefined);
}

/** A title counts as finished in the last 3 percent, so it leaves "Continue watching". */
export function isFinished(p: Progress): boolean {
  return p.duration > 0 && p.position >= p.duration * 0.97;
}
