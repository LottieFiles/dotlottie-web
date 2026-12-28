struct Values {
  size: vec2f,
  bright: vec2f,
  colors: array<vec4f, 6>,
}
@group(0) @binding(0) var<uniform> u: Values;
@group(0) @binding(1) var counts: texture_2d<f32>;
@group(0) @binding(3) var glow: texture_2d<f32>;
@group(0) @binding(4) var smoothly: sampler;

@fragment fn fragment(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let count = textureLoad(counts, vec2i(pixel.xy), 0).r;
  let around = textureSampleLevel(glow, smoothly, pixel.xy / u.size, 0.0).r;
  let lit = dot(vec2f(count, around), u.bright);
  let along = min(log(1.0 + lit * 0.05) / log(205.8), 1.0) * 5.0;
  let color = min(i32(along), 4);
  return vec4f(mix(u.colors[color].rgb, u.colors[color + 1].rgb, along - f32(color)), 1.0);
}
