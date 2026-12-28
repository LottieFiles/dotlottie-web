mod bells;
mod fluid;

use std::f32::consts::TAU;

use kit::{key_pressed, middle, pointer, synth::Take, Color, Key, Random, Script, Size, Vec2};

use self::{
    bells::Bells,
    fluid::{Fluid, Splash},
};

const COLORS: [u32; 6] = [0xff2e63, 0xff9a1f, 0x18d6b0, 0x2d7dff, 0xa63dff, 0xffd43d];
const BEAT: f32 = 60.0 / 92.0 / 2.0;

fn light(color: u32, strength: f32) -> [f32; 4] {
    let Color {
        red, green, blue, ..
    } = Color::hex(color);
    let [red, green, blue] = [red, green, blue].map(|part| part * part * strength);

    [red, green, blue, 0.0]
}

struct Ink {
    fluid: Fluid,
    random: Random,
    time: f32,
    idle: f32,
    next: f32,
    beat: u32,
    color: usize,
    last: Vec2,
    drawn: f32,
    bells: Bells,
    stage: Size,
}

impl Ink {
    fn splash(&mut self, at: Vec2, way: Vec2, size: f32, color: usize) {
        self.fluid.splash(Splash {
            at: at / self.stage.width,
            way,
            size,
            light: light(COLORS[color % COLORS.len()], 2.4),
        });
    }

    fn bloom(&mut self) {
        let middle = middle(self.stage);
        for nth in 0..12 {
            let way = Vec2::from_angle(nth as f32 / 12.0 * TAU);
            self.splash(middle + way * 60.0, way * 520.0, 1.5, self.color + nth / 2);
        }
        self.color += 1;
    }

    fn play(&mut self) {
        let Size { width, height } = self.stage;
        self.beat += 1;
        let tune = [0, 3, 5, 7, 4, 2, 6, 3, 8, 5, 7, 9, 6, 4, 2, 5];
        let nth = tune[self.beat as usize % tune.len()];
        if self.beat % 8 == 6 || (self.beat % 16 == 11) {
            return;
        }
        let angle = self.beat as f32 * 2.399 + self.time * 0.2;
        let far = 0.16 + 0.26 * self.random.unit();
        let at = Vec2::new(
            width * (0.5 + far * angle.cos() * 1.5),
            height * (0.5 + far * angle.sin() * 1.5),
        );
        let way = Vec2::from_angle(angle + 1.9) * self.random.range(130.0..330.0);
        let size = self.random.range(1.0..1.9);
        self.splash(at, way, size, self.beat as usize / 2);
        self.bells.note(nth, 0.8);
    }
}

impl Script for Ink {
    fn init(stage: Size) -> Self {
        Self {
            fluid: Fluid::new(stage),
            random: Random::new(21),
            time: 0.0,
            idle: 99.0,
            next: 0.0,
            beat: 0,
            color: 0,
            last: Vec2::ZERO,
            drawn: 0.0,
            bells: Bells::new(),
            stage,
        }
    }

    fn update(&mut self, passed: f32) {
        let delta = passed.min(1.0 / 30.0);
        self.bells.update();
        self.fluid.pace(passed);
        if self.time == 0.0 {
            self.bloom();
        }
        self.time += delta;
        self.idle += delta;

        let press = pointer();
        let pointer = Vec2::from(press.position);
        if press.pressed {
            self.color += 1;
            self.last = pointer;
            self.drawn = 99.0;
        }
        if press.down {
            self.idle = 0.0;
            let moved = pointer - self.last;
            let parts = (moved.length() / 12.0).ceil().clamp(1.0, 24.0);
            for part in 0..parts as usize {
                let at = self.last.lerp(pointer, part as f32 / parts);
                let way = moved * (9.0 / parts);
                self.splash(at, way, 0.8, self.color);
            }
            self.drawn += moved.length();
            if self.drawn > 90.0 {
                self.drawn = 0.0;
                let up = (1.0 - pointer.y / self.stage.height).clamp(0.0, 1.0);
                self.bells.note((up * 11.0) as usize, 1.0);
            }
            self.last = pointer;
        }
        if key_pressed(Key::Space) {
            self.bloom();
            self.bells.burst();
        }
        self.next -= delta;
        while self.next <= 0.0 {
            self.next += BEAT;
            if self.idle > 2.0 {
                self.play();
            }
        }

        self.fluid.step(delta);
    }

    fn work(message: &[f32]) -> Vec<f32> {
        Take::read(message).make()
    }
}

kit::export!(Ink);
