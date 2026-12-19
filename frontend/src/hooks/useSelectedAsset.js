import { useMemo, useState } from "react";
import { assetsWithReadings, latestSensorByAsset, mostRecentAssetId } from "../lib/sensors";

// Which asset a trend chart follows. Defaults to the asset with the most
// recent reading until the user picks one.
export function useSelectedAsset(sensors) {
  const [pickedId, setPickedId] = useState(null);

  const latestByAsset = useMemo(() => latestSensorByAsset(sensors), [sensors]);
  const options = useMemo(() => assetsWithReadings(latestByAsset), [latestByAsset]);

  const pickedStillValid = pickedId != null && latestByAsset.has(pickedId);
  const assetId = pickedStillValid ? pickedId : mostRecentAssetId(sensors);

  return {
    assetId,
    setAssetId: setPickedId,
    options,
    latest: assetId != null ? latestByAsset.get(assetId) : undefined,
  };
}
