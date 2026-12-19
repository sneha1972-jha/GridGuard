# GridGuard 2.0

**Industrial Asset Management & Predictive Maintenance Platform**

GridGuard 2.0 is a full-stack learning project that demonstrates how industrial assets can be registered, monitored, assessed for health, and maintained through a centralized software platform. It combines a web dashboard, REST APIs, sensor-data management, and machine-learning-based anomaly detection.

The project is independently developed using synthetic sensor data and does not use L&T or any other company's confidential information.

## Key Features

- **Asset Management:** Register, update, and delete industrial assets. An asset that still has sensor readings, alerts, or maintenance records cannot be deleted.
- **Sensor Monitoring:** Store and visualize temperature, vibration, and pressure readings, with persistent per-asset history.
- **Automatic Alerts:** New readings raise alerts when a temperature or vibration limit is exceeded or the ML model reports an anomaly.
- **Asset Health Assessment:** A rule-based heuristic score that classifies assets as HEALTHY, WARNING, CRITICAL, or NO_DATA.
- **Alert Management:** Review active alerts and resolve them.
- **Maintenance Management:** Schedule maintenance and track its status.
- **AI Anomaly Detection:** Flag unusual sensor readings using an Isolation Forest model.
- **Analytics Dashboard:** Visualize sensor readings, anomalies, asset health, and monitoring statistics.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS 4 |
| Backend | Java 17, Spring Boot 4 |
| API | REST APIs |
| Database | H2 (file-based), Spring Data JPA, Hibernate |
| Machine Learning | Python, Pandas, NumPy, Scikit-learn |
| ML API | FastAPI, Uvicorn |
| Visualization | Recharts |
| Testing | JUnit, Mockito, Pytest |
| Version Control | Git, GitHub |

**Note:** H2 is the current database. PostgreSQL and Docker are planned for future development.

## System Architecture

The application consists of three main services:

1. **Frontend:** React-based dashboard used to interact with assets, sensor readings, alerts, maintenance records, and analytics.
2. **Backend:** Spring Boot application responsible for business logic, REST APIs, database operations, and communication with the ML service.
3. **ML Service:** FastAPI application that receives sensor readings and returns anomaly predictions and anomaly scores using a trained Isolation Forest model.

### Data Flow

