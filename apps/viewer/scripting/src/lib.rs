use std::ops::Deref;

pub mod device;
mod inputs;
mod label;
mod math;
mod pace;
mod path;
mod sound;
pub mod synth;

pub use device::{canvas_size, key_down, key_pressed, pointer, seen_width, viewport, Key, Pointer};
pub use inputs::{
    BooleanInput, ChoiceInput, ColorInput, NumberInput, NumbersInput, TextInput, TriggerInput,
};
pub use label::Label;
pub use math::{ease, middle, Color, Random, Spring, Vec2};
pub use pace::Pace;
pub use path::Path;
pub use sound::{Playback, Sound};

#[doc(hidden)]
pub mod raw {
    wit_bindgen::generate!({
        inline: "
            package dotlottie:all;
            world all {
                include dotlottie:script/script@0.1.0;
                include dotlottie:script/with-workers@0.1.0;
            }
        ",
        path: "../../../packages/web/dotlottie-rs/dotlottie-rs/wit",
        generate_all,
        pub_export_macro: true,
        export_macro_name: "export_raw",
    });
}

use raw::dotlottie::script::{animation, picture, scene, shape, text};

pub use animation::{Frames, Info};
pub use raw::dotlottie::script::gpu;
pub use raw::dotlottie::script::paint::{Gradient, GradientStop};
pub use raw::dotlottie::script::system::{log, seed};
pub use raw::dotlottie::script::types::{Point, Rect, Rgba, Size};
pub use raw::dotlottie::script::workers;
pub use scene::{Blend, Kind, Mask};
pub use shape::{Cap, FillRule, Join};
pub use text::Wrap;

impl Point {
    pub const fn new(x: f32, y: f32) -> Self {
        Self { x, y }
    }
}

impl GradientStop {
    pub const fn new(offset: f32, color: Rgba) -> Self {
        Self { offset, color }
    }
}

pub trait Script: Sized + 'static {
    fn init(stage: Size) -> Self;

    fn update(&mut self, delta: f32);

    fn work(_: &[f32]) -> Vec<f32> {
        Vec::new()
    }
}

#[macro_export]
macro_rules! export {
    ($script:ty) => {
        const _: () = {
            struct Exported;

            ::std::thread_local! {
                static SCRIPT: ::std::cell::RefCell<Option<$script>> =
                    const { ::std::cell::RefCell::new(None) };
            }

            impl $crate::raw::exports::dotlottie::script::lifecycle::Guest for Exported {
                fn init(stage: $crate::Size) {
                    let script = <$script as $crate::Script>::init(stage);
                    SCRIPT.set(Some(script));
                }

                fn update(delta: f32) {
                    $crate::device::step();
                    SCRIPT.with_borrow_mut(|script| {
                        if let Some(script) = script {
                            $crate::Script::update(script, delta);
                        }
                    });
                }
            }

            impl $crate::raw::exports::dotlottie::script::inbox::Guest for Exported {
                fn message(message: ::std::vec::Vec<u8>) {
                    let answer = <$script as $crate::Script>::work(&$crate::synth::floats(&message));
                    $crate::workers::answer(&$crate::synth::bytes(&answer));
                }
            }

    $crate::raw::export_raw!(Exported with_types_in $crate::raw);
        };
    };
}

pub struct Node {
    pub raw: scene::Node,
}

impl Node {
    fn new(kind: Kind) -> Self {
        Self {
            raw: scene::Node::new(kind),
        }
    }

    pub fn id(&self) -> u32 {
        self.raw.id()
    }

    pub fn detach(&self) {
        self.raw.detach();
    }

    pub fn set_position(&self, x: f32, y: f32) -> &Self {
        self.raw.set_position(Point { x, y });
        self
    }

    pub fn set_rotation(&self, radians: f32) -> &Self {
        self.raw.set_rotation(radians);
        self
    }

    pub fn set_scale(&self, x: f32, y: f32) -> &Self {
        self.raw.set_scale(x, y);
        self
    }

