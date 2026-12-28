mod air;
mod camera;
mod fine;
mod land;
mod show;
mod view;

use std::f32::consts::{PI, TAU};

use kit::{
    key_down, pointer, synth::Take, Key, Pace, Random, Script, Size, Vec2,
};

use self::{
    air::Air,
    camera::Camera,
    fine::Fine,
    land::{height, SEA},
    show::Show,
    view::View,
};

const RINGS: usize = 7;
const RING: f32 = 15.0;
const TRAIL: usize = 46;
const BEFORE: f32 = 30.0;

fn ground(at: Vec2) -> f32 {
    height(at).max(SEA)
}

#[derive(Clone, Copy)]
struct Ring {
    at: Vec2,
    high: f32,
    heading: f32,
    gone: Option<f32>,
    is_won: bool,
}

struct Glide {
    view: View,
    fine: Fine,
    camera: Camera,
    random: Random,
    time: f32,
    pace: Pace,
    idle: f32,

    at: Vec2,
    high: f32,
    heading: f32,
    climb: f32,
    roll: f32,
    way: Vec2,
    speed: f32,
    boost: f32,
    rings: Vec<Ring>,
    won: u32,
    run: u32,
    trail: Vec<[(Vec2, f32); 2]>,

    air: Air,
    stage: Size,
    show: Show,
}

fn short(angle: f32) -> f32 {
    (angle + PI).rem_euclid(TAU) - PI
}

impl Glide {
    fn add_ring(&mut self) {
        let last = self.rings.last().copied().unwrap_or(Ring {
            at: self.at,
            high: self.high,
            heading: self.heading,
            gone: None,
            is_won: false,
        });
        let heading = last.heading + self.random.range(-0.62..0.62);
        let at = last.at + Vec2::from_angle((last.heading + heading) / 2.0) * 235.0;
        let mut floor = 0.0_f32;
        for step in 0..14 {
            let on = last.at.lerp(at, step as f32 / 12.0);
            floor = floor.max(ground(on));
        }
        let wanted = floor + self.random.range(20.0..38.0);
        self.rings.push(Ring {
            at,
            high: wanted.max(last.high - 45.0),
            heading,
            gone: None,
            is_won: false,
        });
    }

    fn steer(&self) -> Vec2 {
        let keys = [
            (Key::Right, Key::D, Vec2::new(1.0, 0.0)),
            (Key::Left, Key::A, Vec2::new(-1.0, 0.0)),
            (Key::Up, Key::W, Vec2::new(0.0, 1.0)),
            (Key::Down, Key::S, Vec2::new(0.0, -1.0)),
        ];
        let way = keys.into_iter().fold(Vec2::ZERO, |sum, (key, other, way)| {
            let is_down = key_down(key) || key_down(other);

            if is_down {
                sum + way
            } else {
                sum
            }
        });
        if way != Vec2::ZERO {
            return way;
        }
        if self.idle < 4.0 {
            let Size { width, height } = self.stage;
            let off = Vec2::from(pointer().position) - Vec2::new(width, height) / 2.0;

            return Vec2::new(off.x / (width * 0.4), off.y / (height * -0.4));
        }
        let Some(ring) = self.rings.iter().find(|ring| ring.gone.is_none()) else {
            return Vec2::ZERO;
        };
        let to = ring.at - self.at;
        let turn = short(to.angle() - self.heading);
        let rise = (ring.high - self.high) / to.length().max(20.0);

        Vec2::new(turn * 2.6, (rise * 3.4 - self.climb * 0.2).clamp(-1.0, 1.0))
    }

    fn fly(&mut self, delta: f32) {
        let wanted = self
            .steer()
            .clamp(Vec2::new(-1.0, -1.0), Vec2::new(1.0, 1.0));
        self.way += (wanted - self.way) * (delta * 9.0).min(1.0);
        let way = self.way;
        let is_fast = key_down(Key::Space) || pointer().down;
        self.boost = (self.boost - delta).max(if is_fast { 0.4 } else { 0.0 });
        let wanted = 88.0 + 62.0 * self.boost.min(1.0) - self.climb * 24.0;
        self.speed += (wanted - self.speed) * (delta * 1.8).min(1.0);
        self.roll += (way.x * 0.85 - self.roll) * (delta * 4.8).min(1.0);
        self.climb += (way.y * 0.72 - self.climb) * (delta * 4.2).min(1.0);
        self.heading += self.roll * 1.15 * delta;
        self.at += Vec2::from_angle(self.heading) * self.speed * delta;
        self.high += self.climb * self.speed * 0.62 * delta;

        let floor = ground(self.at + Vec2::from_angle(self.heading) * 14.0);
        let least = floor.max(ground(self.at)) + 7.0;
        if self.high < least {
            let part = (delta * 9.0).min(1.0);
            self.high += (least - self.high) * part;
            self.climb += (0.15 - self.climb).max(0.0) * part;
        }
        self.high = self.high.min(330.0);
    }

