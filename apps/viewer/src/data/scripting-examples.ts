export interface ScriptingExample {
  controls: Array<[string, string]>;
  hasSound: boolean;
  id: string;
  name: string;
}

export const scriptingExamples: ScriptingExample[] = [
  {
    id: 'card',
    name: 'Card',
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
    controls: [
      ['Drag', 'Move a drop'],
      ['Bring two together', 'Merge them'],
    ],
    hasSound: false,
  },
  {
    id: 'chart',
    name: 'Chart',
    controls: [
      ['Move', 'Read a value'],
      ['Drag a point', 'Change it'],
    ],
    hasSound: false,
  },
  {
    id: 'glide',
    name: 'Glide',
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
