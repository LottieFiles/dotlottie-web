//! Shows what it hears. The stage has red while a button or finger is down, green while a key is
//! held, and blue once it was scrolled down. A white square of 10 by 10 is at the pointer.
use dotlottie_script::*;

struct Hears {
    stage: Shape,
    square: Shape,
    buttons: u32,
    keys: u32,
    is_scrolled: bool,
}

impl Script for Hears {
    fn init(size: Size) -> Self {
        let stage = Shape::new();
        stage
            .rect(0.0, 0.0, size.width, size.height, 0.0)
            .fill(0x000000FF);
        root().add(&stage);
        let square = Shape::new();
        square.rect(-5.0, -5.0, 10.0, 10.0, 0.0).fill(0xFFFFFFFF);
        square.set_position(-100.0, -100.0);
        root().add(&square);
        Hears {
            stage,
            square,
            buttons: 0,
            keys: 0,
            is_scrolled: false,
        }
    }

    fn update(&mut self, _: f32) {
        for event in device::events() {
            match event.kind {
                POINTER_MOVE | POINTER_DOWN | POINTER_UP => {
                    self.square.set_position(event.position.x, event.position.y);
                    match event.kind {
                        POINTER_DOWN => self.buttons += 1,
                        POINTER_UP => self.buttons = self.buttons.saturating_sub(1),
                        _ => {}
                    }
                }
                POINTER_CANCEL => self.buttons = 0,
                WHEEL => self.is_scrolled |= event.movement.y > 0.0,
                KEY_DOWN if !event.modifiers.contains(Modifiers::REPEAT) => self.keys += 1,
                KEY_UP => self.keys = self.keys.saturating_sub(1),
                BLUR => (self.buttons, self.keys) = (0, 0),
                _ => {}
            }
        }
        let [red, green, blue] =
            [self.buttons > 0, self.keys > 0, self.is_scrolled]
                .map(|is_on| if is_on { 0xFF } else { 0 });
        self.stage.fill(red << 24 | green << 16 | blue << 8 | 0xFF);
    }
}

export!(Hears);
