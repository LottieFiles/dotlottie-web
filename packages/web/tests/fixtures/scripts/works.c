/* Has a job color each quarter of the stage, green if all is well, and a worker compute for a
 * while. `answered` is how often that did, and `slowest` the longest time between two frames. */
#include "dotlottie_script.h"

DL_ROOM(64)

static dl_node quarters[4];
static dl_rgba colors[4];
static dl_input answered, slowest;
static dl_worker worker;
static uint32_t asked, count, frames;
static float longest;

DL_JOB void job(uint32_t nth) { colors[nth] = 0x00FF00FF; }

DL_MESSAGE void message(const uint8_t *at, uint32_t len) {
  static uint32_t taken;
  uint32_t wanted = *(const uint32_t *)at;
  volatile float sum = 0;
  for (uint32_t nth = 0; nth < 60000000; nth++) sum += nth;
  /* It kept what it had, if it is the one that was asked before. */
  if (++taken != wanted) __builtin_trap();
  dl_worker_answer(&taken, 4);
}

static dl_input find(const char *id, uint32_t len) {
  dl_maybe_input it;
  dl_inputs_find(id, len, DL_INPUT_NUMBER, &it);
  if (!it.is_some) __builtin_trap();
  return it.input;
}

DL_INIT void init(float width, float height) {
  answered = find("answered", 8);
  slowest = find("slowest", 7);
  worker = dl_worker_new();
  for (uint32_t nth = 0; nth < 4; nth++) {
    quarters[nth] = dl_node_new(DL_SHAPE);
    dl_shape_rect(quarters[nth], nth * width / 4, 0, width / 4, height, 0);
    dl_node_add(dl_root(), quarters[nth]);
  }
}

DL_UPDATE void update(float delta) {
  dl_jobs_run(4);
  for (uint32_t nth = 0; nth < 4; nth++) dl_shape_fill(quarters[nth], colors[nth]);
  dl_answer answer;
  dl_worker_poll(worker, &answer);
  if (answer.is_some) dl_inputs_set_number(answered, ++count);
  if (asked == count) {
    asked++;
    dl_worker_post(worker, &asked, 4);
  }
  if (++frames > 10 && delta > longest) dl_inputs_set_number(slowest, longest = delta);
}
