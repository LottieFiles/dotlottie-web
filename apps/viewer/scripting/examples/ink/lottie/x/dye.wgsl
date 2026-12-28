struct Values {
  size: vec2f,
  delta: f32,
  count: f32,
  drops: array<vec4f, 96>,
}
@group(0) @binding(0) var<uniform> u: Values;
@group(0) @binding(1) var before: texture_2d<f32>;
@group(0) @binding(2) var smoothly: sampler;
@group(0) @binding(3) var speeds: texture_2d<f32>;

@fragment fn fragment(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let at = pixel.xy / u.size;
  let ratio = vec2f(1.0, u.size.x / u.size.y);
  let speed = textureSampleLevel(speeds, smoothly, at, 0.0).xy;
  let source = at - speed * ratio * u.delta / 256.0;
  var color = textureSampleLevel(before, smoothly, source, 0.0).rgb * (1.0 - 0.19 * u.delta);
  for (var nth = 0; nth < i32(u.count); nth++) {
    let drop = u.drops[2 * nth];
    let off = (source / ratio - drop.xy) / drop.z;
    color += u.drops[2 * nth + 1].rgb * exp(-dot(off, off));
  }
  return vec4f(color, 1.0);
}
