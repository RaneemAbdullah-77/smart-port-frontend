# Smart Port — API Documentation

## Contents

1. [Introduction and API Overview](#1-introduction-and-api-overview)
2. [Base URL and Authentication](#2-base-url-and-authentication)
3. [Common Response Structure](#3-common-response-structure)
4. [Dynamic Table Architecture](#4-dynamic-table-architecture)
5. [Metadata Specification](#5-metadata-specification)
6. [Filtering](#6-filtering)
7. [Pagination and Sorting](#7-pagination-and-sorting)
8. [Lookup Codes](#8-lookup-codes)
9. [Employees API](#9-employees-api)
10. [Vessels API](#10-vessels-api)
11. [Berths API](#11-berths-api)
12. [Containers API](#12-containers-api)
13. [Incoming Notifications API](#13-incoming-notifications-api)
14. [Outgoing Notifications API](#14-outgoing-notifications-api)
15. [Employee Invitation Flow](#15-employee-invitation-flow)
16. [Error Response Handling](#16-error-response-handling)
17. [Frontend Integration Examples](#17-frontend-integration-examples)
18. [Complete Endpoint Reference](#18-complete-endpoint-reference)

---

## 1. Introduction and API Overview

This document is the API integration contract between the Smart Port backend and the React/TypeScript frontend. It covers six modules: Employees, Vessels, Berths, Containers, Incoming Notifications and Outgoing Notifications.

- Each module offers list, create (invitation for employees), get, update and delete operations.
- All list endpoints return the same structure, driven by column and filter metadata.
- Lookup fields are exchanged as string codes.
- **Not specified** means the contract does not define the detail. Do not rely on an assumed behavior.
- Text in angle brackets, such as `<vessel type code>`, is a placeholder. Replace it with a value supplied by the API.
- Other sample values are illustrative.

## 2. Base URL and Authentication

| Item | Value |
|---|---|
| Base URL | `http://localhost:5000` |
| Route prefix | `/api` |
| Content type | `application/json` |
| Authentication header | `Authorization: Bearer <access_token>` |

Keep the base URL in one environment variable. Send the access token with every request in this document. Role and permission requirements per endpoint are not specified. Login and token refresh are covered by the authentication documentation.

## 3. Common Response Structure

```json
{
  "success": true,
  "messages": null,
  "result": {}
}
```

| Property | Type | Description |
|---|---|---|
| `success` | boolean | Whether the operation succeeded |
| `messages` | string or null | Optional message. The invitation response omits it |
| `result` | object or null | Payload |

A list `result` has four parts:

| Property | Description |
|---|---|
| `paging` | Pagination state |
| `meta_data` | Column definitions |
| `filters` | Filter definitions |
| `items` | Rows |

```json
{
  "success": true,
  "messages": null,
  "result": {
    "paging": { "page": 0, "size": 10, "total_items": 1, "total_pages": 1, "has_next": false, "has_previous": false },
    "meta_data": [
      { "secondary_code": "vesselName", "name": "Vessel Name", "type": "STRING", "order": 1, "is_public": 1, "sortable": true }
    ],
    "filters": [
      {
        "field": "vesselStatus",
        "label": "Vessel Status",
        "type": "string",
        "options": [
          { "value": "AVAILABLE", "label": "Available" },
          { "value": "UNDER_MAINTENANCE", "label": "Under Maintenance" }
        ]
      }
    ],
    "items": [
      { "vesselId": 1, "vesselName": "Ever Given", "vesselStatus": "AVAILABLE", "imoNumber": "1234567" }
    ]
  }
}
```

## 4. Dynamic Table Architecture

One reusable Dynamic Table component serves all six modules. Column definitions are never hardcoded per module.

1. Call the module's list endpoint.
2. Read `result.meta_data`.
3. Keep entries where `is_public = 1`.
4. Sort them by `order`, ascending.
5. Generate the table columns.
6. Read each cell from the item using `secondary_code`.
7. Generate filter controls from `result.filters`.
8. Enable column sorting only where `sortable` is `true`.
9. Send the pagination, sorting and filter query parameters.

The only per-module settings are the endpoint path and the ID property used as the row key.

The metadata describes list tables only. It does not define forms, detail pages, row actions or permissions.

## 5. Metadata Specification

| Property | Type | Description |
|---|---|---|
| `secondary_code` | string | Exact property name used to read the value in each item |
| `name` | string | Column title |
| `type` | string | Data type of the column |
| `order` | integer | Display order, ascending |
| `is_public` | integer | `1` shows the column; `0` hides it |
| `sortable` | boolean | Whether the column can be sorted |

- Properties in `items` without a metadata entry are not displayed.
- `is_public = 0` controls table visibility only. It is not authorization or data security.
- The documented `type` value is `STRING`; other values are not specified. Render unrecognized types as plain text.

## 6. Filtering

| Property | Type | Description |
|---|---|---|
| `field` | string | Exact name of the filter, used as the query parameter |
| `label` | string | Display label |
| `type` | string | Filter type. The documented value is `string` |
| `options` | array | Available options, when applicable; each has `value` and `label` |

```http
GET /api/vessels?page=0&size=10&vesselStatus=AVAILABLE
Authorization: Bearer <access_token>
```

- Build controls from `result.filters`: a select when options are present, otherwise a text input.
- Send `value`, display `label`.
- Omit empty filters.
- Return to `page=0` when a filter or search term changes.
- Other filter types, multiple selection, ranges and how filters combine are not specified.

## 7. Pagination and Sorting

| Parameter | Type | Default | Description |
|---|---|---|---|
| `page` | integer | `0` | Zero-based page index |
| `size` | integer | `10` | Page size |
| `sortBy` | string | `createdAt` | Property name, taken from a sortable `secondary_code` |
| `direction` | string | `desc` | `asc` or `desc` |
| `search` | string | — | Optional search text |

| `paging` property | Type | Description |
|---|---|---|
| `page` | integer | Current zero-based page |
| `size` | integer | Page size |
| `total_items` | integer | Matching records |
| `total_pages` | integer | Number of pages |
| `has_next` | boolean | A next page exists |
| `has_previous` | boolean | A previous page exists |

Show `page + 1` to users and send the zero-based value to the API. Maximum page size, searched fields and out-of-range page behavior are not specified.

## 8. Lookup Codes

Lookup fields are string codes in requests and responses, not integer IDs. References to records, such as `voyageId`, `senderPartyId` and `beneficiaryPartyIds`, remain integer IDs.

| Field | Code | Label |
|---|---|---|
| `vesselStatus` | `AVAILABLE` | Available |
| `vesselStatus` | `UNDER_MAINTENANCE` | Under Maintenance |
| `vesselStatus` | `ACTIVE` | Not specified |
| `berthStatus` | `OCCUPIED` | Not specified |
| `containerStatus` | `AVAILABLE` | Not specified |
| Invitation `status` | `PENDING`, `ACTIVE` | Not specified |
| `accountStatus` | `ACTIVE` | Not specified |

This table lists the documented codes and may not be the complete set. Codes for `vesselType`, `berthType`, `containerType`, `containerSize`, `notificationType`, notification `status`, `department`, `jobTitle`, `shift` and `employeeStatus` are not specified. Obtain available values from `result.filters[].options`, and do not hardcode them.

---

## 9. Employees API

`userId` and `accountStatus` must not be sent in updates. Account status and employment status are separate values.

### 9.1 List employees

| Property | Value |
|---|---|
| Method | `GET` |
| URL | `http://localhost:5000/api/employees` |
| Authentication | Bearer token |
| Path parameters | None |
| Query parameters | `page`, `size`, `sortBy`, `direction`, `search` (see [Pagination and Sorting](#7-pagination-and-sorting)) and the filters below |
| Request body | None |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

| Filter | Query parameter | Value |
|---|---|---|
| Department | `department` | string code |
| Job title | `jobTitle` | string code |
| Shift | `shift` | string code |
| Employment status | `employeeStatus` | string code |
| Account status | `accountStatus` | string code |

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "paging": {
      "page": 0,
      "size": 10,
      "total_items": 1,
      "total_pages": 1,
      "has_next": false,
      "has_previous": false
    },
    "meta_data": [
      {
        "secondary_code": "firstName",
        "name": "First Name",
        "type": "STRING",
        "order": 1,
        "is_public": 1,
        "sortable": true
      }
    ],
    "filters": [],
    "items": [
      {
        "userId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
        "firstName": "Ali",
        "lastName": "Hassan",
        "employeeNumber": "EMP-100",
        "department": "<department code>",
        "jobTitle": "<job title code>",
        "shift": "<shift code>",
        "employeeStatus": "<employment status code>",
        "phone": "01000000000",
        "alternatePhone": "01100000000",
        "joiningDate": "2026-01-15",
        "accountStatus": "ACTIVE",
        "version": 0,
        "createdAt": "2026-12-23T09:03:13.323Z",
        "updatedAt": "2026-12-23T09:03:13.323Z"
      }
    ]
  }
}
```

### 9.2 Invite employee

| Property | Value |
|---|---|
| Method | `POST` |
| URL | `http://localhost:5000/api/employees` |
| Authentication | Bearer token |
| Path parameters | None |
| Query parameters | None |
| Request body | Invitation |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

| Field | Type | Required | Constraints |
|---|---|---|---|
| `firstName` | string | Yes | Maximum 100 characters |
| `lastName` | string | Yes | Maximum 100 characters |
| `email` | string | Yes | Valid email, maximum 255 characters |

Request:

```json
{
  "firstName": "Ali",
  "lastName": "Hassan",
  "email": "ali@example.com"
}
```

Response:

```json
{
  "success": true,
  "result": {
    "userId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "status": "PENDING"
  }
}
```

See [Employee Invitation Flow](#15-employee-invitation-flow).

### 9.3 Get employee

| Property | Value |
|---|---|
| Method | `GET` |
| URL | `http://localhost:5000/api/employees/{id}` |
| Authentication | Bearer token |
| Path parameters | `id` (UUID string, required) |
| Query parameters | None |
| Request body | None |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "userId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "firstName": "Ali",
    "lastName": "Hassan",
    "employeeNumber": "EMP-100",
    "department": "<department code>",
    "jobTitle": "<job title code>",
    "shift": "<shift code>",
    "employeeStatus": "<employment status code>",
    "phone": "01000000000",
    "alternatePhone": "01100000000",
    "joiningDate": "2026-01-15",
    "accountStatus": "ACTIVE",
    "version": 0,
    "createdAt": "2026-12-23T09:03:13.323Z",
    "updatedAt": "2026-12-23T09:03:13.323Z"
  }
}
```

### 9.4 Update employee

| Property | Value |
|---|---|
| Method | `PUT` |
| URL | `http://localhost:5000/api/employees/{id}` |
| Authentication | Bearer token |
| Path parameters | `id` (UUID string, required) |
| Query parameters | None |
| Request body | Employees fields |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

| Field | Type | Required | Description / constraints |
|---|---|---|---|
| `firstName` | string | No | — |
| `lastName` | string | No | — |
| `employeeNumber` | string | No | — |
| `department` | string code | No | Lookup |
| `jobTitle` | string code | No | Lookup |
| `shift` | string code | No | Lookup |
| `employeeStatus` | string code | No | Employment status |
| `phone` | string | No | — |
| `alternatePhone` | string | No | — |
| `joiningDate` | date | No | `YYYY-MM-DD` |

Whether PUT replaces the whole record or only the supplied fields is not specified, so send the complete object. Whether `version` must be sent is not specified.

Request:

```json
{
  "firstName": "Ali",
  "lastName": "Hassan",
  "employeeNumber": "EMP-100",
  "department": "<department code>",
  "jobTitle": "<job title code>",
  "shift": "<shift code>",
  "employeeStatus": "<employment status code>",
  "phone": "01000000000",
  "alternatePhone": "01100000000",
  "joiningDate": "2026-01-15"
}
```

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "userId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "firstName": "Ali",
    "lastName": "Hassan",
    "employeeNumber": "EMP-100",
    "department": "<department code>",
    "jobTitle": "<job title code>",
    "shift": "<shift code>",
    "employeeStatus": "<employment status code>",
    "phone": "01000000000",
    "alternatePhone": "01100000000",
    "joiningDate": "2026-01-15",
    "accountStatus": "ACTIVE",
    "version": 0,
    "createdAt": "2026-12-23T09:03:13.323Z",
    "updatedAt": "2026-12-23T09:03:13.323Z"
  }
}
```

### 9.5 Delete employee

| Property | Value |
|---|---|
| Method | `DELETE` |
| URL | `http://localhost:5000/api/employees/{id}` |
| Authentication | Bearer token |
| Path parameters | `id` (UUID string, required) |
| Query parameters | None |
| Request body | None |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

Restrictions: Not specified. Check `success`. The content of `result` is not specified.

Response:

```json
{
  "success": true,
  "messages": null,
  "result": null
}
```

---

## 10. Vessels API

### 10.1 List vessels

| Property | Value |
|---|---|
| Method | `GET` |
| URL | `http://localhost:5000/api/vessels` |
| Authentication | Bearer token |
| Path parameters | None |
| Query parameters | `page`, `size`, `sortBy`, `direction`, `search` (see [Pagination and Sorting](#7-pagination-and-sorting)) and the filters below |
| Request body | None |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

| Filter | Query parameter | Value |
|---|---|---|
| Vessel type | Value of `filters[].field` | string code |
| Vessel status | `vesselStatus` | string code |

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "paging": {
      "page": 0,
      "size": 10,
      "total_items": 1,
      "total_pages": 1,
      "has_next": false,
      "has_previous": false
    },
    "meta_data": [
      {
        "secondary_code": "vesselName",
        "name": "Vessel Name",
        "type": "STRING",
        "order": 1,
        "is_public": 1,
        "sortable": true
      }
    ],
    "filters": [],
    "items": [
      {
        "vesselId": 1,
        "imoNumber": "1234567",
        "vesselName": "Ever Given",
        "vesselType": "<vessel type code>",
        "vesselStatus": "AVAILABLE",
        "lengthM": 400,
        "draftM": 16,
        "grossTonnage": 220000,
        "version": 0,
        "createdAt": "2026-12-23T09:03:13.323Z",
        "updatedAt": "2026-12-23T09:03:13.323Z"
      }
    ]
  }
}
```

### 10.2 Create vessel

| Property | Value |
|---|---|
| Method | `POST` |
| URL | `http://localhost:5000/api/vessels` |
| Authentication | Bearer token |
| Path parameters | None |
| Query parameters | None |
| Request body | Vessels fields |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

| Field | Type | Required | Description / constraints |
|---|---|---|---|
| `imoNumber` | string | Yes | Exactly seven digits |
| `vesselName` | string | Yes | Maximum 200 characters |
| `vesselType` | string code | Yes | Lookup |
| `vesselStatus` | string code | Yes | Lookup |
| `lengthM` | number | No | Zero or greater; metres |
| `draftM` | number | No | Zero or greater; metres |
| `grossTonnage` | number | No | Zero or greater |

Request:

```json
{
  "imoNumber": "1234567",
  "vesselName": "Ever Given",
  "vesselType": "<vessel type code>",
  "vesselStatus": "AVAILABLE",
  "lengthM": 400,
  "draftM": 16,
  "grossTonnage": 220000
}
```

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "vesselId": 1,
    "imoNumber": "1234567",
    "vesselName": "Ever Given",
    "vesselType": "<vessel type code>",
    "vesselStatus": "AVAILABLE",
    "lengthM": 400,
    "draftM": 16,
    "grossTonnage": 220000,
    "version": 0,
    "createdAt": "2026-12-23T09:03:13.323Z",
    "updatedAt": "2026-12-23T09:03:13.323Z"
  }
}
```

### 10.3 Get vessel

| Property | Value |
|---|---|
| Method | `GET` |
| URL | `http://localhost:5000/api/vessels/{id}` |
| Authentication | Bearer token |
| Path parameters | `id` (integer, required) |
| Query parameters | None |
| Request body | None |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "vesselId": 1,
    "imoNumber": "1234567",
    "vesselName": "Ever Given",
    "vesselType": "<vessel type code>",
    "vesselStatus": "AVAILABLE",
    "lengthM": 400,
    "draftM": 16,
    "grossTonnage": 220000,
    "version": 0,
    "createdAt": "2026-12-23T09:03:13.323Z",
    "updatedAt": "2026-12-23T09:03:13.323Z"
  }
}
```

### 10.4 Update vessel

| Property | Value |
|---|---|
| Method | `PUT` |
| URL | `http://localhost:5000/api/vessels/{id}` |
| Authentication | Bearer token |
| Path parameters | `id` (integer, required) |
| Query parameters | None |
| Request body | Vessels fields |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

Fields and constraints are the same as in the create request.

Whether PUT replaces the whole record or only the supplied fields is not specified, so send the complete object. Whether `version` must be sent is not specified.

Request:

```json
{
  "imoNumber": "1234567",
  "vesselName": "Ever Given",
  "vesselType": "<vessel type code>",
  "vesselStatus": "AVAILABLE",
  "lengthM": 400,
  "draftM": 16,
  "grossTonnage": 220000
}
```

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "vesselId": 1,
    "imoNumber": "1234567",
    "vesselName": "Ever Given",
    "vesselType": "<vessel type code>",
    "vesselStatus": "AVAILABLE",
    "lengthM": 400,
    "draftM": 16,
    "grossTonnage": 220000,
    "version": 0,
    "createdAt": "2026-12-23T09:03:13.323Z",
    "updatedAt": "2026-12-23T09:03:13.323Z"
  }
}
```

### 10.5 Delete vessel

| Property | Value |
|---|---|
| Method | `DELETE` |
| URL | `http://localhost:5000/api/vessels/{id}` |
| Authentication | Bearer token |
| Path parameters | `id` (integer, required) |
| Query parameters | None |
| Request body | None |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

A vessel associated with voyages may not be deletable. Check `success`. The content of `result` is not specified.

Response:

```json
{
  "success": true,
  "messages": null,
  "result": null
}
```

---

## 11. Berths API

### 11.1 List berths

| Property | Value |
|---|---|
| Method | `GET` |
| URL | `http://localhost:5000/api/berths` |
| Authentication | Bearer token |
| Path parameters | None |
| Query parameters | `page`, `size`, `sortBy`, `direction`, `search` (see [Pagination and Sorting](#7-pagination-and-sorting)) and the filters below |
| Request body | None |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

| Filter | Query parameter | Value |
|---|---|---|
| Berth type | Value of `filters[].field` | string code |
| Berth status | `berthStatus` | string code |

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "paging": {
      "page": 0,
      "size": 10,
      "total_items": 1,
      "total_pages": 1,
      "has_next": false,
      "has_previous": false
    },
    "meta_data": [
      {
        "secondary_code": "berthNumber",
        "name": "Berth Number",
        "type": "STRING",
        "order": 1,
        "is_public": 1,
        "sortable": true
      }
    ],
    "filters": [],
    "items": [
      {
        "berthId": 1,
        "berthNumber": "B-01",
        "berthType": "<berth type code>",
        "berthStatus": "OCCUPIED",
        "lengthM": 350,
        "depthM": 16.5,
        "version": 0,
        "createdAt": "2026-12-23T09:03:13.323Z",
        "updatedAt": "2026-12-23T09:03:13.323Z"
      }
    ]
  }
}
```

### 11.2 Create berth

| Property | Value |
|---|---|
| Method | `POST` |
| URL | `http://localhost:5000/api/berths` |
| Authentication | Bearer token |
| Path parameters | None |
| Query parameters | None |
| Request body | Berths fields |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

| Field | Type | Required | Description / constraints |
|---|---|---|---|
| `berthNumber` | string | Yes | Maximum 30 characters |
| `berthType` | string code | Yes | Lookup |
| `berthStatus` | string code | Yes | Lookup |
| `lengthM` | number | No | Zero or greater; metres |
| `depthM` | number | No | Zero or greater; metres |

Request:

```json
{
  "berthNumber": "B-01",
  "berthType": "<berth type code>",
  "berthStatus": "OCCUPIED",
  "lengthM": 350,
  "depthM": 16.5
}
```

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "berthId": 1,
    "berthNumber": "B-01",
    "berthType": "<berth type code>",
    "berthStatus": "OCCUPIED",
    "lengthM": 350,
    "depthM": 16.5,
    "version": 0,
    "createdAt": "2026-12-23T09:03:13.323Z",
    "updatedAt": "2026-12-23T09:03:13.323Z"
  }
}
```

### 11.3 Get berth

| Property | Value |
|---|---|
| Method | `GET` |
| URL | `http://localhost:5000/api/berths/{id}` |
| Authentication | Bearer token |
| Path parameters | `id` (integer, required) |
| Query parameters | None |
| Request body | None |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "berthId": 1,
    "berthNumber": "B-01",
    "berthType": "<berth type code>",
    "berthStatus": "OCCUPIED",
    "lengthM": 350,
    "depthM": 16.5,
    "version": 0,
    "createdAt": "2026-12-23T09:03:13.323Z",
    "updatedAt": "2026-12-23T09:03:13.323Z"
  }
}
```

### 11.4 Update berth

| Property | Value |
|---|---|
| Method | `PUT` |
| URL | `http://localhost:5000/api/berths/{id}` |
| Authentication | Bearer token |
| Path parameters | `id` (integer, required) |
| Query parameters | None |
| Request body | Berths fields |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

Fields and constraints are the same as in the create request.

Whether PUT replaces the whole record or only the supplied fields is not specified, so send the complete object. Whether `version` must be sent is not specified.

Request:

```json
{
  "berthNumber": "B-01",
  "berthType": "<berth type code>",
  "berthStatus": "OCCUPIED",
  "lengthM": 350,
  "depthM": 16.5
}
```

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "berthId": 1,
    "berthNumber": "B-01",
    "berthType": "<berth type code>",
    "berthStatus": "OCCUPIED",
    "lengthM": 350,
    "depthM": 16.5,
    "version": 0,
    "createdAt": "2026-12-23T09:03:13.323Z",
    "updatedAt": "2026-12-23T09:03:13.323Z"
  }
}
```

### 11.5 Delete berth

| Property | Value |
|---|---|
| Method | `DELETE` |
| URL | `http://localhost:5000/api/berths/{id}` |
| Authentication | Bearer token |
| Path parameters | `id` (integer, required) |
| Query parameters | None |
| Request body | None |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

A berth with berth assignments may not be deletable. Check `success`. The content of `result` is not specified.

Response:

```json
{
  "success": true,
  "messages": null,
  "result": null
}
```

---

## 12. Containers API

### 12.1 List containers

| Property | Value |
|---|---|
| Method | `GET` |
| URL | `http://localhost:5000/api/containers` |
| Authentication | Bearer token |
| Path parameters | None |
| Query parameters | `page`, `size`, `sortBy`, `direction`, `search` (see [Pagination and Sorting](#7-pagination-and-sorting)) and the filters below |
| Request body | None |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

| Filter | Query parameter | Value |
|---|---|---|
| Container type | Value of `filters[].field` | string code |
| Container size | Value of `filters[].field` | string code |
| Container status | `containerStatus` | string code |

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "paging": {
      "page": 0,
      "size": 10,
      "total_items": 1,
      "total_pages": 1,
      "has_next": false,
      "has_previous": false
    },
    "meta_data": [
      {
        "secondary_code": "containerNumber",
        "name": "Container Number",
        "type": "STRING",
        "order": 1,
        "is_public": 1,
        "sortable": true
      }
    ],
    "filters": [],
    "items": [
      {
        "containerId": 1,
        "containerNumber": "MSCU1234567",
        "containerType": "<container type code>",
        "containerSize": "<container size code>",
        "containerStatus": "AVAILABLE",
        "version": 0,
        "createdAt": "2026-12-23T09:03:13.323Z",
        "updatedAt": "2026-12-23T09:03:13.323Z"
      }
    ]
  }
}
```

### 12.2 Create container

| Property | Value |
|---|---|
| Method | `POST` |
| URL | `http://localhost:5000/api/containers` |
| Authentication | Bearer token |
| Path parameters | None |
| Query parameters | None |
| Request body | Containers fields |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

| Field | Type | Required | Description / constraints |
|---|---|---|---|
| `containerNumber` | string | Yes | Maximum 20 characters |
| `containerType` | string code | Yes | Lookup |
| `containerSize` | string code | Yes | Lookup |
| `containerStatus` | string code | Yes | Lookup |

Request:

```json
{
  "containerNumber": "MSCU1234567",
  "containerType": "<container type code>",
  "containerSize": "<container size code>",
  "containerStatus": "AVAILABLE"
}
```

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "containerId": 1,
    "containerNumber": "MSCU1234567",
    "containerType": "<container type code>",
    "containerSize": "<container size code>",
    "containerStatus": "AVAILABLE",
    "version": 0,
    "createdAt": "2026-12-23T09:03:13.323Z",
    "updatedAt": "2026-12-23T09:03:13.323Z"
  }
}
```

### 12.3 Get container

| Property | Value |
|---|---|
| Method | `GET` |
| URL | `http://localhost:5000/api/containers/{id}` |
| Authentication | Bearer token |
| Path parameters | `id` (integer, required) |
| Query parameters | None |
| Request body | None |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "containerId": 1,
    "containerNumber": "MSCU1234567",
    "containerType": "<container type code>",
    "containerSize": "<container size code>",
    "containerStatus": "AVAILABLE",
    "version": 0,
    "createdAt": "2026-12-23T09:03:13.323Z",
    "updatedAt": "2026-12-23T09:03:13.323Z"
  }
}
```

### 12.4 Update container

| Property | Value |
|---|---|
| Method | `PUT` |
| URL | `http://localhost:5000/api/containers/{id}` |
| Authentication | Bearer token |
| Path parameters | `id` (integer, required) |
| Query parameters | None |
| Request body | Containers fields |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

