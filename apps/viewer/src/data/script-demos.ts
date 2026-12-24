export interface ScriptDemo {
  about: string;
  /** What to do, and what it does. */
  controls: Array<[string, string]>;
  id: string;
  name: string;
  tagline: string;
}

// How the files are made is in fixtures/script-demos/build.sh.
export const scriptDemos: ScriptDemo[] = [
  {
    id: 'particles',
    name: 'Particles',
    tagline: 'Up to two million, all moved on every frame',
    about: 'Left alone, it adds particles until your machine cannot keep 60 frames a second.',
    controls: [
      ['Hold the pointer', 'Pull them'],
      ['Space', 'Next shape'],
      ['1 2 3', 'How many'],
    ],
  },
  {
    id: 'ink',
    name: 'Ink',
    tagline: 'A fluid simulation that you can draw on',
    about: 'The fluid and its color are worked out anew on every frame. Every drop plays a note.',
    controls: [
      ['Drag', 'Draw'],
      ['Space', 'Burst'],
      ['1 2 3', 'How fine'],
    ],
  },
  {
    id: 'glide',
    name: 'Glide',
    tagline: 'A paper plane over an endless voxel land',
    about: 'The land is 3D, and the script draws every pixel of it. No WebGL. It flies itself until you steer.',
    controls: [
      ['Pointer or arrows', 'Steer'],
      ['Hold or Space', 'Faster'],
      ['1 2 3', 'How sharp'],
    ],
  },
];

export const scriptDemoUrl = (id: string): string => `${import.meta.env.BASE_URL}script-demos/${id}.lottie`;
export const scriptDemoPoster = (id: string): string => `${import.meta.env.BASE_URL}script-demos/${id}.jpg`;
