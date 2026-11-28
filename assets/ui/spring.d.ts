export declare const reducedMotion: () => boolean;

export declare class Spring {
  constructor(x?: number, opts?: { stiffness?: number; damping?: number; precision?: number });
  x: number;
  to: number;
  v: number;
  step(dt: number): void;
  readonly settled: boolean;
  snap(x?: number): void;
}

export declare function drive(spring: Spring, frame: (s: Spring) => void): () => void;

export interface SquashOptions {
  low?: number;
  wide?: number;
  kick?: number;
  trigger?: HTMLElement;
  stiffness?: number;
  damping?: number;
}
export declare function squash(el: HTMLElement | null, opts?: SquashOptions): () => void;
export declare function pop(el: HTMLElement | null, opts?: { amount?: number; wide?: number }): void;

export interface SpringVarOptions {
  initial?: number;
  unit?: "" | "px";
  stiffness?: number;
  damping?: number;
  stretchVar?: string | null;
  stretchK?: number;
}
export interface SpringVar {
  readonly spring: Spring;
  readonly value: number;
  set(target: number, opts?: { instant?: boolean; kick?: number }): void;
  destroy(): void;
}
export declare function springVar(el: HTMLElement, name: string, opts?: SpringVarOptions): SpringVar;

export declare function bindSwitch(label: HTMLElement): () => void;
export declare function bindCheck(label: HTMLElement): () => void;
export declare function bindRadio(input: HTMLInputElement): () => void;
export declare function bindTabs(list: HTMLElement, opts?: { onChange?: (index: number, tab: HTMLElement) => void }): () => void;
export declare function setProgress(el: HTMLElement, value: number): void;
export declare function bindSlider(input: HTMLInputElement): () => void;

export declare function showPop(pop: HTMLElement, anchor: HTMLElement): void;
export declare function hidePop(pop: HTMLElement): void;
export declare function bindSelect(select: HTMLSelectElement): () => void;
export declare function bindMenu(wrap: HTMLElement): () => void;
export declare function bindSearch(wrap: HTMLElement): () => void;
export declare function shrinkAway(el: HTMLElement | null): void;

export declare function bindDisclosure(details: HTMLDetailsElement): () => void;
export declare function setStep(list: HTMLElement, index: number): void;
export declare function bindNumber(wrap: HTMLElement): () => void;
export declare function bindTagInput(wrap: HTMLElement): () => void;
export declare function bindDrop(label: HTMLElement): () => void;
export declare function bindCommand(dialog: HTMLDialogElement): () => void;
export declare function bindCopy(button: HTMLElement): () => void;

export type ToastTone = "info" | "ok" | "bad" | "warn";
export declare function toast(message: string, opts?: { tone?: ToastTone; timeout?: number }): () => void;

export declare function bind(root?: ParentNode): () => void;
