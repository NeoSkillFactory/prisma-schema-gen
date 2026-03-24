/**
 * Maps TypeScript/ORM types to Prisma schema types.
 */

const TS_TO_PRISMA = {
  string: "String",
  number: "Int",
  boolean: "Boolean",
  Date: "DateTime",
  "string[]": "String[]",
  "number[]": "Int[]",
  "boolean[]": "Boolean[]",
};

const FLOAT_FIELD_PATTERNS = /^(price|amount|rate|score|total|balance|cost|fee|tax|salary|weight|height|latitude|longitude|lat|lng|decimal)/i;

const TYPEORM_COLUMN_MAP = {
  varchar: "String",
  text: "String",
  int: "Int",
  integer: "Int",
  bigint: "BigInt",
  float: "Float",
  double: "Float",
  decimal: "Decimal",
  boolean: "Boolean",
  timestamp: "DateTime",
  datetime: "DateTime",
  date: "DateTime",
  json: "Json",
  jsonb: "Json",
  uuid: "String",
};

const SEQUELIZE_TYPE_MAP = {
  STRING: "String",
  TEXT: "String",
  INTEGER: "Int",
  BIGINT: "BigInt",
  FLOAT: "Float",
  DOUBLE: "Float",
  DECIMAL: "Decimal",
  BOOLEAN: "Boolean",
  DATE: "DateTime",
  DATEONLY: "DateTime",
  JSON: "Json",
  JSONB: "Json",
  UUID: "String",
  BLOB: "Bytes",
};

function mapTsType(tsType, fieldName) {
  if (!tsType) return "String";
  const cleaned = tsType.trim().replace(/\s/g, "");

  if (TS_TO_PRISMA[cleaned]) {
    if (cleaned === "number" && FLOAT_FIELD_PATTERNS.test(fieldName)) {
      return "Float";
    }
    return TS_TO_PRISMA[cleaned];
  }

  if (cleaned.endsWith("[]")) {
    return null; // relation array, handled separately
  }

  return null; // likely a model reference
}

function mapTypeOrmColumn(columnType) {
  if (!columnType) return "String";
  const key = columnType.toLowerCase().replace(/['"]/g, "");
  return TYPEORM_COLUMN_MAP[key] || "String";
}

function mapSequelizeType(dataType) {
  if (!dataType) return "String";
  const match = dataType.match(/DataTypes\.(\w+)/);
  if (match) {
    return SEQUELIZE_TYPE_MAP[match[1]] || "String";
  }
  return "String";
}

module.exports = { mapTsType, mapTypeOrmColumn, mapSequelizeType, FLOAT_FIELD_PATTERNS };
