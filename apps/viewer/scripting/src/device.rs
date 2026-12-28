use std::cell::Cell;

use crate::raw::dotlottie::script::device;
use crate::{Point, Rect, Size};

pub use device::{Event, Modifiers};

pub const POINTER_MOVE: u8 = 1;
pub const POINTER_DOWN: u8 = 2;
pub const POINTER_UP: u8 = 3;
pub const POINTER_LEAVE: u8 = 4;
pub const POINTER_CANCEL: u8 = 5;
pub const WHEEL: u8 = 6;
pub const KEY_DOWN: u8 = 7;
pub const KEY_UP: u8 = 8;
pub const TEXT: u8 = 9;
pub const BLUR: u8 = 10;

pub fn events() -> impl Iterator<Item = Event> {
    (0..).map_while(device::event_at)
}

pub fn viewport() -> Rect {
    device::viewport()
}

pub fn canvas_size() -> Size {
    device::canvas_size()
}

pub fn seen_width(stage: Size, least: usize, most: usize) -> usize {
    const STEP: f32 = 16.0;

    let seen = stage.width * canvas_size().width / viewport().width / STEP;
    let steps = (seen.min(most as f32 / STEP) - 0.01).ceil();

    (steps.max(least as f32 / STEP) * STEP) as usize
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u8)]
#[rustfmt::skip]
pub enum Key {
    A = 4, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T, U, V, W, X, Y, Z,
    Digit1, Digit2, Digit3, Digit4, Digit5, Digit6, Digit7, Digit8, Digit9, Digit0,
    Enter, Escape, Backspace, Tab, Space, Minus, Equal, BracketLeft, BracketRight, Backslash,
    Semicolon = 51, Quote, Backquote, Comma, Period, Slash, CapsLock,
    F1, F2, F3, F4, F5, F6, F7, F8, F9, F10, F11, F12,
    Insert = 73, Home, PageUp, Delete, End, PageDown, Right, Left, Down, Up,
    ControlLeft = 224, ShiftLeft, AltLeft, MetaLeft, ControlRight, ShiftRight, AltRight, MetaRight,
}

#[derive(Clone, Copy, Debug)]
pub struct Pointer {
    pub position: Point,
    pub over: bool,
    pub down: bool,
    pub pressed: bool,
    pub released: bool,
}

pub fn pointer() -> Pointer {
    HELD.with(|held| held.pointer(held.first.get()))
}

pub fn key_down(key: Key) -> bool {
    HELD.with(|held| has(&held.down, key as u32))
}

pub fn key_pressed(key: Key) -> bool {
    HELD.with(|held| has(&held.pressed, key as u32))
}

const POINTERS: usize = 17;

type Keys = [u32; 8];

fn has(keys: &Cell<Keys>, code: u32) -> bool {
    keys.get()
        .get(code as usize / 32)
        .is_some_and(|keys| keys >> (code % 32) & 1 == 1)
}

fn set(keys: &Cell<Keys>, code: u32, is_in: bool) {
    let mut all = keys.get();
    if let Some(keys) = all.get_mut(code as usize / 32) {
        let bit = 1 << (code % 32);
        *keys = if is_in { *keys | bit } else { *keys & !bit };
    }
    keys.set(all);
}

struct Held {
    down: Cell<Keys>,
    pressed: Cell<Keys>,
    pointers: [Cell<Pointer>; POINTERS],
    first: Cell<usize>,
    has_changed: Cell<bool>,
}

thread_local! {
    static HELD: Held = const { Held::new() };
}

#[doc(hidden)]
pub fn step() {
    HELD.with(|held| held.step(events()));
}

impl Held {
    const fn new() -> Self {
        const NONE: Keys = [0; 8];

        Self {
            down: Cell::new(NONE),
            pressed: Cell::new(NONE),
            pointers: [const {
                Cell::new(Pointer {
                    position: Point { x: 0.0, y: 0.0 },
                    over: false,
                    down: false,
                    pressed: false,
                    released: false,
                })
            }; POINTERS],
            first: Cell::new(0),
            has_changed: Cell::new(false),
        }
    }

    fn pointer(&self, nth: usize) -> Pointer {
        self.pointers[nth].get()
    }

    fn step(&self, events: impl Iterator<Item = Event>) {
        if self.has_changed.take() {
            self.pressed.take();
            for pointer in &self.pointers {
                pointer.set(Pointer {
                    pressed: false,
                    released: false,
                    ..pointer.get()
                });
            }
        }
        for event in events {
            self.take(&event);
        }
    }

    fn take(&self, event: &Event) {
        match event.kind {
            POINTER_MOVE..=WHEEL => self.point(event),
            KEY_DOWN => {
                self.has_changed.set(true);
                if !has(&self.down, event.code) {
                    set(&self.pressed, event.code, true);
                }
                set(&self.down, event.code, true);
            }
            KEY_UP => {
                self.has_changed.set(true);
                set(&self.down, event.code, false);
            }
            BLUR => {
                self.down.take();
                for (nth, pointer) in self.pointers.iter().enumerate() {
                    let was = pointer.get();
                    pointer.set(Pointer {
                        down: false,
                        over: was.over && nth == 0,
                        ..was
                    });
                }
            }
            _ => {}
        }
    }

    fn point(&self, event: &Event) {
        let nth = usize::from(event.pointer);
        let Some(cell) = self.pointers.get(nth) else {
            return;
        };
        let is_mouse = nth == 0;
        let is_alone = || !self.pointers[1..].iter().any(|finger| finger.get().down);
        if is_mouse || event.kind == POINTER_DOWN && is_alone() {
            self.first.set(nth);
        }
        let mut pointer = cell.get();
        pointer.position = event.position;
        pointer.over = true;
        match event.kind {
            POINTER_DOWN if event.code == 0 => {
                (pointer.down, pointer.pressed) = (true, true);
                self.has_changed.set(true);
            }
            POINTER_UP if event.code == 0 => {
                pointer.released |= pointer.down;
                pointer.down = false;
                pointer.over = is_mouse;
                self.has_changed.set(true);
            }
            POINTER_LEAVE => pointer.over = false,
            POINTER_CANCEL => (pointer.down, pointer.over) = (false, false),
            _ => {}
        }
        cell.set(pointer);
    }
}
