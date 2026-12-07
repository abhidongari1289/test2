# Category 7: SQL Injection (`tainted-sql-string`)

**Scanner rule ID:** `python.django.security.injection.tainted-sql-string.tainted-sql-string`
**Severity:** Low

## What the scanner flags

Constructing SQL strings using f-strings, string concatenation, or `.format()` with variables that could be tainted by user input.

## Rules

- NEVER use f-strings, template literals, or string concatenation to build SQL queries.
- Use parameterized queries with `text()` wrapper and bind parameters.
- For dynamic column/table names, validate against an explicit allowlist.
- Use AST-based SQL validation (SQLGlot) for NL2SQL or dynamically generated queries.
- Enforce read-only transactions as defense-in-depth for query endpoints.
- NEVER accept SQL text from the client, even if it's checked to be a single `SELECT` and run read-only: a read-only query still reads every tenant's rows. Accept a server-issued query id or structured filters instead.
- NL2SQL / generated queries run as a DB role limited to tenant-filtered views (or row-level security keyed on the caller), with the tenant taken from the verified identity. An AST check that the query is one `SELECT` is a syntax check, not authorization. Stored conversations and results from such features are ownership-checked (category 32).

## Correct pattern

```python
# GOOD: parameterized query
from sqlalchemy import text
result = conn.execute(text("SELECT * FROM users WHERE id = :id"), {"id": user_id})

# GOOD: allowlist for dynamic columns
ALLOWED_COLUMNS = {"name", "email", "created_at"}
if sort_column not in ALLOWED_COLUMNS:
    raise ValueError(f"Invalid sort column: {sort_column}")
query = text(f"SELECT * FROM users ORDER BY {sort_column}")  # safe: validated
```

## Bad pattern

```python
# BAD: f-string SQL
query = f"SELECT * FROM users WHERE name = '{user_input}'"

# BAD: .format() SQL
query = "SELECT * FROM {} WHERE id = {}".format(table, id)
```

## Query builders and dynamic identifiers (TypeORM, Knex, Sequelize, SQLAlchemy Core)

Bind parameters protect **values** only. Column names, sort fields, sort direction and search keys are **identifiers**, and a query builder pastes them into the SQL as written. Every one that comes from the request is an injection point.

- NEVER interpolate a request value into `where` / `andWhere` / `orderBy` / `groupBy` / `select` strings: ``qb.andWhere(`${searchBy} IN (:...ids)`)``, ``qb.orderBy(`user.${sortBy}`)``.
- Map every client-supplied key through a **fixed allow-list** (`{ name: "user.firstName", created: "user.createdAt" }`) and **reject unknown keys** with a 400. A denylist of a few reserved keys isn't enough. Passing unknown keys through unchanged is the bug.
- An allow-list can also come from the ORM's **column metadata** (`repo.metadata.findColumnWithPropertyName(key)`), but restrict it further to the columns that may be searched or sorted. Exposing every column lets callers sort or filter on fields they shouldn't see (password hashes, internal flags).
- Restrict sort direction to exactly `ASC` / `DESC` (uppercase, compared after validation). Never append `ord.toUpperCase()` unchecked.
- Bind values that come from `field:value` search syntax as parameters too. Never split them into SQL text.
- Wrap user-driven conditions in their own group (`new Brackets(...)`), so an injected or legitimate `OR` can't escape the tenant/owner scope added by another `andWhere`.
- Validate query parameters with a DTO (`@IsIn([...])`) instead of reading raw `req.query`.
- Never return database error messages to the client (`error.message` in a 400/500 body). They turn a blind injection into data extraction. Log them and return a generic message (see category 33).

### Correct pattern

```typescript
const SEARCHABLE = { name: "user.firstName", email: "user.emailId", status: "user.statusKey" } as const;
const SORTABLE = { created: "user.createdAt", name: "user.firstName" } as const;

const column = SEARCHABLE[searchBy as keyof typeof SEARCHABLE];
if (!column) throw new BadRequestException("Unsupported search field");
const sortColumn = SORTABLE[sortBy as keyof typeof SORTABLE] ?? "user.createdAt";
const direction = order === "ASC" ? "ASC" : "DESC";

qb.andWhere(new Brackets((w) => w.where(`${column} ILIKE :q`, { q: `%${term}%` }))) // column from the map only
  .andWhere("user.organisationId = :org", { org: caller.organisationId })
  .orderBy(sortColumn, direction);
```

### Bad pattern

```typescript
qb.andWhere(`${searchBy} IN (:...ids)`, { ids });      // BAD: key from the request is SQL text
qb.orderBy(`user.${req.query.sortBy}`);                 // BAD: column from the request
qb.addOrderBy(field, ord.toUpperCase() as any);         // BAD: "ASC, (SELECT ...)" passes
catch (e) { throw new BadRequestException(e.message); } // BAD: DB error returned to the caller
```
