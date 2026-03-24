import { Model, DataTypes, Sequelize } from "sequelize";

export class LineItem extends Model {
  declare id: number;
  declare description: string;
  declare amount: number;
  declare invoiceId: number;
}

LineItem.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    amount: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    invoiceId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  { sequelize: new Sequelize(), modelName: "LineItem" }
);

LineItem.belongsTo(Invoice, { foreignKey: "invoiceId" });
