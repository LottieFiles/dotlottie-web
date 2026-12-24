/* eslint-disable no-restricted-globals */
import { DotLottie } from '../dotlottie';
import type {
  CompleteEvent,
  DestroyEvent,
  Event,
  EventType,
  FrameEvent,
  FreezeEvent,
  LoadErrorEvent,
  LoadEvent,
  LoopEvent,
  PauseEvent,
  PlayEvent,
  ReadyEvent,
  RenderErrorEvent,
  RenderEvent,
  ScriptErrorEvent,
  ScriptInputChangeEvent,
  StateMachineBooleanInputValueChangeEvent,
  StateMachineCustomEvent,
  StateMachineErrorEvent,
  StateMachineInputFiredEvent,
  StateMachineInternalMessage,
  StateMachineNumericInputValueChangeEvent,
  StateMachineStartEvent,
  StateMachineStateEnteredEvent,
  StateMachineStateExitEvent,
  StateMachineStopEvent,
  StateMachineStringInputValueChangeEvent,
  StateMachineTransitionEvent,
  StopEvent,
  UnfreezeEvent,
} from '../event-manager';

import { ScriptAudioSender } from '../script-audio';

import type { DotLottieInstanceState } from './dotlottie';
import type { MethodParamsMap, MethodResultMap, RpcRequest, RpcResponse } from './types';

const instancesMap = new Map<string, DotLottie>();
const audioMap = new Map<string, ScriptAudioSender>();

/** What scripts set since the last message of it. Those of a frame go in one. */
const scriptInputChanges = new Map<string, MethodResultMap['onScriptInputChanges']['changes']>();

