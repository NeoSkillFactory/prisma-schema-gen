import { Model, DataTypes, Sequelize } from "sequelize";

export class Invoice extends Model {
  declare id: number;
  declare total: number;
  declare status: string;
  declare customerId: number;
  declare createdAt: Date;
}

Invoice.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    total: {
      type: DataTypes.DECIMAL,
      allowNull: false,
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "draft",
    },
    customerId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  { sequelize: new Sequelize(), modelName: "Invoice" }
);

Invoice.belongsTo(Customer, { foreignKey: "customerId" });
Invoice.hasMany(LineItem);
