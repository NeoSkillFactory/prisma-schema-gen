# ORM Detection Patterns & Mapping Rules

## TypeORM Patterns

### Entity Detection
```typescript
@Entity()
export class User { ... }

@Entity("users")  // custom table name
export class User { ... }
```

### Column Mappings

| TypeORM | Prisma |
|---|---|
| `@PrimaryGeneratedColumn()` | `@id @default(autoincrement())` |
| `@PrimaryGeneratedColumn("uuid")` | `@id @default(uuid())` |
| `@PrimaryColumn()` | `@id` |
| `@Column()` or `@Column("varchar")` | `String` |
| `@Column("text")` | `String` |
| `@Column("int")` or `@Column("integer")` | `Int` |
| `@Column("float")` or `@Column("double")` | `Float` |
| `@Column("decimal")` | `Decimal` |
| `@Column("boolean")` | `Boolean` |
| `@Column("timestamp")` or `@Column("datetime")` | `DateTime` |
| `@Column("json")` or `@Column("jsonb")` | `Json` |
| `@Column({ nullable: true })` | `Type?` |
| `@Column({ unique: true })` | `@unique` |
| `@Column({ default: value })` | `@default(value)` |
| `@CreateDateColumn()` | `DateTime @default(now())` |
| `@UpdateDateColumn()` | `DateTime @updatedAt` |

### Relation Mappings

| TypeORM | Prisma |
|---|---|
| `@ManyToOne(() => Target)` | `target Target @relation(fields: [targetId], references: [id])` + `targetId Int` |
| `@OneToMany(() => Target, t => t.source)` | `targets Target[]` |
| `@OneToOne(() => Target)` | `target Target @relation(fields: [targetId], references: [id])` + `targetId Int @unique` |
| `@ManyToMany(() => Target)` | `targets Target[]` (implicit m:n) |
| `@JoinColumn()` | Marks the owning side of the relation |

### Index Detection
```typescript
@Index()                        // → @@index([field])
@Index(["field1", "field2"])    // → @@index([field1, field2])
@Unique(["field1", "field2"])   // → @@unique([field1, field2])
```

## Sequelize Patterns

### Model Detection
```typescript
class User extends Model {
  declare id: number;
}
User.init({ ... }, { sequelize, modelName: 'User' });

// or
const User = sequelize.define('User', { ... });
```

### Column Mappings

| Sequelize | Prisma |
|---|---|
| `DataTypes.STRING` | `String` |
| `DataTypes.TEXT` | `String` |
| `DataTypes.INTEGER` | `Int` |
| `DataTypes.BIGINT` | `BigInt` |
| `DataTypes.FLOAT` | `Float` |
| `DataTypes.DOUBLE` | `Float` |
| `DataTypes.DECIMAL` | `Decimal` |
| `DataTypes.BOOLEAN` | `Boolean` |
| `DataTypes.DATE` | `DateTime` |
| `DataTypes.DATEONLY` | `DateTime` |
| `DataTypes.JSON` or `DataTypes.JSONB` | `Json` |
| `DataTypes.UUID` | `String` |
| `DataTypes.ENUM(...)` | Prisma `enum` |
| `allowNull: false` | required (no `?`) |
| `allowNull: true` | optional (`?`) |
| `unique: true` | `@unique` |
| `defaultValue: value` | `@default(value)` |
| `primaryKey: true` | `@id` |
| `autoIncrement: true` | `@default(autoincrement())` |

### Association Mappings

| Sequelize | Prisma |
|---|---|
| `User.hasMany(Post)` | `posts Post[]` on User model |
| `Post.belongsTo(User)` | `user User @relation(fields: [userId], references: [id])` + `userId Int` |
| `User.hasOne(Profile)` | `profile Profile?` on User model |
| `Profile.belongsTo(User)` | `user User @relation(fields: [userId], references: [id])` + `userId Int @unique` |
| `User.belongsToMany(Role)` | `roles Role[]` (implicit m:n) |

## TypeScript Interface Patterns

### Model Detection Heuristics

A TypeScript interface likely represents a data model if it:
1. Has a field named `id`, `_id`, `ID`, or `uuid`
2. Has fields with types like `string`, `number`, `boolean`, `Date`
3. Has fields referencing other interfaces (e.g., `author: User`)
4. Has fields ending in `Id` (e.g., `userId`, `categoryId`)

### Non-Model Indicators (skip these)

- Name ends with `DTO`, `Input`, `Args`, `Response`, `Config`, `Options`, `Props`
- Only contains `Pick<>`, `Omit<>`, `Partial<>`, `Record<>` wrappers
- Extends only generic utility types
- Has no `id`-like field

### Type Mapping

| TypeScript | Prisma |
|---|---|
| `string` | `String` |
| `number` | `Int` (or `Float` for price/amount/rate fields) |
| `boolean` | `Boolean` |
| `Date` | `DateTime` |
| `string[]` | `String[]` |
| `number[]` | `Int[]` |
| `SomeType[]` | One-to-many relation |
| `SomeType` (reference) | One-to-one relation |
| `fieldName?` (optional) | `Type?` |
| `"val1" \| "val2"` | Prisma `enum` |