Fields and constraints are the same as in the create request. Required markers apply to create; for update they are not specified.

Whether PUT replaces the whole record or only the supplied fields is not specified, so send the complete object. Whether `version` must be sent is not specified.

Request:

```json
{
  "containerNumber": "MSCU1234567",
  "containerType": "<container type code>",
  "containerSize": "<container size code>",
  "containerStatus": "AVAILABLE"
}
```

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "containerId": 1,
    "containerNumber": "MSCU1234567",
    "containerType": "<container type code>",
    "containerSize": "<container size code>",
    "containerStatus": "AVAILABLE",
    "version": 0,
    "createdAt": "2026-12-23T09:03:13.323Z",
    "updatedAt": "2026-12-23T09:03:13.323Z"
  }
}
```

### 12.5 Delete container

| Property | Value |
|---|---|
| Method | `DELETE` |
| URL | `http://localhost:5000/api/containers/{id}` |
| Authentication | Bearer token |
| Path parameters | `id` (integer, required) |
| Query parameters | None |
| Request body | None |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

A container associated with container movements may not be deletable. Check `success`. The content of `result` is not specified.

Response:

```json
{
  "success": true,
  "messages": null,
  "result": null
}
```

---

## 13. Incoming Notifications API

### 13.1 List incoming notifications

