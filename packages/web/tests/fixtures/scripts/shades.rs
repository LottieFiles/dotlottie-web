//! A stage that a shader makes green, or red where there is no GPU for that.
use dotlottie_script::gpu::{Format, Material, Shader, Surface};
use dotlottie_script::*;

struct Shades {
    green: Option<(Surface, Material)>,
}

impl Script for Shades {
    fn init(size: Size) -> Self {
        let Some(shader) = Shader::load("green.wgsl") else {
            let stage = Shape::new();
            stage
                .rect(0.0, 0.0, size.width, size.height, 0.0)
                .fill(0xFF0000FF);
            root().add(&stage);
            return Shades { green: None };
        };
        let surface = Surface::new(size.width as u32, size.height as u32, Format::Color);
        let picture = Picture::new();
        picture.show(&surface);
        root().add(&picture);
        Shades {
            green: Some((surface, Material::new(&shader))),
        }
    }

    fn update(&mut self, _: f32) {
        if let Some((surface, material)) = &self.green {
            surface.fill(material);
        }
    }
}

export!(Shades);
