
use std::f32::consts::TAU;

use crate::{workers::Worker, Playback, Sound};

pub const RATE: u32 = 32_000;

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Wave {
    Sine,
    Saw,
    Square,
    Triangle,
    Noise,
}

#[derive(Clone, Copy)]
pub struct Tone {
    pub wave: Wave,
    pub pitch: [f32; 2],
    pub loudness: f32,
    pub attack: f32,
    pub length: f32,
    pub open: f32,
    pub side: f32,
    pub after: f32,
}

impl Tone {
    pub const fn new(wave: Wave, pitch: f32, loudness: f32, length: f32) -> Self {
        Self {
            wave,
            pitch: [pitch; 2],
            loudness,
            attack: 0.003,
            length,
            open: 1.0,
            side: 0.0,
            after: 0.0,
        }
    }

    pub const fn gliding(self, to: f32) -> Self {
        Self {
            pitch: [self.pitch[0], to],
            ..self
        }
    }

    pub const fn swelling(self, attack: f32) -> Self {
        Self { attack, ..self }
    }

    pub const fn muffled(self, open: f32) -> Self {
        Self { open, ..self }
    }

    pub const fn at(self, side: f32) -> Self {
        Self { side, ..self }
    }

    pub const fn after(self, after: f32) -> Self {
        Self { after, ..self }
    }
}

impl Tone {
    fn add(self, frames: &mut [[f32; 2]]) {
        let step = 1.0 / RATE as f32;
        let Self {
            wave,
            pitch: [from, to],
            loudness,
            attack,
            length,
            open,
            side,
            after,
        } = self;
        let [left, right] = [1.0 - side, 1.0 + side].map(|side| (side * 0.5).sqrt());
        let (mut low, mut phase, mut noise) = (0.0_f32, 0.0_f32, 1_u32);
        let first = (after * RATE as f32) as usize;
        for nth in 0..(length * RATE as f32) as usize {
            let time = nth as f32 * step;
            let along = time / length;
            let pitch = to + (from - to) * (1.0 - along).powi(6);
            phase = (phase + pitch * step).fract();
            let raw = match wave {
                Wave::Sine => (phase * TAU).sin(),
                Wave::Triangle => 1.0 - 4.0 * (phase - 0.5).abs(),
                Wave::Saw => 2.0 * phase - 1.0 - smooth(phase, pitch * step),
                Wave::Square => {
                    let half = if phase < 0.5 { 1.0 } else { -1.0 };

                    half + smooth(phase, pitch * step) - smooth((phase + 0.5).fract(), pitch * step)
                }
                Wave::Noise => {
                    noise = noise.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);

                    noise as i32 as f32 / i32::MAX as f32
                }
            };
            low += (raw - low) * open;
            let fade = (1.0 - along) * (1.0 - along);
            let sample = low * loudness * fade * (time / attack).min(1.0);
            let count = frames.len();
            let frame = &mut frames[(first + nth) % count];
            frame[0] += sample * left;
            frame[1] += sample * right;
        }
    }
}

fn smooth(phase: f32, step: f32) -> f32 {
    if phase < step {
        let t = phase / step;

        t + t - t * t - 1.0
    } else if phase > 1.0 - step {
        let t = (phase - 1.0) / step;

        t * t + t + t + 1.0
    } else {
        0.0
    }
}

pub struct Room {
    echoes: [Vec<f32>; 8],
    at: [usize; 8],
    soft: [f32; 8],
    wet: f32,
    stay: f32,
}

impl Room {
    pub fn new(wet: f32, stay: f32) -> Self {
        Self {
            echoes: [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116].map(|len| vec![0.0; len * 2]),
            at: [0; 8],
            soft: [0.0; 8],
            wet,
            stay,
        }
    }

    pub fn fill(&mut self, frames: &mut [[f32; 2]]) {
        for frame in frames {
            let given = (frame[0] + frame[1]) * 0.12;
            for (nth, echo) in self.echoes.iter_mut().enumerate() {
                let heard = echo[self.at[nth]];
                self.soft[nth] += (heard - self.soft[nth]) * 0.35;
                echo[self.at[nth]] = given + self.soft[nth] * self.stay;
                self.at[nth] = (self.at[nth] + 1) % echo.len();
                let sign = if nth & 2 == 0 { 1.0 } else { -1.0 };
                frame[nth & 1] += heard * self.wet * sign;
            }
        }
    }
}