| Property | Value |
|---|---|
| Method | `GET` |
| URL | `http://localhost:5000/api/notifications/incoming` |
| Authentication | Bearer token |
| Path parameters | None |
| Query parameters | `page`, `size`, `sortBy`, `direction`, `search` (see [Pagination and Sorting](#7-pagination-and-sorting)) and the filters below |
| Request body | None |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

| Filter | Query parameter | Value |
|---|---|---|
| Notification type | Value of `filters[].field` | string code |
| Sender party | Value of `filters[].field` | integer ID |
| Voyage | Value of `filters[].field` | integer ID |
| Status | Value of `filters[].field` | string code |

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "paging": {
      "page": 0,
      "size": 10,
      "total_items": 1,
      "total_pages": 1,
      "has_next": false,
      "has_previous": false
    },
    "meta_data": [
      {
        "secondary_code": "notificationNumber",
        "name": "Notification Number",
        "type": "STRING",
        "order": 1,
        "is_public": 1,
        "sortable": true
      }
    ],
    "filters": [],
    "items": [
      {
        "incomingNotificationId": 1,
        "notificationNumber": "IN-2026-001",
        "notificationType": "<notification type code>",
        "senderPartyId": 1,
        "voyageId": 1,
        "status": "<status code>",
        "sentAt": "2026-12-23T10:00:00+02:00",
        "notificationTypeName": "<type name>",
        "senderPartyName": "<party name>",
        "statusName": "<status name>",
        "createdAt": "2026-12-23T09:03:13.323Z",
        "updatedAt": "2026-12-23T09:03:13.323Z"
      }
    ]
  }
}
```

### 13.2 Create incoming notification

| Property | Value |
|---|---|
| Method | `POST` |
| URL | `http://localhost:5000/api/notifications/incoming` |
| Authentication | Bearer token |
| Path parameters | None |
| Query parameters | None |
| Request body | Incoming Notifications fields |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

