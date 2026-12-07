# Category 21: Every Request Field Is Bounded Server-Side (CWE-20)

## Rules

- Every `@IsString()` field MUST have `@MaxLength(n)` (free-text description/comment: e.g. 5000).
- Every email field MUST have `@IsEmail()` and `@MaxLength(254)`. Never leave `@IsEmail` commented out.
- Every `@IsArray()` field MUST have `@ArrayMaxSize(n)` and an element validator (e.g. `@IsInt({ each: true })`).
- Python/Pydantic equivalent: `constr(max_length=...)`, `EmailStr`, `conlist(..., max_length=...)`.
- Frontend validation is UX only — intercepted requests skip it. Mirror the same limits with `maxLength` on inputs.
- A global `ValidationPipe` doesn't validate **array bodies** (`@Body() items: CreateDto[]`), primitive params (`@Body('email')`, `@Query('x')`) or `any`-typed bodies. Use `ParseArrayPipe({ items: CreateDto })` for arrays, a DTO instead of primitive params, and never `@Body() x: any`. Bulk and import endpoints must apply the same DTO as single create.
- Ranges and formats shown in the form are mirrored in the DTO: `@Min` / `@Max` for amounts and percentages, `@Matches` for formats such as tax ids, `@MaxLength` for codes and rich text. Cross-field rules (dates in order, amount within cover) are in category 36.

## Correct pattern

```typescript
@IsEmail() @MaxLength(254) alternateEmail: string;
@IsString() @MaxLength(5000) description: string;
@IsArray() @ArrayMaxSize(20) @IsInt({ each: true }) documentIds: number[];
```