    fn follow(&mut self, delta: f32) {
        let back = Vec2::from_angle(self.heading) * -BEFORE;
        let to = self.at + back;
        let high = (self.high + 7.5 - self.climb * 9.0).max(ground(to) + 5.0);
        let camera = &mut self.camera;
        camera.at = to;
        camera.high += (high - camera.high) * (delta * 5.5).min(1.0);
        camera.high = camera.high.max(high - 14.0);
        camera.heading = self.heading - self.roll * 0.1;
        camera.roll = -self.roll * 0.34;
        camera.horizon = 0.4 + self.climb * 0.2;
    }

    fn pass(&mut self, delta: f32) {
        for index in 0..self.rings.len() {
            let ring = self.rings[index];
            if let Some(gone) = ring.gone {
                self.rings[index].gone = Some(gone + delta);
                continue;
            }
            let off = (ring.at - self.at).rotated(-ring.heading);
            if off.x > 0.0 {
                break;
            }
            let aside = Vec2::new(off.y, ring.high - self.high).length();
            let is_won = aside < RING + 3.0;
            self.rings[index].gone = Some(0.0);
            self.rings[index].is_won = is_won;
            if is_won {
                self.won += 1;
                self.run += 1;
                self.boost = 1.4;
                self.air.ring(self.run);
            } else {
                self.run = 0;
                self.air.miss();
            }
        }
        while self.rings.first().is_some_and(|ring| ring.gone > Some(1.0)) {
            self.rings.remove(0);
        }
        while self.rings.len() < RINGS {
            self.add_ring();
        }
    }
}

impl Script for Glide {
    fn init(stage: Size) -> Self {
        let at = Vec2::new(300.0, 420.0);
        let high = ground(at) + 50.0;

        Self {
            view: View::new(stage),
            fine: Fine::new(stage),
            camera: Camera {
                at,
                high: high + 8.0,
                heading: 0.2,
                horizon: 0.4,
                roll: 0.0,
            },
            random: Random::new(5),
            time: 0.0,
            pace: Pace::default(),
            idle: 99.0,
            at,
            high,
            heading: 0.2,
            climb: 0.0,
            roll: 0.0,
            way: Vec2::ZERO,
            speed: 90.0,
            boost: 0.0,
            rings: Vec::new(),
            won: 0,
            run: 0,
            trail: Vec::new(),
            air: Air::new(),
            stage,
            show: Show::new(stage),
        }
    }

    fn update(&mut self, passed: f32) {
        let delta = self.pace.even(passed).min(1.0 / 30.0);
        self.time += delta;
        self.idle += delta;
        let is_steered = [
            Key::Right,
            Key::Left,
            Key::Up,
            Key::Down,
            Key::A,
            Key::D,
            Key::W,
            Key::S,
        ]
        .into_iter()
        .any(key_down);
        if pointer().down || is_steered {
            self.idle = 0.0;
        }
        let is_uneven = self.pace.is_uneven() && self.time > 2.0;
        self.fine.update(&mut self.view, passed, delta, is_uneven);

        self.pass(delta);
        self.fly(delta);
        self.follow(delta);

        let aside = Vec2::from_angle(self.heading + PI / 2.0) * (4.5 * self.roll.cos());
        let lift = 4.5 * self.roll.sin();
        self.trail.push([
            (self.at - aside, self.high + lift + 0.6),
            (self.at + aside, self.high - lift + 0.6),
        ]);
        if self.trail.len() > TRAIL {
            self.trail.remove(0);
        }

        self.view.paint(self.camera, self.time);
        let low = 1.0 - ((self.high - ground(self.at)) / 70.0).clamp(0.0, 1.0);
        self.air.update((self.speed - 60.0) / 100.0, low, self.roll);
        self.draw();
    }

    fn work(message: &[f32]) -> Vec<f32> {
        match message {
            [seconds] => air::gale(*seconds),
            _ => Take::read(message).make(),
        }
    }
}

kit::export!(Glide);