pub fn note(half_tones: f32) -> f32 {
    440.0 * (half_tones / 12.0).exp2()
}

pub struct Take {
    pub tones: Vec<Tone>,
    pub seconds: f32,
    pub room: [f32; 2],
    pub is_loop: bool,
}

impl Take {
    pub fn once(room: [f32; 2], tones: Vec<Tone>) -> Self {
        const ECHO: f32 = 1.2;
        let end = tones.iter().map(|tone| tone.after + tone.length);

        Self {
            seconds: end.fold(0.0, f32::max) + ECHO,
            tones,
            room,
            is_loop: false,
        }
    }

    pub fn looping(seconds: f32, room: [f32; 2], tones: Vec<Tone>) -> Self {
        Self {
            tones,
            seconds,
            room,
            is_loop: true,
        }
    }

    pub fn message(&self) -> Vec<f32> {
        let [wet, stay] = self.room;
        let mut message = vec![f32::from(self.is_loop), self.seconds, wet, stay];
        for tone in &self.tones {
            let [from, to] = tone.pitch;
            message.extend([
                tone.wave as u8 as f32,
                from,
                to,
                tone.loudness,
                tone.attack,
                tone.length,
                tone.open,
                tone.side,
                tone.after,
            ]);
        }

        message
    }

    pub fn read(message: &[f32]) -> Self {
        const WAVES: [Wave; 5] = [
            Wave::Sine,
            Wave::Saw,
            Wave::Square,
            Wave::Triangle,
            Wave::Noise,
        ];
        let tones = message[4..].as_chunks().0.iter().map(
            |&[wave, from, to, loudness, attack, length, open, side, after]| Tone {
                wave: WAVES[wave as usize],
                pitch: [from, to],
                loudness,
                attack,
                length,
                open,
                side,
                after,
            },
        );

        Self {
            tones: tones.collect(),
            seconds: message[1],
            room: [message[2], message[3]],
            is_loop: message[0] != 0.0,
        }
    }

    pub fn make(&self) -> Vec<f32> {
        let mut frames = vec![[0.0; 2]; (self.seconds * RATE as f32) as usize];
        for tone in &self.tones {
            tone.add(&mut frames);
        }
        let mut room = Room::new(self.room[0], self.room[1]);
        if self.is_loop {
            let echo = frames.len().min(2 * RATE as usize);
            room.fill(&mut frames[frames.len() - echo..].to_vec());
        }
        room.fill(&mut frames);

        frames.into_flattened()
    }
}

pub fn bytes(floats: &[f32]) -> Vec<u8> {
    floats
        .iter()
        .flat_map(|float| float.to_le_bytes())
        .collect()
}

pub fn floats(bytes: &[u8]) -> Vec<f32> {
    let floats = bytes.as_chunks().0.iter();

    floats.map(|bytes| f32::from_le_bytes(*bytes)).collect()
}

pub struct Sounds {
    maker: Option<Worker>,
    waits: usize,
    made: Vec<Sound>,
}

impl Sounds {
    pub fn make(messages: impl IntoIterator<Item = Vec<f32>>) -> Self {
        let maker = Worker::new();
        let mut waits = 0;
        for message in messages {
            maker.post(&bytes(&message));
            waits += 1;
        }

        Self {
            maker: Some(maker),
            waits,
            made: Vec::new(),
        }
    }

    pub fn update(&mut self) {
        let Some(maker) = &self.maker else {
            return;
        };
        if let Some(samples) = maker.poll() {
            self.made
                .push(Sound::from_samples(RATE, true, &floats(&samples)));
            if self.made.len() == self.waits {
                self.maker = None;
            }
        }
    }

    pub fn play(&self, nth: usize, volume: f32, delay: f32) -> Option<Playback> {
        let playback = self.made.get(nth)?.play_in(delay);
        playback.set_volume(volume, 0.0);

        Some(playback)
    }
}
