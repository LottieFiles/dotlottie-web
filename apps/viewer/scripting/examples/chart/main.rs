use kit::{
    ease, pointer, root, Cap, ChoiceInput, Color, ColorInput, Gradient, GradientStop, Group, Join,
    NumbersInput, Path, Point, Script, Shape, Size, Spring, Text, TextInput, Vec2,
};

const LEFT: f32 = 132.0;
const RIGHT: f32 = 1188.0;
const TOP: f32 = 262.0;
const FLOOR: f32 = 590.0;
const LINES: usize = 5;
const MOST: usize = 24;
const INK: u32 = 0x1a1b_2eff;
const QUIET: u32 = 0x8a8f_a6ff;

struct Column {
    label: Text,
    says: String,
    high: Spring,
    grown: f32,
    glow: Spring,
}

struct Inputs {
    title: Option<TextInput>,
    kind: Option<ChoiceInput>,
    accent: Option<ColorInput>,
    values: Option<NumbersInput>,
    labels: Option<TextInput>,
}

struct Chart {
    inputs: Inputs,
    values: Vec<f32>,
    columns: Vec<Column>,
    labels: Group,
    title: Text,
    total: Text,
    total_says: i32,
    total_shown: Spring,
    pill: Shape,
    change: Text,
    grid: Shape,
    steps: [Text; LINES],
    top: Spring,
    wanted_top: f32,
    area: Shape,
    line: Shape,
    bars: Shape,
    lit: Shape,
    guide: Shape,
    ring: Shape,
    tip: Group,
    tip_shape: Shape,
    tip_text: Text,
    tip_says: i32,
    at: Spring,
    seen: Spring,
    is_stale: bool,
    held: Option<usize>,
    hovered: Option<usize>,
    accent: Color,
    painted: (u32, i32),
    kind: Spring,
    time: f32,
    path: Path,
}

fn text(on: &Group, size: f32, color: u32, x: f32, y: f32, align: f32) -> Text {
    let text = Text::new();
    text.set_font("", size).fill(color).set_align(align, 0.0);
    text.set_position(x, y);
    on.add(&text);

    text
}

fn shape(on: &Group) -> Shape {
    let shape = Shape::new();
    on.add(&shape);

    shape
}

fn show(shape: &Shape, opacity: f32) {
    shape
        .set_visible(opacity > 0.01)
        .set_opacity(opacity.clamp(0.01, 1.0));
}

fn grouped(value: i32) -> String {
    let digits = value.unsigned_abs().to_string();
    let mut says = String::new();
    if value < 0 {
        says.push('-');
    }
    for (nth, digit) in digits.chars().enumerate() {
        if nth > 0 && (digits.len() - nth) % 3 == 0 {
            says.push(',');
        }
        says.push(digit);
    }

    says
}

fn round_top(most: f32) -> f32 {
    let each = most.max(1.0) / (LINES - 1) as f32;
    let mut unit = 1.0;
    while unit * 10.0 <= each {
        unit *= 10.0;
    }
    let step = [1.0, 2.0, 2.5, 5.0, 10.0]
        .into_iter()
        .map(|part| part * unit)
        .find(|step| *step >= each && step.fract() == 0.0);

    step.unwrap_or(10.0 * unit) * (LINES - 1) as f32
}

impl Chart {
    fn x(&self, nth: usize) -> f32 {
        LEFT + (RIGHT - LEFT) * (nth as f32 + 0.5) / self.columns.len().max(1) as f32
    }

    fn y(&self, value: f32) -> f32 {
        FLOOR - (value / self.top.at.max(0.001)).clamp(0.0, 1.12) * (FLOOR - TOP)
    }

