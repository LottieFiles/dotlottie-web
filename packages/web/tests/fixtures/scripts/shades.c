/* A stage that a shader makes green, or red where there is no GPU for that. */
#include "dotlottie_script.h"

typedef struct {
  uint32_t is_some, shader;
} maybe_shader;

DL_IMPORT("system", "has") uint32_t has(const char *name, uint32_t length);
DL_IMPORT("gpu", "[static]shader.load") void load(const char *name, uint32_t length, maybe_shader *shader);
DL_IMPORT("gpu", "[constructor]material") uint32_t material_new(uint32_t shader);
DL_IMPORT("gpu", "[constructor]surface") uint32_t surface_new(uint32_t width, uint32_t height, uint32_t format);
DL_IMPORT("gpu", "[method]surface.fill") void fill(uint32_t surface, uint32_t material);
DL_IMPORT("gpu", "[method]surface.show") void show(uint32_t surface, dl_node on);

static uint32_t surface, material;

DL_INIT void init(float width, float height) {
  maybe_shader green = {0};
  if (has("gpu.shader.load", 15)) load("green.wgsl", 10, &green);
  dl_node all = dl_node_new(green.is_some ? DL_PICTURE : DL_SHAPE);
  if (green.is_some) {
    surface = surface_new(width, height, 0);
    material = material_new(green.shader);
    show(surface, all);
  } else {
    dl_shape_rect(all, 0, 0, width, height, 0);
    dl_shape_fill(all, 0xFF0000FF);
  }
  dl_node_add(dl_root(), all);
}

DL_UPDATE void update(float delta) {
  if (surface) fill(surface, material);
}
