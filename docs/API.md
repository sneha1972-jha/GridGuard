# GridGuard 2.0 — API Documentation

## 1. Overview

GridGuard provides REST APIs through two services:

| Service | Base URL | Technology |
|---|---|---|
| Backend | `http://localhost:8080` | Java, Spring Boot |
| ML Service | `http://localhost:8000` | Python, FastAPI |

All backend endpoints use the `/api` prefix. Request and response bodies are JSON unless stated otherwise.

**Browser access (CORS):** the backend accepts browser requests to `/api/**` only from `http://localhost:5173`, the Vite dev server. The allowed origins are set by `gridguard.cors.allowed-origins` in `backend/src/main/resources/application.properties`. Requests from tools such as Postman or curl are not affected.

**Success codes:** every successful create, read, or update returns **200 OK** with the resulting record. Every successful delete returns **204 No Content**.

## 2. Backend API Endpoints

### 2.1 System Health

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check backend availability |

Successful response (plain text, not JSON):

```text
GridGuard 2.0 Backend is Running!
```

### 2.2 Asset Management

Base path: `/api/assets`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/assets` | Retrieve all assets |
| GET | `/api/assets/{id}` | Retrieve an asset by ID (404 if missing) |
| POST | `/api/assets` | Create an asset |
| PUT | `/api/assets/{id}` | Update an asset (404 if missing) |
| DELETE | `/api/assets/{id}` | Delete an asset (204; 404 if missing; 409 if linked records exist) |

Asset fields:

| Field | Type | Description |
|---|---|---|
| id | Long | Database-generated identifier; any `id` in a create request is ignored |
| name | String | Asset name (required, maximum 100 characters) |
| type | String | Asset type (required) |
| location | String | Asset location (required) |
| status | String | Asset status (required) |

Values used by the frontend:

| Field | Values |
|---|---|
| type | `TRANSFORMER`, `MOTOR`, `PUMP`, `GENERATOR` |
| status | `ACTIVE`, `MAINTENANCE`, `INACTIVE` |

The backend does not restrict `type` or `status` to these values; it only requires them to be non-blank. Use the values above so that records display consistently in the dashboard.

Example — Create Asset:

```json
{
  "name": "Transformer-03",
  "type": "TRANSFORMER",
  "location": "Substation A",
  "status": "ACTIVE"
}
```

Validation:
- A blank or missing name, type, location, or status returns 400.
- A name longer than 100 characters returns 400.
- Deletion returns 409 while sensor readings, alerts, or maintenance records still refer to the asset. The message gives the count of each, and linked records are never deleted automatically.

### 2.3 Sensor Monitoring

Base path: `/api/sensors`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/sensors` | Retrieve all sensor readings |
| GET | `/api/sensors/{id}` | Retrieve a reading by ID (404 if missing) |
| POST | `/api/sensors` | Store a sensor reading |
| DELETE | `/api/sensors/{id}` | Delete a reading (204; 404 if missing) |

Example — Create Sensor Reading:

```json
{
  "temperature": 85.0,
  "vibration": 4.5,
  "pressure": 120.0,
  "asset": {
    "id": 1
  }
}
```

Sensor input fields (all required):

| Field | Type | Accepted range |
|---|---|---|
| temperature | Double | -50 to 200 °C |
| vibration | Double | 0 to 50 |
| pressure | Double | 0 to 300 |
| asset.id | Long | Existing asset ID |

- A missing value, a value outside its range, or a missing `asset` / `asset.id` returns 400 with a field-level `errors` map.
- An `asset.id` that does not exist returns 404.
- Any other fields in the request (`id`, `aiPrediction`, `anomalyScore`, `recordedAt`) are ignored.

The server generates:
- Reading ID
- Recorded timestamp (`recordedAt`)
- AI prediction (`aiPrediction`) and anomaly score (`anomalyScore`)

