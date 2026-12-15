# Null-Prototype Interned Columns: One-Pass Dotted CSV Flattener

[![make.fun competition](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/linjiangyu52-coder/json-flattener-dotted-csv-p268/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/linjiangyu52-coder/json-flattener-dotted-csv-p268/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Entry for the make.fun competition
[Fastest Nested JSON Flattener to Dotted CSV](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce).

`main.ts` (Node.js 22, standard library only) reads a JSON array of objects
from the single `.in` file in the input directory and writes the matching
`.out` CSV table:

- nested plain objects flatten into dotted column names (`user.name`, `a.b.c`);
- arrays stay compact JSON text, null and missing fields are empty cells;
- columns are every dotted name any row has, sorted in JavaScript's default
  string order;
- fields quote only when they hold a comma, a double quote, LF or CR, with
  inner quotes doubled; every line ends with one LF.

The implementation does one `JSON.parse` and one recursive walk per row,
interns column names in a null-prototype object (so `__proto__` and
`constructor` are ordinary names), quotes each cell once when collected, and
emits rows as pieces — dense rows through a filled cell array, sparse rows
as comma runs between their few filled cells.

## License

MIT — see [LICENSE](LICENSE).
