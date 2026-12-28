use super::Shape;

#[derive(Clone, Default)]
pub struct Path {
    verbs: Vec<u8>,
    points: Vec<f32>,
}

impl Path {
    pub const fn new() -> Self {
        Self {
            verbs: Vec::new(),
            points: Vec::new(),
        }
    }

    pub fn clear(&mut self) -> &mut Self {
        self.verbs.clear();
        self.points.clear();
        self
    }

    pub fn move_to(&mut self, x: f32, y: f32) -> &mut Self {
        self.verbs.push(1);
        self.points.extend([x, y]);
        self
    }

    pub fn line_to(&mut self, x: f32, y: f32) -> &mut Self {
        self.verbs.push(2);
        self.points.extend([x, y]);
        self
    }

    pub fn cubic_to(&mut self, x1: f32, y1: f32, x2: f32, y2: f32, x: f32, y: f32) -> &mut Self {
        self.verbs.push(3);
        self.points.extend([x1, y1, x2, y2, x, y]);
        self
    }

    pub fn close(&mut self) -> &mut Self {
        self.verbs.push(0);
        self
    }

    pub fn give_to(&self, shape: &Shape) {
        shape.set_path(&self.verbs, &self.points);
    }
}