**Processing of a new reading:**
1. The reading is saved with its timestamp.
2. Threshold alerts are raised: temperature above 70 °C or vibration above 3.0. A value equal to a limit is not a breach.
3. The reading is sent to the ML service. The prediction and score are stored with the reading, and an `ANOMALY` raises an AI alert.

Automatic alerts have severity `WARNING` and status `ACTIVE`. Each asset has at most one active alert per type (temperature, vibration, AI). A new alert of a type is created only when no alert of that type is active for the asset.

**ML failures do not fail the request.** If the ML service is unavailable, times out, or returns an error, the reading is still saved and returned with `aiPrediction` and `anomalyScore` set to `null`. No AI alert is created, but threshold alerts still apply.

### 2.4 Sensor History

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/sensors/latest` | Retrieve the latest reading of each asset that has readings |
| GET | `/api/sensors/history?assetId=1&limit=10` | Retrieve recent readings of one asset |

Parameters for `/history`:

| Parameter | Required | Description |
|---|---|---|
| assetId | Yes | Asset identifier; a missing value returns 400, an unknown asset returns 404 |
| limit | No | Number of most recent readings to return. Default 50, allowed 1 to 500; other values return 400 |

History is returned **oldest first**, ready for charting. "Latest" is determined by reading ID, because readings stored before timestamps were introduced have `recordedAt` set to `null`.

### 2.5 Alert Management

Base path: `/api/alerts`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/alerts` | Retrieve all alerts |
| GET | `/api/alerts/active` | Retrieve alerts with status `ACTIVE` |
| GET | `/api/alerts/{id}` | Retrieve an alert (404 if missing) |
| POST | `/api/alerts` | Create an alert |
| PUT | `/api/alerts/{id}/status?status=RESOLVED` | Update alert status |
| DELETE | `/api/alerts/{id}` | Delete an alert (204; 404 if missing) |

Example — Create Alert:

```json
{
  "message": "High temperature detected",
  "severity": "WARNING",
  "asset": {
    "id": 1
  }
}
```

Alert fields:

| Field | Description |
|---|---|
| id | Generated by the server |
| message | Required; blank or missing returns 400 |
| severity | Optional; defaults to `WARNING`, otherwise trimmed and converted to uppercase |
| status | `ACTIVE` or `RESOLVED`; defaults to `ACTIVE` |
| createdAt | Generated by the server |
| asset | Optional; when given, `asset.id` must exist (404 otherwise) |

Status values and transitions:
- Status input is case-insensitive (`resolved` is accepted).
- A missing or unknown status value returns **400**.
- Only `ACTIVE` to `RESOLVED` is permitted. A valid but disallowed transition, such as `RESOLVED` to `ACTIVE`, returns **409**.
- Setting an alert to the status it already has is accepted and changes nothing.

### 2.6 Maintenance Management

Base path: `/api/maintenance`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/maintenance` | Retrieve all maintenance records |
| GET | `/api/maintenance/pending` | Retrieve records with status `PENDING` |
| GET | `/api/maintenance/{id}` | Retrieve a maintenance record (404 if missing) |
| POST | `/api/maintenance` | Create a maintenance record |
| PUT | `/api/maintenance/{id}/status?status=IN_PROGRESS` | Update maintenance status |
| DELETE | `/api/maintenance/{id}` | Delete a maintenance record (204; 404 if missing) |

Example — Create Maintenance Record:

```json
{
  "description": "Inspect transformer cooling system",
  "scheduledDate": "2026-12-25",
  "asset": {
    "id": 1
  }
}
```

Maintenance fields:

| Field | Description |
|---|---|
| id | Generated by the database |
| description | Required; blank or missing returns 400 |
| scheduledDate | Required, format `YYYY-MM-DD`; missing returns 400 |
| status | `PENDING`, `IN_PROGRESS`, or `COMPLETED`; defaults to `PENDING` |
| asset | Required; missing `asset.id` returns 400, an unknown asset returns 404 |

Status values:
- Status input is case-insensitive. A missing or unknown value returns 400.
- Any change between the three statuses is allowed. Unlike alerts, there is no transition rule.

### 2.7 Asset Health Assessment

Base path: `/api/assets`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/assets/health` | Assess all assets, ordered by asset ID |
| GET | `/api/assets/{id}/health` | Assess one asset (404 if the asset does not exist) |

