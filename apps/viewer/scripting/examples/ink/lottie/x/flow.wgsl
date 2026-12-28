struct Values {
  step: f32,
  delta: f32,
  count: f32,
  gap: f32,
  drops: array<vec4f, 96>,
}
@group(0) @binding(0) var<uniform> u: Values;
@group(0) @binding(1) var speeds: texture_2d<f32>;
@group(0) @binding(2) var smoothly: sampler;
@group(0) @binding(3) var piled: texture_2d<f32>;
@group(0) @binding(5) var pressure: texture_2d<f32>;

fn cell(field: texture_2d<f32>, at: vec2i) -> vec4f {
  return textureLoad(field, clamp(at, vec2i(0), vec2i(textureDimensions(field)) - 1), 0);
}

fn curl(at: vec2i) -> f32 {
  let across = cell(speeds, at + vec2i(1, 0)).y - cell(speeds, at - vec2i(1, 0)).y;
  let down = cell(speeds, at + vec2i(0, 1)).x - cell(speeds, at - vec2i(0, 1)).x;
  return (across - down) * 0.5;
}

fn pushed(at: vec2i) -> vec2f {
  let size = vec2f(textureDimensions(speeds));
  let place = (vec2f(at) + 0.5) / size.x;
  var speed = cell(speeds, at).xy;
  for (var nth = 0; nth < i32(u.count); nth++) {
    let drop = u.drops[2 * nth];
    let off = (place - drop.xy) / drop.z;
    speed += u.drops[2 * nth + 1].xy * exp(-dot(off, off));
  }
  let rise = 0.5 * vec2f(
    abs(curl(at + vec2i(1, 0))) - abs(curl(at - vec2i(1, 0))),
    abs(curl(at + vec2i(0, 1))) - abs(curl(at - vec2i(0, 1))),
  );
  let way = rise / (length(rise) + 1e-3);
  return speed + vec2f(way.y, -way.x) * curl(at) * 3.0 * u.delta;
}

fn outflow(at: vec2i) -> f32 {
  let last = vec2i(textureDimensions(speeds)) - 1;
  let here = cell(speeds, at).xy;
  let left = select(cell(speeds, at - vec2i(1, 0)).x, -here.x, at.x == 0);
  let right = select(cell(speeds, at + vec2i(1, 0)).x, -here.x, at.x == last.x);
  let above = select(cell(speeds, at - vec2i(0, 1)).y, -here.y, at.y == 0);
  let below = select(cell(speeds, at + vec2i(0, 1)).y, -here.y, at.y == last.y);
  return (right - left + below - above) * 0.5;
}

fn around(at: vec2i) -> vec4f {
  return vec4f(
    cell(pressure, at - vec2i(1, 0)).x,
    cell(pressure, at + vec2i(1, 0)).x,
    cell(pressure, at - vec2i(0, 1)).x,
    cell(pressure, at + vec2i(0, 1)).x,
  );
}

fn carried(at: vec2f) -> vec2f {
  let size = vec2f(textureDimensions(speeds));
  let speed = textureSampleLevel(speeds, smoothly, at / size, 0.0).xy;
  let source = at / size.x - speed * u.delta / 256.0;
  let place = source * vec2f(1.0, size.x / size.y);
  return textureSampleLevel(speeds, smoothly, place, 0.0).xy * (1.0 - 0.12 * u.delta);
}

@fragment fn fragment(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let at = vec2i(pixel.xy);
  switch i32(u.step) {
    case 0: { return vec4f(pushed(at), 0.0, 0.0); }
    case 1: { return vec4f(outflow(at), 0.0, 0.0, 0.0); }
    case 2: { return vec4f((dot(around(at), vec4f(1.0)) - cell(piled, at).x) * 0.25, 0.0, 0.0, 0.0); }
    case 3: {
      let sides = around(at);
      let push = 0.5 * vec2f(sides.y - sides.x, sides.w - sides.z);
      return vec4f(cell(speeds, at).xy - push, 0.0, 0.0);
    }
    default: { return vec4f(carried(pixel.xy), 0.0, 0.0); }
  }
}
