/**
 * Generates Prisma schema text from parsed model definitions.
 */

function generateSchema(models, enums, options = {}) {
  const parts = [];

  if (!options.diffMode) {
    parts.push(generateDatasource(options.provider || "postgresql"));
    parts.push(generateGenerator());
  }

  for (const e of enums) {
    parts.push(generateEnum(e));
  }

  for (const model of models) {
    parts.push(generateModel(model));
  }

  return parts.join("\n\n") + "\n";
}

function generateDatasource(provider) {
  return `datasource db {\n  provider = "${provider}"\n  url      = env("DATABASE_URL")\n}`;
}

function generateGenerator() {
  return `generator client {\n  provider = "prisma-client-js"\n}`;
}

function generateEnum(enumDef) {
  const values = enumDef.values.map((v) => `  ${v}`).join("\n");
  return `enum ${enumDef.name} {\n${values}\n}`;
}

function generateModel(model) {
  const lines = [];
  const indexes = [];

  for (const field of model.fields) {
    const line = formatField(field);
    if (line) lines.push(`  ${line}`);

    if (field.isForeignKey) {
      indexes.push(field.name);
    }
  }

  for (const idx of indexes) {
    lines.push("");
    lines.push(`  @@index([${idx}])`);
  }

  // Deduplicate consecutive blank lines
  const dedupedLines = [];
  for (const l of lines) {
    if (l === "" && dedupedLines.length > 0 && dedupedLines[dedupedLines.length - 1] === "") {
      continue;
    }
    dedupedLines.push(l);
  }

  return `model ${model.name} {\n${dedupedLines.join("\n")}\n}`;
}

function formatField(field) {
  if (field.isRelationArray) {
    return `${field.name} ${field.relatedModel}[]`;
  }

  const parts = [field.name];

  let typeName = field.prismaType;
  if (field.optional && !field.isRelation) {
    typeName += "?";
  }
  parts.push(typeName);

  if (field.attributes) {
    parts.push(...field.attributes);
  }

  if (field.isRelation && !field.isRelationArray) {
    // handled separately via relation field
    return null;
  }

  return parts.join(" ");
}

module.exports = { generateSchema, generateModel, generateEnum };
