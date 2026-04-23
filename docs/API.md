# API Documentation

## Overview

Base URL (development): `http://localhost:4000/api`

OpenAPI (Swagger) specification: `docs/openapi.yaml`

Primary resources:

- Health: `/health`
- Boilerplates: `/boilerplates`

Content type:

- Request: `application/json`
- Response: `application/json` (except `204 No Content`)

## Authentication

No authentication is implemented in the current API.

## Error Model

The API uses centralized error handling with three response shapes.

### Validation errors (400)

Returned when request payload fails Zod validation.

```json
{
  "message": "Validation failed",
  "issues": [
    {
      "code": "too_small",
      "path": ["name"],
      "message": "String must contain at least 3 character(s)"
    }
  ]
}
```

### Application errors (4xx)

Returned for expected domain failures.

```json
{
  "message": "Boilerplate not found",
  "details": null
}
```

### Unexpected errors (500)

```json
{
  "message": "Internal server error"
}
```

### Unknown routes (404)

```json
{
  "message": "Route not found"
}
```

## Data Model: Boilerplate

Current backend response shape uses MongoDB `_id`.

```json
{
  "_id": "6646f7966327d5ad7bb7d852",
  "name": "MERN Starter",
  "description": "Layered full-stack starter with validation and tests.",
  "stack": ["MongoDB", "Express", "React", "Node.js"],
  "status": "active",
  "createdAt": "2026-04-23T10:00:00.000Z",
  "updatedAt": "2026-04-23T10:00:00.000Z"
}
```

Status enum:

- `draft`
- `active`
- `archived`

## Validation Rules

Create payload (`POST /boilerplates`):

- `name`: string, 3-80 chars
- `description`: string, 10-500 chars
- `stack`: array of strings, min 1 item, each item 2-40 chars
- `status`: enum (`draft|active|archived`)

Update payload (`PATCH /boilerplates/:id`):

- Same fields as create, all optional
- At least one valid field should be provided for meaningful updates

## Endpoints

### GET /health

Checks service availability.

Response `200 OK`:

```json
{
  "service": "auto-dev-boilerplate-engine",
  "status": "ok"
}
```

### GET /boilerplates

Returns all boilerplates ordered by `createdAt` descending.

Response `200 OK`:

```json
[
  {
    "_id": "6646f7966327d5ad7bb7d852",
    "name": "MERN Starter",
    "description": "Layered full-stack starter with validation and tests.",
    "stack": ["MongoDB", "Express", "React", "Node.js"],
    "status": "active",
    "createdAt": "2026-04-23T10:00:00.000Z",
    "updatedAt": "2026-04-23T10:00:00.000Z"
  }
]
```

### GET /boilerplates/:id

Returns one boilerplate by MongoDB id.

Response `200 OK`:

```json
{
  "_id": "6646f7966327d5ad7bb7d852",
  "name": "MERN Starter",
  "description": "Layered full-stack starter with validation and tests.",
  "stack": ["MongoDB", "Express", "React", "Node.js"],
  "status": "active",
  "createdAt": "2026-04-23T10:00:00.000Z",
  "updatedAt": "2026-04-23T10:00:00.000Z"
}
```

Not found response `404 Not Found`:

```json
{
  "message": "Boilerplate not found",
  "details": null
}
```

### POST /boilerplates

Creates a boilerplate.

Request body:

```json
{
  "name": "MERN Starter",
  "description": "Layered full-stack starter with validation and tests.",
  "stack": ["MongoDB", "Express", "React", "Node.js"],
  "status": "active"
}
```

Response `201 Created`:

```json
{
  "_id": "6646f7966327d5ad7bb7d852",
  "name": "MERN Starter",
  "description": "Layered full-stack starter with validation and tests.",
  "stack": ["MongoDB", "Express", "React", "Node.js"],
  "status": "active",
  "createdAt": "2026-04-23T10:00:00.000Z",
  "updatedAt": "2026-04-23T10:00:00.000Z"
}
```

Validation failure response `400 Bad Request`: see Validation errors.

### PATCH /boilerplates/:id

Partially updates a boilerplate.

Request body (example):

```json
{
  "status": "archived"
}
```

Response `200 OK`:

```json
{
  "_id": "6646f7966327d5ad7bb7d852",
  "name": "MERN Starter",
  "description": "Layered full-stack starter with validation and tests.",
  "stack": ["MongoDB", "Express", "React", "Node.js"],
  "status": "archived",
  "createdAt": "2026-04-23T10:00:00.000Z",
  "updatedAt": "2026-04-23T12:00:00.000Z"
}
```

Not found response `404 Not Found`: see GET by id.

### DELETE /boilerplates/:id

Deletes a boilerplate.

Response `204 No Content`.

Not found response `404 Not Found`: see GET by id.

## CORS and Security

- `helmet` is enabled globally
- CORS origin is controlled by `CORS_ORIGIN` environment variable
- JSON parser is enabled globally (`express.json()`)

## Contract Notes

- Frontend type definitions currently expect `id` while API returns `_id`.
- For production hardening, normalize id shape across backend and frontend contracts to avoid client drift.
