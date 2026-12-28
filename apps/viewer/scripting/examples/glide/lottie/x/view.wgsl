struct Values {
  size: vec2f,
  at: vec2f,
  ahead: vec2f,
  high: f32,
  horizon: f32,
  lean: f32,
  time: f32,
  side: f32,
  around: f32,
  step: f32,
}
@group(0) @binding(0) var<uniform> u: Values;
@group(0) @binding(1) var land: texture_2d<f32>;
@group(0) @binding(2) var smoothly: sampler;
@group(0) @binding(3) var fine: texture_2d<f32>;
@group(0) @binding(5) var coarse: texture_2d<f32>;
@group(0) @binding(7) var coarser: texture_2d<f32>;
@group(0) @binding(9) var first: texture_2d<f32>;

const POINTS = 1024.0;
const SEA = 46.0;
const FAR = 980.0;
const TOP = 276.0;
const STEPS = 320;
const TILE = 8.0;
const HAZE = vec3f(255.0, 176.0, 132.0) / 255.0;
const ZENITH = vec3f(46.0, 58.0, 128.0) / 255.0;
const MIDDLE = vec3f(196.0, 122.0, 150.0) / 255.0;

fn on(side: f32, at: vec2f) -> vec2f {
  return (fract(at / POINTS) * side + u.around) / (side + 2.0 * u.around);
}

fn ground(at: vec2f) -> vec4f {
  return textureSampleLevel(land, smoothly, on(u.side, at), 0.0);
}

fn seen(at: vec2f, level: f32) -> vec4f {
  let middle = textureSampleLevel(coarse, smoothly, on(u.side / 2.0, at), 0.0);
  if level < 1.0 {
    return mix(textureSampleLevel(fine, smoothly, on(u.side, at), 0.0), middle, level);
  }
  return mix(middle, textureSampleLevel(coarser, smoothly, on(u.side / 4.0, at), 0.0), level - 1.0);
}

fn hash(cell: vec2f) -> f32 {
  let at = bitcast<vec2u>(vec2i(cell)) & vec2u(1023u);
  var bits = at.x * 0x8da6b343u + at.y * 0xd8163841u;
  bits ^= bits >> 13u;
  bits *= 0x5bd1e995u;
  bits ^= bits >> 15u;
  return f32(bits & 0xffffu) / 65535.0;
}

fn grain(at: vec2f) -> f32 {
  let low = floor(at);
  let t = at - low;
  let above = mix(hash(low), hash(low + vec2f(1.0, 0.0)), t.x);
  let below = mix(hash(low + vec2f(0.0, 1.0)), hash(low + vec2f(1.0, 1.0)), t.x);
  return mix(above, below, t.y) - 0.5;
}

fn sky(height: f32, around: f32) -> vec3f {
  let up = max(height, 0.0);
  let low = mix(HAZE, MIDDLE, min(up / 0.22, 1.0));
  let base = mix(low, ZENITH, clamp((up - 0.22) / 0.5, 0.0, 1.0));
  let off = vec2f(around, up - 0.16);
  let far = dot(off, off);
  let glow = 0.012 / (far + 0.012) * 0.75 + 0.25 / (1.0 + far * 9.0);
  let disc = 0.588 * (1.0 - clamp((far - 0.0009) / 0.0004, 0.0, 1.0));
  return base + vec3f(0.588, 0.431, 0.176) * glow + disc;
}

fn clouded(up: f32, around: f32, way: vec2f) -> vec3f {
  let color = sky(up, around);
  if up <= 0.015 {
    return color;
  }
  let place = u.at * 0.35 + way * 190.0 / up * 0.22;
  let thick = ground(place + vec2f(u.time * 2.0, 0.0)).z * 0.7
    + ground(place * 2.3 + vec2f(0.0, u.time * 3.0)).z * 0.3;
  let cloud = clamp((thick - 0.5) * 4.2, 0.0, 1.0) * min(up * 7.0, 1.0);
  let warm = 0.5 / (1.0 + around * around * 3.0);
  let lit = (vec3f(214.0, 158.0, 170.0) + vec3f(60.0, 70.0, 20.0) * warm) / 255.0;
  return mix(color, lit, cloud * 0.72);
}

fn sea(at: vec2f, far: f32, bed: f32, around: f32) -> vec3f {
  let drift = u.time * 5.0;
  let flat = (u.high - SEA) / far;
  let calm = 1.0 / (1.0 + far * far / 90000.0);
  let wave = calm * (ground(at * 6.0 + vec2f(drift, 0.0)).z
    - ground(vec2f(at.x * 5.0, at.y * 7.0 - drift * 1.3)).z);
  let deep = min((SEA - bed) / 16.0, 1.0);
  let body = mix(vec3f(86.0, 156.0, 160.0), vec3f(26.0, 54.0, 104.0), deep) / 255.0;
  let mirrored = sky(abs(flat + wave * 0.5) * 0.7, around + wave * 0.5);
  let shine = clamp(1.0 - flat * 1.6, 0.25, 0.85);
  let foam = 1.0 - clamp((SEA - bed) / (1.1 + wave * 2.0), 0.0, 1.0);
  let near = clamp(1.6 - far / 300.0, 0.0, 1.0);
  return mix(mix(body, mirrored, shine), vec3f(1.0, 0.91, 0.84), foam * near * 0.8);
}

