# Prisma Schema Language Reference

## Datasource Block

```prisma
datasource db {
  provider = "postgresql"  // postgresql, mysql, sqlite, sqlserver, mongodb
  url      = env("DATABASE_URL")
}
```

## Generator Block

```prisma
generator client {
  provider = "prisma-client-js"
}
```

## Model Block

```prisma
model User {
  id    Int    @id @default(autoincrement())
  email String @unique
  name  String?
  posts Post[]
}
```

## Scalar Types

| Prisma Type | Description |
|---|---|
| `String` | Variable-length text |
| `Int` | 32-bit integer |
| `BigInt` | 64-bit integer |
| `Float` | 64-bit floating point |
| `Decimal` | Exact decimal |
| `Boolean` | True/false |
| `DateTime` | ISO 8601 date-time |
| `Json` | JSON data |
| `Bytes` | Binary data |

## Field Attributes

| Attribute | Usage |
|---|---|
| `@id` | Primary key |
| `@default(value)` | Default value: `autoincrement()`, `cuid()`, `uuid()`, `now()`, literal |
| `@unique` | Unique constraint |
| `@map("column_name")` | Map to different column name |
| `@relation(fields: [...], references: [...])` | Relation definition |
| `@updatedAt` | Auto-update timestamp |

## Block-Level Attributes

| Attribute | Usage |
|---|---|
| `@@id([field1, field2])` | Composite primary key |
| `@@unique([field1, field2])` | Composite unique |
| `@@index([field1, field2])` | Composite index |
| `@@map("table_name")` | Map to different table name |

## Relations

### One-to-Many
```prisma
model User {
  id    Int    @id
  posts Post[]
}
model Post {
  id       Int  @id
  author   User @relation(fields: [authorId], references: [id])
  authorId Int
}
```

### One-to-One
```prisma
model User {
  id      Int      @id
  profile Profile?
}
model Profile {
  id     Int  @id
  user   User @relation(fields: [userId], references: [id])
  userId Int  @unique
}
```

### Many-to-Many (implicit)
```prisma
model Post {
  id   Int   @id
  tags Tag[]
}
model Tag {
  id    Int    @id
  posts Post[]
}
```

### Self-Relation
```prisma
model Employee {
  id          Int        @id
  manager     Employee?  @relation("ManagerSubs", fields: [managerId], references: [id])
  managerId   Int?
  subordinates Employee[] @relation("ManagerSubs")
}
```

## Enums

```prisma
enum Role {
  USER
  ADMIN
  MODERATOR
}
```

## Optional Fields

Append `?` to make a field optional: `name String?`
