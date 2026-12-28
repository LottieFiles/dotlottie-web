use kit::{
    synth::{note, Sounds, Take, Tone, Wave, RATE},
    Playback,
};

const CHORDS: [[f32; 5]; 4] = [
    [-19.0, -12.0, -5.0, 0.0, 4.0],
    [-21.0, -9.0, -5.0, 2.0, 7.0],
    [-16.0, -9.0, -4.0, 0.0, 7.0],
    [-14.0, -7.0, -2.0, 5.0, 9.0],
];
const SCALE: [f32; 8] = [0.0, 2.0, 4.0, 7.0, 9.0, 12.0, 14.0, 16.0];
const BEAT: f32 = 0.8;
const ROOM: [f32; 2] = [0.42, 0.84];
const OPEN: f32 = 0.06;
const LOUD: f32 = 2.0;

pub fn gale(seconds: f32) -> Vec<f32> {
    let mut noise = 77_u32;
    let whites = (0..2 * (seconds * RATE as f32) as usize).map(|_| {
        noise ^= noise << 13;
        noise ^= noise >> 17;
        noise ^= noise << 5;

        noise as f32 / u32::MAX as f32 * 2.0 - 1.0
    });
    let mut wind: Vec<f32> = whites.collect();
    let mut low = [[0.0_f32; 2]; 2];
    let len = wind.len();
    let whites = wind.clone();
    for nth in (len - 8_192..len).chain(0..len) {
        let [one, two] = &mut low[nth % 2];
        *one += (whites[nth] - *one) * OPEN;
        *two += (*one - *two) * OPEN;
        wind[nth] = *two * 4.0 * 0.31 * LOUD;
    }

    wind
}

pub struct Air {
    gale: Sounds,
    sounds: Sounds,
    wind: Option<Playback>,
    has_tune: bool,
}

impl Air {
    pub fn new() -> Self {
        let mut tune = Vec::new();
        for beat in 0..8 * CHORDS.len() {
            let chord = CHORDS[beat / 8];
            let after = beat as f32 * BEAT;
            if beat % 8 == 0 {
                for (nth, up) in chord.into_iter().enumerate() {
                    let pad = Tone::new(Wave::Saw, note(up), 0.055, 7.0).swelling(1.6);
                    let pad = pad.muffled(0.05).at(nth as f32 * 0.4 - 0.8);
                    tune.push(pad.after(after));
                }
            }
            let up = chord[beat * 3 % 5] + 12.0;
            let pluck = Tone::new(Wave::Triangle, note(up), 0.075, 1.0);
            let side = if beat % 2 == 0 { -0.4 } else { 0.4 };
            tune.push(pluck.at(side).after(after));
        }
        let mut takes = vec![Take::looping((8 * CHORDS.len()) as f32 * BEAT, ROOM, tune)];
        takes.extend(SCALE.map(|up| {
            let bells = [0.0, 7.0, 12.0].into_iter().enumerate();
            let bells = bells.map(|(nth, over)| {
                let bell = Tone::new(Wave::Sine, note(12.0 + up + over), 0.15, 1.1);

                bell.after(nth as f32 * 0.07).at(nth as f32 * 0.5 - 0.5)
            });
            let rush = Tone::new(Wave::Noise, 1.0, 0.2, 0.7).swelling(0.15);

            Take::once(ROOM, bells.chain([rush.muffled(0.2)]).collect())
        }));
        let miss = Tone::new(Wave::Sine, note(-12.0), 0.14, 0.5).gliding(note(-15.0));
        takes.push(Take::once(ROOM, vec![miss]));

        Self {
            gale: Sounds::make([vec![4.0]]),
            sounds: Sounds::make(takes.iter().map(Take::message)),
            wind: None,
            has_tune: false,
        }
    }

    pub fn update(&mut self, speed: f32, low: f32, turn: f32) {
        self.gale.update();
        self.sounds.update();
        if !self.has_tune {
            if let Some(tune) = self.sounds.play(0, 1.0, 0.0) {
                tune.set_looping(true);
                self.has_tune = true;
            }
        }
        if self.wind.is_none() {
            self.wind = self.gale.play(0, 0.0, 0.0);
            if let Some(wind) = &self.wind {
                wind.set_looping(true);
            }
        }
        if let Some(wind) = &self.wind {
            let speed = speed.clamp(0.0, 1.0);
            let loud = 0.05 + 0.16 * speed + 0.1 * low;
            let open = (0.02 + 0.1 * speed + 0.05 * turn.abs()).min(0.4) / OPEN;
            wind.set_volume(loud / 0.31 * open.sqrt() / LOUD, 0.1);
            wind.set_speed(open, 0.1);
        }
    }

    pub fn ring(&self, run: u32) {
        let nth = (run as usize).saturating_sub(1) % SCALE.len();
        self.sounds.play(1 + nth, 1.0, 0.0);
    }

    pub fn miss(&self) {
        self.sounds.play(1 + SCALE.len(), 1.0, 0.0);
    }
}
