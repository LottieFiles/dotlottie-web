mod pad;
mod swarm;

use kit::{
    ease, key_pressed, middle, pointer, synth::Take, ChoiceInput, FillRule, Key, NumberInput, Script,
    Shape, Size, Text, TextInput, Vec2,
};

use self::{
    pad::Pad,
    swarm::{Swarm, Well, MOST},
};

const FREE: f32 = 6.0;
const HELD: f32 = 7.0;
const SHAPES: usize = 3;

struct Particles {
    swarm: Swarm,
    word: Option<TextInput>,
    colors: Option<ChoiceInput>,
    millions: Option<NumberInput>,
    most: u32,
    is_held: bool,
    shape: usize,
    left: f32,
    time: f32,
    late: f32,
    speed: f32,
    pad: Pad,
    stage: Size,
}

fn heart(size: f32) -> Shape {
    let shape = Shape::new();
    let s = size;
    shape
        .move_to(0.0, 0.95 * s)
        .cubic_to(-0.55 * s, 0.5 * s, -1.15 * s, 0.15 * s, -1.15 * s, -0.4 * s)
        .cubic_to(-1.15 * s, -0.8 * s, -0.85 * s, -1.0 * s, -0.58 * s, -1.0 * s)
        .cubic_to(-0.3 * s, -1.0 * s, -0.1 * s, -0.84 * s, 0.0, -0.6 * s)
        .cubic_to(0.1 * s, -0.84 * s, 0.3 * s, -1.0 * s, 0.58 * s, -1.0 * s)
        .cubic_to(0.85 * s, -1.0 * s, 1.15 * s, -0.8 * s, 1.15 * s, -0.4 * s)
        .cubic_to(1.15 * s, 0.15 * s, 0.55 * s, 0.5 * s, 0.0, 0.95 * s)
        .close()
        .fill(0xffff_ffff);

    shape
}

fn smile(size: f32) -> Shape {
    let shape = Shape::new();
    shape.set_fill_rule(FillRule::EvenOdd);
    shape.ellipse(0.0, 0.0, size, size);
    shape.ellipse(0.0, 0.0, 0.88 * size, 0.88 * size);
    for side in [-0.34, 0.34] {
        shape.ellipse(side * size, -0.24 * size, 0.1 * size, 0.17 * size);
    }
    let [x, y, deep, thick] = [0.52, 0.18, 0.5, 0.15].map(|part| part * size);
    shape
        .move_to(-x, y)
        .cubic_to(-x * 0.6, y + deep, x * 0.6, y + deep, x, y)
        .cubic_to(x * 0.74, y + deep + thick, -x * 0.74, y + deep + thick, -x, y)
        .close()
        .fill(0xffff_ffff);

    shape
}

impl Particles {
    fn hold(&mut self, shape: usize) {
        let center = middle(self.stage);
        match shape {
            0 => {
                let word = self.word.map(TextInput::get).unwrap_or_default();
                let text = Text::new();
                text.set_text(if word.trim().is_empty() { " " } else { &word });
                text.set_font("", 100.0).fill(0xffff_ffff);
                text.set_outline(2.5, 0xffff_ffff);
                let size = text.measure();
                let scale = (1120.0 / size.width.max(1.0)).min(3.4);
                text.set_pivot(size.width / 2.0, size.height / 2.0);
                text.set_scale(scale, scale);
                text.set_position(center.x - size.width / 2.0, center.y - size.height / 2.0);
                self.swarm.send(&text);
            }
            1 => {
                let shape = heart(250.0);
                shape.set_position(center.x, center.y + 10.0);
                self.swarm.send(&shape);
            }
            _ => {
                let shape = smile(270.0);
                shape.set_position(center.x, center.y);
                self.swarm.send(&shape);
            }
        }
        self.shape = shape;
        self.is_held = true;
        self.left = HELD;
        self.pad.next_chord();
    }

    fn let_go(&mut self) {
        self.swarm.let_go();
        self.is_held = false;
        self.left = FREE;
    }

    fn wells(&self, at: Vec2, is_down: bool, is_over: bool) -> [Well; 3] {
        let (center, time) = (middle(self.stage), self.time);
        let round = |speed: f32, phase: f32, spin: f32| Well {
            at: center
                + Vec2::new(
                    (time * speed + phase).cos() * center.x * 0.55,
                    (time * speed * 1.3 + phase).sin() * center.y * 0.55,
                ),
            pull: 620.0,
            spin,
        };
        let (pull, spin) = match (self.is_held, is_down, is_over) {
            (true, _, true) => (1.0, 0.0),
            (false, true, _) => (2600.0, 1100.0),
            _ => (0.0, 0.0),
        };

        [
            round(0.5, 0.0, 520.0),
            round(-0.37, 2.4, -460.0),
            Well { at, pull, spin },
        ]
    }

    fn pace(&mut self, passed: f32) {
        let wanted = self.millions.map_or(1.0, NumberInput::get);
        let wanted = (wanted.clamp(0.05, 2.0) / 2.0 * MOST as f32) as u32;
        let late = if passed > 1.0 / 48.0 { passed } else { -passed };
        self.late = (self.late + late).clamp(-0.5, 1.0);
        if self.late > 0.8 && self.time > 2.0 {
            self.late = 0.0;
            self.most = (self.most / 4 * 3).max(MOST / 16);
        }
        self.swarm.count = wanted.min(self.most);
    }
}

impl Script for Particles {
    fn init(stage: Size) -> Self {
        Self {
            swarm: Swarm::new(stage),
            word: TextInput::find("word"),
            colors: ChoiceInput::find("colors"),
            millions: NumberInput::find("millions"),
            most: MOST,
            is_held: false,
            shape: SHAPES - 1,
            left: 1.6,
            time: 0.0,
            late: 0.0,
            speed: 0.0,
            pad: Pad::new(),
            stage,
        }
    }

    fn update(&mut self, passed: f32) {
        self.pace(passed);
        let delta = passed.min(1.0 / 30.0);
        self.time += delta;
        self.left -= delta;

        let pointer = pointer();
        if pointer.pressed {
            self.pad.pluck(pointer.position.x / self.stage.width);
            self.let_go();
        } else if pointer.down {
            self.left = self.left.max(1.2);
        } else if self.word.is_some_and(TextInput::changed) {
            self.hold(0);
        } else if key_pressed(Key::Space) || (!self.is_held && self.left < 0.0) {
            self.hold((self.shape + 1) % SHAPES);
        } else if self.left < 0.0 {
            self.let_go();
        }

        let wells = self.wells(pointer.position.into(), pointer.down, pointer.over);
        let theme = self.colors.map_or(0, ChoiceInput::get) as usize;
        self.swarm.step(&wells, theme, delta);
        let speed = match (self.is_held, pointer.down) {
            (_, true) => 1.0,
            (true, _) => 0.05,
            _ => 0.55,
        };
        self.speed += (speed - self.speed) * ease(1.6, delta);
        self.pad.update(self.speed);
    }

    fn work(message: &[f32]) -> Vec<f32> {
        match message {
            [chord, open] => pad::drone(*chord as usize, *open),
            _ => Take::read(message).make(),
        }
    }
}

kit::export!(Particles);
