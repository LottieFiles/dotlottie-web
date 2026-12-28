use std::f32::consts::{PI, TAU};

use kit::{root, Cap, Color, Join, Label, Path, Shape, Size, Vec2};

use super::{
    land::SEA,
    ground, short, Glide, Ring, RING, RINGS, TRAIL,
};

struct Hoop([Shape; 3]);

pub struct Show {
    ahead: Vec<Hoop>,
    behind: Vec<Hoop>,
    smoke: Shape,
    faces: [Shape; 4],
    score: [Label; 2],
    note: [Label; 2],
    plus: Label,
    path: Path,
}

impl Hoop {
    fn new() -> Self {
        Self([(); 3].map(|()| {
            let shape = Shape::new();
            shape.set_stroke_style(Cap::Butt, Join::Round, 4.0);
            root().add(&shape);

            shape
        }))
    }

    fn hide(&self) {
        for shape in &self.0 {
            shape.set_visible(false);
        }
    }
}

fn hoops() -> Vec<Hoop> {
    let mut hoops: Vec<_> = (0..RINGS).map(|_| Hoop::new()).collect();
    hoops.reverse();

    hoops
}

impl Show {
    pub fn new(stage: Size) -> Self {
        let added = |shape: Shape| {
            root().add(&shape);

            shape
        };
        let ahead = hoops();
        let smoke = added(Shape::new());
        smoke.fill(Color::WHITE.with_alpha(0.5).rgba());
        let faces = [(); 4].map(|()| added(Shape::new()));
        let behind = hoops();

        let text = |size, x, y, color, bold| {
            let label = Label::new(size, color, bold);
            label.put(x, y);
            root().add(&label);

            label
        };
        let dark = Color::hex(0x5a3c60);
        let plus = Label::new(46.0, Color::hex(0xfff0b8), 2.0).centered();
        root().add(&plus);
        plus.put(stage.width / 2.0, 210.0);

        Self {
            ahead,
            behind,
            smoke,
            faces,
            score: [
                text(54.0, 42.0, 84.0, dark, 3.0),
                text(54.0, 40.0, 81.0, Color::WHITE, 2.0),
            ],
            note: [
                text(20.0, 42.0, 113.0, dark, 3.0),
                text(20.0, 41.0, 112.0, Color::WHITE, 0.3),
            ],
            plus,
            path: Path::default(),
        }
    }
}

impl Glide {
    fn corners(&self) -> Option<[Vec2; 5]> {
        let (middle, far) = self.camera.place(self.at, self.high, self.stage)?;
        let size = 4.6 * self.stage.width * 0.62 / far;
        let (roll_sin, roll_cos) = (self.roll * 0.95).sin_cos();
        let pitch = 0.3 - self.climb * 0.55;
        let flap = (self.time * 3.0).sin() * 0.05;
        let all = [
            (0.0, 0.0, 1.25),
            (-1.0, 0.2 + flap, -0.85),
            (-0.1, 0.0, -0.7),
            (0.1, 0.0, -0.7),
            (1.0, 0.2 + flap, -0.85),
        ];

        Some(all.map(|(aside, up, ahead)| {
            let rise = up + ahead * pitch;
            let lean = ahead * self.roll * 0.24;

            middle
                + Vec2::new(
                    (aside * roll_cos + rise * roll_sin + lean) * size,
                    (aside * roll_sin - rise * roll_cos) * size,
                )
        }))
    }

    fn draw_plane(&mut self) {
        let corners = self.corners();
        for face in &self.show.faces {
            face.set_visible(corners.is_some());
        }
        let Some([nose, left, inner_left, inner_right, right]) = corners else {
            return;
        };
        let keel = (inner_left + inner_right) / 2.0
            + Vec2::new(-self.roll.sin(), self.roll.cos()) * nose.distance(left) * 0.22;
        let faces = [
            [nose, inner_left, keel],
            [nose, inner_right, keel],
            [nose, left, inner_left],
            [nose, right, inner_right],
        ];
        let sun = short(self.heading);
        let lights = [
            0.5,
            0.62,
            0.86 + self.roll * 0.16 - sun.sin() * 0.06,
            0.86 - self.roll * 0.16 + sun.sin() * 0.06,
        ];
        for ((face, shape), light) in faces.iter().zip(&self.show.faces).zip(lights) {
            let [a, b, c] = *face;
            let light = light.clamp(0.3, 1.0);
            let color = Color::hex(0x8a6a9c).lerp(Color::hex(0xfffaf2), light);
            shape.clear().move_to(a.x, a.y).line_to(b.x, b.y);
            shape.line_to(c.x, c.y).close().fill(color.rgba());
        }
    }

