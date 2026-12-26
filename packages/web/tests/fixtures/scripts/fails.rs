//! The square of turns.rs, always red, that fails in its third frame.
use dotlottie_script::*;

struct Fails {
    frames: u32,
}

impl Script for Fails {
    fn init(_: Size) -> Self {
        let square = Shape::new();
        square.rect(0.0, 0.0, 50.0, 50.0, 0.0).fill(0xFF0000FF);
        root().add(&square);
        Fails { frames: 0 }
    }

    fn update(&mut self, _: f32) {
        self.frames += 1;
        assert!(self.frames < 3, "on purpose");
    }
}

export!(Fails);