    fn read(&mut self) {
        let mut values = self.inputs.values.map(NumbersInput::get).unwrap_or_default();
        values.truncate(MOST);
        for value in &mut values {
            *value = value.clamp(0.0, 1e9);
        }
        self.hovered = self.hovered.filter(|nth| *nth < values.len());
        self.values = values;
        let labels = self.inputs.labels.map(TextInput::get).unwrap_or_default();
        let mut labels = labels.split(',');
        while self.columns.len() > self.values.len() {
            if let Some(column) = self.columns.pop() {
                column.label.detach();
            }
        }
        for nth in 0..self.values.len() {
            if self.columns.len() <= nth {
                self.columns.push(Column {
                    label: text(&self.labels, 17.0, QUIET, 0.0, FLOOR + 20.0, 0.5),
                    says: String::new(),
                    high: Spring::default(),
                    grown: -0.045 * nth as f32,
                    glow: Spring::default(),
                });
            }
            let says = labels.next().unwrap_or_default().trim();
            let column = &mut self.columns[nth];
            if column.says != says {
                column.label.set_text(says);
                says.clone_into(&mut column.says);
            }
        }
        for (nth, column) in self.columns.iter().enumerate() {
            column.label.set_position(self.x(nth), FLOOR + 20.0);
        }
        self.scale();
    }

    fn scale(&mut self) {
        let most = self.values.iter().copied().fold(0.0, f32::max);
        let top = round_top(most);
        if top != self.wanted_top {
            self.wanted_top = top;
            for (nth, label) in self.steps.iter().enumerate() {
                let value = top * nth as f32 / (LINES - 1) as f32;
                label.set_text(&grouped(value as i32));
            }
        }
    }

    fn follow(&mut self, delta: f32) {
        let press = pointer();
        let at = Vec2::from(press.position);
        let count = self.columns.len();
        let is_in = press.over && at.y > TOP - 50.0 && at.y < FLOOR + 60.0 && count > 0;
        let wide = (RIGHT - LEFT) / count.max(1) as f32;
        let nearest = ((at.x - LEFT) / wide).clamp(0.0, count.max(1) as f32 - 1.0) as usize;
        let is_near = is_in && at.x > LEFT - 30.0 && at.x < RIGHT + 30.0;
        if press.pressed && is_near {
            self.held = Some(nearest);
        }
        if !press.down {
            self.held = None;
        }
        self.held = self.held.filter(|nth| *nth < count);
        if let Some(held) = self.held {
            let part = ((FLOOR - at.y) / (FLOOR - TOP)).clamp(0.0, 1.1);
            let step = (self.wanted_top / 400.0).max(1.0);
            let value = (part * self.top.at / step).round() * step;
            if value != self.values[held] {
                self.values[held] = value;
                if let Some(values) = self.inputs.values {
                    values.set(&self.values);
                }
            }
        } else {
            self.scale();
        }
        let was = self.hovered;
        self.hovered = self.held.or(is_near.then_some(nearest));
        let shown = self.hovered.unwrap_or(count.saturating_sub(1));
        let to = self.x(shown);
        if was.is_none() && self.hovered.is_some() && self.seen.at < 0.1 {
            self.at = Spring::new(to);
        }
        self.at.follow(to, 420.0, 34.0, delta);
        let seen = f32::from(u8::from(self.hovered.is_some()));
        self.seen.follow(seen, 260.0, 30.0, delta);
        self.top.follow(self.wanted_top, 90.0, 18.0, delta);

        for (nth, column) in self.columns.iter_mut().enumerate() {
            column.grown = (column.grown + delta * 2.2).min(1.0);
            if column.grown > 0.0 {
                let is_held = self.held == Some(nth);
                let [stiff, loose] = if is_held { [900.0, 60.0] } else { [130.0, 15.0] };
                column
                    .high
                    .follow(self.values[nth], stiff, loose, delta);
            }
            let glow = f32::from(u8::from(self.hovered == Some(nth)));
            column.glow.follow(glow, 300.0, 30.0, delta);
        }
    }

