/**
 * Detects the source type of a TypeScript file (interface, typeorm, sequelize).
 */

function detectSourceType(content) {
  const hasTypeOrmDecorators =
    /@Entity\(/.test(content) &&
    (/@Column\(/.test(content) || /@PrimaryGeneratedColumn/.test(content));

  const hasSequelizePatterns =
    /Model\.init\(/.test(content) || /DataTypes\./.test(content) || /sequelize\.define\(/.test(content);

  const hasInterfaces = /export\s+(interface|type)\s+\w+/.test(content);

  if (hasTypeOrmDecorators) return "typeorm";
  if (hasSequelizePatterns) return "sequelize";
  if (hasInterfaces) return "interface";
  return "unknown";
}

module.exports = { detectSourceType };
