use kit::{Size, Vec2};

#[derive(Clone, Copy)]
pub struct Camera {
    pub at: Vec2,
    pub high: f32,
    pub heading: f32,
    pub horizon: f32,
    pub roll: f32,
}

const FAR_ASIDE: f32 = 50_000.0;

impl Camera {
    pub fn place(&self, at: Vec2, high: f32, size: Size) -> Option<(Vec2, f32)> {
        let off = (at - self.at).rotated(-self.heading);
        if off.x < 1.0 {
            return None;
        }
        let scale = size.width * 0.62;
        let x = off.y / off.x * scale;
        let y =
            (self.high - high) / off.x * scale + size.height * self.horizon + x * self.roll.tan();

        (x.abs().max(y.abs()) < FAR_ASIDE).then_some((Vec2::new(x + size.width / 2.0, y), off.x))
    }
}
