/* Shows what it hears. The stage has red while a button or finger is down, green while a key
 * is held, and blue once it was scrolled down. A white square of 10 by 10 is at the pointer. */
#include "dotlottie_script.h"

static dl_node stage, square;
static uint32_t buttons, keys, blue;

DL_INIT void init(float width, float height) {
  stage = dl_node_new(DL_SHAPE);
  dl_shape_rect(stage, 0, 0, width, height, 0);
  dl_shape_fill(stage, 0x000000FF);
  dl_node_add(dl_root(), stage);
  square = dl_node_new(DL_SHAPE);
  dl_shape_rect(square, -5, -5, 10, 10, 0);
  dl_shape_fill(square, 0xFFFFFFFF);
  dl_node_set_position(square, -100, -100);
  dl_node_add(dl_root(), square);
}

DL_UPDATE void update(float delta) {
  dl_maybe_event it;
  for (uint32_t nth = 0; dl_device_event_at(nth, &it), it.is_some; nth++) {
    switch (it.event.kind) {
      case 1: case 2: case 3:
        dl_node_set_position(square, it.event.x, it.event.y);
        if (it.event.kind == 2) buttons++;
        if (it.event.kind == 3 && buttons) buttons--;
        break;
      case 5: buttons = 0; break;
      case 6: if (it.event.dy > 0) blue = 0xFF00; break;
      case 7: if (!(it.event.modifiers & 16)) keys++; break;
      case 8: if (keys) keys--; break;
      case 10: buttons = keys = 0; break;
    }
  }
  dl_shape_fill(stage, (buttons ? 0xFF000000 : 0) | (keys ? 0xFF0000 : 0) | blue | 0xFF);
}
