import { Model, DataTypes, Sequelize } from "sequelize";

export class Customer extends Model {
  declare id: number;
  declare email: string;
  declare name: string;
  declare phone: string | null;
  declare createdAt: Date;
}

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
    phone: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  { sequelize: new Sequelize(), modelName: "Customer" }
);

Customer.hasMany(Invoice);
