use kit::{key_pressed, seen_width, Key, Size};

use super::view::View;

const KEYS: [(Key, usize); 3] = [(Key::Digit1, 960), (Key::Digit2, 1280), (Key::Digit3, 1920)];
const FEWER: [usize; 3] = [1280, 960, 640];

pub struct Fine {
    seen: usize,
    is_chosen: bool,
    late: f32,
    usual: f32,
    slow: Option<(usize, f32)>,
    is_in_vain: bool,
}

pub fn seen(stage: Size) -> usize {
    seen_width(stage, 640, 1920)
}

impl Fine {
    pub fn new(stage: Size) -> Self {
        Self {
            seen: seen(stage),
            is_chosen: false,
            late: 0.0,
            usual: 0.0,
            slow: None,
            is_in_vain: false,
        }
    }

    pub fn update(&mut self, view: &mut View, passed: f32, delta: f32, is_uneven: bool) {
        for (key, width) in KEYS {
            if key_pressed(key) {
                self.is_chosen = true;
                if view.width() != width {
                    view.set_width(width);
                }
            }
        }
        let seen = seen(view.stage());
        if seen != self.seen {
            self.seen = seen;
            if !self.is_chosen {
                view.set_width(seen);
                (self.late, self.slow) = (0.0, None);
            }
        }
        let is_late = passed > 1.0 / 48.0;
        self.late = (self.late + if is_late { delta } else { -delta }).max(-0.5);
        self.usual += (passed - self.usual) * (delta * 5.0).min(1.0);
        if (self.late > 0.6 || is_uneven) && !self.is_chosen && !self.is_in_vain {
            self.draw_fewer(view);
        }
    }

    fn draw_fewer(&mut self, view: &mut View) {
        self.late = 0.0;
        let now = view.width();
        if let Some(less) = FEWER.into_iter().find(|&width| width < now) {
            self.slow.get_or_insert((now, self.usual));
            view.set_width(less);
        } else if let Some((wide, usual)) = self.slow.take() {
            if self.usual > usual * 0.85 {
                view.set_width(wide);
                self.is_in_vain = true;
            }
        }
    }
}
