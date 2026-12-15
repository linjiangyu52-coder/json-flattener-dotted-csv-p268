// Fastest Nested JSON Flattener to Dotted CSV
// Reads one JSON array of objects from the input directory and writes a
// deterministic CSV table: nested plain objects flatten into dotted column
// names, arrays stay compact JSON text, null/missing become empty cells,
// columns sort in JavaScript's default string order, fields quote only when
// they hold a comma, a double quote, LF or CR (RFC 4180 style, LF endings).
//
// Speed notes: one JSON.parse, one recursive walk per row into parallel
// index/value arrays, column names interned in a null-prototype object so
// keys like __proto__ and constructor are ordinary names, cells quoted once
// when collected, and rows emitted as pieces — dense rows through a filled
// cell array, sparse rows as comma runs between their few filled cells.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

let inName = '';
for (const name of readdirSync(inDir)) {
  if (name.endsWith('.in')) { inName = name; break; }
}
const rows = JSON.parse(readFileSync(join(inDir, inName), 'utf8'));
const nrows = rows.length;

// Provisional column index per dotted name, in first-seen order.
const colIndex = Object.create(null);
const colNames = [];
// Per row: parallel arrays of provisional column indices and finished
// (already CSV-quoted where needed) cell text.
const rowCols = new Array(nrows);
const rowVals = new Array(nrows);

const NEEDS_QUOTE = /[",\n\r]/;

function quoteField(s) {
  if (!NEEDS_QUOTE.test(s)) return s;
  return '"' + s.replaceAll('"', '""') + '"';
}

function walk(obj, prefix, cols, vals) {
  const keys = Object.keys(obj);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const value = obj[key];
    const name = prefix === '' ? key : prefix + '.' + key;
    if (value !== null && typeof value === 'object') {
      if (Array.isArray(value)) {
        let idx = colIndex[name];
        if (idx === undefined) {
          idx = colNames.length;
          colIndex[name] = idx;
          colNames.push(name);
        }
        cols.push(idx);
        vals.push(quoteField(JSON.stringify(value)));
      } else {
        walk(value, name, cols, vals);
      }
    } else {
      let idx = colIndex[name];
      if (idx === undefined) {
        idx = colNames.length;
        colIndex[name] = idx;
        colNames.push(name);
      }
      cols.push(idx);
      if (typeof value === 'string') vals.push(quoteField(value));
      else if (value === null) vals.push('');
      else vals.push(String(value)); // number or boolean, never quoted
    }
  }
}

for (let r = 0; r < nrows; r++) {
  const cols = [];
  const vals = [];
  walk(rows[r], '', cols, vals);
  rowCols[r] = cols;
  rowVals[r] = vals;
}

// Final column order is the default string sort; remap provisional indices.
const sorted = colNames.slice().sort();
const ncols = sorted.length;
const remap = new Int32Array(ncols);
for (let i = 0; i < ncols; i++) remap[colIndex[sorted[i]]] = i;

// Comma runs for sparse rows, built once up to the widest gap possible.
const commaRuns = [''];
for (let i = 1; i <= ncols; i++) commaRuns.push(commaRuns[i - 1] + ',');

const pieces = [];
for (let i = 0; i < ncols; i++) {
  if (i > 0) pieces.push(',');
  pieces.push(quoteField(sorted[i]));
}
pieces.push('\n');

for (let r = 0; r < nrows; r++) {
  const cols = rowCols[r];
  const vals = rowVals[r];
  const n = cols.length;
  if (n * 4 < ncols) {
    // Sparse row: order its cells by final position, then emit the empty
    // stretches as single comma runs instead of joining a wide array.
    const order = new Array(n);
    for (let i = 0; i < n; i++) order[i] = i;
    order.sort((a, b) => remap[cols[a]] - remap[cols[b]]);
    let prev = 0; // final position of the previous filled cell
    for (let k = 0; k < n; k++) {
      const i = order[k];
      const p = remap[cols[i]];
      // Leading commas stand for the empty fields before this cell;
      // between cells, one comma per step from the previous cell.
      pieces.push(k === 0 ? commaRuns[p] : commaRuns[p - prev]);
      pieces.push(vals[i]);
      prev = p;
    }
    pieces.push(n === 0 ? commaRuns[ncols - 1] : commaRuns[ncols - 1 - prev]);
    pieces.push('\n');
  } else {
    const cells = new Array(ncols).fill('');
    for (let i = 0; i < n; i++) cells[remap[cols[i]]] = vals[i];
    pieces.push(cells.join(','), '\n');
  }
}

const outName = inName.slice(0, -3) + '.out';
writeFileSync(join(outDir, outName), pieces.join(''));
