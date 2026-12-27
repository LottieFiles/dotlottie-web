use script_kit::*;

struct Turns {
    square: Shape,
    seconds: f32,
}

impl Script for Turns {
    fn init(_: Size) -> Self {
        let square = Shape::new();
        square.rect(0.0, 0.0, 50.0, 50.0, 0.0);
        root().add(&square);
        Turns {
            square,
            seconds: 0.0,
        }
    }

    fn update(&mut self, delta: f32) {
        self.seconds += delta;
        let is_blue = (self.seconds * 20.0) as u32 % 2 == 1;
        self.square
            .fill(if is_blue { 0x0000FFFF } else { 0xFF0000FF });
    }
}

export!(Turns);
