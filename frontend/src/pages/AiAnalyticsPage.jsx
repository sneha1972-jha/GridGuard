import { useMemo } from "react";
import { BrainCircuit, Database, FlaskConical } from "lucide-react";
import { Panel, PanelLink } from "../components/ui/Panel";
import { EmptyState, Skeleton } from "../components/ui/StateViews";
import { StatStrip } from "../components/ui/StatStrip";
import { StoredReadingsScatter } from "../components/ai/StoredReadingsScatter";
import { AssetAssessmentTable } from "../components/ai/AssetAssessmentTable";
import { PredictionForm } from "../components/ai/PredictionForm";
import { PredictionResult } from "../components/ai/PredictionResult";
import { latestSensorByAsset, formatScore } from "../lib/sensors";
import { SCORE_EXPLANATION, compareByScore } from "../lib/ai";

function SectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
        <Icon size={16} aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-0.5">
        <h2 className="text-base font-semibold text-ink text-balance">{title}</h2>
        <p className="text-xs leading-relaxed text-ink-muted text-pretty">{description}</p>
      </div>
    </div>
  );
}

export function AiAnalyticsPage({ data }) {
  const { sensors, loading, aiInput, setAiInput, aiResult, aiLoading, aiError, handleAiPrediction } =
    data;

  const latestReadings = useMemo(
    () => [...latestSensorByAsset(sensors).values()].sort(compareByScore),
    [sensors]
  );

  const anomalies = sensors.filter((s) => s.aiPrediction === "ANOMALY").length;
  const normal = sensors.filter((s) => s.aiPrediction === "NORMAL").length;
  const analysed = sensors.filter((s) => s.aiPrediction != null).length;
  const scores = sensors.map((s) => s.anomalyScore).filter((score) => score != null);
  const lowestScore = scores.length > 0 ? Math.min(...scores) : null;

  const stats = [
    {
      label: "Stored readings",
      value: sensors.length,
      detail: `${analysed} with a saved prediction`,
    },
    {
      label: "Anomaly",
      value: anomalies,
      tone: anomalies > 0 ? "crit" : "ink",
      detail: "Readings classified anomalous",
    },
    { label: "Normal", value: normal, tone: "ok", detail: "Readings classified normal" },
    {
      label: "Not analysed",
      value: sensors.length - analysed,
      detail: "Missing a reading, or ML service was unavailable",
    },
    {
      label: "Lowest score",
      value: formatScore(lowestScore),
      tone: lowestScore != null && lowestScore < 0 ? "crit" : "ink",
      detail: "Most unusual stored reading",
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4" aria-labelledby="stored-predictions">
        <SectionHeading
          icon={Database}
          title={<span id="stored-predictions">Stored sensor predictions</span>}
          description="Saved by the backend when each sensor reading is recorded. These are the predictions that raise AI alerts."
        />

        <StatStrip loading={loading} stats={stats} />

        <StoredReadingsScatter sensors={sensors} loading={loading} />

        <Panel
          title="Latest assessment per asset"
          description="Each asset's most recent stored reading, most unusual first. Rule-based asset health is assessed separately."
          action={<PanelLink href="#/assets">Asset health</PanelLink>}
        >
          {loading ? (
            <div className="flex flex-col gap-3 p-5">
              {[0, 1, 2].map((row) => (
                <Skeleton key={row} className="h-10 w-full" />
              ))}
            </div>
          ) : latestReadings.length === 0 ? (
            <EmptyState
              icon={BrainCircuit}
              title="No stored predictions yet"
              description="Predictions appear once sensor readings linked to an asset are stored."
            />
          ) : (
            <AssetAssessmentTable readings={latestReadings} />
          )}
        </Panel>
      </section>

      <section className="flex flex-col gap-4 border-t border-line pt-8" aria-labelledby="manual-prediction">
        <SectionHeading
          icon={FlaskConical}
          title={<span id="manual-prediction">Manual prediction</span>}
          description="Try the model on readings you enter. Results are shown here only: they are not stored and do not create alerts."
        />

        <div className="grid items-start gap-6 lg:grid-cols-5">
          <Panel title="Input readings" className="lg:col-span-3">
            <PredictionForm
              value={aiInput}
              onChange={setAiInput}
              onSubmit={handleAiPrediction}
              loading={aiLoading}
              latestReadings={latestReadings}
            />
          </Panel>

          <div className="flex flex-col gap-4 lg:col-span-2">
            <PredictionResult result={aiResult} error={aiError} loading={aiLoading} />
            <Panel title="How to read the result">
              <ul className="flex flex-col gap-2 p-5 text-xs leading-relaxed text-ink-muted">
                <li>
                  Model: Isolation Forest, using temperature, vibration and pressure together.
                </li>
                <li>{SCORE_EXPLANATION}</li>
                <li>
                  The model was trained on synthetic data, so treat results as indicative.
                </li>
              </ul>
            </Panel>
          </div>
        </div>
      </section>
    </div>
  );
}
