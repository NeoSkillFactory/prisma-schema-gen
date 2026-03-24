/**
 * Test runner for prisma-schema-gen skill.
 * Tests: analyze_models.sh, interface parser, typeorm parser, sequelize parser,
 *        model processor, schema generator, diff mode, and DTO filtering.
 */
const { runAnalyzeTests } = require("./test_analyze");
const { runParserTests } = require("./test_parsers");
const { runGeneratorTests } = require("./test_generator");
const { runIntegrationTests } = require("./test_integration");

let passed = 0;
let failed = 0;

function report(name, ok, detail) {
  if (ok) {
    passed++;
    console.log(`  PASS: ${name}`);
  } else {
    failed++;
    console.log(`  FAIL: ${name}`);
    if (detail) console.log(`        ${detail}`);
  }
}

async function main() {
  console.log("=== prisma-schema-gen tests ===\n");

  console.log("[analyze_models.sh]");
  await runAnalyzeTests(report);

  console.log("\n[parsers]");
  runParserTests(report);

  console.log("\n[generator]");
  runGeneratorTests(report);

  console.log("\n[integration]");
  runIntegrationTests(report);

  console.log(`\n=== Results: ${passed} passed, ${failed} failed ===`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("Test runner error:", err);
  process.exit(1);
});
