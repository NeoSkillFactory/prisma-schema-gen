/**
 * Integration tests: full pipeline from files to schema output.
 */
const fs = require("fs");
const path = require("path");
const { generatePrismaSchema, extractExistingModelNames } = require("../lib/index");

const FIXTURES = path.join(__dirname, "fixtures");

function runIntegrationTests(report) {
  // Test 1: TS interfaces → schema
  const tsFiles = [
    path.join(FIXTURES, "ts-interfaces/models/user.ts"),
    path.join(FIXTURES, "ts-interfaces/models/post.ts"),
    path.join(FIXTURES, "ts-interfaces/models/comment.ts"),
  ];
  const tsResult = generatePrismaSchema(tsFiles);
  report("TS interfaces: generates 3 models",
    tsResult.models.length === 3 &&
    tsResult.models.includes("User") &&
    tsResult.models.includes("Post") &&
    tsResult.models.includes("Comment"));
  report("TS interfaces: schema contains model blocks",
    tsResult.schema.includes("model User") &&
    tsResult.schema.includes("model Post") &&
    tsResult.schema.includes("model Comment"));
  report("TS interfaces: has @relation for userId",
    tsResult.schema.includes("@relation(fields: [userId]"));
  report("TS interfaces: has @@index on FK",
    tsResult.schema.includes("@@index([userId])"));

  // Test 2: TypeORM entities → schema
  const tormFiles = [
    path.join(FIXTURES, "typeorm-entities/entities/User.ts"),
    path.join(FIXTURES, "typeorm-entities/entities/Order.ts"),
    path.join(FIXTURES, "typeorm-entities/entities/Product.ts"),
  ];
  const tormResult = generatePrismaSchema(tormFiles);
  report("TypeORM: generates 3 models", tormResult.models.length === 3);
  report("TypeORM: User has @unique email",
    tormResult.schema.includes("email") && tormResult.schema.includes("@unique"));
  report("TypeORM: Order has relation to User",
    tormResult.schema.includes("User @relation"));

  // Test 3: Sequelize models → schema
  const seqFiles = [
    path.join(FIXTURES, "sequelize-models/models/Customer.ts"),
    path.join(FIXTURES, "sequelize-models/models/Invoice.ts"),
    path.join(FIXTURES, "sequelize-models/models/LineItem.ts"),
  ];
  const seqResult = generatePrismaSchema(seqFiles);
  report("Sequelize: generates 3 models", seqResult.models.length === 3);
  report("Sequelize: Invoice has belongsTo Customer",
    seqResult.schema.includes("Customer @relation"));

  // Test 4: DTO filtering
  const mixedFiles = [
    path.join(FIXTURES, "mixed-with-dtos/types/User.ts"),
    path.join(FIXTURES, "mixed-with-dtos/types/UserDTO.ts"),
    path.join(FIXTURES, "mixed-with-dtos/types/ApiResponse.ts"),
    path.join(FIXTURES, "mixed-with-dtos/types/Config.ts"),
  ];
  const mixedResult = generatePrismaSchema(mixedFiles);
  report("DTO filtering: only User model generated",
    mixedResult.models.length === 1 && mixedResult.models[0] === "User");
  report("DTO filtering: has enum for role",
    mixedResult.enums.length >= 1 && mixedResult.schema.includes("enum"));

  // Test 5: Diff-aware mode
  const existingSchema = fs.readFileSync(
    path.join(FIXTURES, "existing-schema/schema.prisma"),
    "utf-8"
  );
  const diffFiles = [
    path.join(FIXTURES, "existing-schema/models/user.ts"),
    path.join(FIXTURES, "existing-schema/models/team.ts"),
  ];
  const diffResult = generatePrismaSchema(diffFiles, {
    existingSchema,
  });
  report("Diff mode: only new Team model",
    diffResult.models.length === 1 && diffResult.models[0] === "Team");
  report("Diff mode: no datasource in output",
    !diffResult.schema.includes("datasource"));
  report("Diff mode: Team model in schema",
    diffResult.schema.includes("model Team"));

  // Test 6: extractExistingModelNames
  const names = extractExistingModelNames("model User {\n}\nmodel Post {\n}");
  report("extractExistingModelNames finds 2 models",
    names.size === 2 && names.has("User") && names.has("Post"));

  // Test 7: Empty file list
  const emptyResult = generatePrismaSchema([]);
  report("empty file list produces minimal schema",
    emptyResult.models.length === 0);
}

module.exports = { runIntegrationTests };
