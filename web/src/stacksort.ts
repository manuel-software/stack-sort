// Runs the program's own C code (compiled to WebAssembly by build.mjs) and
// applies its moves to two stacks, the way a checker does.

export type Op = "sa" | "sb" | "ss" | "pa" | "pb" | "ra" | "rb" | "rr" | "rra" | "rrb" | "rrr";
export const OPS: Op[] = ["sa", "sb", "ss", "pa", "pb", "ra", "rb", "rr", "rra", "rrb", "rrr"];

export interface Run { ops: string[]; error: string; code: number; }

export function runC(mod: WebAssembly.Module, args: string[]): Run {
  let out = "", err = "", code = 0;
  class Exit extends Error {}
  // A fresh instance per run: the program calls exit() on errors and keeps globals.
  const inst: WebAssembly.Instance = new WebAssembly.Instance(mod, {
    env: {
      js_write(fd: number, p: number, n: number) {
        const s = new TextDecoder().decode(new Uint8Array((inst.exports.memory as WebAssembly.Memory).buffer, p, n));
        if (fd === 2) err += s; else out += s;
        return n;
      },
      js_exit(c: number) { code = c; throw new Exit(); },
    },
  });
  const e = inst.exports as unknown as { memory: WebAssembly.Memory; malloc(n: number): number; run(argc: number, argv: number): number };
  const all = ["stack-sort", ...args];
  const argv = e.malloc(4 * (all.length + 1));
  all.forEach((a, i) => {
    const b = new TextEncoder().encode(a + "\0");
    const p = e.malloc(b.length);
    new Uint8Array(e.memory.buffer).set(b, p);
    new Uint32Array(e.memory.buffer, argv, all.length + 1)[i] = p;
  });
  try { code = e.run(all.length, argv); } catch (x) { if (!(x instanceof Exit)) throw x; }
  return { ops: out.split("\n").filter(Boolean), error: err.trim(), code };
}

/** Two stacks; index 0 is the top. apply() returns false for an unknown move. */
export class Stacks {
  a: number[]; b: number[] = [];
  constructor(values: number[]) { this.a = [...values]; }
  apply(op: string): boolean {
    const { a, b } = this;
    const swap = (s: number[]) => { if (s.length > 1) [s[0], s[1]] = [s[1], s[0]]; };
    const rot = (s: number[]) => { if (s.length > 1) s.push(s.shift()!); };
    const rrot = (s: number[]) => { if (s.length > 1) s.unshift(s.pop()!); };
    switch (op) {
      case "sa": swap(a); break; case "sb": swap(b); break; case "ss": swap(a); swap(b); break;
      case "pa": if (b.length) a.unshift(b.shift()!); break;
      case "pb": if (a.length) b.unshift(a.shift()!); break;
      case "ra": rot(a); break; case "rb": rot(b); break; case "rr": rot(a); rot(b); break;
      case "rra": rrot(a); break; case "rrb": rrot(b); break; case "rrr": rrot(a); rrot(b); break;
      default: return false;
    }
    return true;
  }
  sorted(): boolean { return !this.b.length && this.a.every((v, i) => !i || this.a[i - 1] < v); }
}

/** Deterministic shuffle so a share link reproduces the same input. */
export function shuffled(n: number, seed: number): number[] {
  let s = seed >>> 0 || 1;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const v = Array.from({ length: n }, (_, i) => i + 1);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; }
  return v;
}
