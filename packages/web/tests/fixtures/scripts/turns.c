/* A square of 50 by 50 in the top left corner that is red and blue in turn, each for a 20th of
 * a second: longer than a frame, as a page need not see every one that a worker draws. */
#include "dotlottie_script.h"

static dl_node square;
static float seconds;

DL_INIT void init(float width, float height) {
  square = dl_node_new(DL_SHAPE);
  dl_shape_rect(square, 0, 0, 50, 50, 0);
  dl_node_add(dl_root(), square);
}

DL_UPDATE void update(float delta) {
  seconds += delta;
  dl_shape_fill(square, (uint32_t)(seconds * 20) & 1 ? 0x0000FFFF : 0xFF0000FF);
}
