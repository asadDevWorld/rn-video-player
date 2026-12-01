export interface Title {
  id: string;
  name: string;
  year: number;
  minutes: number;
  tagline: string;
  description: string;
  credit: string;
  source: string;
  /** A bundled image (the number require() returns). */
  art: number;
  hero?: number;
  /** Opening titles to offer "Skip intro" over, in seconds. */
  intro?: [number, number];
}

/** Blender Foundation open movies, streamed from public HLS test hosts. Artwork is frames from each film. */
export const TITLES: Title[] = [
  {
    id: 'sintel',
    name: 'Sintel',
    year: 2010,
    minutes: 15,
    tagline: 'A lonely girl searches the world for the dragon she raised.',
    description:
      'Sintel nurses a wounded baby dragon back to health, then loses it. Her search takes her across snowfields, deserts and swamps, and to a truth she does not expect.',
    credit: '(c) Blender Foundation, durian.blender.org. CC BY 3.0',
    source: 'https://cdn.theoplayer.com/video/sintel/index.m3u8',
    art: require('../../assets/art/sintel.jpg'),
    hero: require('../../assets/art/sintel-hero.jpg'),
    intro: [0, 18],
  },
  {
    id: 'tears-of-steel',
    name: 'Tears of Steel',
    year: 2012,
    minutes: 12,
    tagline:
      'Scientists in a future Amsterdam fight to save the world from robots.',
    description:
      'A group of warriors and scientists gather at the Oude Kerk in Amsterdam to stage a crucial event from the past, in a desperate attempt to rescue the world from destructive robots.',
    credit: '(c) Blender Foundation, mango.blender.org. CC BY 3.0',
    source: 'https://test-streams.mux.dev/tos_ismc/main.m3u8',
    art: require('../../assets/art/tears-of-steel.jpg'),
  },
  {
    id: 'big-buck-bunny',
    name: 'Big Buck Bunny',
    year: 2008,
    minutes: 10,
    tagline: 'A gentle giant rabbit gets even with three bullies.',
    description:
      'A day in the forest goes wrong for a big, kind rabbit when three rodents start picking on the smaller animals around him. He plans a comic, elaborate revenge.',
    credit: '(c) Blender Foundation, peach.blender.org. CC BY 3.0',
    source: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    art: require('../../assets/art/big-buck-bunny.jpg'),
    intro: [0, 24],
  },
  {
    id: 'elephants-dream',
    name: 'Elephants Dream',
    year: 2006,
    minutes: 11,
    tagline: 'Two men explore an endless, living machine.',
    description:
      'Emo and Proog wander through the infinite Machine, a world of wires, doors and strange rooms. Proog believes the Machine is his; Emo is no longer sure.',
    credit: '(c) Blender Foundation, orange.blender.org. CC BY 2.5',
    source: 'https://cdn.theoplayer.com/video/elephants-dream/playlist.m3u8',
    art: require('../../assets/art/elephants-dream.jpg'),
  },
];

export function nextTitle(id: string): Title | undefined {
  const i = TITLES.findIndex((t) => t.id === id);
  return i >= 0 ? TITLES[(i + 1) % TITLES.length] : undefined;
}
