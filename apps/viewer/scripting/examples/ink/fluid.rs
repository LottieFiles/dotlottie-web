use kit::{
    gpu::{Format, Material, Shader, Surface},
    root, seen_width, Picture, Size, Vec2,
};

const CELLS: [u32; 2] = [512, 288];
const LEAST: usize = 960;
const SPLASHES: usize = 48;

#[derive(Clone, Copy)]
enum Step {
    Push,
    Outflow,
    Press,
    Settle,
    Carry,
}

pub struct Splash {
    pub at: Vec2,
    pub way: Vec2,
    pub size: f32,
    pub light: [f32; 4],
}

pub struct Fluid {
    stage: Size,
    seen: usize,
    late: f32,
    speeds: Surface,
    piled: Surface,
    pressures: [Surface; 2],
    flow: Material,
    presses: [Material; 2],
    dye: Surface,
    shown: Surface,
    carry: Material,
    look: Material,
    wide: usize,
    rounds: usize,
    splashes: Vec<Splash>,
    picture: Picture,
}

fn seen(stage: Size) -> usize {
    seen_width(stage, 1280, 1920)
}

fn surfaces(wide: usize) -> [Surface; 2] {
    [Format::Half, Format::Color]
        .map(|format| Surface::new(wide as u32, wide as u32 * 9 / 16, format))
}

impl Fluid {
    pub fn new(stage: Size) -> Self {
        let [flow_shader, dye_shader, ink_shader] =
            ["flow.wgsl", "dye.wgsl", "ink.wgsl"].map(|name| Shader::load(name).unwrap());
        let field = || {
            let surface = Surface::new(CELLS[0], CELLS[1], Format::Half);
            surface.clear(0);
            surface
        };
        let (speeds, piled, pressures) = (field(), field(), [field(), field()]);
        let flow = Material::new(&flow_shader);
        flow.set_surface(0, &speeds);
        let presses = [1, 0].map(|from: usize| {
            let press = Material::new(&flow_shader);
            press.set_surface(1, &piled);
            press.set_surface(2, &pressures[from]);
            press.set_values(&[Step::Press as u8 as f32, 0.0, 0.0, 0.0]);
            press
        });
        flow.set_surface(2, &pressures[0]);
        let wide = seen(stage);
        let [dye, shown] = surfaces(wide);
        dye.clear(0);
        let picture = Picture::new();
        picture.set_size(stage.width, stage.height);
        root().add(&picture);
        let mut fluid = Self {
            stage,
            seen: wide,
            late: 0.0,
            speeds,
            piled,
            pressures,
            flow,
            presses,
            dye,
            shown,
            carry: Material::new(&dye_shader),
            look: Material::new(&ink_shader),
            wide,
            rounds: 20,
            splashes: Vec::new(),
            picture,
        };
        fluid.carry.set_surface(1, &fluid.speeds);
        fluid.wire();

        fluid
    }

    fn wire(&mut self) {
        self.carry.set_surface(0, &self.dye);
        self.look.set_surface(0, &self.dye);
        self.picture.show(&self.shown);
    }

    fn flow(&self, on: &Surface, step: Step, delta: f32, splashes: &[Splash]) {
        let mut values = vec![step as u8 as f32, delta, splashes.len() as f32, 0.0];
        for splash in splashes {
            let reach = 4.5 * splash.size / 256.0;
            values.extend([splash.at.x, splash.at.y, reach, 0.0]);
            values.extend([splash.way.x, splash.way.y, 0.0, 0.0]);
        }
        self.flow.set_values(&values);
        on.fill(&self.flow);
    }

    fn carry(&self, on: &Surface, delta: f32, splashes: &[Splash]) {
        let mut values = vec![
            self.wide as f32,
            (self.wide * 9 / 16) as f32,
            delta,
            splashes.len() as f32,
        ];
        for splash in splashes {
            values.extend([splash.at.x, splash.at.y, 0.013 * splash.size, 0.0]);
            values.extend(splash.light);
        }
        self.carry.set_values(&values);
        on.fill(&self.carry);
    }

    fn set_wide(&mut self, wide: usize) {
        self.wide = wide;
        let [dye, shown] = surfaces(wide);
        self.carry(&dye, 0.0, &[]);
        (self.dye, self.shown) = (dye, shown);
        self.wire();
    }

    pub fn pace(&mut self, passed: f32) {
        let seen = seen(self.stage);
        if seen != self.seen {
            self.seen = seen;
            self.late = 0.0;
            self.set_wide(seen);
        }
        let late = if passed > 1.0 / 48.0 { passed } else { -passed };
        self.late = (self.late + late).clamp(-0.5, 1.0);
        if self.late > 0.8 && self.wide > LEAST {
            self.set_wide(LEAST);
            self.rounds = 10;
        }
    }

    pub fn splash(&mut self, splash: Splash) {
        self.splashes.push(splash);
    }

    pub fn step(&mut self, delta: f32) {
        let splashes = std::mem::take(&mut self.splashes);
        let mut some = splashes.chunks(SPLASHES);
        let first = some.next().unwrap_or_default();
        for more in some {
            self.flow(&self.speeds, Step::Push, 0.0, more);
            self.carry(&self.dye, 0.0, more);
        }
        self.flow(&self.speeds, Step::Push, delta, first);
        self.flow(&self.piled, Step::Outflow, delta, &[]);
        for _ in 0..self.rounds {
            self.pressures[1].fill(&self.presses[1]);
            self.pressures[0].fill(&self.presses[0]);
        }
        self.flow(&self.speeds, Step::Settle, delta, &[]);
        self.flow(&self.speeds, Step::Carry, delta, &[]);
        self.carry(&self.dye, delta, first);
        self.shown.fill(&self.look);
    }
}
