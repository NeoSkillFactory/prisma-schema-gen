/**
 * Tests for parsers: interface, typeorm, sequelize, detector.
 */
const { parseInterfaces } = require("../lib/interface-parser");
const { parseTypeOrmEntities } = require("../lib/typeorm-parser");
const { parseSequelizeModels } = require("../lib/sequelize-parser");
const { detectSourceType } = require("../lib/detector");
const { mapTsType, mapTypeOrmColumn, mapSequelizeType } = require("../lib/type-mapper");

function runParserTests(report) {
  // Detector tests
  report("detects TypeORM source",
    detectSourceType('@Entity()\nexport class User {\n@Column()\nname: string;\n}') === "typeorm");

  report("detects Sequelize source",
    detectSourceType('User.init({\nid: { type: DataTypes.INTEGER }\n}, {})') === "sequelize");

  report("detects interface source",
    detectSourceType('export interface User {\n  id: string;\n}') === "interface");

  report("returns unknown for plain code",
    detectSourceType('const x = 1;\nfunction foo() {}') === "unknown");

  // Type mapper tests
  report("maps TS string to String", mapTsType("string", "name") === "String");
  report("maps TS number to Int", mapTsType("number", "count") === "Int");
  report("maps TS number to Float for price", mapTsType("number", "price") === "Float");
  report("maps TS boolean to Boolean", mapTsType("boolean", "active") === "Boolean");
  report("maps TS Date to DateTime", mapTsType("Date", "created") === "DateTime");
  report("returns null for array type", mapTsType("Post[]", "posts") === null);

  report("maps TypeORM varchar to String", mapTypeOrmColumn("varchar") === "String");
  report("maps TypeORM int to Int", mapTypeOrmColumn("int") === "Int");
  report("maps TypeORM decimal to Decimal", mapTypeOrmColumn("decimal") === "Decimal");

  report("maps Sequelize STRING to String", mapSequelizeType("DataTypes.STRING") === "String");
  report("maps Sequelize INTEGER to Int", mapSequelizeType("DataTypes.INTEGER") === "Int");
  report("maps Sequelize FLOAT to Float", mapSequelizeType("DataTypes.FLOAT") === "Float");

  // Interface parser tests
  const interfaceCode = `
export interface User {
  id: string;
  email: string;
  name: string;
  age: number;
  isActive: boolean;
  createdAt: Date;
}

export interface UserDTO {
  name: string;
  email: string;
}
`;
  const models = parseInterfaces(interfaceCode);
  report("parses User interface", models.length === 1 && models[0].name === "User");
  report("skips DTO interface", !models.some((m) => m.name === "UserDTO"));
  report("parses fields correctly", models[0].fields.length === 6);

  // Interface with relations
  const relCode = `
export interface Post {
  id: string;
  title: string;
  userId: string;
  comments: Comment[];
}
`;
  const relModels = parseInterfaces(relCode);
  report("detects FK field (userId)", relModels[0].fields.some((f) => f.name === "userId"));
  report("detects relation array", relModels[0].fields.some((f) => f.isRelationArray && f.relatedModel === "Comment"));

  // Enum detection
  const enumCode = `
export interface User {
  id: string;
  role: "admin" | "user" | "mod";
}
`;
  const enumModels = parseInterfaces(enumCode);
  const roleField = enumModels[0].fields.find((f) => f.name === "role");
  report("detects enum union type", roleField.isEnum === true);
  report("extracts enum values", roleField.enumValues.length === 3);

  // TypeORM parser test
  const typeormCode = `
@Entity()
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column("decimal")
  price: number;

  @Column({ nullable: true })
  description: string;

  @Column({ unique: true })
  sku: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Category)
  category: Category;
}
`;
  const tormModels = parseTypeOrmEntities(typeormCode);
  report("parses TypeORM entity", tormModels.length === 1 && tormModels[0].name === "Product");
  report("TypeORM: detects PrimaryGeneratedColumn",
    tormModels[0].fields.some((f) => f.name === "id" && f.attributes.includes("@id")));
  report("TypeORM: maps decimal column",
    tormModels[0].fields.some((f) => f.name === "price" && f.prismaType === "Decimal"));
  report("TypeORM: detects nullable",
    tormModels[0].fields.some((f) => f.name === "description" && f.optional === true));
  report("TypeORM: detects unique",
    tormModels[0].fields.some((f) => f.name === "sku" && f.attributes.includes("@unique")));
  report("TypeORM: detects ManyToOne",
    tormModels[0].fields.some((f) => f.name === "category" && f.relatedModel === "Category"));

  // Sequelize parser test
  const seqCode = `
Customer.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  },
  { sequelize: seq, modelName: "Customer" }
);
Customer.hasMany(Invoice);
`;
  const seqModels = parseSequelizeModels(seqCode);
  report("parses Sequelize model", seqModels.length === 1 && seqModels[0].name === "Customer");
  report("Sequelize: detects primary key",
    seqModels[0].fields.some((f) => f.name === "id" && f.attributes.includes("@id")));
  report("Sequelize: detects unique",
    seqModels[0].fields.some((f) => f.name === "email" && f.attributes.includes("@unique")));
  report("Sequelize: detects hasMany association",
    seqModels[0].associations.some((a) => a.type === "hasMany" && a.target === "Invoice"));
}

module.exports = { runParserTests };
