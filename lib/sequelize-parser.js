/**
 * Parses Sequelize model definitions into model definitions.
 */
const { mapSequelizeType } = require("./type-mapper");

function parseSequelizeModels(content) {
  const models = [];
  const initRegex = /(\w+)\.init\(\s*\{([\s\S]*?)\}\s*,\s*\{/g;
  let match;

  while ((match = initRegex.exec(content)) !== null) {
    const name = match[1];
    const fieldsBlock = match[2];
    const fields = parseSequelizeFields(fieldsBlock);
    const associations = parseAssociations(content, name);
    models.push({ name, fields, associations, source: "sequelize" });
  }

  return models;
}

function parseSequelizeFields(block) {
  const fields = [];
  const fieldRegex = /(\w+):\s*\{([^}]+)\}/g;
  let match;

  while ((match = fieldRegex.exec(block)) !== null) {
    const fieldName = match[1];
    const config = match[2];
    const field = parseFieldConfig(fieldName, config);
    fields.push(field);
  }

  return fields;
}

function parseFieldConfig(fieldName, config) {
  let prismaType = "String";
  let attributes = [];
  let optional = true; // Sequelize defaults to allowNull: true

  const typeMatch = config.match(/type:\s*(DataTypes\.\w+)/);
  if (typeMatch) {
    prismaType = mapSequelizeType(typeMatch[1]);
  }

  if (config.includes("primaryKey: true") || config.includes("primaryKey:true")) {
    attributes.push("@id");
    optional = false;
  }

  if (config.includes("autoIncrement: true") || config.includes("autoIncrement:true")) {
    attributes.push("@default(autoincrement())");
  }

  if (config.includes("allowNull: false") || config.includes("allowNull:false")) {
    optional = false;
  }

  if (config.includes("unique: true") || config.includes("unique:true")) {
    attributes.push("@unique");
  }

  const defaultMatch = config.match(/defaultValue:\s*(?:"([^"]+)"|'([^']+)'|(\w+))/);
  if (defaultMatch) {
    const val = defaultMatch[1] || defaultMatch[2] || defaultMatch[3];
    if (val === "true" || val === "false") {
      attributes.push(`@default(${val})`);
    } else if (!isNaN(Number(val))) {
      attributes.push(`@default(${val})`);
    } else {
      attributes.push(`@default("${val}")`);
    }
  }

  return {
    name: fieldName,
    prismaType,
    optional,
    attributes,
    isRelationArray: false,
    relatedModel: null,
  };
}

function parseAssociations(content, modelName) {
  const associations = [];

  const hasMany = content.match(new RegExp(`${modelName}\\.hasMany\\((\\w+)`, "g"));
  if (hasMany) {
    for (const m of hasMany) {
      const target = m.match(/\.hasMany\((\w+)/)[1];
      associations.push({ type: "hasMany", target });
    }
  }

  const belongsTo = content.match(new RegExp(`${modelName}\\.belongsTo\\((\\w+)`, "g"));
  if (belongsTo) {
    for (const m of belongsTo) {
      const target = m.match(/\.belongsTo\((\w+)/)[1];
      const fkMatch = m.match(/foreignKey:\s*"(\w+)"/);
      associations.push({
        type: "belongsTo",
        target,
        foreignKey: fkMatch ? fkMatch[1] : null,
      });
    }
  }

  // Re-parse with full line context for foreignKey
  const btLines = content.match(new RegExp(`${modelName}\\.belongsTo\\([^)]+\\)`, "g"));
  if (btLines) {
    associations.length = 0; // reset
    for (const line of btLines) {
      const targetMatch = line.match(/\.belongsTo\((\w+)/);
      const fkMatch = line.match(/foreignKey:\s*"(\w+)"/);
      if (targetMatch) {
        associations.push({
          type: "belongsTo",
          target: targetMatch[1],
          foreignKey: fkMatch ? fkMatch[1] : null,
        });
      }
    }
    // re-add hasMany
    const hm = content.match(new RegExp(`${modelName}\\.hasMany\\([^)]+\\)`, "g"));
    if (hm) {
      for (const line of hm) {
        const target = line.match(/\.hasMany\((\w+)/)[1];
        associations.push({ type: "hasMany", target });
      }
    }
  }

  return associations;
}

module.exports = { parseSequelizeModels };
