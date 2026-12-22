# Stack Sort

Sort a list of integers using only two stacks and eleven moves, in as few moves as possible. The program reads the numbers and prints the moves: hand-tuned sorts for up to 5 numbers, and a radix sort on bits for the rest. It sorts 100 numbers in 1,084 moves and 500 in 6,784, every time.

> Personal learning project: algorithms under tight constraints, in C.

**[Watch it sort in the browser](https://mlrcbsousa.github.io/stack-sort/demo/)** (the real C, compiled to WebAssembly) · **[Documentation](https://mlrcbsousa.github.io/stack-sort/)**

[![Tests](https://github.com/mlrcbsousa/stack-sort/actions/workflows/test.yml/badge.svg)](https://github.com/mlrcbsousa/stack-sort/actions/workflows/test.yml)
[![Docs](https://github.com/mlrcbsousa/stack-sort/actions/workflows/pages.yml/badge.svg)](https://github.com/mlrcbsousa/stack-sort/actions/workflows/pages.yml)

![The visualiser sorting 100 numbers on stacks a and b](docs/assets/visualiser.png)

## Quick start

```bash
make                      # builds ./stack-sort
./stack-sort 3 -1 42 7     # prints the moves, one per line
make test                 # replays every move and checks the result, under sanitizers
make help                 # all targets
```

```text
$ ./stack-sort 2 1 3
sa
$ ./stack-sort 1 2 2
Error
```

## The moves

| Move | Effect |
|------|--------|
| `sa` `sb` `ss` | swap the top two of a, b, or both |
| `pa` `pb` | push the top of b onto a, or of a onto b |
| `ra` `rb` `rr` | rotate up: top goes to the bottom |
| `rra` `rrb` `rrr` | rotate down: bottom comes to the top |

Bad input (not an integer, outside the `int` range, or a duplicate) prints `Error` on stderr and exits with 1.

## How it sorts

- **3 numbers**: at most 2 moves, picked from the positions of the smallest and largest.
- **4 and 5**: push the half below the median to b, sort the rest, push back. At most 10 moves.
- **More**: replace each number by its rank, then for each bit push the 0s to b and keep the 1s, and bring b back. A stable split per bit, 7 passes for 100 numbers, 9 for 500.

More in the [algorithm page](https://mlrcbsousa.github.io/stack-sort/algorithm/).

## Tests

`make test` builds with AddressSanitizer and UBSan and runs `tests/check.py`, a checker that replays every move: all orders of 2 to 5 numbers, 25 random inputs of 100 and 500 numbers with move budgets, sorted input, and bad input. `tests/args.sh` checks argument edge cases. CI runs both, plus Playwright tests on the docs and the visualiser.

## AI usage

An AI assistant helped with the docs, the tests, the browser visualiser and the explanations in this repo.