The assessment is calculated on each request from stored data; nothing is written to the database.

**Scoring** (a project-specific heuristic, not an industrial or engineering standard): the score starts at 100, and these deductions are subtracted:

| Factor code | Condition | Deduction |
|---|---|---|
| `TEMPERATURE_ABOVE_LIMIT` | Latest temperature above 70 °C | 30 |
| `VIBRATION_ABOVE_LIMIT` | Latest vibration above 3.0 | 30 |
| `ACTIVE_ALERTS` | At least one active alert (flat) | 15 |
| `RECENT_BREACHES` | Share of the last 10 readings above either limit; requires at least 3 readings | up to 25 (25 × share, rounded) |

| Classification | Rule |
|---|---|
| `HEALTHY` | Score 85 or higher |
| `WARNING` | Score 50 to 84 |
| `CRITICAL` | Score below 50 |
| `NO_DATA` | The asset has no sensor readings; `score` and `scoreStatus` are `null` |

Pressure and reading age are shown but not scored.

**ML rule:** the ML prediction never changes the score. If the latest reading is an ML `ANOMALY` and the score is in the HEALTHY band, `health` is raised to `WARNING`. In that case `scoreStatus` stays `HEALTHY`, `ml.raisedStatus` is `true`, and `statusExplanation` describes both.

Response fields:

| Field | Description |
|---|---|
| assetId, assetName, assetType, assetStatus | Asset identification and operational status |
| health | Displayed classification: `HEALTHY`, `WARNING`, `CRITICAL`, or `NO_DATA` |
| score | Rule-based score from 0 to 100, or `null` for `NO_DATA` |
| scoreStatus | Classification from the score alone; differs from `health` only when the ML rule applies |
| statusExplanation | Plain-language reason for `health` |
| scoreNote | States that the score is a heuristic |
| assessedAt | Time of the assessment |
| limits | `temperatureMax` (70.0), `vibrationMax` (3.0), and a note that pressure is not scored |
| latestReading | `id`, `recordedAt` (may be `null`), `temperature`, `vibration`, `pressure`; `null` for `NO_DATA` |
| factors | Applied deductions: `code`, `label`, `deduction`, `detail` |
| history | `window` (10), `readingsConsidered`, `minimumForTrend` (3), `sufficientForTrend`, `breachingReadings`, and `min`/`max`/`avg`/`count` statistics for temperature, vibration, and pressure |
| ml | `prediction` (`NORMAL`, `ANOMALY`, or `NOT_ANALYSED`), `anomalyScore`, `readingId`, `reason` (why it was not analysed), `raisedStatus`, `note` (synthetic-data limitation) |
| activeAlerts | `id`, `message`, `severity`, `createdAt` |
| openMaintenance | `PENDING` and `IN_PROGRESS` records: `id`, `description`, `scheduledDate`, `status` |
| recommendations | Generic, advisory guidance: `code`, `text` |
| notes | Additional context, such as short history, missing values, or a non-ACTIVE asset status |

### 2.8 AI Prediction — Backend

Endpoint:

`POST /api/ai/predict`

Forwards a manual prediction request to the ML service. The result is not stored and creates no alerts.

Example request:

```json
{
  "temperature": 85.0,
  "vibration": 4.5,
  "pressure": 120.0
}
```

Example response:

```json
{
  "temperature": 85.0,
  "vibration": 4.5,
  "pressure": 120.0,
  "prediction": "ANOMALY",
  "anomaly_score": -0.0016
}
```

Prediction values:
- `NORMAL`
- `ANOMALY`