1. A sensor reading is submitted to the backend for an existing asset.
2. The backend stores the reading in the H2 database with a server-generated timestamp.
3. The backend raises threshold alerts if a limit is exceeded (see [Automatic Alerts](#automatic-alerts)).
4. The backend sends the reading to the ML service, which returns NORMAL or ANOMALY and an anomaly score. When the ML analysis succeeds, the prediction and anomaly score are saved with that sensor reading, and an ANOMALY raises an AI alert.
5. The asset health service evaluates each asset's recent readings, active alerts, and open maintenance.
6. The frontend refreshes every 5 seconds and displays the results in dashboard components and charts.

**If the ML service is unavailable,** the reading is still saved and threshold alerts still apply. The reading's prediction and anomaly score stay empty, and the dashboard shows it as "Not analysed". The ML step is also skipped when a reading is missing a value.

## Automatic Alerts

Every new sensor reading is checked against these rules:

| Condition | Alert message starts with |
|---|---|
| Temperature above 70 °C | `High temperature detected:` |
| Vibration above 3.0 | `High vibration detected:` |
| ML prediction is ANOMALY | `AI detected anomaly:` |

- A value equal to a limit is not a breach.
- Automatic alerts are created with severity `WARNING` and status `ACTIVE`.
- Each asset has **at most one active alert per type**. While, for example, a temperature alert is active for an asset, further high-temperature readings do not create another one. A new alert of that type can be raised once the existing one is resolved.
- The 70 °C and 3.0 limits are the project's alert rules, not certified equipment limits. Pressure has no alert limit.

## Machine Learning

GridGuard uses the Isolation Forest algorithm for sensor anomaly detection.

**Input features:**
- Temperature
- Vibration
- Pressure

**Prediction outputs:**
- NORMAL
- ANOMALY
- Anomaly score (Isolation Forest decision score: below 0 is classified as an anomaly; it is not a probability)

The trained model is stored in `ml-service/isolation_forest_model.pkl` and is loaded once when the ML service starts.

The model is trained and evaluated on synthetic data only (`ml-service/generate_dataset.py`). Its results should not be interpreted as validated industrial predictive-maintenance performance.

## Asset Health Assessment

The asset health score is a **project-specific heuristic for learning and demonstration. It is not an industrial or engineering standard.** It reuses the alert limits above and is calculated by the backend (`GET /api/assets/health`).

Each asset starts at 100. These deductions are subtracted:

| Factor | Deduction |
|---|---|
| Latest temperature above 70 °C | 30 |
| Latest vibration above 3.0 | 30 |
| At least one active alert for the asset (flat, regardless of count) | 15 |
| Recent breaches: share of the last 10 readings that exceeded either limit | up to 25 (25 × share, rounded) |

The recent-breaches factor needs at least 3 readings; with fewer, it is skipped and the assessment notes the short history.

Health classifications:

| Classification | Rule |
|---|---|
| HEALTHY | Score 85 or higher |
| WARNING | Score 50 to 84 |
| CRITICAL | Score below 50 |
| NO_DATA | The asset has no sensor readings; the score is null |

**ML signal:** the ML prediction is not part of the score. If the latest reading is an ML ANOMALY and the score is in the HEALTHY band, the displayed status is raised to WARNING; the score does not change, and the response explains this. An ML anomaly alone never makes an asset CRITICAL.

**Not scored:**
- Pressure is displayed, but it is not scored because no validated pressure limit exists.
- Reading age is displayed, but it is not scored because no freshness limit has been agreed.

Assets with status MAINTENANCE or INACTIVE are still assessed and labelled with their status. Each assessment also lists the deductions, latest reading, recent statistics, active alerts, open maintenance, and generic advisory recommendations.

## Repository Structure

```text
GridGuard/
├── .github/
├── backend/
│   ├── src/
│   │   ├── main/
│   │   └── test/
│   ├── mvnw.cmd
│   └── pom.xml
├── frontend/
│   ├── src/
│   └── package.json
├── ml-service/
│   ├── tests/
│   ├── app.py
│   ├── train_model.py
│   ├── evaluate_model.py
│   ├── generate_dataset.py
│   ├── isolation_forest_model.pkl
│   ├── requirements.txt
│   └── requirements-dev.txt
├── docs/
│   ├── API.md
│   └── DATABASE.md
├── README.md
└── .gitignore
```

The H2 database folder `backend/data/` is created when the backend first runs. It is not part of the repository.

## Running the Project Locally

### Prerequisites

| Tool | Version |
|---|---|
| Java (JDK) | 17 or newer |
| Python | 3.12 or newer (required by the pinned NumPy, SciPy, and scikit-learn versions; tested with 3.13) |
| Node.js | 20.19+ or 22.13+ (required by Vite 8 and ESLint 10; tested with 22.17) |
| npm | Included with Node.js |
| Git | Any recent version |

Maven does not need to be installed; the project includes the Maven wrapper (`mvnw.cmd`).

### 1. Start the Backend

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Start the backend from the `backend` folder. The database URL `jdbc:h2:file:./data/gridguard` is relative to the working directory, so starting it elsewhere creates a separate, empty database.

Backend runs at:

`http://localhost:8080`

The `dev` profile is active by default. It enables SQL logging and the H2 console at `http://localhost:8080/h2-console`.

### 2. Start the ML Service

Open another terminal. The first time, create the virtual environment and install the dependencies:

```powershell
cd ml-service
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Afterwards, activate the environment and start the service:

```powershell
cd ml-service
.\venv\Scripts\Activate.ps1
uvicorn app:app --reload --port 8000
```

ML service runs at:

`http://localhost:8000`

API documentation:

`http://localhost:8000/docs`

The backend expects the ML service at `http://localhost:8000` (`gridguard.ml.base-url`). The backend still works without it; readings are then stored without a prediction.

### 3. Start the Frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Frontend runs at:

`http://localhost:5173`

The backend accepts browser requests only from `http://localhost:5173` (`gridguard.cors.allowed-origins` in `backend/src/main/resources/application.properties`). If the frontend runs on a different origin, add it to that setting.

## Testing

Backend tests (they use a separate in-memory database, never `backend/data/`):

```powershell
cd backend
.\mvnw.cmd test
```

ML service tests: activate the virtual environment and install the development requirements (pytest and httpx) once, then run pytest:

```powershell
cd ml-service
.\venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
pytest
```

Frontend checks:

```powershell
cd frontend
npm run lint
npm run build
```

## Data & Confidentiality

GridGuard is an independently developed educational project. It currently uses synthetic data only. Evaluation with suitable real-world public datasets is future work. No proprietary company data, internal documents, credentials, or confidential information are included.

## Development Status

The project has completed its initial architecture, dashboard redesign, backend reliability improvements, persistent sensor history, and asset health assessment implementation.

Further development areas include:

- PostgreSQL migration
- Docker-based deployment
- Improved ML evaluation using suitable real-world public datasets
- Production deployment and security hardening

## License

To be decided.
