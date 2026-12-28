struct Values {
  step: f32,
  delta: f32,
  damp: f32,
  held: f32,
  wells: array<vec4f, 3>,
}
@group(0) @binding(0) var<uniform> u: Values;
@group(0) @binding(1) var places: texture_2d<f32>;
@group(0) @binding(3) var speeds: texture_2d<f32>;
@group(0) @binding(5) var homes: texture_2d<f32>;
@group(0) @binding(7) var mask: texture_2d<f32>;
@group(0) @binding(8) var smoothly: sampler;

const LAST = vec2f(1279.0, 719.0);

fn whole(parts: vec4f) -> vec2f {
  return parts.xz + parts.yw;
}

fn random(seed: u32) -> f32 {
  let state = seed * 747796405u + 2891336453u;
  let word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return f32(((word >> 22u) ^ word) >> 8u) / 16777216.0;
}

fn home(nth: u32) -> vec2f {
  let box = u.wells[0];
  var at = vec2f(0.0);
  for (var tried = 0u; tried < 64u; tried++) {
    let seed = 2u * (nth + tried * 2097152u);
    at = box.xy + box.zw * vec2f(random(seed), random(seed + 1u));
    if textureSampleLevel(mask, smoothly, at / vec2f(1280.0, 720.0), 0.0).a > 0.5 {
      break;
    }
  }
  return clamp(at, vec2f(0.0), LAST);
}

fn sped(at: vec2i, nth: i32) -> vec2f {
  let here = whole(textureLoad(places, at, 0));
  let weight = 0.35 + fract(f32(nth % 4096) * 0.6180339);
  var push = vec2f(0.0);
  if u.held > 0.0 {
    push = (whole(textureLoad(homes, at, 0)) - here) * (weight * 24.0 + 8.0);
    let off = here - u.wells[2].xy;
    push += off * u.wells[2].z * weight * 190.0 * exp(-dot(off, off) / 3600.0);
  } else {
    for (var well = 0; well < 3; well++) {
      let pull = u.wells[well];
      let way = pull.xy - here;
      let near = inverseSqrt(dot(way, way) + 1800.0);
      let felt = weight * min(near * 160.0, 1.0) * near;
      push += (way * pull.z + vec2f(-way.y, way.x) * pull.w) * felt;
    }
  }
  let speed = (textureLoad(speeds, at, 0).xy + push * u.delta) * u.damp;
  let next = here + speed * u.delta;
  return speed * select(vec2f(1.0), vec2f(-0.6), (next < vec2f(0.0)) | (next > LAST));
}

@fragment fn fragment(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let at = vec2i(pixel.xy);
  let nth = at.y * 2048 + at.x;
  if u.step == 0.0 {
    return vec4f(sped(at, nth), 0.0, 0.0);
  }
  var next = vec2f(0.0);
  if u.step == 1.0 {
    next = clamp(whole(textureLoad(places, at, 0)) + textureLoad(speeds, at, 0).xy * u.delta, vec2f(0.0), LAST);
  } else if u.step == 2.0 {
    next = LAST * vec2f(random(2u * u32(nth)), random(2u * u32(nth) + 1u));
  } else {
    next = home(u32(nth));
  }
  let full = floor(next);
  let rest = next - full;
  return vec4f(full.x, rest.x, full.y, rest.y);
}
