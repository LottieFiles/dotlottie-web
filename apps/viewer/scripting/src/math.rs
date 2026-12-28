use std::ops::{Add, AddAssign, Div, DivAssign, Mul, MulAssign, Neg, Range, Sub, SubAssign};

use crate::{Point, Rgba, Size};

#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Vec2 {
    pub x: f32,
    pub y: f32,
}

impl Vec2 {
    pub const ZERO: Self = Self::new(0.0, 0.0);
    pub const ONE: Self = Self::new(1.0, 1.0);

    pub const fn new(x: f32, y: f32) -> Self {
        Self { x, y }
    }

    pub fn from_angle(radians: f32) -> Self {
        Self::new(radians.cos(), radians.sin())
    }

    pub fn angle(self) -> f32 {
        self.y.atan2(self.x)
    }

    pub fn dot(self, other: Self) -> f32 {
        self.x * other.x + self.y * other.y
    }

    pub fn length(self) -> f32 {
        self.dot(self).sqrt()
    }

    pub fn distance(self, to: Self) -> f32 {
        (to - self).length()
    }

    pub fn lerp(self, to: Self, t: f32) -> Self {
        self + (to - self) * t
    }

    pub fn rotated(self, radians: f32) -> Self {
        let (sin, cos) = radians.sin_cos();

        Self::new(self.x * cos - self.y * sin, self.x * sin + self.y * cos)
    }

    pub fn clamp(self, min: Self, max: Self) -> Self {
        Self::new(self.x.clamp(min.x, max.x), self.y.clamp(min.y, max.y))
    }
}

impl From<Point> for Vec2 {
    fn from(Point { x, y }: Point) -> Self {
        Self::new(x, y)
    }
}

impl From<[f32; 2]> for Vec2 {
    fn from([x, y]: [f32; 2]) -> Self {
        Self::new(x, y)
    }
}

macro_rules! operators {
    ($($op:ident $method:ident $op_assign:ident $method_assign:ident $sign:tt),*) => {
        $(
            impl $op for Vec2 {
                type Output = Self;

                fn $method(self, by: Self) -> Self {
                    Self::new(self.x $sign by.x, self.y $sign by.y)
                }
            }

            impl $op_assign for Vec2 {
                fn $method_assign(&mut self, by: Self) {
                    *self = *self $sign by;
                }
            }
        )*
    };
}

operators!(
    Add add AddAssign add_assign +,
    Sub sub SubAssign sub_assign -,
    Mul mul MulAssign mul_assign *
);

impl Mul<f32> for Vec2 {
    type Output = Self;

    fn mul(self, by: f32) -> Self {
        Self::new(self.x * by, self.y * by)
    }
}

impl Mul<Vec2> for f32 {
    type Output = Vec2;

    fn mul(self, by: Vec2) -> Vec2 {
        by * self
    }
}

impl MulAssign<f32> for Vec2 {
    fn mul_assign(&mut self, by: f32) {
        *self = *self * by;
    }
}

impl Div<f32> for Vec2 {
    type Output = Self;

    fn div(self, by: f32) -> Self {
        Self::new(self.x / by, self.y / by)
    }
}

impl DivAssign<f32> for Vec2 {
    fn div_assign(&mut self, by: f32) {
        *self = *self / by;
    }
}

impl Neg for Vec2 {
    type Output = Self;

    fn neg(self) -> Self {
        Self::new(-self.x, -self.y)
    }
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Color {
    pub red: f32,
    pub green: f32,
    pub blue: f32,
    pub alpha: f32,
}

impl Color {
    pub const WHITE: Self = Self::rgb(1.0, 1.0, 1.0);

    pub const fn rgb(red: f32, green: f32, blue: f32) -> Self {
        Self {
            red,
            green,
            blue,
            alpha: 1.0,
        }
    }

    pub const fn hex(rgb: u32) -> Self {
        Self::rgb(
            (rgb >> 16 & 0xff) as f32 / 255.0,
            (rgb >> 8 & 0xff) as f32 / 255.0,
            (rgb & 0xff) as f32 / 255.0,
        )
    }

    pub const fn with_alpha(self, alpha: f32) -> Self {
        Self { alpha, ..self }
    }

    pub fn rgba(self) -> Rgba {
        let byte = |part: f32| (part.clamp(0.0, 1.0) * 255.0).round() as u8;

        u32::from_be_bytes([self.red, self.green, self.blue, self.alpha].map(byte))
    }

    pub fn lerp(self, to: Self, t: f32) -> Self {
        let part = |from: f32, to: f32| from + (to - from) * t;

        Self {
            red: part(self.red, to.red),
            green: part(self.green, to.green),
            blue: part(self.blue, to.blue),
            alpha: part(self.alpha, to.alpha),
        }
    }
}

#[derive(Clone, Debug)]
pub struct Random(u32);

impl Random {
    pub const fn new(seed: u32) -> Self {
        Self(seed)
    }

    pub fn bits(&mut self) -> u32 {
        self.0 = self.0.wrapping_mul(747_796_405).wrapping_add(2_891_336_453);
        let word = (self.0 >> ((self.0 >> 28) + 4) ^ self.0).wrapping_mul(277_803_737);

        word >> 22 ^ word
    }

    pub fn unit(&mut self) -> f32 {
        (self.bits() >> 8) as f32 / (1 << 24) as f32
    }

    pub fn range(&mut self, range: Range<f32>) -> f32 {
        range.start + (range.end - range.start) * self.unit()
    }
}

pub fn middle(stage: Size) -> Vec2 {
    Vec2::new(stage.width, stage.height) / 2.0
}

pub fn ease(rate: f32, delta: f32) -> f32 {
    1.0 - (-rate * delta).exp()
}

#[derive(Clone, Copy, Debug, Default)]
pub struct Spring {
    pub at: f32,
    pub speed: f32,
}

impl Spring {
    pub const fn new(at: f32) -> Self {
        Self { at, speed: 0.0 }
    }

    pub fn follow(&mut self, to: f32, stiffness: f32, damping: f32, delta: f32) -> f32 {
        let steps = (delta * 240.0).ceil().max(1.0);
        let step = delta / steps;
        for _ in 0..steps as usize {
            self.speed += ((to - self.at) * stiffness - self.speed * damping) * step;
            self.at += self.speed * step;
        }

        self.at
    }
}
