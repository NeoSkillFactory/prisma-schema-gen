/**
 * Tests for schema generator and model processor.
 */
const { generateSchema, generateModel, generateEnum } = require("../lib/schema-generator");
const { processInterfaceModels, processTypeOrmModels, processSequelizeModels } = require("../lib/model-processor");
const { parseInterfaces } = require("../lib/interface-parser");
const { parseTypeOrmEntities } = require("../lib/typeorm-parser");
const { parseSequelizeModels: parseSeq } = require("../lib/sequelize-parser");

function runGeneratorTests(report) {
  // Test enum generation
  const enumOutput = generateEnum({ name: "Role", values: ["admin", "user", "mod"] });
  report("generates enum block", enumOutput.includes("enum Role") && enumOutput.includes("admin"));

  // Test model generation with basic fields
  const model = {
    name: "User",
    fields: [
      { name: "id", prismaType: "String", optional: false, attributes: ["@id", "@default(cuid())"], isRelationArray: false, isForeignKey: false },
      { name: "email", prismaType: "String", optional: false, attributes: ["@unique"], isRelationArray: false, isForeignKey: false },
      { name: "name", prismaType: "String", optional: false, attributes: [], isRelationArray: false, isForeignKey: false },
    ],
  };
  const modelOutput = generateModel(model);
  report("generates model block", modelOutput.includes("model User {"));
  report("includes @id attribute", modelOutput.includes("@id"));
  report("includes @unique attribute", modelOutput.includes("@unique"));

  // Test full schema generation with datasource
  const schema = generateSchema([model], [], { provider: "postgresql" });
  report("includes datasource block", schema.includes('provider = "postgresql"'));
  report("includes generator block", schema.includes("prisma-client-js"));

  // Test diff mode (no datasource/generator)
  const diffSchema = generateSchema([model], [], { diffMode: true });
  report("diff mode omits datasource", !diffSchema.includes("datasource"));

  // Test processInterfaceModels
  const raw = parseInterfaces(`
export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
}

export interface Post {
  id: string;
  title: string;
  userId: string;
  createdAt: Date;
}
`);
  const { models, enums } = processInterfaceModels(raw);
  report("processes 2 interface models", models.length === 2);

  const userModel = models.find((m) => m.name === "User");
  report("User has @id field",
    userModel.fields.some((f) => f.name === "id" && f.attributes.includes("@id")));
  report("User has @unique email",
    userModel.fields.some((f) => f.name === "email" && f.attributes.includes("@unique")));

  const postModel = models.find((m) => m.name === "Post");
  report("Post has FK userId",
    postModel.fields.some((f) => f.name === "userId" && f.isForeignKey));
  report("Post has relation field for user",
    postModel.fields.some((f) => f.name === "user" && f.prismaType.includes("@relation")));

  // Test TypeORM model processing
  const tormRaw = parseTypeOrmEntities(`
@Entity()
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @Column("decimal")
  totalAmount: number;

  @ManyToOne(() => User)
  user: User;

  @Column()
  userId: string;

  @OneToMany(() => Item, i => i.order)
  items: Item[];
}
`);
  const { models: tormModels } = processTypeOrmModels(tormRaw);
  report("processes TypeORM model", tormModels.length === 1);
  report("TypeORM: has relation array for items",
    tormModels[0].fields.some((f) => f.isRelationArray && f.relatedModel === "Item"));
  report("TypeORM: has relation to User",
    tormModels[0].fields.some((f) => f.name === "user" && f.prismaType.includes("User")));

  // Test Sequelize model processing
  const seqRaw = parseSeq(`
Invoice.init({
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  total: { type: DataTypes.DECIMAL, allowNull: false },
  status: { type: DataTypes.STRING, allowNull: false, defaultValue: "draft" }
}, { sequelize: seq, modelName: "Invoice" });
Invoice.belongsTo(Customer, { foreignKey: "customerId" });
Invoice.hasMany(LineItem);
`);
  const { models: seqModels } = processSequelizeModels(seqRaw);
  report("processes Sequelize model", seqModels.length === 1);
  report("Sequelize: has belongsTo relation",
    seqModels[0].fields.some((f) => f.prismaType && f.prismaType.includes("Customer")));
  report("Sequelize: has hasMany relation",
    seqModels[0].fields.some((f) => f.isRelationArray && f.relatedModel === "LineItem"));
}

module.exports = { runGeneratorTests };
