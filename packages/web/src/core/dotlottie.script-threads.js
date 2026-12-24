// Runs jobs, over the memory of their script, or workers, each with a memory of its own. The
// first message says which: see `web_lanes.rs` and `web_crew.rs`.
const [TICKET, COUNT, DONE, FAILED, FUEL, STACKS, SPENT, SAID, SCRIPT, MAIL] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const scripts = new Map();
let index, ints, said;
let read = 0;

// An instance of a script, and what runs a job of it.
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

  // As `stack_top` and `STACK_ROOM` in `link.rs`.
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
    // Which number `FAILED` is to be.
    why: () => (fuel.value < 0 ? 1 : stack && stack.value < top() - (65536 - 128) ? 4 : 2),
  };
};

// Runs jobs until there is a message to read, which takes leaving this.
const attend = () => {
  for (;;) {
    // Before it looks for a message, or it could sleep through one.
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
      // The other threads do its jobs.
    }
  } else {
    scripts.delete(data.script);
  }
  read++;
  attend();
};

const copies = new Map();

// A copy of a script. `layout` is what `Layout` in `web_crew.rs` is.
const copy = (id, { module, pages, isShared, layout }) => {
  const { own, end, tape, answer, limit, most } = layout;
  let count = 0;
  let bytes = 0;
  let refused;
  let memory = pages && new WebAssembly.Memory({ initial: pages[0], maximum: pages[1], shared: isShared });
  const words = () => new Uint32Array(memory.buffer);
  const refuse = (why) => {
    refused = why;
    throw new Error();
  };
  // Does the one call that it may make.
  const flush = () => {
    const [call, at, len] = words().subarray(tape / 4, tape / 4 + 3);
    if (words()[end / 4] !== 12 || call !== answer) refuse(1);
    words()[end / 4] = 0;
    if (own + at + len > memory.buffer.byteLength) refuse(2);
    bytes += len;
    if (++count > limit || bytes > most) refuse(3);
    const { buffer } = new Uint8Array(memory.buffer).slice(own + at, own + at + len);
    postMessage({ id, answer: buffer }, [buffer]);
    return 0;
  };
  const { exports } = new WebAssembly.Instance(module, { dotlottie: { flush, memory } });
  memory ??= exports.memory;
  const run = (name, fuel, ...args) => {
    exports['dotlottie:refuel'](fuel);
    const answered = exports[name]?.(...args);
    if (words()[end / 4] !== 0) refuse(1);
    return answered;
  };
  // What stopped it, for `ScriptError`.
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
    run('dotlottie:start', 1 << 30);
    run('dotlottie:initialize', 1 << 30);
  });
  return isUp && {
    take: (message) => {
      [count, bytes] = [0, 0];
      return attempt(() => {
        const len = message.byteLength;
        const at = run('dotlottie:room', 0x7fffffff, 0, 0, 1, len) >>> 0;
        if (own + at + len > memory.buffer.byteLength) refuse(2);
        new Uint8Array(memory.buffer).set(new Uint8Array(message), own + at);
        run('dotlottie:message', 0x7fffffff, at, len);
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
  // It is there: what the page kept until now may come.
  else postMessage({ isReady: true });
};
