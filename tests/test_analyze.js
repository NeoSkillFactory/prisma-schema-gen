/**
 * Tests for analyze_models.sh script.
 */
const { execSync } = require("child_process");
const path = require("path");
const fs = require("fs");
const os = require("os");

const SCRIPT = path.join(__dirname, "..", "scripts", "analyze_models.sh");
const FIXTURES = path.join(__dirname, "fixtures");

async function runAnalyzeTests(report) {
  // Test 1: Finds TS interfaces
  try {
    const output = execSync(`bash "${SCRIPT}" "${FIXTURES}/ts-interfaces"`, {
      encoding: "utf-8",
    }).trim();
    const files = output.split("\n").filter(Boolean);
    const hasUser = files.some((f) => f.includes("user.ts"));
    const hasPost = files.some((f) => f.includes("post.ts"));
    const hasComment = files.some((f) => f.includes("comment.ts"));
    report("finds TS interface files", hasUser && hasPost && hasComment,
      `Found: ${files.length} files`);
  } catch (e) {
    report("finds TS interface files", false, e.message);
  }

  // Test 2: Finds TypeORM entities
  try {
    const output = execSync(`bash "${SCRIPT}" "${FIXTURES}/typeorm-entities"`, {
      encoding: "utf-8",
    }).trim();
    const files = output.split("\n").filter(Boolean);
    const hasUser = files.some((f) => f.includes("User.ts"));
    const hasOrder = files.some((f) => f.includes("Order.ts"));
    report("finds TypeORM entity files", hasUser && hasOrder,
      `Found: ${files.length} files`);
  } catch (e) {
    report("finds TypeORM entity files", false, e.message);
  }

  // Test 3: Finds Sequelize models
  try {
    const output = execSync(`bash "${SCRIPT}" "${FIXTURES}/sequelize-models"`, {
      encoding: "utf-8",
    }).trim();
    const files = output.split("\n").filter(Boolean);
    report("finds Sequelize model files", files.length >= 3,
      `Found: ${files.length} files`);
  } catch (e) {
    report("finds Sequelize model files", false, e.message);
  }

  // Test 4: No candidates in empty dir
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "psg-test-"));
  try {
    execSync(`bash "${SCRIPT}" "${tmpDir}"`, { encoding: "utf-8" });
    report("exits 1 for empty directory", false, "Should have exited with code 1");
  } catch (e) {
    report("exits 1 for empty directory", e.status === 1);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // Test 5: Invalid directory
  try {
    execSync(`bash "${SCRIPT}" "/nonexistent/path/xyz"`, { encoding: "utf-8" });
    report("exits 2 for invalid directory", false, "Should have exited with code 2");
  } catch (e) {
    report("exits 2 for invalid directory", e.status === 2);
  }

  // Test 6: Excludes node_modules
  const nmDir = fs.mkdtempSync(path.join(os.tmpdir(), "psg-nm-"));
  const nmModels = path.join(nmDir, "node_modules", "pkg", "models");
  fs.mkdirSync(nmModels, { recursive: true });
  fs.writeFileSync(
    path.join(nmModels, "Hidden.ts"),
    'export interface Hidden {\n  id: string;\n  name: string;\n}\n'
  );
  try {
    execSync(`bash "${SCRIPT}" "${nmDir}"`, { encoding: "utf-8" });
    report("excludes node_modules files", false, "Should have exited with code 1");
  } catch (e) {
    report("excludes node_modules files", e.status === 1);
  } finally {
    fs.rmSync(nmDir, { recursive: true, force: true });
  }
}

module.exports = { runAnalyzeTests };
