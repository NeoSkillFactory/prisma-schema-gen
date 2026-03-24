/**
 * Parses TypeORM entity decorators into model definitions.
 */
const { mapTypeOrmColumn } = require("./type-mapper");

function parseTypeOrmEntities(content) {
  const models = [];
  const entityRegex = /@Entity\([^)]*\)\s*(?:export\s+)?class\s+(\w+)\s*(?:extends\s+\w+\s*)?\{([\s\S]*?)(?=\n(?:@Entity|export\s+class|$))/g;
  let match;

  while ((match = entityRegex.exec(content)) !== null) {
    const name = match[1];
    const body = match[2];
    const fields = parseTypeOrmFields(body);
    models.push({ name, fields, source: "typeorm" });
  }

  return models;
}

function parseTypeOrmFields(body) {
  const fields = [];
  const lines = body.split("\n");
  let currentDecorators = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    const decoratorMatch = line.match(/^@(\w+)\((.*)$/);
    if (decoratorMatch) {
      // Extract decorator args, handling nested parens
      const decName = decoratorMatch[1];
      let argsStr = decoratorMatch[2];
      // Count parens to handle multi-line or nested parens
      let depth = 1;
      for (let c = 0; c < argsStr.length; c++) {
        if (argsStr[c] === "(") depth++;
        if (argsStr[c] === ")") depth--;
        if (depth === 0) {
          argsStr = argsStr.substring(0, c);
          break;
        }
      }
      currentDecorators.push({ name: decName, args: argsStr });
      continue;
    }

    const fieldMatch = line.match(/^(\w+)\s*[?!]?\s*:\s*(.+?);?\s*$/);
    if (fieldMatch && currentDecorators.length > 0) {
      const fieldName = fieldMatch[1];
      const field = processTypeOrmDecorators(fieldName, currentDecorators);
      if (field) {
        fields.push(field);
      }
      currentDecorators = [];
    } else if (!line.startsWith("@") && !line.startsWith("//") && !line.startsWith("{") && !line.startsWith("}")) {
      currentDecorators = [];
    }
  }

  return fields;
}

function processTypeOrmDecorators(fieldName, decorators) {
  let prismaType = "String";
  let attributes = [];
  let optional = false;
  let isRelationArray = false;
  let relatedModel = null;

  for (const dec of decorators) {
    switch (dec.name) {
      case "PrimaryGeneratedColumn": {
        const isUuid = dec.args.includes("uuid");
        prismaType = isUuid ? "String" : "Int";
        attributes.push("@id");
        attributes.push(isUuid ? "@default(uuid())" : "@default(autoincrement())");
        break;
      }
      case "PrimaryColumn":
        attributes.push("@id");
        break;
      case "Column": {
        const typeMatch = dec.args.match(/["'](\w+)["']/);
        if (typeMatch) {
          prismaType = mapTypeOrmColumn(typeMatch[1]);
        }
        if (dec.args.includes("nullable: true") || dec.args.includes("nullable:true")) {
          optional = true;
        }
        if (dec.args.includes("unique: true") || dec.args.includes("unique:true")) {
          attributes.push("@unique");
        }
        const defaultMatch = dec.args.match(/default:\s*(?:"([^"]+)"|'([^']+)'|(\w+))/);
        if (defaultMatch) {
          const val = defaultMatch[1] || defaultMatch[2] || defaultMatch[3];
          if (val === "true" || val === "false") {
            attributes.push(`@default(${val})`);
          } else {
            attributes.push(`@default("${val}")`);
          }
        }
        break;
      }
      case "CreateDateColumn":
        prismaType = "DateTime";
        attributes.push("@default(now())");
        break;
      case "UpdateDateColumn":
        prismaType = "DateTime";
        attributes.push("@updatedAt");
        break;
      case "ManyToOne": {
        const modelMatch = dec.args.match(/\(\)\s*=>\s*(\w+)/);
        if (modelMatch) {
          relatedModel = modelMatch[1];
          prismaType = relatedModel;
        }
        break;
      }
      case "OneToMany": {
        const modelMatch = dec.args.match(/\(\)\s*=>\s*(\w+)/);
        if (modelMatch) {
          relatedModel = modelMatch[1];
          isRelationArray = true;
        }
        break;
      }
      case "OneToOne": {
        const modelMatch = dec.args.match(/\(\)\s*=>\s*(\w+)/);
        if (modelMatch) {
          relatedModel = modelMatch[1];
          prismaType = relatedModel;
        }
        break;
      }
      case "ManyToMany": {
        const modelMatch = dec.args.match(/\(\)\s*=>\s*(\w+)/);
        if (modelMatch) {
          relatedModel = modelMatch[1];
          isRelationArray = true;
        }
        break;
      }
    }
  }

  return {
    name: fieldName,
    prismaType,
    optional,
    attributes,
    isRelationArray,
    relatedModel,
  };
}

module.exports = { parseTypeOrmEntities };
