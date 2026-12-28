@group(0) @binding(1) var dye: texture_2d<f32>;

fn tall(at: vec2i) -> f32 {
  let last = vec2i(textureDimensions(dye)) - 1;
  let sum = dot(textureLoad(dye, clamp(at, vec2i(0), last), 0).rgb, vec3f(1.0));
  return sum / (1.0 + sum * 0.5);
}

@fragment fn fragment(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let at = vec2i(pixel.xy);
  let color = textureLoad(dye, at, 0).rgb;
  let steep = f32(textureDimensions(dye).x) / 640.0 * 2.6;
  let slope = steep * vec2f(
    tall(at - vec2i(1, 0)) - tall(at + vec2i(1, 0)),
    tall(at - vec2i(0, 1)) - tall(at + vec2i(0, 1)),
  );
  let long = inverseSqrt(dot(slope, slope) + 1.0);
  let lit = clamp((0.5 + dot(slope, vec2f(0.55, 0.62))) * long, 0.0, 1.4);
  let half = clamp((1.0 + dot(slope, vec2f(0.42, 0.46))) * long * 0.845, 0.0, 1.0);
  let shine = pow(half, 26.0) * min(dot(color, vec3f(1.0)) * 1.6, 1.0) * 0.5;
  let bright = color * (0.62 + lit * 0.85);
  let soft = sqrt(bright / (bright + 0.55) * 1.32);
  return vec4f(min(soft + shine + vec3f(7.0, 7.0, 15.0) / 255.0, vec3f(1.0)), 1.0);
}