const eventHandlerMap: Record<EventType, (instanceId: string) => (event: Event) => void> = {
  ready: (instanceId: string) => (event) => {
    const response: RpcResponse<'onReady'> = {
      id: '',
      method: 'onReady',
      result: {
        instanceId,
        event: event as ReadyEvent,
      },
    };

    self.postMessage(response);
  },
  complete: (instanceId: string) => (event: Event) => {
    const response: RpcResponse<'onComplete'> = {
      id: '',
      method: 'onComplete',
      result: {
        instanceId,
        event: event as CompleteEvent,
      },
    };

    self.postMessage(response);
  },
  load: (instanceId: string) => (event: Event) => {
    const loadEvent = event as LoadEvent;
    const response: RpcResponse<'onLoad'> = {
      id: '',
      method: 'onLoad',
      result: {
        instanceId,
        event: loadEvent,
      },
    };

    self.postMessage(response);
  },
  loadError: (instanceId: string) => (event: Event) => {
    const loadErrorEvent = event as LoadErrorEvent;
    const response: RpcResponse<'onLoadError'> = {
      id: '',
      method: 'onLoadError',
      result: {
        instanceId,
        event: loadErrorEvent,
      },
    };

    self.postMessage(response);
  },
  renderError: (instanceId: string) => (event: Event) => {
    const renderErrorEvent = event as RenderErrorEvent;
    const response: RpcResponse<'onRenderError'> = {
      id: '',
      method: 'onRenderError',
      result: {
        instanceId,
        event: renderErrorEvent,
      },
    };

    self.postMessage(response);
  },
  loop: (instanceId: string) => (event: Event) => {
    const loopEvent = event as LoopEvent;
    const response: RpcResponse<'onLoop'> = {
      id: '',
      method: 'onLoop',
      result: {
        instanceId,
        event: loopEvent,
      },
    };

    self.postMessage(response);
  },
  play: (instanceId: string) => (event: Event) => {
    const playEvent = event as PlayEvent;
    const response: RpcResponse<'onPlay'> = {
      id: '',
      method: 'onPlay',
      result: {
        instanceId,
        event: playEvent,
      },
    };

    self.postMessage(response);
  },
  pause: (instanceId: string) => (event: Event) => {
    const pauseEvent = event as PauseEvent;
    const response: RpcResponse<'onPause'> = {
      id: '',
      method: 'onPause',
      result: {
        instanceId,
        event: pauseEvent,
      },
    };

    self.postMessage(response);
  },
  stop: (instanceId: string) => (event: Event) => {
    const stopEvent = event as StopEvent;
    const response: RpcResponse<'onStop'> = {
      id: '',
      method: 'onStop',
      result: {
        instanceId,
        event: stopEvent,
      },
    };

    self.postMessage(response);
  },
  frame: (instanceId: string) => (event: Event) => {
    const frameEvent = event as FrameEvent;
    const response: RpcResponse<'onFrame'> = {
      id: '',
      method: 'onFrame',
      result: {
        instanceId,
        event: frameEvent,
      },
    };

    self.postMessage(response);
  },
  render: (instanceId: string) => (event: Event) => {
    const renderEvent = event as RenderEvent;
    const response: RpcResponse<'onRender'> = {
      id: '',
      method: 'onRender',
      result: {
        instanceId,
        event: renderEvent,
      },
    };

    self.postMessage(response);
  },
  freeze: (instanceId: string) => (event: Event) => {
    const freezeEvent = event as FreezeEvent;
    const response: RpcResponse<'onFreeze'> = {
      id: '',
      method: 'onFreeze',
      result: {
        instanceId,
        event: freezeEvent,
      },
    };

    self.postMessage(response);
  },
  unfreeze: (instanceId: string) => (event: Event) => {
    const unfreezeEvent = event as UnfreezeEvent;
    const response: RpcResponse<'onUnfreeze'> = {
      id: '',
      method: 'onUnfreeze',
      result: {
        instanceId,
        event: unfreezeEvent,
      },
    };

    self.postMessage(response);
  },
  destroy: (instanceId: string) => (event: Event) => {
    const destroyEvent = event as DestroyEvent;
    const response: RpcResponse<'onDestroy'> = {
      id: '',
      method: 'onDestroy',
      result: {
        instanceId,
        event: destroyEvent,
      },
    };

    self.postMessage(response);
  },
  scriptError: (instanceId: string) => (event: Event) => {
    const scriptErrorEvent = event as ScriptErrorEvent;
    const response: RpcResponse<'onScriptError'> = {
      id: '',
      method: 'onScriptError',
      result: {
        instanceId,
        event: scriptErrorEvent,
      },
    };

    self.postMessage(response);
  },
  scriptInputChange: (instanceId: string) => (event: Event) => {
    const { id, value } = event as ScriptInputChangeEvent;
    const waiting = scriptInputChanges.get(instanceId);

    if (waiting) {
      waiting.push({ id, value });

      return;
    }

    const changes = [{ id, value }];

    scriptInputChanges.set(instanceId, changes);
    queueMicrotask(() => {
      const response: RpcResponse<'onScriptInputChanges'> = {
        id: '',
        method: 'onScriptInputChanges',
        result: { changes, instanceId },
      };

      scriptInputChanges.delete(instanceId);
      self.postMessage(response);
    });
  },
  stateMachineStart: (instanceId: string) => (event: Event) => {
    const stateMachineStartEvent = event as StateMachineStartEvent;

    const response: RpcResponse<'onStateMachineStart'> = {
      id: '',
      method: 'onStateMachineStart',
      result: {
        instanceId,
        event: stateMachineStartEvent,
      },
    };

    self.postMessage(response);
  },
  stateMachineStop: (instanceId: string) => (event: Event) => {
    const stateMachineStopEvent = event as StateMachineStopEvent;

    const response: RpcResponse<'onStateMachineStop'> = {
      id: '',
      method: 'onStateMachineStop',
      result: {
        instanceId,
        event: stateMachineStopEvent,
      },
    };

    self.postMessage(response);
  },
  stateMachineTransition: (instanceId: string) => (event: Event) => {
    const stateMachineTransitionEvent = event as StateMachineTransitionEvent;

    const response: RpcResponse<'onStateMachineTransition'> = {
      id: '',
      method: 'onStateMachineTransition',
      result: {
        instanceId,
        event: stateMachineTransitionEvent,
      },
    };

    self.postMessage(response);
  },
  stateMachineStateEntered: (instanceId: string) => (event: Event) => {
    const stateMachineStateEnteredEvent = event as StateMachineStateEnteredEvent;

    const response: RpcResponse<'onStateMachineStateEntered'> = {
      id: '',
      method: 'onStateMachineStateEntered',
      result: {
        instanceId,
        event: stateMachineStateEnteredEvent,
      },
    };

    self.postMessage(response);
  },
  stateMachineStateExit: (instanceId: string) => (event: Event) => {
    const stateMachineStateExitEvent = event as StateMachineStateExitEvent;

    const response: RpcResponse<'onStateMachineStateExit'> = {
      id: '',
      method: 'onStateMachineStateExit',
      result: {
        instanceId,
        event: stateMachineStateExitEvent,
      },
    };

    self.postMessage(response);
  },
  stateMachineCustomEvent: (instanceId: string) => (event: Event) => {
    const stateMachineCustomEvent = event as StateMachineCustomEvent;

    const response: RpcResponse<'onStateMachineCustomEvent'> = {
      id: '',
      method: 'onStateMachineCustomEvent',
      result: {
        instanceId,
        event: stateMachineCustomEvent,
      },
    };

    self.postMessage(response);
  },
  stateMachineError: (instanceId: string) => (event: Event) => {
    const stateMachineErrorEvent = event as StateMachineErrorEvent;

    const response: RpcResponse<'onStateMachineError'> = {
      id: '',
      method: 'onStateMachineError',
      result: {
        instanceId,
        event: stateMachineErrorEvent,
      },
    };

    self.postMessage(response);
  },
  stateMachineBooleanInputValueChange: (instanceId: string) => (event: Event) => {
    const stateMachineBooleanInputValueChangeEvent = event as StateMachineBooleanInputValueChangeEvent;

    const response: RpcResponse<'onStateMachineBooleanInputValueChange'> = {
      id: '',
      method: 'onStateMachineBooleanInputValueChange',
      result: {
        instanceId,
        event: stateMachineBooleanInputValueChangeEvent,
      },
    };

    self.postMessage(response);
  },
  stateMachineNumericInputValueChange: (instanceId: string) => (event: Event) => {
    const stateMachineNumericInputValueChangeEvent = event as StateMachineNumericInputValueChangeEvent;

    // eslint-disable-next-line no-secrets/no-secrets
    const response: RpcResponse<'onStateMachineNumericInputValueChange'> = {
      id: '',
      // eslint-disable-next-line no-secrets/no-secrets
      method: 'onStateMachineNumericInputValueChange',
      result: {
        instanceId,
        event: stateMachineNumericInputValueChangeEvent,
      },
    };

    self.postMessage(response);
  },
  stateMachineStringInputValueChange: (instanceId: string) => (event: Event) => {
    const stateMachineStringInputValueChangeEvent = event as StateMachineStringInputValueChangeEvent;

    const response: RpcResponse<'onStateMachineStringInputValueChange'> = {
      id: '',
      method: 'onStateMachineStringInputValueChange',
      result: {
        instanceId,
        event: stateMachineStringInputValueChangeEvent,
      },
    };

    self.postMessage(response);
  },
  stateMachineInputFired: (instanceId: string) => (event: Event) => {
    const stateMachineInputFiredEvent = event as StateMachineInputFiredEvent;

    const response: RpcResponse<'onStateMachineInputFired'> = {
      id: '',
      method: 'onStateMachineInputFired',
      result: {
        instanceId,
        event: stateMachineInputFiredEvent,
      },
    };

    self.postMessage(response);
  },
  stateMachineInternalMessage: (instanceId: string) => (event: Event) => {
    const stateMachineInternalMessage = event as StateMachineInternalMessage;

    const response: RpcResponse<'onStateMachineInternalMessage'> = {
      id: '',
      method: 'onStateMachineInternalMessage',
      result: {
        instanceId,
        event: stateMachineInternalMessage,
      },
    };

    self.postMessage(response);
  },
};

