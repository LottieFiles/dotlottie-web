struct Values {
  step: f32,
  side: f32,
  around: f32,
  far: f32,
}
@group(0) @binding(0) var<uniform> u: Values;
@group(0) @binding(1) var ground: texture_2d<f32>;
@group(0) @binding(2) var smoothly: sampler;
@group(0) @binding(3) var shades: texture_2d<f32>;
@group(0) @binding(5) var finer: texture_2d<f32>;

const POINTS = 1024.0;
const SEA = 46.0;
const SUN_FALL = 0.36;

fn hash(x: u32, y: u32, seed: u32) -> f32 {
  var bits = x * 0x8da6b343u + y * 0xd8163841u + seed * 0xcb1ab31fu;
  bits ^= bits >> 13u;
  bits *= 0x5bd1e995u;
  bits ^= bits >> 15u;
  return f32(bits & 0xffffu) / 65535.0;
}

fn noise(at: vec2f, cells: u32, seed: u32) -> vec3f {
  let low = floor(at);
  let t = at - low;
  let first = bitcast<vec2u>(vec2i(low)) & vec2u(cells - 1u);
  let next = (first + 1u) & vec2u(cells - 1u);
  let here = hash(first.x, first.y, seed);
  let right = hash(next.x, first.y, seed);
  let below = hash(first.x, next.y, seed);
  let both = hash(next.x, next.y, seed);
  let ease = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  let rate = 30.0 * t * t * (t * (t - 2.0) + 1.0);
  let bend = here - right - below + both;
  return vec3f(
    here + (right - here) * ease.x + (below - here) * ease.y + bend * ease.x * ease.y,
    rate.x * (right - here + bend * ease.y),
    rate.y * (below - here + bend * ease.x),
  );
}

fn many(at: vec2f, first: u32, octaves: u32, seed: u32) -> f32 {
  var sum = 0.0;
  var weight = 1.0;
  var all = 0.0;
  for (var octave = 0u; octave < octaves; octave++) {
    let cells = first << octave;
    sum += noise(at * f32(cells) / POINTS, cells, seed + octave).x * weight;
    all += weight;
    weight *= 0.5;
  }
  return sum / all;
}

fn worn(point: vec2f, first: u32, octaves: u32, seed: u32) -> f32 {
  var at = point * f32(first) / POINTS;
  var ways = mat2x2f(1.0, 0.0, 0.0, 1.0);
  var lean = vec2f(0.0);
  var sum = 0.0;
  var weight = 1.0;
  var all = 0.0;
  for (var octave = 0u; octave < octaves; octave++) {
    let value = noise(at, first << (octave / 2u), seed + octave);
    lean += ways * value.yz;
    sum += weight * value.x / (1.0 + dot(lean, lean));
    all += weight;
    weight *= 0.70710678;
    at = vec2f(at.x + at.y, at.y - at.x);
    ways = mat2x2f((ways[0] + ways[1]) * 0.70710678, (ways[1] - ways[0]) * 0.70710678);
  }
  return sum / all;
}

fn ridged(point: vec2f, first: u32, octaves: u32, seed: u32) -> f32 {
  var at = point * f32(first) / POINTS;
  var sum = 0.0;
  var weight = 1.0;
  var all = 0.0;
  var sharp = 1.0;
  for (var octave = 0u; octave < octaves; octave++) {
    let value = noise(at, first << (octave / 2u), seed + octave).x;
    let crest = 1.0 - abs(value * 2.0 - 1.0);
    let ridge = crest * crest * sharp;
    sum += ridge * weight;
    all += weight;
    sharp = clamp(ridge * 1.8, 0.0, 1.0);
    weight *= 0.6;
    at = vec2f(at.x + at.y, at.y - at.x);
  }
  return sum / all;
}

fn bare(at: vec2f) -> f32 {
  let inland = worn(at, 4u, 11u, 1u) * 0.7 + many(at, 2u, 2u, 3u) * 0.3 - 0.335;
  if inland < 0.0 {
    return SEA - 1.5 + inland * 260.0;
  }
  let plain = inland * (0.3 + 0.7 * smoothstep(0.0, 0.06, inland)) * 150.0;
  let bend = vec2f(many(at, 4u, 2u, 41u), many(at, 4u, 2u, 43u)) - 0.5;
  let peaks = ridged(at + bend * 110.0, 2u, 10u, 21u);
  let range = smoothstep(0.015, 0.11, inland) * smoothstep(0.3, 0.52, many(at, 2u, 3u, 31u));
  return SEA - 1.5 + plain + range * peaks * 170.0;
}

fn crowns(at: vec2f) -> f32 {
  let crown = noise(at * 0.5, 512u, 9u).x * 0.8 + noise(at * 0.125, 128u, 10u).x * 0.2;
  return min(crown * crown * crown * 2.6, 1.0);
}

fn parts(high: f32) -> vec2f {
  let whole = floor(high);
  return vec2f(whole, high - whole);
}

fn beside(of_map: texture_2d<f32>, pixel: vec2f, by: vec2f) -> vec4f {
  let off = floor(pixel - u.around + by * u.side / POINTS);
  return textureLoad(of_map, vec2i(off - floor(off / u.side) * u.side + u.around), 0);
}

fn high(pixel: vec2f, by: vec2f) -> f32 {
  let two = beside(ground, pixel, by);
  return two.x + two.y;
}

