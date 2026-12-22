/*
 * Keeps the hand-written reference in step with the library. Fails when:
 *
 * - a function, component, or constant the library exports has no heading or
 *   table row in `api/`;
 * - a table marked `<!-- fields: Name -->` lists other fields than `Name` has;
 * - an export has no comment, which editors show while typing.
 *
 * Whatever is tagged `@internal` in the library is left out.
 */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const entry = path("../packages/core/dist/index.d.ts");
const program = ts.createProgram([entry], {
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  skipLibCheck: true,
  strict: true,
});
const checker = program.getTypeChecker();
const file = program.getSourceFile(entry);
if (!file) throw new Error("Build the library first: npm run build");

const problems = [];
const isInternal = (symbol) =>
  symbol.getJsDocTags().some((tag) => tag.name === "internal");
const isDocumented = (symbol) =>
  symbol.getDocumentationComment(checker).length > 0 ||
  // `export { default as Name }` carries its comment on the whole statement.
  symbol.declarations?.some(
    (node) =>
      ts.isExportSpecifier(node) &&
      ts.getJSDocCommentsAndTags(node.parent.parent).length > 0,
  );

const exports = new Map();
for (const symbol of checker.getExportsOfModule(
  checker.getSymbolAtLocation(file),
)) {
  const target =
    symbol.flags & ts.SymbolFlags.Alias
      ? checker.getAliasedSymbol(symbol)
      : symbol;
  if (isInternal(symbol) || isInternal(target)) continue;
  if (!isDocumented(symbol) && !isDocumented(target))
    problems.push(`${symbol.name} has no comment in the library.`);
  if (target.flags & ts.SymbolFlags.Interface)
    for (const member of target.members.values())
      if (
        !(member.flags & ts.SymbolFlags.TypeParameter) &&
        !isInternal(member) &&
        !isDocumented(member)
      )
        problems.push(`${symbol.name}.${member.name} has no comment.`);
  exports.set(symbol.name, target);
}

const pages = readdirSync(path("api")).map((name) => ({
  name,
  text: readFileSync(path(`api/${name}`), "utf8"),
}));
const overview = pages.find(({ name }) => name === "index.md").text;

for (const [name, symbol] of exports)
  if (symbol.flags & ts.SymbolFlags.Value && name !== "OriginSceneError")
    if (!new RegExp(`\`<?${name}(\\(\\)|>)?\``).test(overview))
      problems.push(`${name} is missing from api/index.md.`);

for (const { name: page, text } of pages)
  for (const [, name, table] of text.matchAll(
    /<!-- fields: (\w+) -->\n\n((?:\|.*\n)+)/g,
  )) {
    const symbol = exports.get(name);
    if (!symbol) {
      problems.push(`${page}: the library does not export ${name}.`);
      continue;
    }
    const type =
      symbol.flags & ts.SymbolFlags.Type
        ? checker.getDeclaredTypeOfSymbol(symbol)
        : checker.getTypeOfSymbol(symbol);
    const actual = checker
      .getPropertiesOfType(type)
      .filter((property) => !isInternal(property))
      .map((property) => property.name);
    // The first column, without the header and the line under it.
    const listed = table
      .trim()
      .split("\n")
      .slice(2)
      .flatMap((row) => [...row.split("|")[1].matchAll(/`(\w+)/g)])
      .map(([, field]) => field);
    for (const field of actual)
      if (!listed.includes(field))
        problems.push(`${page}: ${name} is missing \`${field}\`.`);
    for (const field of listed)
      if (!actual.includes(field))
        problems.push(`${page}: ${name} has no \`${field}\`.`);
  }

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`The reference matches the library's ${exports.size} exports.`);
