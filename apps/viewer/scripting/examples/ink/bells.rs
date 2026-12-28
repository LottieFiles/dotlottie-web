use kit::synth::{note, Sounds, Take, Tone, Wave};

const SCALE: [f32; 5] = [0.0, 2.0, 5.0, 7.0, 9.0];
const CHORDS: [[f32; 4]; 4] = [
    [-28.0, -16.0, -9.0, -4.0],
    [-26.0, -14.0, -7.0, -2.0],
    [-31.0, -19.0, -12.0, -7.0],
    [-33.0, -16.0, -12.0, -5.0],
];
const CHORD: f32 = 60.0 / 92.0 * 8.0;
const ROOM: [f32; 2] = [0.5, 0.86];
const NOTES: usize = 12;

pub struct Bells {
    sounds: Sounds,
    has_chords: bool,
}

impl Bells {
    pub fn new() -> Self {
        let notes = (0..NOTES).map(|nth| {
            let pitch = note(SCALE[nth % 5] + 12.0 * (nth / 5) as f32 - 4.0);
            let parts = [(1.0, 1.0), (2.76, 0.34), (5.4, 0.12)].into_iter();
            let tones = parts.enumerate().map(|(part, (over, share))| {
                let length = 1.9 / (1.0 + part as f32 * 1.1);

                Tone::new(Wave::Sine, pitch * over, 0.3 * share, length)
            });

            Take::once(ROOM, tones.collect())
        });
        let mut takes: Vec<_> = notes.collect();
        let boom = Tone::new(Wave::Sine, 90.0, 0.6, 1.2).gliding(36.0);
        takes.push(Take::once(ROOM, vec![boom]));
        let mut pads = Vec::new();
        for (nth, chord) in CHORDS.into_iter().enumerate() {
            for (side, up) in chord.into_iter().enumerate() {
                let pad = Tone::new(Wave::Saw, note(up), 0.13, 6.4).swelling(1.4);
                let pad = pad.muffled(0.04).at(side as f32 * 0.5 - 0.75);
                pads.push(pad.after(nth as f32 * CHORD));
            }
        }
        takes.push(Take::looping(CHORDS.len() as f32 * CHORD, ROOM, pads));

        Self {
            sounds: Sounds::make(takes.iter().map(Take::message)),
            has_chords: false,
        }
    }

    pub fn update(&mut self) {
        self.sounds.update();
        if !self.has_chords {
            if let Some(chords) = self.sounds.play(NOTES + 1, 1.0, 0.0) {
                chords.set_looping(true);
                self.has_chords = true;
            }
        }
    }

    pub fn note(&self, nth: usize, volume: f32) {
        self.sounds.play(nth, volume, 0.0);
    }

    pub fn burst(&self) {
        for nth in 0..7 {
            self.sounds.play(nth * 2 % 11, 0.8, nth as f32 * 0.05);
        }
        self.sounds.play(NOTES, 1.0, 0.0);
    }
}
