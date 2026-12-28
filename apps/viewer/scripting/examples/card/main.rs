mod faces;

use std::f32::consts::{PI, TAU};

use kit::{
    ease,
    gpu::{Format, Material, Shader, Surface},
    key_pressed, pointer, root, seen_width, BooleanInput, ChoiceInput, Color, ColorInput, Key,
    Picture, Script, Size, Spring, TextInput, Vec2,
};

use self::faces::{Back, Front, HIGH, WIDE};

struct Card {
    front: Front,
    faces: [Surface; 2],
    shown: Surface,
    material: Material,
    picture: Picture,
    wide: usize,
    turn: Spring,
    lean: Spring,
    grabbed: Option<(Vec2, f32)>,
    moved: f32,
    lamp: Vec2,
    look: [f32; 3],
    tint: Color,
    time: f32,
    idle: f32,
    inputs: Inputs,
    stage: Size,
}

struct Inputs {
    name: Option<TextInput>,
    finish: Option<ChoiceInput>,
    tint: Option<ColorInput>,
    flipped: Option<BooleanInput>,
}

impl Card {
    fn is_flipped(&self) -> bool {
        self.inputs.flipped.is_some_and(BooleanInput::get)
    }

    fn flip(&mut self, is_flipped: bool) {
        if let Some(flipped) = self.inputs.flipped {
            flipped.set(is_flipped);
        }
    }

    fn rest(&self) -> f32 {
        let face = if self.is_flipped() { PI } else { 0.0 };

        ((self.turn.at - face) / TAU).round() * TAU + face
    }

    fn name(&self) {
        let name = self.inputs.name.map(TextInput::get).unwrap_or_default();
        self.front.say(&name);
        self.faces[0].clear(0);
        self.faces[0].draw_node(&self.front.group.raw);
    }

    fn draw(&self) {
        let high = self.wide as f32 * 9.0 / 16.0;
        let [holo, metal, galaxy] = self.look;
        self.material.set_values(&[
            self.wide as f32,
            high,
            self.time,
            0.0,
            self.tint.red,
            self.tint.green,
            self.tint.blue,
            1.0,
            self.turn.at,
            self.lean.at,
            self.lamp.x,
            self.lamp.y,
            holo,
            metal,
            galaxy,
        ]);
        self.shown.fill(&self.material);
    }
}

fn shown(wide: usize) -> Surface {
    Surface::new(wide as u32, wide as u32 * 9 / 16, Format::Color)
}

impl Script for Card {
    fn init(stage: Size) -> Self {
        let wide = seen_width(stage, 960, 1920);
        let faces = [(); 2].map(|()| Surface::new(2 * WIDE, 2 * HIGH, Format::Color));
        faces[1].draw_node(&Back::new().group.raw);
        let material = Material::new(&Shader::load("card.wgsl").unwrap());
        for (slot, face) in faces.iter().enumerate() {
            material.set_surface(slot as u32, face);
        }
        let shown = shown(wide);
        let picture = Picture::new();
        picture.set_size(stage.width, stage.height);
        picture.show(&shown);
        root().add(&picture);
        let inputs = Inputs {
            name: TextInput::find("name"),
            finish: ChoiceInput::find("finish"),
            tint: ColorInput::find("tint"),
            flipped: BooleanInput::find("flipped"),
        };
        let mut card = Self {
            front: Front::new(),
            faces,
            shown,
            material,
            picture,
            wide,
            turn: Spring::new(-2.4),
            lean: Spring::new(0.5),
            grabbed: None,
            moved: 0.0,
            lamp: Vec2::new(-0.4, 0.5),
            look: [0.0; 3],
            tint: Color::hex(inputs.tint.map_or(0, ColorInput::get) >> 8),
            time: 0.0,
            idle: 99.0,
            inputs,
            stage,
        };
        let finish = card.inputs.finish.map_or(0, ChoiceInput::get) as usize;
        card.look[finish.min(2)] = 1.0;
        card.name();
        card.draw();

        card
    }

    fn update(&mut self, passed: f32) {
        let delta = passed.min(1.0 / 30.0);
        self.time += delta;
        self.idle += delta;
        let wide = seen_width(self.stage, 960, 1920);
        if wide != self.wide {
            self.wide = wide;
            self.shown = shown(wide);
            self.picture.show(&self.shown);
        }
        if self.inputs.name.is_some_and(TextInput::changed) {
            self.name();
        }

        let press = pointer();
        let at = Vec2::from(press.position);
        let Size { width, height } = self.stage;
        let place = Vec2::new(at.x / width * 2.0 - 1.0, 1.0 - at.y / height * 2.0);
        if press.over || press.down {
            self.idle = 0.0;
        }
        if press.pressed {
            self.grabbed = Some((at, self.turn.at));
            self.moved = 0.0;
        }
        let sway = Vec2::new(
            (self.time * 0.7).sin() * 0.34,
            (self.time * 0.9 + 1.0).sin() * 0.16,
        );
        let is_idle = self.idle > 1.2;
        let tilt = if is_idle {
            sway
        } else {
            Vec2::new(place.x * 0.5, place.y * -0.34)
        };
        match self.grabbed {
            Some((from, turn)) if press.down => {
                self.moved = self.moved.max(at.distance(from));
                let to = turn + (at.x - from.x) / width * 6.0;
                self.turn.follow(to, 420.0, 34.0, delta);
            }
            Some(_) => {
                self.grabbed = None;
                if self.moved < 8.0 {
                    self.flip(!self.is_flipped());
                } else {
                    let to = self.turn.at + self.turn.speed * 0.16;
                    self.flip(to.cos() < 0.0);
                    self.turn.speed = self.turn.speed.clamp(-16.0, 16.0);
                }
            }
            None => {
                if key_pressed(Key::Space) {
                    self.flip(!self.is_flipped());
                }
                self.turn.follow(self.rest() + tilt.x, 46.0, 8.6, delta);
            }
        }
        self.lean.follow(tilt.y, 60.0, 9.0, delta);
        let lamp = if is_idle {
            Vec2::new((self.time * 0.8).cos() * 0.8, 0.45 + (self.time * 0.6).sin() * 0.4)
        } else {
            place
        };
        self.lamp += (lamp - self.lamp) * ease(5.0, delta);

        let finish = self.inputs.finish.map_or(0, ChoiceInput::get) as usize;
        for (nth, look) in self.look.iter_mut().enumerate() {
            let to = f32::from(u8::from(nth == finish.min(2)));
            *look += (to - *look) * ease(6.0, delta);
        }
        let tint = Color::hex(self.inputs.tint.map_or(0, ColorInput::get) >> 8);
        self.tint = self.tint.lerp(tint, ease(8.0, delta));

        self.draw();
    }
}

kit::export!(Card);
