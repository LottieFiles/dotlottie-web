struct Values {
  size: vec2f,
  way: vec2f,
  reach: f32,
}
@group(0) @binding(0) var<uniform> u: Values;
@group(0) @binding(1) var light: texture_2d<f32>;
@group(0) @binding(2) var smoothly: sampler;

@fragment fn fragment(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let at = pixel.xy / u.size;
  var sum = 0.0;
  if u.reach == 0.0 {
    let off = 0.25 / u.size;
    for (var nth = 0; nth < 4; nth++) {
      let side = vec2f(f32(nth % 2), f32(nth / 2)) * 2.0 - 1.0;
      sum += textureSampleLevel(light, smoothly, at + side * off, 0.0).r / 4.0;
    }
    return vec4f(sum, 0.0, 0.0, 0.0);
  }
  var whole = 0.0;
  for (var nth = -14; nth <= 14; nth++) {
    let far = f32(nth) / 14.0 * 2.8;
    let share = exp(-0.5 * far * far);
    sum += textureSampleLevel(light, smoothly, at + u.way * far * u.reach / u.size, 0.0).r * share;
    whole += share;
  }
  return vec4f(sum / whole, 0.0, 0.0, 0.0);
}
