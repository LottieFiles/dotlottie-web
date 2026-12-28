use kit::{
    ease,
    gpu::{Blend, Format, Material, Mesh, Shader, Surface},
    root, seen_width, Color, Node, Picture, Size, Vec2,
};

const PIXELS: [u32; 2] = [2048, 1024];
const EACH: u32 = 1024;
const COARSE: u32 = 4;
const THEMES: [[u32; 6]; 4] = [
    [0x04050f, 0x2a1a7a, 0xb0248f, 0xff6a3d, 0xffd166, 0xffffff],
    [0x02080f, 0x063b6b, 0x0a9bb5, 0x4ff0c2, 0xd9ffb0, 0xffffff],
    [0x0a0410, 0x4a1a8c, 0x7a4bff, 0x55b4ff, 0xc9f4ff, 0xffffff],
    [0x030a08, 0x00553f, 0x00b36b, 0xa4e84a, 0xfff07a, 0xffffff],
];

pub const MOST: u32 = PIXELS[0] * PIXELS[1];

pub struct Well {
    pub at: Vec2,
    pub pull: f32,
    pub spin: f32,
}

struct View {
    size: [u32; 2],
    counts: Surface,
    glow: [Surface; 2],
    shown: Surface,
    count: Material,
    spread: [Material; 3],
    light: Material,
}

pub struct Swarm {
    pub count: u32,
    shaders: [Shader; 3],
    places: Surface,
    speeds: Surface,
    homes: Surface,
    mask: Surface,
    moves: Material,
    dots: Mesh,
    view: View,
    is_held: bool,
    colors: [Color; 6],
    stage: Size,
    picture: Picture,
}

impl View {
    fn new([counts, glows, lights]: &[Shader; 3], places: &Surface, wide: usize) -> Self {
        let size = [wide as u32, wide as u32 * 9 / 16];
        let [w, h] = size.map(|side| side as f32);
        let low = size.map(|side| side.div_ceil(COARSE));
        let [low_w, low_h] = low.map(|side| side as f32);
        let count = Material::new(counts);
        count.set_values(&[w, h, EACH as f32]);
        count.set_surface(0, places);
        count.set_blend(Blend::Add);

        let counts = Surface::new(size[0], size[1], Format::Half);
        let glow = [(); 2].map(|()| Surface::new(low[0], low[1], Format::Half));
        let reach = 4.5 * w / 1280.0;
        let spread = [
            (&counts, [0.0, 0.0], 0.0),
            (&glow[0], [1.0, 0.0], reach),
            (&glow[1], [0.0, 1.0], reach),
        ]
        .map(|(from, [x, y], reach)| {
            let spread = Material::new(glows);
            spread.set_values(&[low_w, low_h, x, y, reach]);
            spread.set_surface(0, from);
            spread
        });
        let light = Material::new(lights);
        light.set_surface(0, &counts);
        light.set_surface(1, &glow[0]);

        Self {
            size,
            counts,
            glow,
            shown: Surface::new(size[0], size[1], Format::Color),
            count,
            spread,
            light,
        }
    }

    fn draw(&self, dots: &Mesh, count: u32, colors: &[Color; 6]) {
        self.counts.clear(0);
        self.counts.draw(dots, &self.count, count / EACH);
        self.glow[0].fill(&self.spread[0]);
        self.glow[1].fill(&self.spread[1]);
        self.glow[0].fill(&self.spread[2]);

        let [w, h] = self.size.map(|side| side as f32);
        let average = count as f32 / (w * h);
        let mut values = vec![w, h, 34.0 / average, 26.0 / average];
        for color in colors {
            values.extend([color.red, color.green, color.blue, 1.0]);
        }
        self.light.set_values(&values);
        self.shown.fill(&self.light);
    }
}

impl Swarm {
    pub fn new(stage: Size) -> Self {
        let [moves, shaders @ ..] =
            ["move.wgsl", "count.wgsl", "glow.wgsl", "light.wgsl"].map(|name| Shader::load(name).unwrap());
        let [places, speeds, homes] =
            [(); 3].map(|()| Surface::new(PIXELS[0], PIXELS[1], Format::Half));
        let mask = Surface::new(stage.width as u32, stage.height as u32, Format::Color);
        let moves = Material::new(&moves);
        moves.set_surface(1, &speeds);
        moves.set_surface(3, &mask);
        moves.set_values(&[2.0]);
        places.fill(&moves);
        moves.set_surface(0, &places);
        moves.set_surface(2, &homes);

        let corners: Vec<f32> = (0..EACH * 3)
            .flat_map(|corner| [(corner / 3) as f32, (corner % 3) as f32])
            .collect();
        let indices: Vec<u32> = (0..EACH * 3).collect();
        let view = View::new(&shaders, &places, seen_width(stage, 480, 1920));
        let picture = Picture::new();
        picture.set_size(stage.width, stage.height);
        picture.show(&view.shown);
        root().add(&picture);

        Self {
            count: MOST,
            shaders,
            places,
            speeds,
            homes,
            mask,
            moves,
            dots: Mesh::new(&[2], &corners, &indices),
            view,
            is_held: false,
            colors: THEMES[0].map(Color::hex),
            stage,
            picture,
        }
    }

    pub fn send(&mut self, shape: &Node) {
        let Some(bounds) = shape.bounds() else {
            return;
        };
        self.mask.clear(0);
        self.mask.draw_node(&shape.raw);
        self.moves.set_values(&[
            3.0,
            0.0,
            0.0,
            0.0,
            bounds.x,
            bounds.y,
            bounds.width,
            bounds.height,
        ]);
        self.homes.fill(&self.moves);
        self.is_held = true;
    }

    pub fn let_go(&mut self) {
        self.is_held = false;
    }

    pub fn step(&mut self, wells: &[Well; 3], theme: usize, delta: f32) {
        let wide = seen_width(self.stage, 480, 1920);
        if wide != self.view.size[0] as usize {
            self.view = View::new(&self.shaders, &self.places, wide);
            self.picture.show(&self.view.shown);
        }
        let theme = THEMES[theme % THEMES.len()].map(Color::hex);
        for (color, to) in self.colors.iter_mut().zip(theme) {
            *color = color.lerp(to, ease(2.5, delta));
        }

        let each: f32 = if self.is_held { 0.9 } else { 0.984 };
        let mut values = vec![
            0.0,
            delta,
            each.powf(delta * 60.0),
            f32::from(self.is_held),
        ];
        for well in wells {
            values.extend([well.at.x, well.at.y, well.pull, well.spin]);
        }
        self.moves.set_values(&values);
        self.speeds.fill(&self.moves);
        values[0] = 1.0;
        self.moves.set_values(&values);
        self.places.fill(&self.moves);
        self.view.draw(&self.dots, self.count, &self.colors);
    }
}