    fn paint(&mut self, area: f32, delta: f32) {
        let accent = self.inputs.accent.map_or(0, ColorInput::get) >> 8;
        let to = Color::hex(accent);
        let step = ease(9.0, delta);
        self.accent = self.accent.lerp(to, step);
        let color = self.accent.rgba();
        let painted = (color, (area * 255.0) as i32);
        if painted == self.painted {
            return;
        }
        self.painted = painted;
        let fade = |top: f32, low: f32, from: f32| {
            let gradient = Gradient::linear(Point::new(0.0, from), Point::new(0.0, FLOOR));
            gradient.set_stops(&[
                GradientStop::new(0.0, self.accent.with_alpha(top).rgba()),
                GradientStop::new(1.0, self.accent.with_alpha(low).rgba()),
            ]);

            gradient
        };
        self.area.fill_gradient(&fade(0.3 * area, 0.0, TOP - 20.0));
        self.bars.fill_gradient(&fade(0.62, 0.3, TOP));
        self.lit.fill(color);
        self.line
            .stroke(5.0, color)
            .set_stroke_style(Cap::Round, Join::Round, 4.0);
        self.ring.stroke(5.0, color);
        self.guide.stroke(2.0, self.accent.with_alpha(0.4).rgba());
        self.guide
            .set_stroke_style(Cap::Butt, Join::Round, 4.0)
            .set_dash(&[6.0, 6.0], 0.0);
    }

    fn curve(&self, places: &[Vec2], path: &mut Path) {
        let count = places.len();
        let slope = |a: Vec2, b: Vec2| (b.y - a.y) / (b.x - a.x);
        let lean = |nth: usize| {
            if nth == 0 || nth + 1 == count {
                return 0.0;
            }
            let before = slope(places[nth - 1], places[nth]);
            let after = slope(places[nth], places[nth + 1]);
            if before * after <= 0.0 {
                0.0
            } else {
                2.0 * before * after / (before + after)
            }
        };
        for nth in 1..count {
            let (a, b) = (places[nth - 1], places[nth]);
            let third = (b.x - a.x) / 3.0;
            path.cubic_to(
                a.x + third,
                a.y + lean(nth - 1) * third,
                b.x - third,
                b.y - lean(nth) * third,
                b.x,
                b.y,
            );
        }
    }

    fn on_curve(&self, places: &[Vec2], x: f32) -> f32 {
        let after = places.partition_point(|place| place.x < x);
        if after == 0 || after == places.len() {
            return places[after.min(places.len() - 1)].y;
        }
        let (a, b) = (places[after - 1], places[after]);
        let t = (x - a.x) / (b.x - a.x);

        a.y + (b.y - a.y) * t * t * (3.0 - 2.0 * t)
    }

