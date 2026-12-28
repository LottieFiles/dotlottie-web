struct Values {
  size: vec2f,
  each: f32,
}
@group(0) @binding(0) var<uniform> u: Values;
@group(0) @binding(1) var places: texture_2d<f32>;

@vertex fn vertex(
  @location(0) which: vec2f,
  @builtin(instance_index) copy: u32,
) -> @builtin(position) vec4f {
  let nth = i32(copy) * i32(u.each) + i32(which.x);
  let wide = i32(textureDimensions(places).x);
  let parts = textureLoad(places, vec2i(nth % wide, nth / wide), 0);
  let pixel = floor((parts.xz + parts.yw) * u.size.x / 1280.0);
  let corner = pixel + 1.5 * vec2f(f32(which.y == 1.0), f32(which.y == 2.0));
  return vec4f((corner / u.size * 2.0 - 1.0) * vec2f(1.0, -1.0), 0.0, 1.0);
}

@fragment fn fragment() -> @location(0) vec4f {
  return vec4f(1.0, 0.0, 0.0, 0.0);
}
