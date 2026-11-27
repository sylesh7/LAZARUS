export interface GateArgs {
  upTo: number;
  unitOnly: boolean;
  redo: Set<string>;
}

export function parseGateArgs(argv: string[]): GateArgs {
  const pos = argv.filter((a) => !a.startsWith("--"));
  const n = Number(pos[0]);
  if (!Number.isInteger(n) || n < 0 || n > 34) throw new Error("usage: pnpm gate <phase 0..34> [--unit-only] [--redo <checkId>]");
  const redo = new Set<string>();
  argv.forEach((a, i) => {
    if (a === "--redo" && argv[i + 1]) redo.add(argv[i + 1]);
  });
  return { upTo: n, unitOnly: argv.includes("--unit-only"), redo };
}
