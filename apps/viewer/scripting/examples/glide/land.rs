use std::f32::consts::FRAC_1_SQRT_2;

use kit::Vec2;

const SIDE: usize = 1024;
pub const SEA: f32 = 46.0;
const SHORE: f32 = 0.335;
const PLAIN: f32 = 150.0;
const PEAK: f32 = 170.0;

fn hash(x: usize, y: usize, seed: u32) -> f32 {
    let mut bits = (x as u32)
        .wrapping_mul(0x8da6_b343)
        .wrapping_add((y as u32).wrapping_mul(0xd816_3841))
        .wrapping_add(seed.wrapping_mul(0xcb1a_b31f));
    bits ^= bits >> 13;
    bits = bits.wrapping_mul(0x5bd1_e995);
    bits ^= bits >> 15;

    (bits & 0xffff) as f32 / 65535.0
}

fn noise(x: f32, y: f32, cells: usize, seed: u32) -> [f32; 3] {
    let (column, row) = (x.floor(), y.floor());
    let (across, down) = (x - column, y - row);
    let (column, row) = (column as i32 as usize, row as i32 as usize);
    let at = |dx: usize, dy: usize| {
        let wrap = |place: usize, by: usize| place.wrapping_add(by) & (cells - 1);

        hash(wrap(column, dx), wrap(row, dy), seed)
    };
    let (here, right, below, both) = (at(0, 0), at(1, 0), at(0, 1), at(1, 1));
    let ease = |t: f32| t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
    let rate = |t: f32| 30.0 * t * t * (t * (t - 2.0) + 1.0);
    let (u, v) = (ease(across), ease(down));
    let bend = here - right - below + both;

    [
        here + (right - here) * u + (below - here) * v + bend * u * v,
        rate(across) * (right - here + bend * v),
        rate(down) * (below - here + bend * u),
    ]
}

fn many(x: f32, y: f32, from: usize, octaves: u32, seed: u32) -> f32 {
    let (mut sum, mut weight, mut all) = (0.0, 1.0, 0.0);
    for octave in 0..octaves {
        let cells = from << octave;
        let scale = cells as f32 / SIDE as f32;
        sum += noise(x * scale, y * scale, cells, seed + octave)[0] * weight;
        all += weight;
        weight *= 0.5;
    }

    sum / all
}

fn worn(x: f32, y: f32, from: usize, octaves: u32, seed: u32) -> f32 {
    let scale = from as f32 / SIDE as f32;
    let mut at = [x * scale, y * scale];
    let mut ways = [[1.0_f32, 0.0_f32], [0.0, 1.0]];
    let mut lean = [0.0_f32; 2];
    let (mut sum, mut weight, mut all) = (0.0, 1.0, 0.0);
    for octave in 0..octaves {
        let cells = from << (octave / 2);
        let [value, across, down] = noise(at[0], at[1], cells, seed + octave);
        lean[0] += across * ways[0][0] + down * ways[1][0];
        lean[1] += across * ways[0][1] + down * ways[1][1];
        sum += weight * value / (1.0 + lean[0] * lean[0] + lean[1] * lean[1]);
        all += weight;
        weight *= FRAC_1_SQRT_2;
        at = [at[0] + at[1], at[1] - at[0]];
        ways = [
            [0, 1].map(|nth| (ways[0][nth] + ways[1][nth]) * FRAC_1_SQRT_2),
            [0, 1].map(|nth| (ways[1][nth] - ways[0][nth]) * FRAC_1_SQRT_2),
        ];
    }

    sum / all
}

fn step(from: f32, to: f32, at: f32) -> f32 {
    let t = ((at - from) / (to - from)).clamp(0.0, 1.0);

    t * t * (3.0 - 2.0 * t)
}

fn ridged(x: f32, y: f32, from: usize, octaves: u32, seed: u32) -> f32 {
    let scale = from as f32 / SIDE as f32;
    let mut at = [x * scale, y * scale];
    let (mut sum, mut weight, mut all, mut sharp) = (0.0, 1.0, 0.0, 1.0);
    for octave in 0..octaves {
        let value = noise(at[0], at[1], from << (octave / 2), seed + octave)[0];
        let ridge = 1.0 - (value * 2.0 - 1.0).abs();
        let ridge = ridge * ridge * sharp;
        sum += ridge * weight;
        all += weight;
        sharp = (ridge * 1.8).clamp(0.0, 1.0);
        weight *= 0.6;
        at = [at[0] + at[1], at[1] - at[0]];
    }

    sum / all
}

fn ground(x: f32, y: f32) -> f32 {
    let inland = worn(x, y, 4, 11, 1) * 0.7 + many(x, y, 2, 2, 3) * 0.3 - SHORE;
    if inland < 0.0 {
        return SEA - 1.5 + inland * 260.0;
    }
    let plain = inland * (0.3 + 0.7 * step(0.0, 0.06, inland)) * PLAIN;
    let bend = [many(x, y, 4, 2, 41) - 0.5, many(x, y, 4, 2, 43) - 0.5];
    let peaks = ridged(x + bend[0] * 110.0, y + bend[1] * 110.0, 2, 10, 21);
    let range = step(0.015, 0.11, inland) * step(0.3, 0.52, many(x, y, 2, 3, 31));

    SEA - 1.5 + plain + range * peaks * PEAK
}

fn wood(x: f32, y: f32, ground: f32, steep: f32) -> f32 {
    let patch = step(0.44, 0.6, many(x, y, 16, 3, 81));
    let low = step(SEA + 4.0, SEA + 10.0, ground);
    let high = 1.0 - step(100.0, 126.0, ground + many(x, y, 32, 2, 83) * 20.0);

    patch * low * high * (1.0 - step(0.55, 1.0, steep))
}

fn crowns(x: f32, y: f32) -> f32 {
    let crown =
        noise(x * 0.5, y * 0.5, 512, 9)[0] * 0.8 + noise(x * 0.125, y * 0.125, 128, 10)[0] * 0.2;

    (crown * crown * crown * 2.6).min(1.0)
}

pub fn height(at: Vec2) -> f32 {
    let (x, y) = (at.x - 0.5, at.y - 0.5);
    let bare = ground(x, y);
    let across = (ground(x + 1.0, y) - ground(x - 1.0, y)) / 2.0;
    let down = (ground(x, y + 1.0) - ground(x, y - 1.0)) / 2.0;

    bare + wood(x, y, bare, across.hypot(down)) * (1.0 + 3.6 * crowns(x, y))
}
