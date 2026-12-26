/**
 * Something that happened on the canvas, as the core's `script_device_event` takes it, but for places and
 * distances, which are parts of the canvas from 0 to 1, and the time, in milliseconds since 1970:
 * neither depends on who asks, the page or a worker.
 */
export type ScriptDeviceEvent = [
  kind: number,
  modifiers: number,
  pointer: number,
  code: number,
  x: number,
  y: number,
  dx: number,
  dy: number,
  pressure: number,
  time: number,
];

const MOVE = 1;
const DOWN = 2;
const UP = 3;
const LEAVE = 4;
const CANCEL = 5;
const WHEEL = 6;
const KEY_DOWN = 7;
const KEY_UP = 8;
const TEXT = 9;
const BLUR = 10;

/** What each `button` is in `buttons`. */
const BUTTONS = [1, 4, 2, 8, 16];

let keyNumbers: Map<string, number> | null = null;

/** A key's number on the USB keyboard page, by its `KeyboardEvent.code`. */
function keyNumber(code: string): number | undefined {
  if (!keyNumbers) {
    const nth = (count: number, name: (index: number) => string): string[] =>
      Array.from({ length: count }, (_, index) => name(index));
    // From 4 on. A key that no browser names is left empty.
    const keys = [
      ...nth(26, (index) => `Key${String.fromCharCode(65 + index)}`),
      ...nth(10, (index) => `Digit${(index + 1) % 10}`),
      ...'Enter Escape Backspace Tab Space Minus Equal BracketLeft BracketRight Backslash'.split(' '),
      '',
      ...'Semicolon Quote Backquote Comma Period Slash CapsLock'.split(' '),
      ...nth(12, (index) => `F${index + 1}`),
      ...'PrintScreen ScrollLock Pause Insert Home PageUp Delete End PageDown'.split(' '),
      ...'ArrowRight ArrowLeft ArrowDown ArrowUp'.split(' '),
      ...'NumLock NumpadDivide NumpadMultiply NumpadSubtract NumpadAdd NumpadEnter'.split(' '),
      ...nth(10, (index) => `Numpad${(index + 1) % 10}`),
      'NumpadDecimal',
      'IntlBackslash',
    ];
    const modifiers = 'ControlLeft ShiftLeft AltLeft MetaLeft ControlRight ShiftRight AltRight MetaRight'.split(' ');

    keyNumbers = new Map([
      ...keys.map((name, index): [string, number] => [name, index + 4]),
      ...modifiers.map((name, index): [string, number] => [name, index + 224]),
    ]);
    // Browsers give a key they do not know this name.
    keyNumbers.delete('');
  }

  return keyNumbers.get(code);
}

const sinceEpoch = (time: number): number => performance.timeOrigin + time;

/** Nothing is held any more. */
export function releasedScriptDevice(): ScriptDeviceEvent {
  return [BLUR, 0, 0, 0, 0, 0, 0, 0, 0, sinceEpoch(performance.now())];
}

/** How many seconds ago an event was. */
export function scriptDeviceEventAge(time: number): number {
  return Math.max(0, sinceEpoch(performance.now()) - time) / 1000;
}

/**
 * Reports what happens on a canvas, for a script. A script is told in the next frame, so it cannot
 * say that the page should not react as well: `captureInput` says so beforehand.
 * @returns What ends it, and leaves the canvas as it was
 */
