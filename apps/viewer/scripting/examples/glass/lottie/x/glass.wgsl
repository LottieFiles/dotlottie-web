struct Values {
  stage: vec2f,
  scale: f32,
  gap: f32,
  bend: f32,
  frost: f32,
  gaps: vec2f,
  tint: vec4f,
  drops: array<vec4f, 6>,
}
@group(0) @binding(0) var<uniform> u: Values;
@group(0) @binding(1) var scene: texture_2d<f32>;
@group(0) @binding(2) var smoothly: sampler;

const EDGE = 58.0;
const LAMP = vec2f(-0.55, -0.835);

fn drop(at: vec2f, nth: i32) -> f32 {
  let place = u.drops[2 * nth];
  let form = u.drops[2 * nth + 1];
  var off = at - place.xy;
  let long = length(place.zw);
  if long > 0.001 {
    let way = place.zw / long;
    let along = way * dot(off, way);
    off = along / (1.0 + long) + (off - along) * (1.0 + 0.6 * long);
  }
  let corner = abs(off) - form.xy + form.z;
  return length(max(corner, vec2f(0.0))) + min(max(corner.x, corner.y), 0.0) - form.z;
}

fn both(a: f32, b: f32) -> f32 {
  let near = max(70.0 - abs(a - b), 0.0) / 70.0;
  return min(a, b) - near * near * 17.5;
}

fn field(at: vec2f) -> f32 {
  return both(both(drop(at, 0), drop(at, 1)), drop(at, 2));
}

fn seen(at: vec2f) -> vec3f {
  return textureSampleLevel(scene, smoothly, at / u.stage, 0.0).rgb;
}

fn through(at: vec2f, bent: vec2f, wide: f32) -> vec3f {
  var sum = vec3f(0.0);
  for (var nth = 0; nth < 20; nth++) {
    let far = sqrt((f32(nth) + 0.5) / 20.0) * wide;
    let turn = f32(nth) * 2.3999632;
    let on = at + vec2f(cos(turn), sin(turn)) * far;
    sum += vec3f(seen(on + bent * 0.92).r, seen(on + bent).g, seen(on + bent * 1.09).b);
  }
  return sum / 20.0;
}

@fragment fn fragment(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let at = pixel.xy / u.scale;
  let away = field(at);
  let shade = max(field(at - vec2f(0.0, 16.0)), 0.0);
  let under = seen(at) * (1.0 - 0.34 * exp(-shade * shade / 900.0));
  let inside = clamp(0.5 - away * u.scale, 0.0, 1.0);
  if inside == 0.0 {
    return vec4f(under, 1.0);
  }

  let step = vec2f(1.5, 0.0);
  let rise = vec2f(
    field(at + step.xy) - field(at - step.xy),
    field(at + step.yx) - field(at - step.yx),
  );
  let out = rise / max(length(rise), 0.0001);
  let deep = clamp(-away / EDGE, 0.0, 1.0);
  let thin = 1.0 - deep;
  let bow = 1.0 - sqrt(max(1.0 - thin * thin, 0.0));
  let bent = -out * bow * 150.0 * u.bend;
  var color = through(at, bent, 0.5 + u.frost * 26.0);

  let bright = dot(color, vec3f(0.3, 0.59, 0.11));
  color = mix(vec3f(bright), color, 1.0 + 0.18 * u.bend);
  color = mix(color, u.tint.rgb, u.tint.a * (0.75 + 0.25 * bow));
  let facing = dot(out, LAMP);
  let rim = exp(-away * away / 3.2);
  let glint = pow(abs(facing), 2.5) * select(0.55, 1.0, facing > 0.0);
  color += rim * (0.18 + 0.95 * glint);
  color += pow(thin, 5.0) * max(facing, 0.0) * 0.3;
  color -= pow(thin, 4.0) * max(-facing, 0.0) * 0.16;
  return vec4f(mix(under, clamp(color, vec3f(0.0), vec3f(1.0)), inside), 1.0);
}
