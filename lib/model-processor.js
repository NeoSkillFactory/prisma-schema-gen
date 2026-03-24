/**
 * Processes raw parsed models into Prisma-ready model definitions
 * with resolved relations, foreign keys, and indexes.
 */

function processInterfaceModels(rawModels) {
  const modelNames = new Set(rawModels.map((m) => m.name));
  const enums = [];
  const models = [];

  for (const raw of rawModels) {
    const fields = [];

    for (const field of raw.fields) {
      if (field.isEnum) {
        const enumName = capitalize(field.name);
        enums.push({ name: enumName, values: field.enumValues });
        fields.push({
          name: field.name,
          prismaType: enumName,
          optional: field.optional,
          attributes: [],
          isRelationArray: false,
          isForeignKey: false,
        });
        continue;
      }

      if (field.isRelationArray && field.relatedModel) {
        fields.push({
          name: field.name,
          prismaType: field.relatedModel,
          optional: false,
          attributes: [],
          isRelationArray: true,
          relatedModel: field.relatedModel,
          isForeignKey: false,
        });
        continue;
      }

      if (!field.prismaType && field.relatedModel && !field.isRelationArray) {
        // Single model reference — skip, handled via FK
        continue;
      }

      const attrs = buildFieldAttributes(field, raw.fields);
      fields.push({
        name: field.name,
        prismaType: field.prismaType,
        optional: field.optional,
        attributes: attrs,
        isRelationArray: false,
        isForeignKey: isForeignKeyField(field.name, modelNames),
        isRelation: false,
      });
    }

    // Add relation fields for FK fields
    const relFields = addRelationFields(fields, modelNames);
    models.push({ name: raw.name, fields: [...fields, ...relFields] });
  }

  return { models, enums };
}

function processTypeOrmModels(rawModels) {
  const models = [];

  for (const raw of rawModels) {
    const fields = [];

    for (const field of raw.fields) {
      if (field.isRelationArray) {
        fields.push({
          name: field.name,
          prismaType: field.relatedModel,
          optional: false,
          attributes: [],
          isRelationArray: true,
          relatedModel: field.relatedModel,
          isForeignKey: false,
        });
        continue;
      }

      if (field.relatedModel && !field.isRelationArray && !field.name.match(/Id$/)) {
        // Relation object field — generate relation annotation
        const fkName = field.name + "Id";
        const hasFk = raw.fields.some((f) => f.name === fkName);
        if (hasFk) {
          fields.push({
            name: field.name,
            prismaType: `${field.relatedModel} @relation(fields: [${fkName}], references: [id])`,
            optional: false,
            attributes: [],
            isRelationArray: false,
            isForeignKey: false,
            isRelation: false,
          });
        }
        continue;
      }

      fields.push({
        name: field.name,
        prismaType: field.prismaType,
        optional: field.optional,
        attributes: field.attributes || [],
        isRelationArray: false,
        isForeignKey: field.name.match(/Id$/) ? true : false,
        isRelation: false,
      });
    }

    models.push({ name: raw.name, fields });
  }

  return { models, enums: [] };
}

function processSequelizeModels(rawModels) {
  const models = [];

  for (const raw of rawModels) {
    const fields = [];

    for (const field of raw.fields) {
      fields.push({
        name: field.name,
        prismaType: field.prismaType,
        optional: field.optional,
        attributes: field.attributes || [],
        isRelationArray: false,
        isForeignKey: field.name.match(/Id$/) ? true : false,
        isRelation: false,
      });
    }

    // Process associations
    if (raw.associations) {
      for (const assoc of raw.associations) {
        if (assoc.type === "hasMany") {
          const relName = assoc.target.charAt(0).toLowerCase() + assoc.target.slice(1) + "s";
          fields.push({
            name: relName,
            prismaType: assoc.target,
            optional: false,
            attributes: [],
            isRelationArray: true,
            relatedModel: assoc.target,
            isForeignKey: false,
          });
        } else if (assoc.type === "belongsTo") {
          const relName = assoc.target.charAt(0).toLowerCase() + assoc.target.slice(1);
          const fkName = assoc.foreignKey || relName + "Id";
          fields.push({
            name: relName,
            prismaType: `${assoc.target} @relation(fields: [${fkName}], references: [id])`,
            optional: false,
            attributes: [],
            isRelationArray: false,
            isForeignKey: false,
            isRelation: false,
          });
        }
      }
    }

    models.push({ name: raw.name, fields });
  }

  return { models, enums: [] };
}

function buildFieldAttributes(field, allFields) {
  const attrs = [];
  const name = field.name;

  if (/^(id|_id|uuid)$/i.test(name)) {
    attrs.push("@id");
    if (field.prismaType === "String") {
      attrs.push("@default(cuid())");
    } else {
      attrs.push("@default(autoincrement())");
    }
  }

  if (name === "email") {
    attrs.push("@unique");
  }

  if (name === "createdAt" && field.prismaType === "DateTime") {
    attrs.push("@default(now())");
  }

  if (name === "updatedAt" && field.prismaType === "DateTime") {
    attrs.push("@updatedAt");
  }

  return attrs;
}

function isForeignKeyField(fieldName, modelNames) {
  if (!fieldName.match(/(Id|_id)$/)) return false;
  const baseName = fieldName.replace(/(Id|_id)$/, "");
  const capitalized = capitalize(baseName);
  return modelNames.has(capitalized);
}

function addRelationFields(fields, modelNames) {
  const relations = [];
  for (const field of fields) {
    if (field.isForeignKey) {
      const baseName = field.name.replace(/(Id|_id)$/, "");
      const modelName = capitalize(baseName);
      if (modelNames.has(modelName)) {
        relations.push({
          name: baseName,
          prismaType: `${modelName} @relation(fields: [${field.name}], references: [id])`,
          optional: false,
          attributes: [],
          isRelationArray: false,
          isForeignKey: false,
          isRelation: false,
        });
      }
    }
  }
  return relations;
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

module.exports = {
  processInterfaceModels,
  processTypeOrmModels,
  processSequelizeModels,
};