| Field | Type | Required | Description / constraints |
|---|---|---|---|
| `notificationNumber` | string | No | Maximum 50 characters |
| `notificationType` | string code | No | Lookup |
| `senderPartyId` | integer | No | Party ID |
| `voyageId` | integer | No | Voyage ID |
| `status` | string code | No | Lookup |
| `sentAt` | date-time | No | ISO 8601 with offset |

Request:

```json
{
  "notificationNumber": "IN-2026-001",
  "notificationType": "<notification type code>",
  "senderPartyId": 1,
  "voyageId": 1,
  "status": "<status code>",
  "sentAt": "2026-12-23T10:00:00+02:00"
}
```

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "incomingNotificationId": 1,
    "notificationNumber": "IN-2026-001",
    "notificationType": "<notification type code>",
    "senderPartyId": 1,
    "voyageId": 1,
    "status": "<status code>",
    "sentAt": "2026-12-23T10:00:00+02:00",
    "notificationTypeName": "<type name>",
    "senderPartyName": "<party name>",
    "statusName": "<status name>",
    "createdAt": "2026-12-23T09:03:13.323Z",
    "updatedAt": "2026-12-23T09:03:13.323Z"
  }
}
```

### 13.3 Get incoming notification

| Property | Value |
|---|---|
| Method | `GET` |
| URL | `http://localhost:5000/api/notifications/incoming/{id}` |
| Authentication | Bearer token |
| Path parameters | `id` (integer, required) |
| Query parameters | None |
| Request body | None |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "incomingNotificationId": 1,
    "notificationNumber": "IN-2026-001",
    "notificationType": "<notification type code>",
    "senderPartyId": 1,
    "voyageId": 1,
    "status": "<status code>",
    "sentAt": "2026-12-23T10:00:00+02:00",
    "notificationTypeName": "<type name>",
    "senderPartyName": "<party name>",
    "statusName": "<status name>",
    "createdAt": "2026-12-23T09:03:13.323Z",
    "updatedAt": "2026-12-23T09:03:13.323Z"
  }
}
```

### 13.4 Update incoming notification

| Property | Value |
|---|---|
| Method | `PUT` |
| URL | `http://localhost:5000/api/notifications/incoming/{id}` |
| Authentication | Bearer token |
| Path parameters | `id` (integer, required) |
| Query parameters | None |
| Request body | Incoming Notifications fields |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

