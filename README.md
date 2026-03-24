# prisma-schema-gen

![Audit](https://img.shields.io/badge/audit%3A%20PASS-brightgreen) ![License](https://img.shields.io/badge/license-MIT-blue) ![OpenClaw](https://img.shields.io/badge/OpenClaw-skill-orange)

> Analyzes TypeScript/Node.js codebases to auto-generate optimized Prisma schema files from existing data models, interfaces, and ORM entities. Use when: generate prisma schema, migrate typeorm to prisma, convert sequelize to prisma, create schema from typescript interfaces, bootstrap prisma schema.

## Usage

```bash
# Scan a project for model files
bash scripts/analyze_models.sh /path/to/project

# Validate a schema file
bash scripts/validate_schema.sh /path/to/schema.prisma
```

```javascript
// Programmatic usage
const { generatePrismaSchema } = require("prisma-schema-gen");
const result = generatePrismaSchema(["src/models/user.ts", "src/models/post.ts"]);
console.log(result.schema);
```

## Installation

### OpenClaw (recommended)

Copy the skill into your OpenClaw skills directory:

```bash
git clone https://github.com/NeoSkillFactory/prisma-schema-gen.git
cp -r prisma-schema-gen ~/.openclaw/skills/prisma-schema-gen
```

### Standalone

```bash
git clone https://github.com/NeoSkillFactory/prisma-schema-gen.git
cd prisma-schema-gen
npm install
```

## License

MIT © NeoSkillFactory
