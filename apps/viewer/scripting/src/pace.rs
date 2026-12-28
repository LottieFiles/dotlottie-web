const NEAR: f32 = 0.35;
const PART: f32 = 0.1;

#[derive(Default)]
pub struct Pace {
    usual: f32,
    owed: f32,
    took: f32,
    uneven: f32,
}

impl Pace {
    pub fn even(&mut self, passed: f32) -> f32 {
        let before = self.took;
        self.took = (passed / self.usual).round().max(1.0);
        let one = passed / self.took;
        if (one - self.usual).abs() < self.usual * NEAR {
            self.usual += (one - self.usual) * PART;
        } else {
            (self.usual, self.owed, self.took) = (passed, 0.0, 1.0);
        }
        let is_uneven = self.took != before;
        self.uneven = (self.uneven + if is_uneven { passed } else { -passed }).max(-0.5);

        let even = self.usual * self.took;
        self.owed += passed - even;
        let more = self.owed * PART;
        self.owed -= more;

        (even + more).max(0.0)
    }

    pub fn is_uneven(&mut self) -> bool {
        let is_uneven = self.uneven > 0.6;
        if is_uneven {
            self.uneven = 0.0;
        }

        is_uneven
    }
}