Fields and constraints are the same as in the create request.

Whether PUT replaces the whole record or only the supplied fields is not specified, so send the complete object.

Request:

```json
{
  "notificationNumber": "IN-2026-001",
  "notificationType": "<notification type code>",
  "senderPartyId": 1,
  "voyageId": 1,
  "status": "<status code>",
  "sentAt": "2026-12-23T10:00:00+02:00"
}
```

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "incomingNotificationId": 1,
    "notificationNumber": "IN-2026-001",
    "notificationType": "<notification type code>",
    "senderPartyId": 1,
    "voyageId": 1,
    "status": "<status code>",
    "sentAt": "2026-12-23T10:00:00+02:00",
    "notificationTypeName": "<type name>",
    "senderPartyName": "<party name>",
    "statusName": "<status name>",
    "createdAt": "2026-12-23T09:03:13.323Z",
    "updatedAt": "2026-12-23T09:03:13.323Z"
  }
}
```

### 13.5 Delete incoming notification

| Property | Value |
|---|---|
| Method | `DELETE` |
| URL | `http://localhost:5000/api/notifications/incoming/{id}` |
| Authentication | Bearer token |
| Path parameters | `id` (integer, required) |
| Query parameters | None |
| Request body | None |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

A notification with status history may not be deletable. Check `success`. The content of `result` is not specified.

