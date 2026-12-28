export interface ScriptingExample {
  about: string;
  controls: Array<[string, string]>;
  hasSound: boolean;
  id: string;
  name: string;
  tagline: string;
}

export const scriptingExamples: ScriptingExample[] = [
  {
    id: 'card',
    name: 'Card',
    tagline: 'A pass you can turn over',
    about:
      'A card in 3D, lit by the pointer. The app sets the name and the finish, and hears when the card is flipped.',
    controls: [
      ['Move', 'Tilt'],
      ['Drag', 'Spin'],
      ['Click or Space', 'Flip'],
    ],
    hasSound: false,
  },
  {
    id: 'glass',
    name: 'Glass',
    tagline: 'Lenses over a live Lottie',
    about: 'Drops of glass that bend, frost and tint the Lottie animation under them, and melt into each other.',
    controls: [
      ['Drag', 'Move a drop'],
      ['Bring two together', 'Merge them'],
    ],
    hasSound: false,
  },
  {
    id: 'chart',
    name: 'Chart',
    tagline: 'Data in, data out',
    about: 'A chart of the numbers that the app sets. Drag a point and the app gets the new numbers back.',
    controls: [
      ['Move', 'Read a value'],
      ['Drag a point', 'Change it'],
    ],
    hasSound: false,
  },
  {
    id: 'glide',
    name: 'Glide',
    tagline: 'A paper plane over a 3D land',
    about: 'An endless land made in a shader, with a plane to fly over it. Every sound is made by the script.',
    controls: [
      ['Pointer or arrows', 'Steer'],
      ['Hold or Space', 'Speed up'],
      ['1, 2, 3', 'Detail'],
    ],
    hasSound: true,
  },
  {
    id: 'particles',
    name: 'Particles',
    tagline: 'A million that spell a word',
    about: 'A million particles, or two, moved on the GPU, that take the shape of any word you type.',
    controls: [
      ['Move', 'Scatter'],
      ['Hold', 'Pull'],
      ['Space', 'Next shape'],
    ],
    hasSound: true,
  },
  {
    id: 'ink',
    name: 'Ink',
    tagline: 'A fluid to stir',
    about: 'A fluid simulation in compute shaders. It plays by itself until you stir it.',
    controls: [
      ['Drag', 'Draw'],
      ['Space', 'Burst'],
    ],
    hasSound: true,
  },
];

const folder = `${import.meta.env.BASE_URL}scripting-examples/`;

export const exampleUrl = (id: string): string => `${folder}${id}.lottie`;
export const examplePoster = (id: string): string => `${folder}${id}.jpg`;
