const [TICKET, COUNT, DONE, FAILED, FUEL, STACKS, SPENT, SAID, SCRIPT, MAIL] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const scripts = new Map();
let index, ints, said;
let read = 0;

const start = ({ module, memory, kept }) => {
  const flush = () => {
    throw new Error('a job called the player');
  };
  const { exports } = new WebAssembly.Instance(module, { dotlottie: { flush, memory } });
  const { 'dotlottie:job': job, 'dotlottie:fuel': fuel, 'dotlottie:stack': stack } = exports;
  const numbers = new Float64Array(kept);
  const wide = new BigInt64Array(kept);
  const globals = [];
  for (let global; (global = exports[`dotlottie:global:${globals.length}`]); )
    globals.push([global, typeof global.value === 'bigint' ? wide : numbers]);

  const top = () => ints[STACKS] + (index + 1) * 65536;

  return {
    run(nth) {
      globals.forEach(([global, from], at) => (global.value = from[at]));
      if (stack) stack.value = top();
      const left = ints[FUEL] - 16 * Atomics.load(ints, SPENT);
      fuel.value = left;
      if (left < 0) throw new Error();
      job(nth);
      Atomics.add(ints, SPENT, (left - fuel.value + 15) >> 4);
    },
    why: () => (fuel.value < 0 ? 1 : stack && stack.value < top() - (65536 - 128) ? 4 : 2),
  };
};

const attend = () => {
  for (;;) {
    const ticket = Atomics.load(ints, TICKET);
    if (Atomics.load(ints, MAIL) !== read) return;
    const left = ticket & 0xffff;
    const script = left && scripts.get(Atomics.load(ints, SCRIPT));
    if (!script) {
      const end = performance.now() + 0.02;
      while (Atomics.load(ints, TICKET) === ticket && performance.now() < end)
        for (let looks = 8; looks-- && Atomics.load(ints, TICKET) === ticket; );
      Atomics.wait(ints, TICKET, ticket);
      continue;
    }
    if (Atomics.compareExchange(ints, TICKET, ticket, ticket - 1) !== ticket) continue;
    if (Atomics.load(ints, FAILED) === 0) {
      try {
        script.run(ints[COUNT] - left);
      } catch (error) {
        if (Atomics.compareExchange(ints, FAILED, 0, script.why()) === 0) {
          const words = new TextEncoder().encode(`${error.message}`).slice(0, 128);
          said.set(words);
          ints[SAID] = words.length;
        }
      }
    }
    Atomics.add(ints, DONE, 1);
  }
};

const readJobs = (data) => {
  if (data.control) {
    index = data.index;
    ints = new Int32Array(data.control, 0, 10);
    said = new Uint8Array(data.control, 40, 128);
  } else if (data.module) {
    try {
      scripts.set(data.script, start(data));
    } catch {
    }
  } else {
    scripts.delete(data.script);
  }
  read++;
  attend();
};

const copies = new Map();

const copy = (id, { module, pages, isShared, layout, limit }) => {
  const { own, end, tape, answer, many, most } = layout;
  let count = 0;
  let bytes = 0;
  let refused;
  let memory = pages && new WebAssembly.Memory({ initial: pages[0], maximum: pages[1], shared: isShared });
  const words = () => new Uint32Array(memory.buffer);
  const refuse = (why) => {
    refused = why;
    throw new Error();
  };
  const flush = () => {
    const [call, at, len] = words().subarray(tape / 4, tape / 4 + 3);
    if (words()[end / 4] !== 12 || call !== answer) refuse(1);
    words()[end / 4] = 0;
    if (own + at + len > memory.buffer.byteLength) refuse(2);
    bytes += len;
    if (++count > many || bytes > most) refuse(3);
    const { buffer } = new Uint8Array(memory.buffer).slice(own + at, own + at + len);
    postMessage({ id, answer: buffer }, [buffer]);
    return 0;
  };
  const { exports } = new WebAssembly.Instance(module, { dotlottie: { flush, memory } });
  memory ??= exports.memory;
  const run = (name, ...args) => {
    exports['dotlottie:refuel'](limit);
    const answered = exports[name]?.(...args);
    if (words()[end / 4] !== 0) refuse(1);
    return answered;
  };
  const why = (error) => ({
    refused: refused ?? 0,
    isSpent: exports['dotlottie:fuel'].value < 0,
    words: `${error.message}`,
  });
  const attempt = (what) => {
    try {
      what();
      return true;
    } catch (error) {
      postMessage({ id, failed: why(error) });
      return false;
    }
  };

  const isUp = attempt(() => {
    if (pages) exports['dotlottie:place']();
    run('dotlottie:start');
    run('dotlottie:initialize');
  });
  return isUp && {
    take: (message) => {
      [count, bytes] = [0, 0];
      return attempt(() => {
        const len = message.byteLength;
        const at = run('dotlottie:room', 0, 0, 1, len) >>> 0;
        if (own + at + len > memory.buffer.byteLength) refuse(2);
        new Uint8Array(memory.buffer).set(new Uint8Array(message), own + at);
        run('dotlottie:message', at, len);
        postMessage({ id, done: len });
      });
    },
  };
};

const readWorkers = ({ id, make, message }) => {
  if (make) {
    try {
      copies.set(id, copy(id, make));
    } catch (error) {
      postMessage({ id, failed: { refused: 0, isSpent: false, words: `${error.message}` } });
    }
  } else if (!message) {
    copies.delete(id);
  } else if (copies.get(id) && !copies.get(id).take(message)) {
    copies.delete(id);
  }
};

onmessage = ({ data }) => {
  const isForJobs = Boolean(data.control);
  onmessage = ({ data }) => {
    if (data.isOver) close();
    else (isForJobs ? readJobs : readWorkers)(data);
  };
  if (isForJobs) readJobs(data);
  else postMessage({ isReady: true });
};