Response:

```json
{
  "success": true,
  "messages": null,
  "result": null
}
```

---

## 14. Outgoing Notifications API

The structure of each `beneficiaries` item is not specified.

### 14.1 List outgoing notifications

| Property | Value |
|---|---|
| Method | `GET` |
| URL | `http://localhost:5000/api/notifications/outgoing` |
| Authentication | Bearer token |
| Path parameters | None |
| Query parameters | `page`, `size`, `sortBy`, `direction`, `search` (see [Pagination and Sorting](#7-pagination-and-sorting)) and the filters below |
| Request body | None |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

| Filter | Query parameter | Value |
|---|---|---|
| Notification type | Value of `filters[].field` | string code |
| Voyage | Value of `filters[].field` | integer ID |
| Status | Value of `filters[].field` | string code |

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "paging": {
      "page": 0,
      "size": 10,
      "total_items": 1,
      "total_pages": 1,
      "has_next": false,
      "has_previous": false
    },
    "meta_data": [
      {
        "secondary_code": "notificationNumber",
        "name": "Notification Number",
        "type": "STRING",
        "order": 1,
        "is_public": 1,
        "sortable": true
      }
    ],
    "filters": [],
    "items": [
      {
        "outgoingNotificationId": 1,
        "notificationNumber": "OUT-2026-001",
        "notificationType": "<notification type code>",
        "voyageId": 1,
        "status": "<status code>",
        "sentAt": "2026-12-23T10:00:00+02:00",
        "notificationTypeName": "<type name>",
        "statusName": "<status name>",
        "beneficiaries": [],
        "createdAt": "2026-12-23T09:03:13.323Z",
        "updatedAt": "2026-12-23T09:03:13.323Z"
      }
    ]
  }
}
```

### 14.2 Create outgoing notification

| Property | Value |
|---|---|
| Method | `POST` |
| URL | `http://localhost:5000/api/notifications/outgoing` |
| Authentication | Bearer token |
| Path parameters | None |
| Query parameters | None |
| Request body | Outgoing Notifications fields |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

| Field | Type | Required | Description / constraints |
|---|---|---|---|
| `notificationNumber` | string | No | Maximum 50 characters |
| `notificationType` | string code | No | Lookup |
| `voyageId` | integer | No | Voyage ID |
| `status` | string code | No | Lookup |
| `sentAt` | date-time | No | ISO 8601 with offset |
| `beneficiaryPartyIds` | integer[] | No | Party IDs |

Request:

