export type CheckKind = "unit" | "read" | "paid";

export interface GateCtx {
  phase: number;
  log: (msg: string) => void;
}

/**
 * A check belongs to one phase.
 * - unit: runs the listed vitest files (offline).
 * - read: free network reads; always re-run.
 * - paid: costs QOR. run() executes once and its result is saved; afterwards
 *   verify(saved) re-validates it read-only (unless --redo <id>).
 */
export interface Check {
  id: string;
  title: string;
  kind: CheckKind;
  files?: string[];
  run?: (ctx: GateCtx) => Promise<Record<string, unknown> | void>;
  verify?: (ctx: GateCtx, saved: Record<string, unknown>) => Promise<void>;
}
