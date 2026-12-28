struct Values {
  size: vec2f,
  time: f32,
  gap: f32,
  tint: vec4f,
  turn: f32,
  lean: f32,
  lamp: vec2f,
  look: vec4f,
}
@group(0) @binding(0) var<uniform> u: Values;
@group(0) @binding(1) var front: texture_2d<f32>;
@group(0) @binding(2) var smoothly: sampler;
@group(0) @binding(3) var back: texture_2d<f32>;

const HALF = vec2f(0.986, 0.6225);
const ROUND = 0.075;
const THICK = 0.016;

fn hash(at: vec2f) -> f32 {
  var p = fract(vec3f(at.x, at.y, at.x) * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

fn noise(at: vec2f) -> f32 {
  let cell = floor(at);
  let part = at - cell;
  let t = part * part * (3.0 - 2.0 * part);
  let top = mix(hash(cell), hash(cell + vec2f(1.0, 0.0)), t.x);
  let low = mix(hash(cell + vec2f(0.0, 1.0)), hash(cell + vec2f(1.0, 1.0)), t.x);
  return mix(top, low, t.y);
}

fn cloud(at: vec2f) -> f32 {
  var p = at;
  var sum = 0.0;
  var share = 0.5;
  for (var nth = 0; nth < 5; nth++) {
    sum += noise(p) * share;
    p = mat2x2f(1.6, 1.2, -1.2, 1.6) * p + 7.1;
    share *= 0.5;
  }
  return sum;
}

fn edge(at: vec2f) -> f32 {
  let corner = abs(at) - HALF + ROUND;
  return length(max(corner, vec2f(0.0))) + min(max(corner.x, corner.y), 0.0) - ROUND;
}

fn spectrum(at: f32) -> vec3f {
  return 0.5 + 0.5 * cos(6.2831853 * (at + vec3f(0.0, 0.33, 0.67)));
}

fn ink(at: vec2f, is_front: bool) -> vec4f {
  if is_front {
    return textureSampleLevel(front, smoothly, at, 0.0);
  }
  return textureSampleLevel(back, smoothly, at, 0.0);
}

fn hologram(at: vec2f, half: vec2f) -> vec3f {
  let base = mix(u.tint.rgb * 0.5, u.tint.rgb * 1.05, 0.5 + 0.5 * at.x * 0.7 + at.y * 0.35);
  let wave = sin(at.x * 5.0 + sin(at.y * 4.0) * 1.4) * 0.16;
  let ring = length(at - vec2f(0.62, -0.1) + wave * 0.2);
  let lines = 0.5 + 0.5 * sin((ring + wave) * 150.0);
  let hue = half.x * 1.5 + half.y * 2.1 + ring * 0.55 + wave + lines * 0.1;
  let lit = exp(-dot(half, half) * 0.9);
  var color = base * (0.72 + 0.4 * lit);
  color = mix(color, spectrum(hue), (0.3 + 0.26 * lines) * lit);
  let cell = floor(at * 150.0);
  let way = vec2f(hash(cell), hash(cell + 41.0)) - 0.5;
  let off = length(half - way * 1.9);
  let flake = pow(max(1.0 - off * 2.4, 0.0), 3.0) * step(0.55, hash(cell + 17.0));
  return color + spectrum(hue + hash(cell) * 0.4) * flake * 0.95;
}

fn metal(at: vec2f, half: vec2f) -> vec3f {
  let line = noise(vec2f(at.x * 5.0, at.y * 420.0)) * 0.6 + noise(vec2f(at.x * 1.7, at.y * 900.0)) * 0.4;
  let base = mix(vec3f(0.4, 0.41, 0.44), u.tint.rgb, 0.55) * (0.34 + 0.24 * line);
  let bow = half.x + (line - 0.5) * 0.2 + at.x * 0.42;
  let wide = exp(-bow * bow * 9.0);
  let thin = exp(-pow(bow + 0.55, 2.0) * 60.0) * 0.4;
  return base + (wide * 0.3 + thin * 0.7) * mix(vec3f(1.0), u.tint.rgb, 0.5) * (0.6 + 0.6 * line);
}

fn galaxy(at: vec2f, look: vec2f) -> vec3f {
  let far = at + look * 0.7;
  let drift = vec2f(u.time * 0.012, 0.0);
  let thick = cloud(far * 1.9 + drift + cloud(far * 1.4 - drift) * 1.3);
  let dust = cloud(far * 3.7 + 11.0 + thick);
  let other = u.tint.brg * 0.6 + vec3f(0.3, 0.08, 0.22);
  var color = vec3f(0.012, 0.012, 0.045) + u.tint.rgb * pow(thick * 1.45, 3.2) * 1.25;
  color += other * pow(dust * 1.35, 4.0) * 0.95;
  for (var layer = 0; layer < 4; layer++) {
    let deep = 0.12 + f32(layer) * 0.24;
    let place = (at + look * deep) * (26.0 + f32(layer) * 13.0);
    let cell = floor(place);
    let pick = hash(cell + f32(layer) * 57.0);
    if pick > 0.86 {
      let off = place - cell - 0.25 - 0.5 * vec2f(hash(cell + 3.0), hash(cell + 9.0));
      let blink = 0.65 + 0.35 * sin(u.time * (1.0 + pick * 3.0) + pick * 90.0);
      let size = 0.05 + 0.1 * fract(pick * 71.0);
      let star = exp(-dot(off, off) / (size * size)) * blink * (1.3 - 0.2 * f32(layer));
      color += mix(vec3f(1.0), spectrum(pick * 40.0), 0.3) * star;
    }
  }
  return color;
}

@fragment fn fragment(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let place = (pixel.xy * 2.0 - u.size) / u.size.y * vec2f(1.0, -1.0);
  let spread = length(place * vec2f(0.62, 1.0));
  var ground = vec3f(0.027, 0.028, 0.048) + u.tint.rgb * 0.2 * exp(-spread * spread * 1.7);
  let pool = (place - vec2f(0.0, -0.93)) * vec2f(1.0, 8.0);
  let broad = 0.35 + 0.65 * abs(cos(u.turn));
  ground += u.tint.rgb * 0.34 * exp(-dot(pool, pool) / broad / broad * 1.5);
  ground += (hash(pixel.xy) - 0.5) / 160.0;

  let c = cos(u.turn);
  let s = sin(u.turn);
  let a = cos(u.lean);
  let b = sin(u.lean);
  let pose = mat3x3f(vec3f(c, 0.0, -s), vec3f(s * b, a, c * b), vec3f(s * a, -b, c * a));
  let turned = transpose(pose);
  let eye = vec3f(0.0, 0.0, 4.6);
  let ray = normalize(vec3f(place * 0.87, 0.0) - eye);
  let start = turned * eye;
  let way = turned * ray;
  let side = select(-1.0, 1.0, start.z > 0.0);
  let soft = 2.4 / u.size.y;

  var color = vec3f(0.0);
  var left = 1.0;
  for (var layer = 0; layer < 9; layer++) {
    let z = side * THICK * (1.0 - f32(layer) / 4.0);
    let on = start + way * ((z - start.z) / way.z);
    let away = edge(on.xy);
    let cover = clamp(0.5 - away / soft, 0.0, 1.0);
    if cover == 0.0 {
      continue;
    }
    let spot = pose * vec3f(on.xy, z);
    let lamp = normalize(vec3f(u.lamp * vec2f(1.7, 1.2), 1.9) - spot);
    let half = normalize(lamp - ray);
    var shade: vec3f;
    if layer == 0 {
      let flat = turned * half * vec3f(1.0, 1.0, side);
      let shown = vec2f(on.x * side, on.y);
      let at = vec2f(0.5, 0.5) + shown / HALF * vec2f(0.5, -0.5);
      let bent = vec2f(flat.x * side, flat.y);
      let look = way.xy / abs(way.z) * vec2f(side, 1.0);
      shade = hologram(shown, bent) * u.look.x + metal(shown, bent) * u.look.y + galaxy(shown, look) * u.look.z;

      let print = ink(at, side > 0.0);
      let near = vec2f(1.0, 1.6) / vec2f(1280.0, 808.0);
      let rise = vec2f(
        ink(at + vec2f(near.x, 0.0), side > 0.0).a - ink(at - vec2f(near.x, 0.0), side > 0.0).a,
        ink(at + vec2f(0.0, near.y), side > 0.0).a - ink(at - vec2f(0.0, near.y), side > 0.0).a,
      );
      shade = shade * (1.0 - print.a) + print.rgb * (0.86 + 0.2 * flat.z);
      shade += dot(rise, vec2f(-0.6, -0.8)) * 0.22;
      let normal = normalize(vec3f(-rise * vec2f(1.0, -1.0) * 0.5, 1.0));
      let shine = max(dot(normal, vec3f(bent, flat.z)), 0.0);
      shade += pow(shine, 260.0) * 0.4 + pow(shine, 24.0) * 0.08;
      let border = exp(-pow((away + 0.008) / 0.005, 2.0));
      shade += border * (0.12 + 0.6 * pow(max(flat.z, 0.0), 12.0));
      let glance = 1.0 - abs(way.z);
      shade += pow(glance, 3.0) * 0.5 * u.tint.rgb;
    } else {
      let bright = 0.3 + 0.7 * max(dot(normalize(pose * vec3f(on.xy, 0.0)), lamp), 0.0);
      shade = mix(vec3f(0.75), u.tint.rgb, 0.45) * bright;
    }
    color += left * cover * clamp(shade, vec3f(0.0), vec3f(1.0));
    left *= 1.0 - cover;
  }
  return vec4f(color + ground * left, 1.0);
}
