//! Plays by the keys. 1: a sound it makes, of nothing but 0.5, over and over. 2: pauses it. 3: has
//! it go on. 4: has it at half the volume. 5: stops it within a tenth of a second. 6: the MP3 of the
//! file, over and over. The stage is green while one of them plays, else red, or blue without the
//! MP3.
use dotlottie_script::*;

struct Sings {
    stage: Shape,
    half: Sound,
    tones: Option<Sound>,
    playing: Option<Playback>,
}

impl Sings {
    fn play(&mut self, is_half: bool) {
        if let Some(playing) = self.playing.take() {
            playing.stop(0.0);
        }
        let sound = if is_half {
            Some(&self.half)
        } else {
            self.tones.as_ref()
        };
        self.playing = sound.map(Sound::play);
        if let Some(playing) = &self.playing {
            playing.set_looping(true);
        }
    }
}

impl Script for Sings {
    fn init(size: Size) -> Self {
        let stage = Shape::new();
        stage.rect(0.0, 0.0, size.width, size.height, 0.0);
        root().add(&stage);
        Sings {
            stage,
            half: Sound::from_samples(8000, false, &[0.5; 8000]),
            tones: Sound::load("tones.mp3"),
            playing: None,
        }
    }

    fn update(&mut self, _: f32) {
        for event in device::events().filter(|event| event.kind == KEY_DOWN) {
            // Those of the digits are from 30 on.
            match (event.code.wrapping_sub(29), &self.playing) {
                (1, _) => self.play(true),
                (6, _) => self.play(false),
                (2, Some(playing)) => drop(playing.pause()),
                (3, Some(playing)) => drop(playing.resume()),
                (4, Some(playing)) => drop(playing.set_volume(0.5, 0.0)),
                (5, Some(playing)) => playing.stop(0.1),
                _ => {}
            }
        }
        let is_heard = self
            .playing
            .as_ref()
            .is_some_and(|playing| playing.position().is_some());
        self.stage.fill(match (&self.tones, is_heard) {
            (None, _) => 0x0000FFFF,
            (_, true) => 0x00FF00FF,
            (_, false) => 0xFF0000FF,
        });
    }
}

export!(Sings);