The anomaly score is the Isolation Forest decision score, rounded to 4 decimal places. Below 0 is classified as an anomaly; it is not a probability.

Errors:
- All three values are required, with the same ranges as sensor readings (section 2.3). Invalid input returns 400.
- 503 if the ML service cannot be reached or does not respond in time (connect timeout 2 s, read timeout 5 s).
- 502 if the ML service returns an error status, an unreadable response, or an empty response.

## 3. Machine Learning API

Base URL: `http://localhost:8000`

### 3.1 Service Status

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Check ML service availability |

Successful response:

```json
{
  "message": "GridGuard AI Service is running!"
}
```

### 3.2 Predict Sensor Anomaly

| Method | Endpoint |
|---|---|
| POST | `/predict` |

Example request:

```json
{
  "temperature": 85.0,
  "vibration": 4.5,
  "pressure": 120.0
}
```

Example response:

```json
{
  "temperature": 85.0,
  "vibration": 4.5,
  "pressure": 120.0,
  "prediction": "ANOMALY",
  "anomaly_score": -0.0016
}
```

Model lifecycle:
- The trained Isolation Forest model (`ml-service/isolation_forest_model.pkl`) is loaded **once, when the service starts**, and reused for every request.

For each request, the service:
1. Validates the input.
2. Converts the values into a Pandas DataFrame.
3. Generates a prediction with the loaded model.
4. Calculates the anomaly score (decision score, rounded to 4 decimal places).
5. Returns the prediction response.

Validation:
- All three fields are required and must be JSON numbers. Strings such as `"85"`, booleans, NaN, and Infinity are rejected.
- The ML service does not apply range limits; the backend does.

Invalid input returns HTTP 422:

```json
{
  "status": 422,
  "message": "Invalid sensor data",
  "detail": [
    {
      "loc": ["body", "temperature"],
      "msg": "Field required",
      "type": "missing"
    }
  ]
}
```

The rejected input value is not included in the error response.

The model is trained on synthetic data only. Its predictions are not validated on real industrial equipment.

## 4. Standard Error Responses

The backend uses a centralized exception handler and a common `ApiError` response structure.

Example:

```json
{
  "timestamp": "2026-12-19T10:30:00Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "path": "/api/sensors",
  "errors": {
    "temperature": "temperature must be between -50 and 200 °C"
  }
}
```

The `errors` field is included for field validation failures and omitted otherwise.

### HTTP Status Codes

| Code | Meaning | Example |
|---|---|---|
| 200 | OK | Successful create, retrieval, or update |
| 204 | No Content | Successful deletion |
| 400 | Bad Request | Invalid input, validation failure, unknown status value, or invalid `limit` |
| 404 | Not Found | Asset, sensor reading, alert, or maintenance record missing |
| 409 | Conflict | Disallowed alert status transition, or deleting an asset that still has linked records |
| 422 | Unprocessable Entity | ML service `/predict`: request validation failed |
| 500 | Internal Server Error | Unexpected backend failure |
| 502 | Bad Gateway | `/api/ai/predict`: the ML service returned an error or unusable response |
| 503 | Service Unavailable | `/api/ai/predict`: the ML service is unreachable or timed out |

## 5. Important Notes

- The backend currently uses an H2 file-based database.
- Sensor input ranges are provisional application validation limits, not certified operating limits.
- The alert limits (temperature above 70 °C, vibration above 3.0) are project rules. Pressure has no alert limit and is not included in the health score.
- The ML model uses synthetic sensor data. Model evaluation on synthetic data does not establish real-world industrial performance.
- PostgreSQL migration, Docker deployment, and production hardening are future development areas.

## 6. API Testing

Recommended tools:
- Browser for simple GET requests
- FastAPI Swagger UI: `http://localhost:8000/docs`
- Postman for backend and ML API testing

Always use existing asset IDs when submitting sensor readings and maintenance records.