    fn draw(&mut self, delta: f32) {
        let kind = self.inputs.kind.map_or(0, ChoiceInput::get).min(1) as f32;
        let bars = self.kind.follow(kind, 90.0, 18.0, delta).clamp(0.0, 1.0);
        let count = self.columns.len();
        let drawn = (self.time * 1.1).clamp(0.0, 1.0);
        let drawn = 1.0 - (1.0 - drawn) * (1.0 - drawn) * (1.0 - drawn);
        let mut path = std::mem::take(&mut self.path);
        let places: Vec<Vec2> = (0..count)
            .map(|nth| Vec2::new(self.x(nth), self.y(self.columns[nth].high.at)))
            .collect();

        if count < 2 {
            show(&self.line, 0.0);
            self.area.set_visible(false);
            self.paint(0.0, delta);
        }
        if let [first, .., last] = places[..] {
            path.clear().move_to(first.x, first.y);
            self.curve(&places, &mut path);
            path.give_to(&self.line);
            path.line_to(last.x, FLOOR).line_to(first.x, FLOOR).close();
            path.give_to(&self.area);
            self.line.set_trim(0.0, drawn, true);
            show(&self.line, 1.0 - bars);
            self.area.set_visible(bars < 0.99);
            self.paint((1.0 - bars) * drawn, delta);
        }

        let wide = (RIGHT - LEFT) / count.max(1) as f32;
        let half = (wide * 0.31).min(38.0);
        for shape in [&self.bars, &self.lit] {
            shape.clear();
            shape.set_visible(bars > 0.01);
        }
        for (nth, place) in places.iter().enumerate() {
            let late = nth as f32 / count as f32 * 0.4;
            let grown = ((bars - late) / 0.6).clamp(0.0, 1.0);
            let high = (FLOOR - place.y) * grown;
            let is_lit = self.columns[nth].glow.at > 0.5 || nth + 1 == count && self.seen.at < 0.5;
            let shape = if is_lit { &self.lit } else { &self.bars };
            let round = 9.0_f32.min(high / 2.0).min(half);
            if high > 0.5 {
                shape.rect(place.x - half, FLOOR - high, half * 2.0, high, round);
            }
        }

        if count > 0 {
            let x = self.at.at;
            let shown = self.hovered.unwrap_or(count - 1);
            let on_line = self.on_curve(&places, x);
            let on_bar = places[shown.min(count - 1)].y;
            let y = on_line + (on_bar - on_line) * bars;
            let seen = self.seen.at.clamp(0.0, 1.0);
            self.guide
                .clear()
                .move_to(x, y + 14.0)
                .line_to(x, FLOOR.max(y + 14.0));
            show(&self.guide, seen * (1.0 - bars));
            let is_last = self.hovered.is_none();
            let beat = 0.5 + 0.5 * (self.time * 3.2).sin();
            let size = if self.held.is_some() { 1.45 } else { 1.0 + 0.12 * beat };
            self.ring.set_position(x, y).set_scale(size, size);
            let ready = if is_last { (drawn - 0.9) * 10.0 } else { 1.0 };
            show(&self.ring, (1.0 - bars) * ready.clamp(0.0, 1.0));

            let value = self.columns[shown.min(count - 1)].high.at.round() as i32;
            if value != self.tip_says {
                self.tip_says = value;
                self.tip_text.set_text(&grouped(value));
                let wide = self.tip_text.measure().width + 34.0;
                self.tip_shape
                    .clear()
                    .rect(-wide / 2.0, -46.0, wide, 40.0, 12.0)
                    .move_to(-8.0, -7.0)
                    .line_to(8.0, -7.0)
                    .line_to(0.0, 3.0)
                    .close();
            }
            let pop = 0.7 + 0.3 * self.seen.at;
            self.tip.set_scale(pop, pop);
            self.tip.set_position(x, y - 20.0 + 4.0 * bars);
        }
        let seen = if count > 0 { self.seen.at } else { 0.0 };
        self.tip
            .set_visible(seen > 0.01)
            .set_opacity(seen.clamp(0.01, 1.0));
        self.path = path;
    }

    fn head(&mut self, delta: f32) {
        let nth = self.hovered.or(self.values.len().checked_sub(1));
        let value = nth.map_or(0.0, |nth| self.values[nth]);
        self.total_shown.follow(value, 160.0, 25.0, delta);
        let says = self.total_shown.at.round() as i32;
        if says != self.total_says {
            self.total_says = says;
            self.total.set_text(&grouped(says));
        }
        let before = nth
            .and_then(|nth| nth.checked_sub(1))
            .map_or(0.0, |nth| self.values[nth]);
        let is_shown = before > 0.0;
        self.pill.set_visible(is_shown);
        self.change.set_visible(is_shown);
        if is_shown {
            let tenths = ((value / before - 1.0) * 1000.0).round().clamp(-9999.0, 99999.0) as i32;
            let (color, back, sign) = if tenths < 0 {
                (0xd235_4aff, 0xffe6_e9ff, '-')
            } else {
                (0x0d86_60ff, 0xdcf7_ecff, '+')
            };
            let tenths = tenths.unsigned_abs();
            let says = format!("{sign}{}.{}%", tenths / 10, tenths % 10);
            self.change.set_text(&says).fill(color);
            let wide = self.change.measure().width + 32.0;
            let x = LEFT - 64.0 + self.total.measure().width + 26.0;
            self.pill.clear().rect(x, 145.0, wide, 38.0, 19.0).fill(back);
            self.change.set_position(x + 16.0, 153.0);
        }
    }
}

