/* Has an input of each kind. The stage is as `sky` says. What `size` is as it starts it says by
 * `first`. As `go` is fired it adds `level` to `size`, has `on` be the other, puts "!" after `name`
 * and doubles the numbers of `path`, and then fires `done` twice. */
#include "dotlottie_script.h"

DL_ROOM(4096)

static dl_node stage;
static dl_input size, on, sky, level, name, path, go, first, done;

#define FIND(id, kind) find(#id, sizeof #id - 1, kind)
static dl_input find(const char *id, uint32_t len, dl_input_kind kind) {
  dl_maybe_input it;
  dl_inputs_find(id, len, kind, &it);
  if (!it.is_some) __builtin_trap();
  return it.input;
}

DL_INIT void init(float width, float height) {
  size = FIND(size, DL_INPUT_NUMBER);
  on = FIND(on, DL_INPUT_BOOLEAN);
  sky = FIND(sky, DL_INPUT_COLOR);
  level = FIND(level, DL_INPUT_CHOICE);
  name = FIND(name, DL_INPUT_TEXT);
  path = FIND(path, DL_INPUT_NUMBERS);
  go = FIND(go, DL_INPUT_TRIGGER);
  first = FIND(first, DL_INPUT_NUMBER);
  done = FIND(done, DL_INPUT_TRIGGER);
  dl_inputs_set_number(first, dl_inputs_number(size));
  stage = dl_node_new(DL_SHAPE);
  dl_shape_rect(stage, 0, 0, width, height, 0);
  dl_node_add(dl_root(), stage);
}

DL_UPDATE void update(float delta) {
  dl_shape_fill(stage, dl_inputs_color(sky));
  if (!dl_inputs_fired(go)) return;
  dl_inputs_set_number(size, dl_inputs_number(size) + dl_inputs_choice(level));
  dl_inputs_set_boolean(on, !dl_inputs_boolean(on));
  dl_string text;
  dl_inputs_text(name, &text);
  char said[64];
  uint32_t len = text.len < 63 ? text.len : 63;
  for (uint32_t nth = 0; nth < len; nth++) said[nth] = text.data[nth];
  said[len] = '!';
  dl_inputs_set_text(name, said, len + 1);
  dl_floats list;
  dl_inputs_numbers(path, &list);
  float twice[16];
  uint32_t count = list.count < 16 ? list.count : 16;
  for (uint32_t nth = 0; nth < count; nth++) twice[nth] = 2 * list.data[nth];
  dl_inputs_set_numbers(path, twice, count);
  dl_inputs_fire(done);
  dl_inputs_fire(done);
}
