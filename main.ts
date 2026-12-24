// Longest palindromic substring length, one answer per input line.
//
// Grader contract: the only file in /input is <id>.in; answers go to
// /output/<id>.out. For local testing, explicit paths may be passed as
// `node main.ts <input> <output>` instead.
//
// Input is printable ASCII with LF line endings, every line (including
// the last) terminated by LF. An empty line is a line (answer 0); the
// empty piece after the final LF is not a line. Characters are compared
// exactly: case, spaces and punctuation all count as written.
//
// Algorithm: Manacher's algorithm, O(n) per line, computed directly on
// the file's bytes. Odd and even radii (d1/d2) are kept separate, so no
// sentinel/marker characters are inserted -- markers such as ^, # or $
// can occur in the input itself and would corrupt a transformed string.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

// Reused radius buffers; lines are at most 5,000 bytes, but grow if a
// longer line ever shows up so correctness never depends on the bound.
let d1 = new Int32Array(8192);
let d2 = new Int32Array(8192);

function ensureCapacity(n: number): void {
  if (n <= d1.length) return;
  let size = d1.length;
  while (size < n) size *= 2;
  d1 = new Int32Array(size);
  d2 = new Int32Array(size);
}

// Length of the longest palindromic substring of buf[start..end).
function longestPalindrome(buf: Buffer, start: number, end: number): number {
  const n = end - start;
  if (n === 0) return 0;
  if (n === 1) return 1;
  ensureCapacity(n);

  let best = 1;

  // Odd lengths: d1[i] = number of palindromes centred at i, i.e. the
  // largest k with buf[start+i-k+1 .. start+i+k-1] a palindrome.
  let l = 0;
  let r = -1;
  for (let i = 0; i < n; i++) {
    let k = i > r ? 1 : Math.min(d1[l + r - i], r - i + 1);
    while (
      i - k >= 0 &&
      i + k < n &&
      buf[start + i - k] === buf[start + i + k]
    ) {
      k++;
    }
    d1[i] = k;
    if (2 * k - 1 > best) best = 2 * k - 1;
    if (i + k - 1 > r) {
      l = i - k + 1;
      r = i + k - 1;
    }
  }
  if (best === n) return best;

  // Even lengths: d2[i] = largest k with buf[start+i-k .. start+i+k-1]
  // a palindrome (centre between i-1 and i).
  l = 0;
  r = -1;
  for (let i = 0; i < n; i++) {
    let k = i > r ? 0 : Math.min(d2[l + r - i + 1], r - i + 1);
    while (
      i - k - 1 >= 0 &&
      i + k < n &&
      buf[start + i - k - 1] === buf[start + i + k]
    ) {
      k++;
    }
    d2[i] = k;
    if (2 * k > best) {
      best = 2 * k;
      if (best === n) return best; // whole line is a palindrome
    }
    if (i + k - 1 > r) {
      l = i - k;
      r = i + k - 1;
    }
  }
  return best;
}

function solve(inputPath: string, outputPath: string): void {
  const buf = readFileSync(inputPath);
  const answers: string[] = [];

  // Walk LF bytes directly: each LF ends a line (possibly empty), and
  // nothing after the final LF is a line. A trailing piece without LF
  // (outside the spec) is still treated as one last line.
  let lineStart = 0;
  for (let i = 0; i < buf.length; i++) {
    if (buf[i] === 10) {
      answers.push(String(longestPalindrome(buf, lineStart, i)));
      lineStart = i + 1;
    }
  }
  if (lineStart < buf.length) {
    answers.push(String(longestPalindrome(buf, lineStart, buf.length)));
  }

  writeFileSync(outputPath, answers.length ? answers.join("\n") + "\n" : "");
}

function main(): void {
  const [, , argIn, argOut] = process.argv;
  if (argIn && argOut) {
    solve(argIn, argOut);
    return;
  }
  const inputName = readdirSync("/input").find((name) => name.endsWith(".in"));
  if (!inputName) throw new Error("no .in file in /input");
  mkdirSync("/output", { recursive: true });
  solve(join("/input", inputName), join("/output", inputName.slice(0, -3) + ".out"));
}

main();