impl Script for Chart {
    fn init(stage: Size) -> Self {
        let root = root();
        let ground = shape(&root);
        ground
            .rect(-stage.width, -stage.height, stage.width * 3.0, stage.height * 3.0, 0.0)
            .fill(0xeceef6ff);
        let shade = shape(&root);
        shade
            .rect(28.0, 36.0, stage.width - 56.0, stage.height - 56.0, 32.0)
            .fill(0x1a1b_2e10);
        let sheet = shape(&root);
        sheet
            .rect(28.0, 26.0, stage.width - 56.0, stage.height - 56.0, 32.0)
            .fill(0xffff_ffff);
        let grid = shape(&root);
        for nth in 0..LINES {
            let y = FLOOR - (FLOOR - TOP) * nth as f32 / (LINES - 1) as f32;
            grid.move_to(LEFT, y).line_to(RIGHT, y);
        }
        grid.stroke(1.5, 0xe9eb_f3ff);
        let steps = std::array::from_fn(|nth| {
            let y = FLOOR - (FLOOR - TOP) * nth as f32 / (LINES - 1) as f32;

            text(&root, 17.0, QUIET, LEFT - 18.0, y - 11.0, 1.0)
        });
        let [area, bars, lit, line, guide, ring] = [(); 6].map(|()| shape(&root));
        ring.ellipse(0.0, 0.0, 10.0, 10.0).fill(0xffff_ffff);
        let labels = Group::new();
        root.add(&labels);
        let title = text(&root, 24.0, QUIET, LEFT - 64.0, 68.0, 0.0);
        let total = text(&root, 74.0, INK, LEFT - 64.0, 104.0, 0.0);
        total.set_outline(1.6, INK);
        let pill = shape(&root);
        let change = text(&root, 19.0, INK, 0.0, 0.0, 0.0);
        let tip = Group::new();
        root.add(&tip);
        let tip_shape = shape(&tip);
        tip_shape.fill(INK);
        let tip_text = text(&tip, 20.0, 0xffff_ffff, 0.0, -39.0, 0.5);

        let mut chart = Self {
            inputs: Inputs {
                title: TextInput::find("title"),
                kind: ChoiceInput::find("kind"),
                accent: ColorInput::find("accent"),
                values: NumbersInput::find("values"),
                labels: TextInput::find("labels"),
            },
            values: Vec::new(),
            columns: Vec::new(),
            labels,
            title,
            total,
            total_says: -1,
            total_shown: Spring::default(),
            pill,
            change,
            grid,
            steps,
            top: Spring::default(),
            wanted_top: 0.0,
            area,
            line,
            bars,
            lit,
            guide,
            ring,
            tip,
            tip_shape,
            tip_text,
            tip_says: -1,
            at: Spring::default(),
            seen: Spring::default(),
            is_stale: false,
            held: None,
            hovered: None,
            accent: Color::WHITE,
            painted: (0, 0),
            kind: Spring::default(),
            time: 0.0,
            path: Path::new(),
        };
        chart.accent = Color::hex(chart.inputs.accent.map_or(0, ColorInput::get) >> 8);
        chart.kind.at = chart.inputs.kind.map_or(0, ChoiceInput::get).min(1) as f32;
        chart.read();
        chart.top.at = chart.wanted_top;
        chart.at.at = chart.x(chart.columns.len().saturating_sub(1));
        if let Some(title) = chart.inputs.title {
            chart.title.set_text(&title.get());
        }
        chart.grid.set_visible(true);

        chart
    }

    fn update(&mut self, passed: f32) {
        let delta = passed.min(1.0 / 20.0);
        self.time += delta;
        if self.inputs.title.is_some_and(TextInput::changed) {
            let title = self.inputs.title.map(TextInput::get).unwrap_or_default();
            self.title.set_text(&title);
        }
        self.is_stale |= self.inputs.values.is_some_and(NumbersInput::changed);
        self.is_stale |= self.inputs.labels.is_some_and(TextInput::changed);
        self.follow(delta);
        if self.is_stale && self.held.is_none() {
            self.is_stale = false;
            self.read();
        }
        self.draw(delta);
        self.head(delta);
    }
}

kit::export!(Chart);
