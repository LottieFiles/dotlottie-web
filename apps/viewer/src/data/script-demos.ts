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
    id: 'emberline',
    name: 'Emberline',
    tagline: 'Nine runs over the roofs of an old city, from dusk to dawn',
    about:
      'A whole game: light the lanterns to keep the dark behind you, and reach the beacon. Crates, glass and bridges have physics, the moves are from motion capture (mocap.cs.cmu.edu), and the pictures were ray traced ahead of time.',
    controls: [
      ['Left and right, or tap a lantern', 'Choose a level'],
      ['Up, Space or tap', 'Jump, and again to flip'],
      ['Down or swipe down', 'Slide, and roll as you land'],
      ['Esc', 'Back to the levels'],
    ],
  },
  {
    id: 'kickshift',
    name: 'KickSHIFT',
    tagline: 'Football with cars, up to three a side',
    about:
      'Another whole game: a quick match, a cup of four rounds and a garage, in three arenas that drive differently. The script draws the arenas and the cars in perspective, shape by shape. The ball, the skies and the effects are Lottie animations that it plays.',
    controls: [
      ['Arrows or WASD', 'Drive'],
      ['Shift', 'Boost'],
      ['Space', 'Jump, and again to flip'],
      ['Z', 'Drift'],
      ['C', 'Look at the ball, or straight ahead'],
      ['Esc', 'Pause'],
      ['Touch', 'All of it, with the buttons on the screen'],
    ],
  },
  {
    id: 'particles',
    name: 'Particles',
    tagline: 'Two million, all moved on every frame',
    about:
      'Two million particles, or as many as your machine can move 60 times a second. The picture has no more pixels than the canvas: give that fewer, and see how many milliseconds a frame takes.',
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
    about:
      'The fluid and its color are worked out anew on every frame, as finely as the canvas shows them: give that fewer pixels, and see how many milliseconds a frame takes. Every drop plays a note.',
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
    about:
      'The land is 3D, and the script draws every pixel of it, as many as the canvas has: give that fewer, and see how many milliseconds a frame takes. It flies itself until you steer.',
    controls: [
      ['Pointer or arrows', 'Steer'],
      ['Hold or Space', 'Faster'],
      ['1 2 3', 'How sharp'],
    ],
  },
];

export const scriptDemoUrl = (id: string): string => `${import.meta.env.BASE_URL}script-demos/${id}.lottie`;
export const scriptDemoPoster = (id: string): string => `${import.meta.env.BASE_URL}script-demos/${id}.jpg`;