    pub fn set_pivot(&self, x: f32, y: f32) -> &Self {
        self.raw.set_pivot(Point { x, y });
        self
    }

    pub fn set_opacity(&self, opacity: f32) -> &Self {
        self.raw.set_opacity(opacity);
        self
    }

    pub fn set_visible(&self, visible: bool) -> &Self {
        self.raw.set_visible(visible);
        self
    }

    pub fn set_blend(&self, blend: Blend) -> &Self {
        self.raw.set_blend(blend);
        self
    }

    pub fn set_clip(&self, shape: Option<&Shape>) -> &Self {
        self.raw.set_clip(shape.map(|shape| &shape.raw));
        self
    }

    pub fn set_mask(&self, source: Option<&Node>, mask: Mask) -> &Self {
        self.raw.set_mask(source.map(|source| &source.raw), mask);
        self
    }

    pub fn bounds(&self) -> Option<Rect> {
        self.raw.bounds()
    }

    pub fn contains(&self, at: Point) -> bool {
        self.raw.contains(at)
    }
}

pub fn root() -> Group {
    Group(Node {
        raw: scene::root(),
    })
}

pub fn pick(at: Point) -> Option<u32> {
    scene::pick(at)
}

macro_rules! kinds {
    ($($name:ident)*) => {$(
        pub struct $name(Node);

        impl $name {
            pub fn new() -> Self {
                Self(Node::new(Kind::$name))
            }
        }

        impl Default for $name {
            fn default() -> Self {
                Self::new()
            }
        }

        impl Deref for $name {
            type Target = Node;

            fn deref(&self) -> &Node {
                &self.0
            }
        }
    )*};
}

kinds! {
    Group
    Shape
    Text
    Picture
    Animation
}

impl Group {
    pub fn add(&self, child: &Node) -> &Self {
        self.0.raw.add(&child.raw);
        self
    }
}

impl Shape {
    pub fn clear(&self) -> &Self {
        shape::clear(&self.0.raw);
        self
    }

    pub fn move_to(&self, x: f32, y: f32) -> &Self {
        shape::move_to(&self.0.raw, Point { x, y });
        self
    }

    pub fn line_to(&self, x: f32, y: f32) -> &Self {
        shape::line_to(&self.0.raw, Point { x, y });
        self
    }

    pub fn cubic_to(&self, x1: f32, y1: f32, x2: f32, y2: f32, x: f32, y: f32) -> &Self {
        let [control1, control2] = [(x1, y1), (x2, y2)].map(|(x, y)| Point { x, y });
        shape::cubic_to(&self.0.raw, control1, control2, Point { x, y });
        self
    }

    pub fn close(&self) -> &Self {
        shape::close(&self.0.raw);
        self
    }

    pub fn rect(&self, x: f32, y: f32, width: f32, height: f32, radius: f32) -> &Self {
        let rect = Rect {
            x,
            y,
            width,
            height,
        };
        shape::rect(&self.0.raw, rect, radius);
        self
    }

    pub fn ellipse(&self, cx: f32, cy: f32, rx: f32, ry: f32) -> &Self {
        shape::ellipse(&self.0.raw, Point { x: cx, y: cy }, rx, ry);
        self
    }

    pub fn set_path(&self, verbs: &[u8], points: &[f32]) -> &Self {
        shape::set_path(&self.0.raw, verbs, points);
        self
    }

    pub fn fill(&self, color: Rgba) -> &Self {
        shape::fill(&self.0.raw, color);
        self
    }

    pub fn fill_gradient(&self, gradient: &Gradient) -> &Self {
        shape::fill_gradient(&self.0.raw, gradient);
        self
    }

    pub fn set_fill_rule(&self, rule: FillRule) -> &Self {
        shape::set_fill_rule(&self.0.raw, rule);
        self
    }

    pub fn stroke(&self, width: f32, color: Rgba) -> &Self {
        shape::stroke(&self.0.raw, width, color);
        self
    }

