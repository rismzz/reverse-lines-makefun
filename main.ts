import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { join } from "node:path";

// Reverse the lines of a file, byte for byte.
// Only LF (0x0A) ends a line. CR, VT, FF, U+0085, U+2028, U+2029 and
// U+FEFF are ordinary content and stay inside their line. Working on
// raw bytes (never decoding to text) keeps every byte exactly as it
// was: BOMs, NULs, control characters and multi-byte characters all
// pass through untouched.
function reverseLines(data) {
  if (data.length === 0) return data; // empty input -> empty output

  // Record each line as a [start, end) byte range, end excluding the
  // LF that terminates it. A newline at the very end ends the last
  // line; it does not start a further empty one, so the piece after
  // a final LF is not a line. A last line with no LF is a line all
  // the same, running to the end of the file.
  const starts = [];
  const ends = [];
  let lineStart = 0;
  let at = data.indexOf(0x0a);
  while (at !== -1) {
    starts.push(lineStart);
    ends.push(at);
    lineStart = at + 1;
    at = data.indexOf(0x0a, lineStart);
  }
  if (lineStart < data.length) {
    starts.push(lineStart);
    ends.push(data.length);
  }

  // The answer is as long as the input, plus one byte when the input
  // has no final newline (the last line gains one in the answer).
  // One pre-sized buffer and one pass back-to-front: no per-line
  // allocation, no quadratic front-insertion, so 1,000,000 lines and
  // 10,000,000 bytes stay well inside the time limit.
  const endsWithNewline = data[data.length - 1] === 0x0a;
  const out = Buffer.alloc(data.length + (endsWithNewline ? 0 : 1));
  let pos = 0;
  for (let i = starts.length - 1; i >= 0; i--) {
    data.copy(out, pos, starts[i], ends[i]);
    pos += ends[i] - starts[i];
    out[pos++] = 0x0a;
  }
  return out;
}

const arg = process.argv[2];
if (arg) {
  // Brief form: path as first argument, result to standard output.
  process.stdout.write(reverseLines(readFileSync(arg)));
} else {
  // Grader form: the only file in /input is <id>.in; the answer goes
  // to /output/<id>.out. Write synchronously so the answer is fully
  // on disk before the program ends.
  const name = readdirSync("/input")[0];
  const answer = reverseLines(readFileSync(join("/input", name)));
  mkdirSync("/output", { recursive: true });
  writeFileSync(join("/output", name.replace(/\.in$/, ".out")), answer);
}