fn slope(pixel: vec2f) -> vec2f {
  return 0.5 * vec2f(
    high(pixel, vec2f(1.0, 0.0)) - high(pixel, vec2f(-1.0, 0.0)),
    high(pixel, vec2f(0.0, 1.0)) - high(pixel, vec2f(0.0, -1.0)),
  );
}

fn grown(pixel: vec2f, at: vec2f) -> vec4f {
  let here = beside(ground, pixel, vec2f(0.0));
  let height = here.x + here.y;
  let patches = smoothstep(0.44, 0.6, many(at, 16u, 3u, 81u));
  let low = smoothstep(SEA + 4.0, SEA + 10.0, height);
  let top = 1.0 - smoothstep(100.0, 126.0, height + many(at, 32u, 2u, 83u) * 20.0);
  let wood = patches * low * top * (1.0 - smoothstep(0.55, 1.0, length(slope(pixel))));
  return vec4f(parts(height + wood * (1.0 + 3.6 * crowns(at))), here.z, wood);
}

fn painted(pixel: vec2f, at: vec2f) -> vec4f {
  let here = beside(ground, pixel, vec2f(0.0));
  let height = here.x + here.y;
  let wood = here.w;
  let bared_height = bare(at);
  let steep = length(vec2f(
    bare(at + vec2f(1.0, 0.0)) - bare(at - vec2f(1.0, 0.0)),
    bare(at + vec2f(0.0, 1.0)) - bare(at - vec2f(0.0, 1.0)),
  )) * 0.5;
  let rough = many(at, 64u, 3u, 5u);
  let patches = many(at, 32u, 3u, 71u);

  let meadow = mix(vec3f(0.27, 0.42, 0.13), vec3f(0.5, 0.54, 0.2), patches);
  let alp = mix(vec3f(0.46, 0.45, 0.22), vec3f(0.56, 0.5, 0.3), patches);
  let grass = mix(meadow, alp, smoothstep(84.0, 124.0, bared_height + rough * 14.0));
  let sand = mix(vec3f(0.8, 0.7, 0.5), vec3f(0.7, 0.62, 0.46), rough);
  var color = mix(sand, grass, smoothstep(SEA + 1.5, SEA + 6.0, bared_height + rough * 3.0));
  let layer = sin(bared_height * 0.8 + rough * 6.0) * 0.5 + sin(bared_height * 0.27 + patches * 7.0) * 0.5;
  let rock = mix(vec3f(0.58, 0.48, 0.4), vec3f(0.34, 0.31, 0.33), layer * 0.5 + 0.5);
  color = mix(color, rock, max(
    smoothstep(0.75, 1.25, steep + rough * 0.3),
    smoothstep(118.0, 150.0, bared_height + rough * 18.0),
  ));
  let snow = smoothstep(142.0, 158.0, bared_height + rough * 22.0) * (1.0 - smoothstep(1.3, 2.1, steep));
  color = mix(color, vec3f(0.94, 0.95, 1.0), snow);
  let leaves = mix(vec3f(0.03, 0.11, 0.06), vec3f(0.13, 0.25, 0.09), crowns(at));
  color = mix(color, leaves, min(wood, 1.0) * (1.0 - snow));

  let lean = slope(pixel);
  let long = sqrt(dot(lean, lean) + 1.0);
  let facing = clamp((SUN_FALL - lean.x) / (long * sqrt(1.0 + SUN_FALL * SUN_FALL)), 0.0, 1.0);
  let shade = beside(shades, pixel, vec2f(0.0));
  let lit = 1.0 - smoothstep(0.3, 4.5, shade.x + shade.y - height);
  var sides = 0.0;
  for (var nth = 0; nth < 8; nth++) {
    let turn = f32(nth) * 0.78539816;
    let way = round(vec2f(cos(turn), sin(turn)) * 5.2);
    sides += high(pixel, way) + high(pixel, way * 3.0);
  }
  let sunk = (sides / 16.0 - height) / 9.0;
  let open = min(1.0 - clamp(sunk, -0.35, 1.0) * 0.6, 1.15);
  let sky = (0.5 + 0.5 / long) * open;
  let east = (0.5 - 0.5 * lean.x / long) * open;
  let light = vec3f(0.36, 0.41, 0.6) * sky + vec3f(2.15, 1.6, 1.02) * facing * lit
    + vec3f(0.42, 0.26, 0.18) * east;
  return vec4f(1.0 - exp(-color * light * 1.35), height);
}

@fragment fn fragment(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let place = (pixel.xy - u.around) / u.side;
  let at = place * POINTS - 0.5;
  switch i32(u.step) {
    case 0: { return vec4f(parts(bare(at)), many(at, 8u, 6u, 61u), 0.0); }
    case 1: { return grown(pixel.xy, at); }
    case 2: {
      let here = beside(ground, pixel.xy, vec2f(0.0));
      let east = beside(ground, pixel.xy, vec2f(u.far, 0.0));
      return vec4f(parts(max(here.x + here.y, east.x + east.y - SUN_FALL * u.far)), 0.0, 0.0);
    }
    case 3: { return painted(pixel.xy, at); }
    default: {
      let side = f32(textureDimensions(finer).x);
      let four = (place * (side - 2.0 * u.around) + u.around) / side;
      return textureSampleLevel(finer, smoothly, four, 0.0);
    }
  }
}