const commands: {
  // biome-ignore lint/suspicious/noConfusingVoidType: void is correct here — command handlers with no return value
  [K in keyof MethodParamsMap]: (request: RpcRequest<K>) => MethodResultMap[K] | Promise<MethodResultMap[K]> | void;
} = {
  setTransform(request) {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.setTransform(request.params.transform);
  },
  getTransform(request) {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.getTransform();
  },
  getDotLottieInstanceState(request) {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    const state: DotLottieInstanceState = {
      loopCount: instance.loopCount,
      isLoaded: instance.isLoaded,
      isPaused: instance.isPaused,
      isPlaying: instance.isPlaying,
      isStopped: instance.isStopped,
      isFrozen: instance.isFrozen,
      loop: instance.loop,
      mode: instance.mode,
      speed: instance.speed,
      volume: instance.volume,
      currentFrame: instance.currentFrame,
      totalFrames: instance.totalFrames,
      duration: instance.duration,
      useFrameInterpolation: instance.useFrameInterpolation,
      renderConfig: instance.renderConfig,
      marker: instance.marker,
      backgroundColor: instance.backgroundColor,
      markers: instance.markers(),
      activeAnimationId: instance.activeAnimationId,
      activeThemeId: instance.activeThemeId,
      autoplay: instance.autoplay,
      segment: instance.segment,
      layout: instance.layout,
      isReady: instance.isReady,
      isScriptRunning: instance.isScriptRunning,
      manifest: instance.manifest,
    };

    return {
      state,
    };
  },
  setLayout(request) {
    const instanceId = request.params.instanceId;
    const layout = request.params.layout;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.setLayout(layout);
  },
  stateMachineGetListeners(request) {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineGetListeners();
  },
  stateMachineStart(request) {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineStart();
  },
  stateMachineStop(request) {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineStop();
  },
  stateMachineLoad(request) {
    const instanceId = request.params.instanceId;
    const stateMachineId = request.params.stateMachineId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineLoad(stateMachineId);
  },
  stateMachineLoadData(request) {
    const instanceId = request.params.instanceId;
    const stateMachineData = request.params.stateMachineData;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineLoadData(stateMachineData);
  },
  stateMachinePostClickEvent(request) {
    const instanceId = request.params.instanceId;
    const x = request.params.x;
    const y = request.params.y;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachinePostClickEvent(x, y);
  },
  stateMachinePostPointerUpEvent(request) {
    const instanceId = request.params.instanceId;
    const x = request.params.x;
    const y = request.params.y;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachinePostPointerUpEvent(x, y);
  },
  stateMachinePostPointerDownEvent(request) {
    const instanceId = request.params.instanceId;
    const x = request.params.x;
    const y = request.params.y;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachinePostPointerDownEvent(x, y);
  },
  stateMachinePostPointerMoveEvent(request) {
    const instanceId = request.params.instanceId;
    const x = request.params.x;
    const y = request.params.y;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachinePostPointerMoveEvent(x, y);
  },
  stateMachinePostPointerEnterEvent(request) {
    const instanceId = request.params.instanceId;
    const x = request.params.x;
    const y = request.params.y;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachinePostPointerEnterEvent(x, y);
  },
  stateMachinePostPointerExitEvent(request) {
    const instanceId = request.params.instanceId;
    const x = request.params.x;
    const y = request.params.y;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachinePostPointerExitEvent(x, y);
  },
  stateMachineSetNumericInput: (request) => {
    const instanceId = request.params.instanceId;
    const name = request.params.name;
    const value = request.params.value;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineSetNumericInput(name, value);
  },
  stateMachineSetBooleanInput: (request) => {
    const instanceId = request.params.instanceId;
    const name = request.params.name;
    const value = request.params.value;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineSetBooleanInput(name, value);
  },
  stateMachineSetConfig: (request) => {
    const instanceId = request.params.instanceId;
    const config = request.params.config;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.stateMachineSetConfig(config);
  },
  stateMachineSetStringInput: (request) => {
    const instanceId = request.params.instanceId;
    const name = request.params.name;
    const value = request.params.value;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineSetStringInput(name, value);
  },
  stateMachineGetNumericInput: (request) => {
    const instanceId = request.params.instanceId;
    const name = request.params.name;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineGetNumericInput(name);
  },
  stateMachineGetBooleanInput: (request) => {
    const instanceId = request.params.instanceId;
    const name = request.params.name;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineGetBooleanInput(name);
  },
  stateMachineGetStringInput: (request) => {
    const instanceId = request.params.instanceId;
    const name = request.params.name;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineGetStringInput(name);
  },
  stateMachineGetInputs: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineGetInputs();
  },
  stateMachineFireEvent: (request) => {
    const instanceId = request.params.instanceId;
    const name = request.params.name;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineFireEvent(name);
  },
  stateMachineGetStatus: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineGetStatus();
  },
  stateMachineGetCurrentState: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineGetCurrentState();
  },
  stateMachineGetActiveId: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineGetActiveId();
  },
  stateMachineOverrideState: (request) => {
    const instanceId = request.params.instanceId;
    const state = request.params.state;
    const immediate = request.params.immediate;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineOverrideState(state, immediate);
  },
  stateMachineResetInput: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.stateMachineResetInput(request.params.name);
  },
  stateMachineSetSeed: (request) => {
    const instanceId = request.params.instanceId;
    const seed = request.params.seed;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineSetSeed(seed);
  },
  stateMachineGet: (request) => {
    const instanceId = request.params.instanceId;
    const stateMachineId = request.params.stateMachineId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.stateMachineGet(stateMachineId);
  },
  create: (request) => {
    const instanceId = request.params.instanceId;
    const config = request.params.config;
    const width = request.params.width;
    const height = request.params.height;

    if (instancesMap.has(instanceId)) {
      throw new Error(`Instance with id ${instanceId} already exists.`);
    }

    const instance = new DotLottie(config);

    for (const input of request.params.scriptInputs) instance.applyScriptInput(input);

    if (instance.canvas) {
      instance.canvas.height = height;
      instance.canvas.width = width;
    }

    instancesMap.set(instanceId, instance);

    const audio = new ScriptAudioSender((call, transfer) => {
      const response: RpcResponse<'onScriptAudio'> = {
        id: '',
        method: 'onScriptAudio',
        result: { call, instanceId },
      };

      self.postMessage(response, { transfer });
    });

    audioMap.set(instanceId, audio);
    instance.setScriptAudio(audio);

    const events: EventType[] = [
      'complete',
      'frame',
      'load',
      'loadError',
      'renderError',
      'loop',
      'pause',
      'play',
      'stop',
      'destroy',
      'freeze',
      'unfreeze',
      'render',
      'ready',
      'scriptError',
      'scriptInputChange',
      'stateMachineStart',
      'stateMachineStop',
      'stateMachineTransition',
      'stateMachineStateEntered',
      'stateMachineStateExit',
      'stateMachineCustomEvent',
      'stateMachineError',
      'stateMachineBooleanInputValueChange',
      'stateMachineNumericInputValueChange',
      'stateMachineStringInputValueChange',
      'stateMachineInputFired',
      'stateMachineInternalMessage',
    ];

    events.forEach((event) => {
      instance.addEventListener(event, eventHandlerMap[event](instanceId));
    });

    return {
      instanceId,
    };
  },
  destroy: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) return;

    instance.destroy();

    instancesMap.delete(instanceId);
    audioMap.delete(instanceId);
  },
  freeze: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.freeze();
  },
  load: (request) => {
    const instanceId = request.params.instanceId;
    const config = request.params.config;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    if (request.params.scriptInputs?.length) {
      instance.unloadScript();
      for (const input of request.params.scriptInputs) instance.applyScriptInput(input);
    }

    instance.load(config);
  },
  loadAnimation: (request) => {
    const instanceId = request.params.instanceId;
    const animationId = request.params.animationId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.loadAnimation(animationId);
  },
  loadScript: (request) => {
    const instanceId = request.params.instanceId;
    const scriptId = request.params.scriptId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.loadScript(scriptId);
  },
  unloadScript: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.unloadScript();
  },
  scriptInput: (request) => instancesMap.get(request.params.instanceId)?.scriptInput(request.params.id),
  setScriptInput: (request) =>
    instancesMap.get(request.params.instanceId)?.applyScriptInput(request.params.input) ?? false,
  addScriptDeviceEvents: (request) => {
    // What was sent as the instance was destroyed is of no use.
    instancesMap.get(request.params.instanceId)?.addScriptDeviceEvents(request.params.events);
  },
  repeatScriptAudio: (request) => {
    audioMap.get(request.params.instanceId)?.repeat();
  },
  setTheme: (request) => {
    const instanceId = request.params.instanceId;
    const themeId = request.params.themeId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.setTheme(themeId);
  },
  setThemeData: (request) => {
    const instanceId = request.params.instanceId;
    const themeData = request.params.themeData;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.setThemeData(themeData);
  },
  pause: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.pause();
  },
  play: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.play();
  },
  registerFont: async (request) => {
    const { fontName, fontSource } = request.params;

    return DotLottie.registerFont(fontName, fontSource);
  },
  resize: (request) => {
    const instanceId = request.params.instanceId;
    const width = request.params.width;
    const height = request.params.height;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    if (instance.canvas) {
      instance.canvas.height = height;
      instance.canvas.width = width;
    }

    instance.resize();
  },
  setBackgroundColor: (request) => {
    const instanceId = request.params.instanceId;
    const backgroundColor = request.params.backgroundColor;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.setBackgroundColor(backgroundColor);
  },
  setSlots: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.setSlots(request.params.slots);
  },
  getSlotIds: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.getSlotIds();
  },
  getSlotType: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.getSlotType(request.params.slotId);
  },
  getSlot: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.getSlot(request.params.slotId);
  },
  getSlots: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.getSlots();
  },
  setColorSlot: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.setColorSlot(request.params.slotId, request.params.value);
  },
  setScalarSlot: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.setScalarSlot(request.params.slotId, request.params.value);
  },
  setVectorSlot: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.setVectorSlot(request.params.slotId, request.params.value);
  },
  setGradientSlot: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.setGradientSlot(request.params.slotId, request.params.value, request.params.colorStopCount);
  },
  setBezierPathSlot: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.setBezierPathSlot(request.params.slotId, request.params.value);
  },
  setTextSlot: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.setTextSlot(request.params.slotId, request.params.value);
  },
  setImageSlot: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.setImageSlot(request.params.slotId, request.params.src);
  },
  resetSlot: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.resetSlot(request.params.slotId);
  },
  clearSlot: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.clearSlot(request.params.slotId);
  },
  resetSlots: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.resetSlots();
  },
  clearSlots: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.clearSlots();
  },
  setFrame: (request) => {
    const instanceId = request.params.instanceId;
    const frame = request.params.frame;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.setFrame(frame);
  },
  setMode: (request) => {
    const instanceId = request.params.instanceId;
    const mode = request.params.mode;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.setMode(mode);
  },
  setRenderConfig: (request) => {
    const instanceId = request.params.instanceId;
    const renderConfig = request.params.renderConfig;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.setRenderConfig(renderConfig);
  },
  setSegment: (request) => {
    const instanceId = request.params.instanceId;
    const segment = request.params.segment;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.setSegment(segment[0], segment[1]);
  },
  resetSegment: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.resetSegment();
  },
  setSpeed: (request) => {
    const instanceId = request.params.instanceId;
    const speed = request.params.speed;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.setSpeed(speed);
  },
  setVolume: (request) => {
    const instanceId = request.params.instanceId;
    const volume = request.params.volume;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.setVolume(volume);
  },
  setUseFrameInterpolation: (request) => {
    const instanceId = request.params.instanceId;
    const useFrameInterpolation = request.params.useFrameInterpolation;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.setUseFrameInterpolation(useFrameInterpolation);
  },
  setScriptThreads: (request) => {
    if (request.params.count) DotLottie.setScriptThreads(request.params.count);
    if (request.params.url) DotLottie.setScriptThreadsUrl(request.params.url);
  },
  setWasmUrl: (request) => {
    DotLottie.setWasmUrl(request.params.url);
  },
  stop: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.stop();
  },
  unfreeze: (request) => {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.unfreeze();
  },
  setViewport(request) {
    const instanceId = request.params.instanceId;
    const x = request.params.x;
    const y = request.params.y;
    const width = request.params.width;
    const height = request.params.height;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    return instance.setViewport(x, y, width, height);
  },
  animationSize(request: RpcRequest<'animationSize'>) {
    const instanceId = request.params.instanceId;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    const { height, width } = instance.animationSize();

    return {
      height,
      width,
    };
  },
  setMarker(request) {
    const instanceId = request.params.instanceId;
    const marker = request.params.marker;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.setMarker(marker);
  },
  setLoop(request) {
    const instanceId = request.params.instanceId;
    const loop = request.params.loop;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.setLoop(loop);
  },
  setLoopCount(request) {
    const instanceId = request.params.instanceId;
    const loopCount = request.params.loopCount;

    const instance = instancesMap.get(instanceId);

    if (!instance) {
      throw new Error(`Instance with id ${instanceId} does not exist.`);
    }

    instance.setLoopCount(loopCount);
  },
};

function executeCommand<T extends keyof MethodParamsMap>(
  rpcRequest: RpcRequest<T>,
): MethodResultMap[T] | Promise<MethodResultMap[T]> {
  const method = rpcRequest.method;

  if (Object.hasOwn(commands, method) && typeof commands[method] === 'function') {
    return commands[method](rpcRequest as RpcRequest<typeof method>) as
      | MethodResultMap[T]
      | Promise<MethodResultMap[T]>;
  } else {
    throw new Error(`Method ${String(method)} is not implemented in commands.`);
  }
}

self.onmessage = async (event: { data: RpcRequest<keyof MethodParamsMap> }): Promise<void> => {
  try {
    const result = await executeCommand(event.data);

    const response: RpcResponse<keyof MethodResultMap> = {
      id: event.data.id,
      method: event.data.method,
      result,
    };

    self.postMessage(response);
  } catch (error) {
    const errorResponse = {
      id: event.data.id,
      method: event.data.method,
      error: (error as Error).message,
    };

    self.postMessage(errorResponse);
  }
};

const dummy = '';

export default dummy;