fn lit(way: vec2f, far: f32, scale: f32, around: f32, haze: vec3f) -> vec3f {
  let at = u.at + way * far;
  let two = ground(at);
  let bed = two.x + two.y;
  var color: vec3f;
  if bed < SEA {
    color = sea(at, far, bed, around);
  } else {
    let wide = far / scale * u.side / POINTS;
    let long = wide * min(far / max(u.high - bed, 4.0), 24.0);
    color = seen(at, clamp(log2(max(sqrt(wide * long), 1e-3)) + 0.2, 0.0, 2.0)).rgb;
    let close = 1.0 - far / 200.0;
    if close > 0.0 {
      let rough = grain(at * 1.3) * 0.6 + grain(at * 2.6) * 0.4;
      color *= 1.0 + rough * 0.3 * close;
    }
  }
  let fog = far * far / (FAR * FAR) * 0.96;
  let low = clamp(1.0 - (max(bed, SEA) - SEA) / 130.0, 0.2, 1.0);
  return mix(color, haze, min(fog * (0.55 + 0.45 * low), 1.0));
}

fn ray(place: vec2f) -> vec3f {
  let scale = u.size.x * 0.62;
  let aside = (place.x - u.size.x / 2.0) / scale;
  return vec3f(u.ahead + vec2f(-u.ahead.y, u.ahead.x) * aside, (u.horizon - place.y) / scale + aside * u.lean);
}

fn gap(ray: vec3f, far: f32) -> f32 {
  let two = ground(u.at + ray.xy * far);
  return u.high + ray.z * far - max(two.x + two.y, SEA);
}

fn is_past(rise: f32, far: f32) -> bool {
  return far > FAR || (rise > 0.0 && u.high + rise * far > TOP);
}

fn free(place: vec2f) -> f32 {
  let ray = ray(place);
  let apart = TILE * 0.71 / (u.size.x * 0.62) * 2.5;
  var far = 3.0;
  var before = far;
  for (var nth = 0; nth < STEPS && !is_past(ray.z - apart, far); nth++) {
    let over = gap(ray, far) - far * apart;
    if over < 0.0 {
      break;
    }
    before = far;
    far += max(over * 0.3, far * 0.003 + 0.02);
  }
  return before;
}

fn look(place: vec2f, start: f32) -> vec4f {
  let ray = ray(place);
  let around = atan2(ray.y, ray.x);

  var far = start;
  var before = far;
  var over = 0.0;
  for (var nth = 0; nth < STEPS; nth++) {
    if is_past(ray.z, far) {
      return vec4f(clouded(ray.z, around, ray.xy), before);
    }
    let now = gap(ray, far);
    if now >= 0.0 {
      over = now;
      before = far;
      far += max(now * 0.3, far * 0.003 + 0.02);
      continue;
    }
    var under = -now;
    for (var part = 0; part < 4; part++) {
      let middle = mix(before, far, clamp(over / (over + under), 0.1, 0.9));
      let there = gap(ray, middle);
      if there < 0.0 {
        far = middle;
        under = -there;
      } else {
        before = middle;
        over = there;
      }
    }
    break;
  }
  return vec4f(lit(ray.xy, far, u.size.x * 0.62, around, sky(0.0, around)), before);
}

fn once(at: vec2i) -> vec4f {
  return textureLoad(first, clamp(at, vec2i(0), vec2i(u.size) - 1), 0);
}

@fragment fn fragment(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let at = vec2i(pixel.xy);
  if u.step == 0.0 {
    return vec4f(0.0, 0.0, 0.0, free(pixel.xy * TILE));
  }
  if u.step == 1.0 {
    return look(pixel.xy, max(textureLoad(first, at / i32(TILE), 0).a * 0.995, 3.0));
  }
  let here = once(at);
  var least = here;
  var most = here;
  for (var side = 0; side < 4; side++) {
    let beside = once(at + array(vec2i(1, 0), vec2i(-1, 0), vec2i(0, 1), vec2i(0, -1))[side]);
    least = min(least, beside);
    most = max(most, beside);
  }
  var color = here.rgb;
  if dot(most.rgb - least.rgb, vec3f(1.0)) > 0.1 {
    let start = max(least.a * 0.98, 3.0);
    color += look(pixel.xy + vec2f(0.35, 0.12), start).rgb + look(pixel.xy + vec2f(-0.28, 0.3), start).rgb
      + look(pixel.xy + vec2f(-0.07, -0.37), start).rgb;
    color /= 4.0;
  }
  return vec4f(color + (hash(pixel.xy) - 0.5) / 255.0, 1.0);
}