```json
{
  "notificationNumber": "OUT-2026-001",
  "notificationType": "<notification type code>",
  "voyageId": 1,
  "status": "<status code>",
  "sentAt": "2026-12-23T10:00:00+02:00",
  "beneficiaryPartyIds": [
    1,
    2
  ]
}
```

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "outgoingNotificationId": 1,
    "notificationNumber": "OUT-2026-001",
    "notificationType": "<notification type code>",
    "voyageId": 1,
    "status": "<status code>",
    "sentAt": "2026-12-23T10:00:00+02:00",
    "notificationTypeName": "<type name>",
    "statusName": "<status name>",
    "beneficiaries": [],
    "createdAt": "2026-12-23T09:03:13.323Z",
    "updatedAt": "2026-12-23T09:03:13.323Z"
  }
}
```

### 14.3 Get outgoing notification

| Property | Value |
|---|---|
| Method | `GET` |
| URL | `http://localhost:5000/api/notifications/outgoing/{id}` |
| Authentication | Bearer token |
| Path parameters | `id` (integer, required) |
| Query parameters | None |
| Request body | None |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "outgoingNotificationId": 1,
    "notificationNumber": "OUT-2026-001",
    "notificationType": "<notification type code>",
    "voyageId": 1,
    "status": "<status code>",
    "sentAt": "2026-12-23T10:00:00+02:00",
    "notificationTypeName": "<type name>",
    "statusName": "<status name>",
    "beneficiaries": [],
    "createdAt": "2026-12-23T09:03:13.323Z",
    "updatedAt": "2026-12-23T09:03:13.323Z"
  }
}
```

### 14.4 Update outgoing notification

| Property | Value |
|---|---|
| Method | `PUT` |
| URL | `http://localhost:5000/api/notifications/outgoing/{id}` |
| Authentication | Bearer token |
| Path parameters | `id` (integer, required) |
| Query parameters | None |
| Request body | Outgoing Notifications fields |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

Fields and constraints are the same as in the create request.

Whether PUT replaces the whole record or only the supplied fields is not specified, so send the complete object.

Request:

```json
{
  "notificationNumber": "OUT-2026-001",
  "notificationType": "<notification type code>",
  "voyageId": 1,
  "status": "<status code>",
  "sentAt": "2026-12-23T10:00:00+02:00",
  "beneficiaryPartyIds": [
    1,
    2
  ]
}
```

Response:

```json
{
  "success": true,
  "messages": null,
  "result": {
    "outgoingNotificationId": 1,
    "notificationNumber": "OUT-2026-001",
    "notificationType": "<notification type code>",
    "voyageId": 1,
    "status": "<status code>",
    "sentAt": "2026-12-23T10:00:00+02:00",
    "notificationTypeName": "<type name>",
    "statusName": "<status name>",
    "beneficiaries": [],
    "createdAt": "2026-12-23T09:03:13.323Z",
    "updatedAt": "2026-12-23T09:03:13.323Z"
  }
}
```

### 14.5 Delete outgoing notification

| Property | Value |
|---|---|
| Method | `DELETE` |
| URL | `http://localhost:5000/api/notifications/outgoing/{id}` |
| Authentication | Bearer token |
| Path parameters | `id` (integer, required) |
| Query parameters | None |
| Request body | None |
| Success status | `200 OK` |
| Error responses | Not specified (see [Error Response Handling](#16-error-response-handling)) |

Restrictions: Not specified. Check `success`. The content of `result` is not specified.

Response:

```json
{
  "success": true,
  "messages": null,
  "result": null
}
```

---

## 15. Employee Invitation Flow

1. Submit `firstName`, `lastName` and `email` to `POST /api/employees`.
2. Read `result.userId` and `result.status`.
3. Show the invitation state.

```json
{
  "success": true,
  "result": {
    "userId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "status": "PENDING"
  }
}
```

| Value | Meaning | Where it appears |
|---|---|---|
| `status` | Invitation status: `PENDING` or `ACTIVE` | Invitation response |
| `accountStatus` | State of the user account | Employee record |
| `employeeStatus` | Employment status | Employee record |

These three are separate; do not derive one from another. To edit a profile, use `PUT /api/employees/{id}`, not the invitation endpoint.

## 16. Error Response Handling

The error body and the status codes for validation, authentication, permission, not-found and conflict errors are not specified.

Handle errors defensively:

- Treat any non-2xx HTTP status as a failure.
- Treat `success: false` as a failure.
- Show `messages` when it is a non-empty string; otherwise show a generic message.
- Do not assume an error body is JSON.

## 17. Frontend Integration Examples

### 17.1 Types and API client

```ts
export interface Paging {
  page: number;
  size: number;
  total_items: number;
  total_pages: number;
  has_next: boolean;
  has_previous: boolean;
}

export interface ColumnMeta {
  secondary_code: string;
  name: string;
  type: string;
  order: number;
  is_public: 0 | 1;
  sortable: boolean;
}

export interface FilterMeta {
  field: string;
  label: string;
  type: string;
  options?: { value: string; label: string }[] | null;
}

export type Row = Record<string, unknown>;

export interface ListResult {
  paging: Paging;
  meta_data: ColumnMeta[];
  filters: FilterMeta[];
  items: Row[];
}

export interface ApiResponse<T> {
  success: boolean;
  messages?: string | null;
  result: T;
}

export interface ListQuery {
  page: number;
  size: number;
  sortBy: string;
  direction: "asc" | "desc";
  search: string;
  filters: Record<string, string>;
}

export async function fetchList(
  baseUrl: string,
  path: string,
  query: ListQuery,
  token: string,
  signal?: AbortSignal,
): Promise<ListResult> {
  const { filters, ...common } = query;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...common, ...filters })) {
    if (value !== "") params.set(key, String(value));
  }

  const response = await fetch(`${baseUrl}${path}?${params}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    signal,
  });
  const body = (await response.json().catch(() => null)) as ApiResponse<ListResult> | null;
  if (!response.ok || !body?.success) {
    throw new Error(body?.messages || `Request failed (${response.status})`);
  }
  return body.result;
}
```

### 17.2 Reusable Dynamic Table

The example assumes the types above are saved in `api.ts`.

```tsx
import { useEffect, useState } from "react";
import { fetchList, type ListQuery, type ListResult } from "./api";

interface Props {
  baseUrl: string;
  path: string;
  rowKey: string;
  token: string;
}

