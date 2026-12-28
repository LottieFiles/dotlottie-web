use std::ops::Deref;

use crate::{Color, Node, Text};

const BASELINE: f32 = 0.992;

pub struct Label {
    text: Text,
    size: f32,
    said: String,
}

impl Label {
    pub fn new(size: f32, color: Color, bold: f32) -> Self {
        let text = Text::new();
        let solid = color.with_alpha(1.0).rgba();
        text.set_font("", size).fill(solid);
        text.set_opacity(color.alpha);
        if bold > 0.0 {
            text.set_outline(bold, solid);
        }

        Self {
            text,
            size,
            said: String::new(),
        }
    }

    pub fn centered(self) -> Self {
        self.text.set_align(0.5, 0.0);

        self
    }

    pub fn put(&self, x: f32, y: f32) -> &Self {
        self.text.set_pivot(0.0, BASELINE * self.size);
        self.text.set_position(x, y - BASELINE * self.size);

        self
    }

    pub fn say(&mut self, text: &str) {
        if self.said != text {
            self.text.set_text(text);
            text.clone_into(&mut self.said);
        }
    }
}

impl Deref for Label {
    type Target = Node;

    fn deref(&self) -> &Node {
        &self.text
    }
}
