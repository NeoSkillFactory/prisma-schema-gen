---
name: prisma-schema-gen
description: "Analyzes TypeScript/Node.js codebases to auto-generate optimized Prisma schema files from existing data models, interfaces, and ORM entities. Use when: generate prisma schema, migrate typeorm to prisma, convert sequelize to prisma, create schema from typescript interfaces, bootstrap prisma schema."
version: 1.0.0
metadata: {"openclaw": {"emoji": "🔷", "requires": {"bins": ["node", "npx"]}}}
---

# prisma-schema-gen

Analyzes TypeScript and Node.js codebases to automatically generate optimized Prisma schema files. Detects TypeScript interfaces, TypeORM entities, and Sequelize model definitions, then produces a complete `schema.prisma` with correct field types, relations, indexes, and constraints.

## Instructions

1. Run `scripts/analyze_models.sh <project_root>` to locate candidate model files.
2. If no candidates are found, report to the user and stop.
3. Read each candidate file's content.
4. Read `references/prisma_schema_spec.md` and `references/orm_patterns.md` for grounding.
5. Check if `<project_root>/prisma/schema.prisma` exists. If yes, read it and enter diff-aware mode.
6. Generate the Prisma schema (or diff) using the prompt below.
7. Write output to `<project_root>/prisma/schema.prisma` (or present diff for review).
8. Run `scripts/validate_schema.sh <project_root>/prisma/schema.prisma`.
9. If validation fails, fix errors and re-validate (max 2 retries).
10. Present final schema to user with summary of models, relations, and suggested indexes.

## Usage Examples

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

## When to Use / When NOT to Use

| Use when | Do NOT use when |
|---|---|
| You have TypeScript interfaces with `id` fields | You need to generate code FROM a Prisma schema |
| You want to migrate TypeORM entities to Prisma | Your models are in Python/Java/Go |
| You want to convert Sequelize models to Prisma | You only have raw SQL DDL statements |
| You need a starting point for a Prisma schema | You need Prisma Client code generation |
| An existing schema.prisma needs new models | You want to modify database data directly |

## Prompt

You are a Prisma schema generation expert. Given TypeScript source files containing data model definitions, generate a complete and valid `schema.prisma` file.

### Type Mapping Rules

- TS `string` -> Prisma `String`
- TS `number` -> Prisma `Int` (use `Float` if the field name suggests decimals: price, amount, rate, score)
- TS `boolean` -> Prisma `Boolean`
- TS `Date` -> Prisma `DateTime`
- TS `string[]` -> Prisma `String[]`
- TypeORM `@Column("varchar")` -> `String`, `@Column("int")` -> `Int`
- Sequelize `DataTypes.STRING` -> `String`, `DataTypes.INTEGER` -> `Int`

### Relation Detection

- Field names ending in `Id` or `_id` -> foreign key, generate `@relation` to the referenced model
- Array type references (e.g., `posts: Post[]`) -> one-to-many relation
- TypeORM `@ManyToOne`, `@OneToMany`, `@OneToOne`, `@ManyToMany` -> direct mapping
- Sequelize `belongsTo`, `hasMany`, `hasOne`, `belongsToMany` -> relation mapping

### Index Suggestions

- Fields named `email` -> `@unique`
- Foreign key fields -> `@@index`
- TypeORM `@Index()` -> `@@index`
- TypeORM `@Column({ unique: true })` -> `@unique`
- Composite uniques from ORM -> `@@unique`

### Filtering Rules (skip these)

- Interfaces without an `id`, `ID`, or `uuid` field
- Types named `*DTO`, `*Input`, `*Args`, `*Response`, `*Config`
- Generic utility types (`Pick<>`, `Omit<>`, `Partial<>` wrappers)

### Diff-Aware Mode

When an existing `schema.prisma` is provided, output only new or modified model blocks. Do not duplicate existing models unless fields have changed.

### Output Format

Output a valid Prisma schema with:
- `generator client` block
- `datasource db` block (use `postgresql` as default provider)
- All `model` blocks with fields, types, attributes, and relations
- All `enum` blocks for union type fields
- Comments explaining inferred relations and index choices

## Edge Cases and Limitations

- Interfaces nested more than one level deep may not be fully parsed
- Field names like `priceless` may be incorrectly mapped to `Float` due to prefix matching on the `FLOAT_FIELD_PATTERNS` regex
- TypeORM `@Index()` composite indexes are not yet supported
- Sequelize `belongsToMany` (many-to-many) generates implicit relations without join tables
- Only `.ts` and `.js` files are scanned; `.tsx` and `.jsx` are not included
