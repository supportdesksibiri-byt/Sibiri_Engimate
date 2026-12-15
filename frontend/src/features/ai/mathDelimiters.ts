/**
 * Models write formulas as \( ... \) and \[ ... \], but Markdown eats those backslashes.
 * This rewrites them to the $$ form the maths plugin reads. Code is left untouched.
 */
const DISPLAY = /\\\[([\s\S]+?)\\\]/g;
const INLINE = /\\\(([\s\S]+?)\\\)/g;
// Some models use single dollars. It only counts as maths if it holds a \command or a power,
// so prices like $5 stay as text.
const DOLLAR = /(?<![\\$])\$(?!\$)([^$\n]*[\\^][^$\n]*)\$(?!\$)/g;

export const mathDelimiters = (text: string) =>
  text
    .split(/(```[\s\S]*?```|`[^`\n]*`)/)
    .map((part, i) =>
      // odd parts are the code matched by the split
      i % 2
        ? part
        : part
            .replace(DOLLAR, (_, formula: string) => `$$${formula.trim()}$$`)
            .replace(DISPLAY, (_, formula: string) => `\n$$\n${formula.trim()}\n$$\n`)
            .replace(INLINE, (_, formula: string) => `$$${formula.trim()}$$`),
    )
    .join("");
