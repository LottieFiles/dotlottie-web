export interface ScriptDemo {
  about: string;
  controls: Array<[string, string]>;
  id: string;
  name: string;
  tagline: string;
}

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
    id: 'dial',
    name: 'Dial',
    tagline: 'A control for a number',
    about:
      'The number is an input of the script: the app sets it, and hears of it while the dial is turned and once it is let go.',
    controls: [['Drag', 'Turn it']],
  },
  {
    id: 'card',
    name: 'Card',
    tagline: 'A chart with a name and a plan',
    about:
      'All of what it shows are inputs, with a value each in the manifest: a name, a plan, a color and a list of numbers.',
    controls: [],
  },
];

export const scriptDemoUrl = (id: string): string => `${import.meta.env.BASE_URL}script-demos/${id}.lottie`;
export const scriptDemoPoster = (id: string): string => `${import.meta.env.BASE_URL}script-demos/${id}.jpg`;
