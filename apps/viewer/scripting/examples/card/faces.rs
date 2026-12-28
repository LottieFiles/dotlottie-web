use kit::{Cap, Gradient, GradientStop, Group, Join, Point, Random, Shape, Text};

pub const WIDE: u32 = 640;
pub const HIGH: u32 = 404;
const INK: u32 = 0xffff_ffff;
const SOFT: u32 = 0xffff_ffb8;
const LEFT: f32 = 44.0;
const RIGHT: f32 = WIDE as f32 - LEFT;

pub struct Front {
    pub group: Group,
    name: Text,
}

pub struct Back {
    pub group: Group,
}

fn face() -> Group {
    let group = Group::new();
    group.set_scale(2.0, 2.0);

    group
}

fn text(on: &Group, says: &str, size: f32, x: f32, y: f32, color: u32) -> Text {
    let text = Text::new();
    text.set_text(says).set_font("", size).fill(color);
    text.set_position(x, y);
    on.add(&text);

    text
}

fn chip(on: &Group) {
    let (x, y, w, h) = (LEFT, 132.0, 74.0, 56.0);
    let gold = Gradient::linear(Point::new(x, y), Point::new(x + w, y + h));
    gold.set_stops(&[
        GradientStop::new(0.0, 0xfff0_bfff),
        GradientStop::new(0.45, 0xd9a4_4aff),
        GradientStop::new(0.6, 0xf7dc_96ff),
        GradientStop::new(1.0, 0xb47c_2cff),
    ]);
    let plate = Shape::new();
    plate.rect(x, y, w, h, 11.0).fill_gradient(&gold);
    on.add(&plate);
    let lines = Shape::new();
    lines
        .rect(x + 25.0, y + 15.0, 24.0, 26.0, 7.0)
        .stroke(1.8, 0x6b45_12c0);
    for (at, side) in [(x, 1.0), (x + w, -1.0)] {
        for down in [19.0, 37.0] {
            lines
                .move_to(at, y + down)
                .line_to(at + side * 25.0, y + down);
        }
    }
    for (from, to) in [(0.0, 15.0), (41.0, 56.0)] {
        lines
            .move_to(x + w / 2.0, y + from)
            .line_to(x + w / 2.0, y + to);
    }
    on.add(&lines);
}

fn waves(on: &Group) {
    let waves = Shape::new();
    for nth in 0..4 {
        let far = 7.0 + nth as f32 * 8.0;
        let (x, y) = (LEFT + 92.0, 160.0);
        let (across, down) = (far * 0.74, far * 0.7);
        waves.move_to(x + across, y - down).cubic_to(
            x + far * 1.16,
            y - down * 0.5,
            x + far * 1.16,
            y + down * 0.5,
            x + across,
            y + down,
        );
    }
    waves
        .stroke(3.4, SOFT)
        .set_stroke_style(Cap::Round, Join::Round, 4.0);
    on.add(&waves);
}

fn mark(on: &Group, x: f32, y: f32, size: f32) {
    let mark = Shape::new();
    mark.rect(x, y, size, size, size * 0.28).fill(INK);
    on.add(&mark);
    let line = Shape::new();
    let (left, right) = (x + size * 0.24, x + size * 0.76);
    let (top, bottom) = (y + size * 0.27, y + size * 0.73);
    let middle = x + size * 0.5;
    line.move_to(left, bottom)
        .cubic_to(middle + 1.0, bottom, middle - 1.0, top, right, top)
        .stroke(size * 0.13, 0x1410_2eff)
        .set_stroke_style(Cap::Round, Join::Round, 4.0);
    on.add(&line);
}

impl Front {
    pub fn new() -> Self {
        let group = face();
        mark(&group, LEFT, 38.0, 42.0);
        let brand = text(&group, "dotLottie", 31.0, LEFT + 56.0, 38.0, INK);
        brand.set_outline(0.9, INK);
        let kind = text(&group, "CREATOR PASS", 15.0, RIGHT, 50.0, SOFT);
        kind.set_align(1.0, 0.0).set_spacing(1.16, 1.0);
        chip(&group);
        waves(&group);
        text(&group, "MEMBER", 12.0, LEFT, 290.0, SOFT).set_spacing(1.2, 1.0);
        let name = text(&group, "", 36.0, LEFT, 308.0, INK);
        name.set_outline(0.8, INK);
        let since = text(&group, "SINCE", 12.0, RIGHT, 290.0, SOFT);
        since.set_align(1.0, 0.0).set_spacing(1.2, 1.0);
        let year = text(&group, "2026", 28.0, RIGHT, 314.0, INK);
        year.set_align(1.0, 0.0);

        Self { group, name }
    }

    pub fn say(&self, name: &str) {
        self.name.set_text(name).set_scale(1.0, 1.0);
        let long = self.name.measure().width;
        let scale = (420.0 / long.max(1.0)).min(1.0);
        self.name.set_scale(scale, scale);
        self.name
            .set_position(LEFT, 308.0 + (1.0 - scale) * 24.0);
    }
}

impl Back {
    pub fn new() -> Self {
        let group = face();
        let band = Shape::new();
        band.rect(0.0, 42.0, WIDE as f32, 74.0, 0.0)
            .fill(0x0808_10f0);
        group.add(&band);
        let paper = Shape::new();
        paper
            .rect(LEFT, 158.0, 330.0, 104.0, 10.0)
            .fill(0xf6f4_faff);
        group.add(&paper);
        let bars = Shape::new();
        let mut random = Random::new(7);
        let mut x = LEFT + 20.0;
        while x < LEFT + 306.0 {
            let wide = [2.0, 2.0, 4.0, 6.0][random.bits() as usize % 4];
            bars.rect(x, 172.0, wide, 58.0, 0.0);
            x += wide + [2.0, 4.0, 4.0, 6.0][random.bits() as usize % 4];
        }
        bars.fill(0x1410_2eff);
        group.add(&bars);
        text(&group, "PASS 0042 2026", 13.0, LEFT + 20.0, 236.0, 0x1410_2eff)
            .set_spacing(1.2, 1.0);
        mark(&group, RIGHT - 62.0, 164.0, 62.0);
        text(
            &group,
            "This card is one shader and a few shapes,",
            15.0,
            LEFT,
            306.0,
            SOFT,
        );
        text(
            &group,
            "drawn anew each frame by a script in a .lottie",
            15.0,
            LEFT,
            328.0,
            SOFT,
        );

        Self { group }
    }
}
