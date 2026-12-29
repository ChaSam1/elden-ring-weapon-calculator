const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require(process.env.ERR_TYPESCRIPT_PATH ||
  require.resolve("typescript", { paths: [path.resolve(__dirname, "..")] }));
const file = path.resolve(__dirname, "../src/app/tutorials/tutorialContent.ts");
const compiled = ts.transpileModule(fs.readFileSync(file, "utf8"), {
  fileName: file,
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  reportDiagnostics: true,
});
assert.equal(
  compiled.diagnostics.filter((d) => d.category === ts.DiagnosticCategory.Error).length,
  0,
);
const moduleUnderTest = { exports: {} };
new Function("module", "exports", compiled.outputText)(moduleUnderTest, moduleUnderTest.exports);
const { simpleSteps, advancedTopics, searchTutorialTopics } = moduleUnderTest.exports;
assert.equal(simpleSteps.length, 6);
assert.equal(advancedTopics.length, 18);
for (const group of [simpleSteps, advancedTopics]) {
  assert.equal(new Set(group.map((s) => s.id)).size, group.length);
  for (const section of group) {
    assert(section.title && section.intro && section.details.length >= 3);
    assert.equal(new Set(section.details.map((d) => d.label)).size, section.details.length);
  }
}
assert.deepEqual(searchTutorialTopics("  "), advancedTopics);
for (const [query, id] of [
  ["NUMERIC scaling", "ar"],
  ["Grafted Runes", "investment"],
  ["Rune Level budgeting", "level"],
  ["minimum locks", "optimizer"],
  ["compare starting classes", "classes"],
  ["CSV export", "compare"],
  ["virtual rows", "performance"],
  ["practical cap", "caps"],
  ["equal priority", "joint"],
  ["guard negation", "properties"],
  ["multi-weapon builds", "multi-weapon"],
]) {
  assert(
    searchTutorialTopics(query).some((t) => t.id === id),
    query,
  );
}
assert.equal(searchTutorialTopics("not-a-real-tutorial-topic").length, 0);
console.log(
  "PASS: six simple tutorial steps, eighteen advanced topics, unique identifiers, required feature coverage, case-insensitive multiword search and empty results.",
);
