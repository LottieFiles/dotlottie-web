use crate::raw::dotlottie::script::inputs::{self, InputId, Kind};
use crate::Rgba;

macro_rules! input {
    ($(#[$doc:meta])* $name:ident, $kind:ident) => {
        $(#[$doc])*
        #[derive(Clone, Copy, Debug, PartialEq, Eq)]
        pub struct $name(InputId);

        impl $name {
            pub fn find(id: &str) -> Option<Self> {
                inputs::find(id, Kind::$kind).map(Self)
            }
        }
    };
    ($(#[$doc:meta])* $name:ident, $kind:ident, $get:ident -> $value:ty, $set:ident($given:ty)) => {
        input!($(#[$doc])* $name, $kind);

        impl $name {
            pub fn get(self) -> $value {
                inputs::$get(self.0)
            }

            pub fn set(self, value: $given) {
                inputs::$set(self.0, value);
            }

            pub fn changed(self) -> bool {
                inputs::changed(self.0)
            }
        }
    };
}

input!(NumberInput, Number, number -> f32, set_number(f32));
input!(BooleanInput, Boolean, boolean -> bool, set_boolean(bool));
input!(ColorInput, Color, color -> Rgba, set_color(Rgba));
input!(
    ChoiceInput, Choice, choice -> u32, set_choice(u32)
);
input!(
    TextInput, Text, text -> String, set_text(&str)
);
input!(
    NumbersInput, Numbers, numbers -> Vec<f32>, set_numbers(&[f32])
);
input!(
    TriggerInput, Trigger
);

impl TriggerInput {
    pub fn fired(self) -> u32 {
        inputs::fired(self.0)
    }

    pub fn fire(self) {
        inputs::fire(self.0);
    }
}