const initialQuery: ListQuery = {
  page: 0,
  size: 10,
  sortBy: "createdAt",
  direction: "desc",
  search: "",
  filters: {},
};

export function DynamicTable({ baseUrl, path, rowKey, token }: Props) {
  const [query, setQuery] = useState<ListQuery>(initialQuery);
  const [data, setData] = useState<ListResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setError(null);
    fetchList(baseUrl, path, query, token, controller.signal)
      .then(setData)
      .catch((e: Error) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [baseUrl, path, query, token]);

  const columns = (data?.meta_data ?? [])
    .filter((c) => c.is_public === 1)
    .sort((a, b) => a.order - b.order);

  const setFilter = (field: string, value: string) =>
    setQuery((q) => ({ ...q, page: 0, filters: { ...q.filters, [field]: value } }));

  const sortByColumn = (code: string) =>
    setQuery((q) => ({
      ...q,
      page: 0,
      sortBy: code,
      direction: q.sortBy === code && q.direction === "asc" ? "desc" : "asc",
    }));

  if (error) {
    return (
      <div role="alert">
        {error} <button onClick={() => setQuery((q) => ({ ...q }))}>Retry</button>
      </div>
    );
  }
  if (!data) return <p>Loading…</p>;

  return (
    <div>
      <input
        aria-label="Search"
        placeholder="Search"
        value={query.search}
        onChange={(e) => setQuery((q) => ({ ...q, page: 0, search: e.target.value }))}
      />

      {data.filters.map((f) =>
        f.options?.length ? (
          <select
            key={f.field}
            aria-label={f.label}
            value={query.filters[f.field] ?? ""}
            onChange={(e) => setFilter(f.field, e.target.value)}
          >
            <option value="">{f.label}: All</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        ) : (
          <input
            key={f.field}
            aria-label={f.label}
            placeholder={f.label}
            value={query.filters[f.field] ?? ""}
            onChange={(e) => setFilter(f.field, e.target.value)}
          />
        ),
      )}

      {columns.length === 0 ? (
        <p>No columns configured.</p>
      ) : (
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.secondary_code}>
                  {c.sortable ? (
                    <button onClick={() => sortByColumn(c.secondary_code)}>{c.name}</button>
                  ) : (
                    c.name
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.items.map((row) => (
              <tr key={String(row[rowKey])}>
                {columns.map((c) => {
                  const raw = row[c.secondary_code];
                  const option = data.filters
                    .find((f) => f.field === c.secondary_code)
                    ?.options?.find((o) => o.value === raw);
                  return <td key={c.secondary_code}>{option?.label ?? String(raw ?? "—")}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {data.items.length === 0 && <p>No records.</p>}

      <button
        disabled={!data.paging.has_previous}
        onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))}
      >
        Previous
      </button>
      <span> Page {data.paging.page + 1} of {Math.max(data.paging.total_pages, 1)} </span>
      <button
        disabled={!data.paging.has_next}
        onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))}
      >
        Next
      </button>
    </div>
  );
}
```

### 17.3 Usage for all six modules

Use `key` so that query state resets when the module changes.

```tsx
const modules = {
  employees: { path: "/api/employees", rowKey: "userId" },
  vessels: { path: "/api/vessels", rowKey: "vesselId" },
  berths: { path: "/api/berths", rowKey: "berthId" },
  containers: { path: "/api/containers", rowKey: "containerId" },
  incoming: { path: "/api/notifications/incoming", rowKey: "incomingNotificationId" },
  outgoing: { path: "/api/notifications/outgoing", rowKey: "outgoingNotificationId" },
};

<DynamicTable key="vessels" baseUrl={BASE_URL} token={accessToken} {...modules.vessels} />;
```

---

## 18. Complete Endpoint Reference

All paths are relative to `http://localhost:5000`.

| Module | Method | Path | Purpose |
|---|---|---|---|
| Employees | `GET` | `/api/employees` | List |
| Employees | `POST` | `/api/employees` | Invite |
| Employees | `GET` | `/api/employees/{id}` | Get one |
| Employees | `PUT` | `/api/employees/{id}` | Update |
| Employees | `DELETE` | `/api/employees/{id}` | Delete |
| Vessels | `GET` | `/api/vessels` | List |
| Vessels | `POST` | `/api/vessels` | Create |
| Vessels | `GET` | `/api/vessels/{id}` | Get one |
| Vessels | `PUT` | `/api/vessels/{id}` | Update |
| Vessels | `DELETE` | `/api/vessels/{id}` | Delete |
| Berths | `GET` | `/api/berths` | List |
| Berths | `POST` | `/api/berths` | Create |
| Berths | `GET` | `/api/berths/{id}` | Get one |
| Berths | `PUT` | `/api/berths/{id}` | Update |
| Berths | `DELETE` | `/api/berths/{id}` | Delete |
| Containers | `GET` | `/api/containers` | List |
| Containers | `POST` | `/api/containers` | Create |
| Containers | `GET` | `/api/containers/{id}` | Get one |
| Containers | `PUT` | `/api/containers/{id}` | Update |
| Containers | `DELETE` | `/api/containers/{id}` | Delete |
| Incoming Notifications | `GET` | `/api/notifications/incoming` | List |
| Incoming Notifications | `POST` | `/api/notifications/incoming` | Create |
| Incoming Notifications | `GET` | `/api/notifications/incoming/{id}` | Get one |
| Incoming Notifications | `PUT` | `/api/notifications/incoming/{id}` | Update |
| Incoming Notifications | `DELETE` | `/api/notifications/incoming/{id}` | Delete |
| Outgoing Notifications | `GET` | `/api/notifications/outgoing` | List |
| Outgoing Notifications | `POST` | `/api/notifications/outgoing` | Create |
| Outgoing Notifications | `GET` | `/api/notifications/outgoing/{id}` | Get one |
| Outgoing Notifications | `PUT` | `/api/notifications/outgoing/{id}` | Update |
| Outgoing Notifications | `DELETE` | `/api/notifications/outgoing/{id}` | Delete |
