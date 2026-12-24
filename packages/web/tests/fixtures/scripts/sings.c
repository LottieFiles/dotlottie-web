/* Plays by the keys. 1: a sound it makes, of nothing but 0.5, over and over. 2: pauses it. 3: has it
 * go on. 4: has it at half the volume. 5: stops it within a tenth of a second. 6: the MP3 of the file,
 * over and over. The stage is green while one of them plays, else red, or blue without the MP3. */
#include "dotlottie_script.h"

static dl_node stage;
static dl_sound half;
static dl_maybe_sound tones;
static dl_playback playing;

DL_INIT void init(float width, float height) {
  static float samples[8000];
  for (uint32_t nth = 0; nth < 8000; nth++) samples[nth] = 0.5f;
  half = dl_sound_from_samples(8000, false, samples, 8000);
  dl_sound_load("tones.mp3", 9, &tones);
  stage = dl_node_new(DL_SHAPE);
  dl_shape_rect(stage, 0, 0, width, height, 0);
  dl_node_add(dl_root(), stage);
}

static void play(dl_sound sound) {
  if (playing) {
    dl_playback_stop(playing, 0);
    dl_playback_drop(playing);
  }
  playing = dl_sound_play(sound, 0);
  dl_playback_set_looping(playing, true);
}

DL_UPDATE void update(float delta) {
  dl_maybe_event it;
  for (uint32_t nth = 0; dl_device_event_at(nth, &it), it.is_some; nth++) {
    if (it.event.kind != DL_KEY_DOWN) continue;
    /* Those of the digits are from 30 on. */
    switch (it.event.code - 29) {
      case 1: play(half); break;
      case 2: dl_playback_pause(playing); break;
      case 3: dl_playback_resume(playing); break;
      case 4: dl_playback_set_volume(playing, 0.5f, 0); break;
      case 5: dl_playback_stop(playing, 0.1f); break;
      case 6: play(tones.sound); break;
    }
  }
  dl_maybe_seconds position = {0};
  if (playing) dl_playback_position(playing, &position);
  dl_shape_fill(stage, !tones.is_some ? 0x0000FFFF : position.is_some ? 0x00FF00FF : 0xFF0000FF);
}
