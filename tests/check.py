#!/usr/bin/env python3
"""Tests for the sorter: a checker that replays the moves, plus error cases.

Usage: tests/check.py [./stack-sort]

- Every move printed must be one of the 11 known moves.
- Replaying the moves on stack a must leave a sorted, and b empty.
- Move counts must stay within the budgets below (the current algorithm's
  worst case, so a regression in move count fails the run).
- Bad input must print exactly "Error" on stderr, nothing on stdout, exit 1.
Run under AddressSanitizer (make test does) to also catch leaks and overflows.
"""
import itertools, random, subprocess, sys

BIN = sys.argv[1] if len(sys.argv) > 1 else "./stack-sort"
OPS = {"sa", "sb", "ss", "pa", "pb", "ra", "rb", "rr", "rra", "rrb", "rrr"}
# size -> max moves allowed. 3: 2 at most, 5: 10 at most (sort_small,
# sort_medium); 100 and 500: radix sort on bits, always 1084 and 6784.
BUDGET = {3: 3, 5: 12, 100: 1100, 500: 7000}
failures = 0
checks = 0


def run(args):
    return subprocess.run([BIN, *args], capture_output=True, text=True, timeout=30)


def fail(msg):
    global failures
    failures += 1
    print("FAIL", msg)


def apply(a, ops):
    a, b = list(a), []
    for op in ops:
        if op not in OPS:
            return None, None, op
        for s, name in ((a, "a"), (b, "b")):
            if op in ("s" + name, "ss") and len(s) > 1:
                s[0], s[1] = s[1], s[0]
            if op in ("r" + name, "rr") and s:
                s.append(s.pop(0))
            if op in ("rr" + name, "rrr") and s:
                s.insert(0, s.pop())
        if op == "pa" and b:
            a.insert(0, b.pop(0))
        if op == "pb" and a:
            b.insert(0, a.pop(0))
    return a, b, None


def sorts(nums, budget=None):
    global checks
    checks += 1
    r = run([str(n) for n in nums])
    label = " ".join(map(str, nums)) if len(nums) <= 10 else f"{len(nums)} numbers"
    if r.returncode != 0 or r.stderr:
        return fail(f"[{label}] exit {r.returncode}, stderr {r.stderr!r}")
    ops = r.stdout.split()
    a, b, bad = apply(nums, ops)
    if bad:
        return fail(f"[{label}] unknown move {bad!r}")
    if b or a != sorted(nums):
        return fail(f"[{label}] not sorted after {len(ops)} moves (KO)")
    if budget is not None and len(ops) > budget:
        return fail(f"[{label}] {len(ops)} moves, budget {budget}")
    return len(ops)


def errors(args, why):
    global checks
    checks += 1
    r = run(args)
    if (r.stdout, r.stderr, r.returncode) != ("", "Error\n", 1):
        fail(f"{why} {args!r}: stdout {r.stdout!r} stderr {r.stderr!r} exit {r.returncode}")


# Bad input.
errors(["1", "2", "3", "hh"], "not a number")
errors(["1", "2", "3", "2147483648"], "above INT_MAX")
errors(["1", "2", "3", "-2147483649"], "below INT_MIN")
errors(["1", "2", "3", "3"], "duplicate")
errors(["0", "-0"], "duplicate as -0")
errors(["1", "--1"], "two signs")
errors(["1", "-"], "sign alone")
errors(["1", ""], "empty argument")
errors(["1 3 2"], "spaces in one argument")
errors(["99999999999999999999"], "overflows long")
errors(["5", "18446744073709551617"], "wraps to 1 in a long")

# No arguments: print nothing and exit 0.
checks += 1
r = run([])
if (r.stdout, r.stderr, r.returncode) != ("", "", 0):
    fail(f"no arguments: stdout {r.stdout!r} stderr {r.stderr!r} exit {r.returncode}")

# Already sorted: no moves at all.
for nums in ([1], [1, 2], [1, 2, 3], [-5, 0, 7, 2147483647], list(range(100))):
    n = sorts(nums)
    if n:
        fail(f"sorted input of {len(nums)} printed {n} moves")

# Every order of 2, 3, 4 and 5 numbers.
worst = {}
for size in (2, 3, 4, 5):
    for perm in itertools.permutations(range(1, size + 1)):
        n = sorts(list(perm), BUDGET.get(size, 12))
        if n is not None:
            worst[size] = max(worst.get(size, 0), n)

# Extremes and negatives.
sorts([2147483647, -2147483648, 0], 3)
sorts([87, -487, 781, -100, 101, 0, 1])

# Random inputs: 100 and 500 numbers, fixed seeds so failures reproduce.
for size, runs in ((100, 20), (500, 5)):
    for seed in range(runs):
        rng = random.Random(seed)
        n = sorts(rng.sample(range(-100000, 100000), size), BUDGET[size])
        if n is not None:
            worst[size] = max(worst.get(size, 0), n)

print("worst case moves:", ", ".join(f"{k} numbers {v}" for k, v in sorted(worst.items())))
print(f"{checks - failures}/{checks} checks passed")
sys.exit(1 if failures else 0)
