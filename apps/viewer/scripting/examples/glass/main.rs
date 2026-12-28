use kit::{
    ease,
    gpu::{Format, Material, Shader, Surface},
    pointer, root, seen_width, Animation, Color, ColorInput, Group, NumberInput, Picture, Script,
    Size, Spring, Vec2,
};

struct Drop {
    at: Vec2,
    speed: Vec2,
    stretch: Vec2,
    half: Vec2,
    round: f32,
    lift: Spring,
}

struct Glass {
    scene: Group,
    _tiles: Animation,
    drawn: Surface,
    shown: Surface,
    material: Material,
    picture: Picture,
    wide: usize,
    drops: [Drop; 3],
    held: Option<(usize, Vec2)>,
    idle: f32,
    time: f32,
    bend: Option<NumberInput>,
    frost: Option<NumberInput>,
    tint: Option<ColorInput>,
    look: [f32; 2],
    stage: Size,
}

fn surfaces(wide: usize) -> [Surface; 2] {
    [(); 2].map(|()| Surface::new(wide as u32, wide as u32 * 9 / 16, Format::Color))
}

impl Drop {
    fn new(x: f32, y: f32, half: [f32; 2], round: f32) -> Self {
        Self {
            at: Vec2::new(x, y),
            speed: Vec2::ZERO,
            stretch: Vec2::ZERO,
            half: half.into(),
            round,
            lift: Spring::default(),
        }
    }

    fn has(&self, at: Vec2) -> bool {
        let off = at - self.at;

        off.x.abs() < self.half.x + 12.0 && off.y.abs() < self.half.y + 12.0
    }
}

impl Glass {
    fn wire(&mut self) {
        let [drawn, shown] = surfaces(self.wide);
        self.material.set_surface(0, &drawn);
        self.picture.show(&shown);
        (self.drawn, self.shown) = (drawn, shown);
        let scale = self.wide as f32 / self.stage.width;
        self.scene.set_scale(scale, scale);
    }

    fn drift(&self, nth: usize) -> Vec2 {
        let time = self.time * 0.32 + nth as f32 * 2.1;
        let Size { width, height } = self.stage;
        let (near, far) = [(0.2, 0.24), (0.33, 0.27), (0.29, 0.3)][nth];

        Vec2::new(
            width * (0.5 + near * (time * 1.1).sin()),
            height * (0.5 + far * (time * 0.83 + nth as f32).cos()),
        )
    }

    fn drag(&mut self) {
        let press = pointer();
        let at = Vec2::from(press.position);
        if press.pressed {
            self.held = self
                .drops
                .iter()
                .rposition(|drop| drop.has(at))
                .map(|nth| (nth, self.drops[nth].at - at));
        }
        if !press.down {
            self.held = None;
        }
        if self.held.is_some() {
            self.idle = 0.0;
        }
    }
}

impl Script for Glass {
    fn init(stage: Size) -> Self {
        let wide = seen_width(stage, 960, 1920);
        let [drawn, shown] = surfaces(wide);
        let tiles = Animation::new();
        tiles.load("tiles");
        tiles.set_looping(true).play();
        let scene = Group::new();
        scene.add(&tiles);
        let picture = Picture::new();
        picture.set_size(stage.width, stage.height);
        root().add(&picture);
        let mut glass = Self {
            scene,
            _tiles: tiles,
            drawn,
            shown,
            material: Material::new(&Shader::load("glass.wgsl").unwrap()),
            picture,
            wide,
            drops: [
                Drop::new(640.0, 360.0, [250.0, 88.0], 88.0),
                Drop::new(300.0, 200.0, [104.0, 104.0], 104.0),
                Drop::new(960.0, 520.0, [84.0, 84.0], 46.0),
            ],
            held: None,
            idle: 99.0,
            time: 0.0,
            bend: NumberInput::find("bend"),
            frost: NumberInput::find("frost"),
            tint: ColorInput::find("tint"),
            look: [0.0; 2],
            stage,
        };
        glass.wire();

        glass
    }

    fn update(&mut self, passed: f32) {
        let delta = passed.min(1.0 / 30.0);
        self.idle += delta;
        self.time += delta * ((self.idle - 2.0) * 0.5).clamp(0.0, 1.0);
        let wide = seen_width(self.stage, 960, 1920);
        if wide != self.wide {
            self.wide = wide;
            self.wire();
        }

        self.drag();
        let press = pointer();
        for nth in 0..self.drops.len() {
            let drift = self.drift(nth);
            let held = self.held.filter(|(held, _)| *held == nth);
            let (to, stiff, loose) = match held {
                Some((_, off)) => (Vec2::from(press.position) + off, 260.0, 17.0),
                None if self.idle > 2.0 => (drift, 5.0, 4.4),
                None => (self.drops[nth].at, 0.0, 5.0),
            };
            let drop = &mut self.drops[nth];
            let is_over = press.over && drop.has(press.position.into());
            drop.speed += ((to - drop.at) * stiff - drop.speed * loose) * delta;
            drop.at += drop.speed * delta;
            let edge = Vec2::new(self.stage.width, self.stage.height) - drop.half * 0.5;
            drop.at = drop.at.clamp(drop.half * 0.5, edge);
            let stretch = drop.speed * 0.00042;
            let long = stretch.length();
            let stretch = stretch * (0.38 / long.max(0.38));
            drop.stretch += (stretch - drop.stretch) * ease(16.0, delta);
            let lift = match (held, is_over) {
                (Some(_), _) => 1.0,
                (_, true) => 0.45,
                _ => 0.0,
            };
            drop.lift.follow(lift, 320.0, 15.0, delta);
        }

        let wanted = [self.bend, self.frost].map(|input| input.map_or(0.5, NumberInput::get));
        for (look, to) in self.look.iter_mut().zip(wanted) {
            *look += (to.clamp(0.0, 1.0) - *look) * ease(10.0, delta);
        }
        let tint = self.tint.map_or(0, ColorInput::get);
        let Color {
            red, green, blue, ..
        } = Color::hex(tint >> 8);
        let [bend, frost] = self.look;
        let mut values = vec![
            self.stage.width,
            self.stage.height,
            self.wide as f32 / self.stage.width,
            0.0,
            bend,
            frost,
            0.0,
            0.0,
            red,
            green,
            blue,
            (tint & 0xff) as f32 / 255.0,
        ];
        for drop in &self.drops {
            let size = 1.0 + drop.lift.at * 0.06;
            values.extend([drop.at.x, drop.at.y, drop.stretch.x, drop.stretch.y]);
            values.extend([
                drop.half.x * size,
                drop.half.y * size,
                drop.round * size,
                drop.lift.at,
            ]);
        }
        self.material.set_values(&values);
        self.drawn.clear(0x0000_00ff);
        self.drawn.draw_node(&self.scene.raw);
        self.shown.fill(&self.material);
    }
}

kit::export!(Glass);