export function listenForScriptDevice(
  canvas: HTMLCanvasElement,
  captureInput: boolean,
  report: (events: ScriptDeviceEvent[]) => void,
): () => void {
  const ending = new AbortController();
  const pointers = new Map<number, { buttons: number; x: number; y: number }>();
  const heldKeys = new Set<number>();

  const on = <E extends globalThis.Event>(
    target: EventTarget,
    name: string,
    handle: (event: E) => void,
    passive = true,
  ): void =>
    target.addEventListener(name, handle as (event: globalThis.Event) => void, { passive, signal: ending.signal });

  const modifiersOf = (event: MouseEvent | KeyboardEvent): number =>
    Number(event.shiftKey) |
    (Number(event.ctrlKey) << 1) |
    (Number(event.altKey) << 2) |
    (Number(event.metaKey) << 3) |
    (Number('repeat' in event && event.repeat) << 4);

  const placeOf = (event: MouseEvent, rect = canvas.getBoundingClientRect()): { x: number; y: number } => ({
    x: (event.clientX - rect.left) / (rect.width || 1),
    y: (event.clientY - rect.top) / (rect.height || 1),
  });

  const onPointer = (event: PointerEvent): void => {
    const rect = canvas.getBoundingClientRect();
    // The mouse and a pen are 0, and every finger has a number of its own.
    const pointer = event.pointerType === 'touch' ? event.pointerId & 0xffff || 1 : 0;
    const last = pointers.get(pointer) ?? { ...placeOf(event, rect), buttons: 0 };
    const events: ScriptDeviceEvent[] = [];
    const add = (from: PointerEvent, kind: number, code = 0): void => {
      const { x, y } = placeOf(from, rect);

      events.push([
        kind,
        modifiersOf(from),
        pointer,
        code,
        x,
        y,
        x - last.x,
        y - last.y,
        from.pressure,
        sinceEpoch(from.timeStamp),
      ]);
      last.x = x;
      last.y = y;
    };

    pointers.set(pointer, last);

    if (event.type === 'pointercancel') {
      last.buttons = 0;
      add(event, CANCEL);
    } else {
      const changed = event.buttons ^ last.buttons;

      if (event.type === 'pointermove' && changed === 0) {
        // A browser has one event for all the moves of a frame.
        const moves = event.getCoalescedEvents?.() ?? [];

        for (const move of moves.length > 0 ? moves : [event]) add(move, MOVE);
      }

      // While one button is held, a browser reports another only as a move.
      BUTTONS.forEach((bit, button) => {
        if (changed & bit) add(event, event.buttons & bit ? DOWN : UP, button);
      });
      last.buttons = event.buttons;
    }

    if (event.type === 'pointerleave' && pointer === 0) add(event, LEAVE);
    if (pointer !== 0 && last.buttons === 0) pointers.delete(pointer);
    if (events.length > 0) report(events);
  };

  on(canvas, 'pointerenter', (event: PointerEvent) => {
    // A button that is held as the mouse comes in was pressed elsewhere.
    if (event.pointerType !== 'touch') pointers.set(0, { ...placeOf(event), buttons: event.buttons });
  });
  for (const name of ['pointermove', 'pointerdown', 'pointerup', 'pointerleave', 'pointercancel']) {
    on(canvas, name, onPointer);
  }
  on(canvas, 'pointerdown', (event: PointerEvent) => {
    canvas.focus({ preventScroll: true });

    try {
      // So that it is heard of where it is let go, also if that is somewhere else.
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // The pointer is gone already, or a test made the event.
    }
  });

  on(
    canvas,
    'wheel',
    (event: WheelEvent) => {
      if (captureInput) event.preventDefault();

      const rect = canvas.getBoundingClientRect();
      const { x, y } = placeOf(event, rect);
      const unit = [1, 16, rect.height][event.deltaMode] ?? 1;

      report([
        [
          WHEEL,
          modifiersOf(event),
          0,
          0,
          x,
          y,
          (event.deltaX * unit) / (rect.width || 1),
          (event.deltaY * unit) / (rect.height || 1),
          0,
          sinceEpoch(event.timeStamp),
        ],
      ]);
    },
    !captureInput,
  );

  const reportKey = (event: KeyboardEvent, kind: number, code: number): void =>
    report([[kind, modifiersOf(event), 0, code, 0, 0, 0, 0, 0, sinceEpoch(event.timeStamp)]]);

  on(
    canvas,
    'keydown',
    (event: KeyboardEvent) => {
      const code = keyNumber(event.code);

      if (code) {
        heldKeys.add(code);
        reportKey(event, KEY_DOWN, code);
      }

      const [character, ...more] = event.key;

      if (character && more.length === 0 && !event.ctrlKey && !event.metaKey) {
        reportKey(event, TEXT, character.codePointAt(0) ?? 0);
      }

      // Tab still leaves the canvas.
      if (captureInput && /^(Arrow|Space|Page|Home|End)/u.test(event.code)) event.preventDefault();
    },
    !captureInput,
  );
  on(canvas, 'keyup', (event: KeyboardEvent) => {
    // A Mac says nothing of a key that is let go while Command is held.
    const released = event.key === 'Meta' ? [...heldKeys] : [keyNumber(event.code)];

    for (const code of released) {
      if (code && heldKeys.delete(code)) reportKey(event, KEY_UP, code);
    }
  });

  const onBlur = (): void => {
    heldKeys.clear();
    report([releasedScriptDevice()]);
  };

  on(canvas, 'blur', onBlur);
  on(window, 'blur', onBlur);

  // A click gives it the focus, but it is no stop of the Tab key unless the page makes it one.
  const madeFocusable = !canvas.hasAttribute('tabindex');
  const { touchAction } = canvas.style;

  if (madeFocusable) canvas.tabIndex = -1;
  if (captureInput) canvas.style.touchAction = 'none';

  return () => {
    ending.abort();
    if (madeFocusable) canvas.removeAttribute('tabindex');
    if (captureInput) canvas.style.touchAction = touchAction;
  };
}