    fn draw_trail(&mut self) {
        let path = &mut self.show.path;
        path.clear();
        for tip in 0..2 {
            let mut last: Option<(Vec2, f32)> = None;
            for (nth, tips) in self.trail.iter().enumerate() {
                let (at, high) = tips[tip];
                let Some((on, far)) = self.camera.place(at, high, self.stage) else {
                    last = None;
                    continue;
                };
                let thick = nth as f32 / TRAIL as f32 * 42.0 / far;
                if let Some((before, thin)) = last {
                    path.move_to(before.x, before.y - thin)
                        .line_to(on.x, on.y - thick)
                        .line_to(on.x, on.y + thick)
                        .line_to(before.x, before.y + thin)
                        .close();
                }
                last = Some((on, thick));
            }
        }
        path.give_to(&self.show.smoke);
    }

    fn is_hidden(&self, ring: &Ring) -> bool {
        (1..20).any(|step| {
            let part = step as f32 / 20.0;
            let at = self.camera.at.lerp(ring.at, part);
            let high = self.camera.high + (ring.high - self.camera.high) * part;

            ground(at) > high + 3.0
        })
    }

    fn trace(&mut self, ring: &Ring) -> Option<f32> {
        let (_, far) = self.camera.place(ring.at, ring.high, self.stage)?;
        let radius = RING * (1.0 + ring.gone.unwrap_or(0.0) * 2.2);
        let across = Vec2::from_angle(ring.heading + PI / 2.0);
        self.show.path.clear();
        for part in 0..40 {
            let (sin, cos) = (part as f32 / 40.0 * TAU).sin_cos();
            let at = ring.at + across * cos * radius;
            let high = ring.high + sin * radius;
            let (on, _) = self.camera.place(at, high, self.stage)?;
            if part == 0 {
                self.show.path.move_to(on.x, on.y);
            } else {
                self.show.path.line_to(on.x, on.y);
            }
        }
        self.show.path.close();

        Some(far)
    }

    fn draw_rings(&mut self) {
        for index in 0..RINGS {
            let ring = self.rings[index];
            let is_behind = ring.gone.is_some();
            self.show.ahead[index].hide();
            self.show.behind[index].hide();
            if is_behind && !ring.is_won || !is_behind && self.is_hidden(&ring) {
                continue;
            }
            let Some(far) = self.trace(&ring) else {
                continue;
            };
            let gone = ring.gone.unwrap_or(0.0);
            let seen = (1.0 - far / 900.0).clamp(0.25, 1.0) * (1.0 - gone).max(0.0);
            let thick = (760.0 / far).clamp(1.6, 26.0);
            let pulse = 0.5 + 0.5 * (self.time * 5.0 - index as f32).sin();
            let Show {
                ahead,
                behind,
                path,
                ..
            } = &self.show;
            let Hoop(shapes) = &(if is_behind { behind } else { ahead })[index];
            let looks = [
                (4.0, 0xff8a3d, 0.16),
                (2.1, 0xffa02e, 0.3 + 0.2 * pulse),
                (0.8, 0xfff0b8, 1.0),
            ];
            for (shape, (wide, color, alpha)) in shapes.iter().zip(looks) {
                path.give_to(shape);
                let color = Color::hex(color).with_alpha(alpha * seen);
                shape.stroke(thick * wide, color.rgba());
                shape.set_visible(true);
            }
        }
    }

    pub fn draw(&mut self) {
        self.draw_rings();
        self.draw_trail();
        self.draw_plane();

        let score = self.won.to_string();
        let high = (self.high - SEA) * 4.0;
        let note = format!(
            "rings, {} m up, {} km/h",
            high as i32,
            (self.speed * 2.6) as i32
        );
        for (labels, text) in [(&mut self.show.score, score), (&mut self.show.note, note)] {
            for label in labels {
                label.say(&text);
            }
        }
        let fresh = self.rings.iter().find(|ring| ring.is_won);
        let gone = fresh.and_then(|ring| ring.gone);
        let plus = &mut self.show.plus;
        plus.set_visible(gone.is_some());
        if let Some(gone) = gone {
            if self.run > 1 {
                plus.say(&format!("{} in a row", self.run));
            } else {
                plus.say("Nice");
            }
            plus.put(self.stage.width / 2.0, 210.0 - gone * 40.0);
            let scale = 1.0 + gone * 0.2;
            plus.set_scale(scale, scale);
        }
    }
}