    pub fn stroke_gradient(&self, width: f32, gradient: &Gradient) -> &Self {
        shape::stroke_gradient(&self.0.raw, width, gradient);
        self
    }

    pub fn set_stroke_style(&self, cap: Cap, join: Join, miter_limit: f32) -> &Self {
        shape::set_stroke_style(&self.0.raw, cap, join, miter_limit);
        self
    }

    pub fn set_stroke_first(&self, first: bool) -> &Self {
        shape::set_stroke_first(&self.0.raw, first);
        self
    }

    pub fn set_dash(&self, pattern: &[f32], offset: f32) -> &Self {
        shape::set_dash(&self.0.raw, pattern, offset);
        self
    }

    pub fn set_trim(&self, begin: f32, end: f32, together: bool) -> &Self {
        shape::set_trim(&self.0.raw, begin, end, together);
        self
    }
}

impl Text {
    pub fn set_text(&self, text: &str) -> &Self {
        text::set_text(&self.0.raw, text);
        self
    }

    pub fn set_font(&self, name: &str, size: f32) -> &Self {
        text::set_font(&self.0.raw, name, size);
        self
    }

    pub fn fill(&self, color: Rgba) -> &Self {
        text::fill(&self.0.raw, color);
        self
    }

    pub fn set_outline(&self, width: f32, color: Rgba) -> &Self {
        text::set_outline(&self.0.raw, width, color);
        self
    }

    pub fn set_spacing(&self, letter: f32, line: f32) -> &Self {
        text::set_spacing(&self.0.raw, letter, line);
        self
    }

    pub fn set_align(&self, x: f32, y: f32) -> &Self {
        text::set_align(&self.0.raw, x, y);
        self
    }

    pub fn set_box(&self, width: f32, height: f32, wrap: Wrap) -> &Self {
        text::set_box(&self.0.raw, Size { width, height }, wrap);
        self
    }

    pub fn line_count(&self) -> u32 {
        text::line_count(&self.0.raw)
    }

    pub fn measure(&self) -> Size {
        text::measure(&self.0.raw)
    }
}

impl Picture {
    pub fn load(&self, asset: &str) -> bool {
        picture::load(&self.0.raw, asset)
    }

    pub fn set_pixels(&self, width: u32, height: u32, rgba: &[u8]) -> &Self {
        picture::set_pixels(&self.0.raw, width, height, rgba);
        self
    }

    pub fn set_size(&self, width: f32, height: f32) -> &Self {
        picture::set_size(&self.0.raw, Size { width, height });
        self
    }

    pub fn show(&self, surface: &gpu::Surface) -> &Self {
        surface.show(&self.0.raw);
        self
    }

    pub fn natural_size(&self) -> Option<Size> {
        picture::natural_size(&self.0.raw)
    }
}

impl Animation {
    pub fn load(&self, id: &str) -> Option<Info> {
        animation::load(&self.0.raw, id)
    }

    pub fn play(&self) -> &Self {
        animation::play(&self.0.raw);
        self
    }

    pub fn pause(&self) -> &Self {
        animation::pause(&self.0.raw);
        self
    }

    pub fn frame(&self) -> f32 {
        animation::frame(&self.0.raw)
    }

    pub fn set_frame(&self, frame: f32) -> &Self {
        animation::set_frame(&self.0.raw, frame);
        self
    }

    pub fn set_speed(&self, speed: f32) -> &Self {
        animation::set_speed(&self.0.raw, speed);
        self
    }

    pub fn set_looping(&self, looping: bool) -> &Self {
        animation::set_looping(&self.0.raw, looping);
        self
    }

    pub fn set_segment(&self, begin: f32, end: f32) -> &Self {
        animation::set_segment(&self.0.raw, begin, end);
        self
    }

    pub fn is_complete(&self) -> bool {
        animation::is_complete(&self.0.raw)
    }

    pub fn marker(&self, name: &str) -> Option<Frames> {
        animation::marker(&self.0.raw, name)
    }
}
