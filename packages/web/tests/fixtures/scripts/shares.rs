//! Has an input of each kind. The stage is as `sky` says. What `size` is as it starts it says by
//! `first`. As `go` is fired it adds `level` to `size`, has `on` be the other, puts "!" after `name`
//! and doubles the numbers of `path`, and then fires `done` twice.
use dotlottie_script::*;

struct Shares {
    stage: Shape,
    size: NumberInput,
    on: BooleanInput,
    sky: ColorInput,
    level: ChoiceInput,
    name: TextInput,
    path: NumbersInput,
    go: TriggerInput,
    done: TriggerInput,
}

impl Script for Shares {
    fn init(stage_size: Size) -> Self {
        let size = NumberInput::find("size").unwrap();
        NumberInput::find("first").unwrap().set(size.get());
        let stage = Shape::new();
        stage.rect(0.0, 0.0, stage_size.width, stage_size.height, 0.0);
        root().add(&stage);
        Shares {
            stage,
            size,
            on: BooleanInput::find("on").unwrap(),
            sky: ColorInput::find("sky").unwrap(),
            level: ChoiceInput::find("level").unwrap(),
            name: TextInput::find("name").unwrap(),
            path: NumbersInput::find("path").unwrap(),
            go: TriggerInput::find("go").unwrap(),
            done: TriggerInput::find("done").unwrap(),
        }
    }

    fn update(&mut self, _: f32) {
        self.stage.fill(self.sky.get());
        if self.go.fired() == 0 {
            return;
        }
        self.size.set(self.size.get() + self.level.get() as f32);
        self.on.set(!self.on.get());
        self.name.set(&(self.name.get() + "!"));
        let twice: Vec<f32> = self.path.get().iter().map(|number| 2.0 * number).collect();
        self.path.set(&twice);
        self.done.fire();
        self.done.fire();
    }
}

export!(Shares);
