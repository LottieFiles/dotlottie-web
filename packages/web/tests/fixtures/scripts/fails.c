/* The square of turns.c, always red, that fails in its third frame. */
#include "dotlottie_script.h"

static uint32_t frames;

DL_INIT void init(float width, float height) {
  dl_node square = dl_node_new(DL_SHAPE);
  dl_shape_rect(square, 0, 0, 50, 50, 0);
  dl_shape_fill(square, 0xFF0000FF);
  dl_node_add(dl_root(), square);
}

DL_UPDATE void update(float delta) {
  if (++frames == 3) __builtin_trap();
}
