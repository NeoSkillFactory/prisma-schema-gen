/**
 * Main entry point: reads files, detects types, parses, and generates schema.
 */
const fs = require("fs");
const path = require("path");
const { detectSourceType } = require("./detector");
const { parseInterfaces } = require("./interface-parser");
const { parseTypeOrmEntities } = require("./typeorm-parser");
const { parseSequelizeModels } = require("./sequelize-parser");
const { processInterfaceModels, processTypeOrmModels, processSequelizeModels } = require("./model-processor");
const { generateSchema } = require("./schema-generator");

function analyzeFiles(filePaths) {
  const allRawModels = { interface: [], typeorm: [], sequelize: [] };

  for (const filePath of filePaths) {
    const content = fs.readFileSync(filePath, "utf-8");
    const sourceType = detectSourceType(content);

    switch (sourceType) {
      case "interface":
        allRawModels.interface.push(...parseInterfaces(content));
        break;
      case "typeorm":
        allRawModels.typeorm.push(...parseTypeOrmEntities(content));
        break;
      case "sequelize":
        allRawModels.sequelize.push(...parseSequelizeModels(content));
        break;
    }
  }

  return allRawModels;
}

function generatePrismaSchema(filePaths, options = {}) {
  const rawModels = analyzeFiles(filePaths);
  let allModels = [];
  let allEnums = [];

  if (rawModels.interface.length > 0) {
    const { models, enums } = processInterfaceModels(rawModels.interface);
    allModels.push(...models);
    allEnums.push(...enums);
  }

  if (rawModels.typeorm.length > 0) {
    const { models, enums } = processTypeOrmModels(rawModels.typeorm);
    allModels.push(...models);
    allEnums.push(...enums);
  }

  if (rawModels.sequelize.length > 0) {
    const { models, enums } = processSequelizeModels(rawModels.sequelize);
    allModels.push(...models);
    allEnums.push(...enums);
  }

  // Diff mode: filter out models that already exist
  if (options.existingSchema) {
    const existingModels = extractExistingModelNames(options.existingSchema);
    allModels = allModels.filter((m) => !existingModels.has(m.name));
    if (allModels.length === 0) {
      return { schema: "", models: [], enums: [], skipped: [], message: "No new models to add" };
    }
  }

  const schema = generateSchema(allModels, allEnums, {
    diffMode: !!options.existingSchema,
    provider: options.provider || "postgresql",
  });

  return {
    schema,
    models: allModels.map((m) => m.name),
    enums: allEnums.map((e) => e.name),
    skipped: [],
  };
}

function extractExistingModelNames(schemaContent) {
  const names = new Set();
  const modelRegex = /model\s+(\w+)\s*\{/g;
  let match;
  while ((match = modelRegex.exec(schemaContent)) !== null) {
    names.add(match[1]);
  }
  return names;
}

module.exports = { generatePrismaSchema, analyzeFiles, extractExistingModelNames };
