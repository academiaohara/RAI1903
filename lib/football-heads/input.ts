import type { MatchInput, Side } from "./types";

/** Horizontal thumb travel, with a neutral centre and a hard stop at the rim. */
export function joystickAxis(distance: number, diameter: number): number {
  if (diameter <= 0 || Math.abs(distance) <= diameter * 0.09) return 0;
  return Math.max(-1, Math.min(1, distance / (diameter * 0.23)));
}

/** Sources stay separate until the UI publishes a complete input to the engine. */
export class HeldMatchInputs {
  private readonly sources = new Map<string, { side: Side; input: keyof MatchInput }>();

  hold(source: string, side: Side, input: keyof MatchInput): void {
    this.sources.set(source, { side, input });
  }

  release(source: string): void { this.sources.delete(source); }
  clear(): void { this.sources.clear(); }

  snapshot(side: Side): MatchInput {
    const input: MatchInput = { left: false, right: false, jump: false, kick: false, power: false, big: false };
    for (const binding of this.sources.values()) if (binding.side === side) input[binding.input] = true;
    return input;
  }
}
