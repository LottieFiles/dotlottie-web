//! Has a job color each quarter of the stage, green if all is well, and a worker compute for a
//! while. `answered` is how often that did, and `slowest` the longest time between two frames.
use dotlottie_script::*;

#[derive(Default)]
struct Computes {
    taken: u32,
}

impl Work for Computes {
    type Message = u32;
    type Answer = u32;

    fn message(&mut self, wanted: u32) -> u32 {
        let mut sum = 0.0;
        for nth in 0..60_000_000 {
            sum = std::hint::black_box(sum + nth as f32);
        }
        // It kept what it had, if it is the one that was asked before.
        self.taken += 1;
        assert_eq!(self.taken, wanted);
        self.taken
    }
}

struct Works {
    quarters: [Shape; 4],
    worker: Worker<Computes>,
    answered: NumberInput,
    slowest: NumberInput,
    asked: u32,
    count: u32,
    frames: u32,
    longest: f32,
}

impl Script for Works {
    fn init(size: Size) -> Self {
        let width = size.width / 4.0;
        let quarters = [0.0, 1.0, 2.0, 3.0].map(|nth| {
            let quarter = Shape::new();
            quarter.rect(nth * width, 0.0, width, size.height, 0.0);
            root().add(&quarter);
            quarter
        });
        Works {
            quarters,
            worker: Worker::new(),
            answered: NumberInput::find("answered").unwrap(),
            slowest: NumberInput::find("slowest").unwrap(),
            asked: 0,
            count: 0,
            frames: 0,
            longest: 0.0,
        }
    }

    fn update(&mut self, delta: f32) {
        let mut colors = [0xFF0000FF; 4];
        jobs::run(&mut colors, |_, color| *color = 0x00FF00FF);
        for (quarter, color) in self.quarters.iter().zip(colors) {
            quarter.fill(color);
        }
        if self.worker.poll().is_some() {
            self.count += 1;
            self.answered.set(self.count as f32);
        }
        if self.asked == self.count {
            self.asked += 1;
            self.worker.post(&self.asked);
        }
        self.frames += 1;
        if self.frames > 10 && delta > self.longest {
            self.longest = delta;
            self.slowest.set(delta);
        }
    }
}

export!(Works);
