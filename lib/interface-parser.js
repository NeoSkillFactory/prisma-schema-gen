/**
 * Parses TypeScript interfaces into model definitions.
 */
const { mapTsType } = require("./type-mapper");

const NON_MODEL_SUFFIXES = ["DTO", "Input", "Args", "Response", "Config", "Options", "Props"];

function isModelInterface(name, fields) {
  for (const suffix of NON_MODEL_SUFFIXES) {
    if (name.endsWith(suffix)) return false;
  }
  const hasId = fields.some((f) => /^(id|_id|uuid)$/i.test(f.name));
  return hasId;
}

function parseInterfaces(content) {
  const models = [];
  const interfaceRegex = /export\s+(?:interface|type)\s+(\w+)\s*(?:=\s*)?\{([^}]*(?:\{[^}]*\}[^}]*)*)\}/g;
  let match;

  while ((match = interfaceRegex.exec(content)) !== null) {
    const name = match[1];
    const body = match[2];
    const fields = parseFields(body);

    if (isModelInterface(name, fields)) {
      models.push({ name, fields, source: "interface" });
    }
  }

  return models;
}

function parseFields(body) {
  const fields = [];
  const lines = body.split("\n");

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("//") || trimmed.startsWith("/*")) continue;

    const fieldMatch = trimmed.match(/^(\w+)(\?)?:\s*(.+?);?\s*$/);
    if (fieldMatch) {
      const name = fieldMatch[1];
      const optional = !!fieldMatch[2];
      const rawType = fieldMatch[3].trim().replace(/;$/, "");

      // Check for union type (enum candidate)
      const unionMatch = rawType.match(/^"([^"]+)"(\s*\|\s*"[^"]+")+$/);
      let prismaType = null;
      let isEnum = false;
      let enumValues = [];
      let isRelationArray = false;
      let relatedModel = null;

      if (unionMatch) {
        isEnum = true;
        enumValues = rawType.match(/"([^"]+)"/g).map((v) => v.replace(/"/g, ""));
        prismaType = name.charAt(0).toUpperCase() + name.slice(1);
      } else {
        prismaType = mapTsType(rawType, name);
        if (!prismaType) {
          if (rawType.endsWith("[]")) {
            isRelationArray = true;
            relatedModel = rawType.replace("[]", "");
          } else {
            relatedModel = rawType;
          }
        }
      }

      fields.push({
        name,
        optional,
        prismaType,
        isEnum,
        enumValues,
        isRelationArray,
        relatedModel,
        rawType,
      });
    }
  }

  return fields;
}

module.exports = { parseInterfaces, isModelInterface };
