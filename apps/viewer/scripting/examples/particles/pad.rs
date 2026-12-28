use kit::{
    synth::{note, Room, Sounds, Take, Tone, Wave, RATE},
    Playback,
};

const CHORDS: [[f32; 4]; 4] = [
    [-24.0, -17.0, -9.0, 2.0],
    [-28.0, -16.0, -9.0, 0.0],
    [-21.0, -14.0, -5.0, 2.0],
    [-26.0, -14.0, -7.0, -2.0],
];
const SCALE: [f32; 8] = [-12.0, -9.0, -7.0, -5.0, -2.0, 0.0, 3.0, 7.0];
const ROOM: [f32; 2] = [0.5, 0.86];
const OPEN: [f32; 2] = [0.03, 0.16];

pub fn drone(chord: usize, open: f32) -> Vec<f32> {
    const SECONDS: f32 = 4.0;
    let len = (SECONDS * RATE as f32) as usize;
    let steps = CHORDS[chord].map(|up| {
        [-0.5, 0.5].map(|side| {
            let waves = (note(up) * (1.0 + 0.004 * side) * SECONDS).round();

            waves / len as f32
        })
    });
    let mut low = [[0.0_f32; 2]; 2];
    let frames = (0..2 * len).map(|nth| {
        std::array::from_fn(|side| {
            let saw = |step: &[f32; 2]| ((nth % len) as f32 * step[side]).fract() - 0.5;
            let sum = steps.iter().map(saw).sum::<f32>() * 0.17;
            let [first, second] = &mut low[side];
            *first += (sum - *first) * open;
            *second += (*first - *second) * open;

            *second * 1.5
        })
    });
    let mut frames: Vec<[f32; 2]> = frames.collect();
    Room::new(ROOM[0], ROOM[1]).fill(&mut frames);

    frames.split_off(len).into_flattened()
}

pub struct Pad {
    drones: Sounds,
    bells: Sounds,
    chord: usize,
    playing: Option<[Playback; 2]>,
}

impl Pad {
    pub fn new() -> Self {
        let chords = 0..CHORDS.len();
        let drones = chords.flat_map(|nth| OPEN.map(|open| vec![nth as f32, open]));
        let chords = CHORDS.iter().map(|chord| {
            let bells = chord.iter().enumerate().map(|(nth, up)| {
                let bell = Tone::new(Wave::Sine, note(up + 24.0), 0.1, 2.4);

                bell.after(nth as f32 * 0.09).at(nth as f32 * 0.5 - 0.75)
            });

            Take::once(ROOM, bells.collect())
        });
        let plucks = SCALE.iter().enumerate().map(|(nth, up)| {
            let pluck = Tone::new(Wave::Triangle, note(up + 12.0), 0.3, 1.3);
            let side = (nth as f32 + 0.5) / SCALE.len() as f32 * 2.0 - 1.0;

            Take::once(ROOM, vec![pluck.at(side)])
        });

        Self {
            drones: Sounds::make(drones),
            bells: Sounds::make(chords.chain(plucks).map(|take| take.message())),
            chord: 0,
            playing: None,
        }
    }

    pub fn update(&mut self, speed: f32) {
        self.drones.update();
        self.bells.update();
        if self.playing.is_none() {
            let play = |nth| self.drones.play(2 * self.chord + nth, 0.0, 0.0);
            if let Some(open) = play(1) {
                self.playing = play(0).map(|closed| [closed, open]);
            }
            for drone in self.playing.iter().flatten() {
                drone.set_looping(true);
            }
        }
        if let Some([closed, open]) = &self.playing {
            closed.set_volume(1.0 - speed, 0.1);
            open.set_volume(speed, 0.1);
        }
    }

    pub fn next_chord(&mut self) {
        for drone in self.playing.take().iter().flatten() {
            drone.stop(1.0);
        }
        self.chord = (self.chord + 1) % CHORDS.len();
        self.bells.play(self.chord, 1.0, 0.0);
    }

    pub fn pluck(&self, at: f32) {
        let nth = ((at * SCALE.len() as f32) as usize).min(SCALE.len() - 1);
        self.bells.play(CHORDS.len() + nth, 1.0, 0.0);
    }
}
