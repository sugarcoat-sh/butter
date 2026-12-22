/*
 * A deliberately tiny TypeScript/Vue highlighter for the site's own snippets.
 * It is not a general parser: it only has to colour code we wrote.
 */

export type TokenKind =
  | "keyword"
  | "string"
  | "number"
  | "comment"
  | "function"
  | "property"
  | "type"
  | "punct"
  | "tag"
  | "plain";

export interface Token {
  kind: TokenKind;
  text: string;
}

const KEYWORDS = new Set([
  "import",
  "from",
  "export",
  "const",
  "let",
  "return",
  "await",
  "async",
  "function",
  "new",
  "if",
  "else",
  "null",
  "true",
  "false",
  "type",
  "interface",
  "of",
  "in",
  "as",
]);

const RULES: [TokenKind | "word", RegExp][] = [
  ["comment", /^(\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)/],
  [
    "string",
    /^(`(?:\\.|\$\{[^}]*\}|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/,
  ],
  ["tag", /^(<\/?[A-Za-z][\w-]*|\/?>)/],
  ["number", /^\d[\d_.]*(?:e-?\d+)?/],
  ["word", /^[A-Za-z_$][\w$]*/],
  ["punct", /^(=>|[{}()[\];,.:?=<>+\-*/!&|%])/],
  ["plain", /^\s+/],
];

export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let rest = source;
  let previous: Token | undefined;
  while (rest.length) {
    let matched = false;
    for (const [kind, pattern] of RULES) {
      const match = pattern.exec(rest);
      if (!match) continue;
      const text = match[0];
      let resolved: TokenKind;
      if (kind === "word") {
        const next = rest.slice(text.length).trimStart();
        if (KEYWORDS.has(text)) resolved = "keyword";
        else if (previous?.text === ".")
          resolved = next.startsWith("(") ? "function" : "property";
        else if (next.startsWith("(")) resolved = "function";
        else if (/^[A-Z]/.test(text)) resolved = "type";
        else if (next.startsWith(":") && !next.startsWith("::"))
          resolved = "property";
        else resolved = "plain";
      } else {
        resolved = kind;
      }
      const token = { kind: resolved, text };
      tokens.push(token);
      if (resolved !== "plain" || text.trim()) previous = token;
      rest = rest.slice(text.length);
      matched = true;
      break;
    }
    if (!matched) {
      tokens.push({ kind: "plain", text: rest[0]! });
      rest = rest.slice(1);
    }
  }
  return tokens;
}

/** Tokens grouped by source line, for line-addressable rendering. */
export function tokenizeLines(source: string): Token[][] {
  const lines: Token[][] = [[]];
  for (const token of tokenize(source)) {
    const parts = token.text.split("\n");
    parts.forEach((part, index) => {
      if (index > 0) lines.push([]);
      if (part) lines.at(-1)!.push({ kind: token.kind, text: part });
    });
  }
  return lines;
}
