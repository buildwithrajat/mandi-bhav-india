import { fetchDistrict } from "./sync/district.js";
import { readOptions } from "./sync/options.js";
import { fetchReports } from "./sync/fetchReports.js";
import { validate } from "./sync/validate.js";
import { previousMetadata, saveSnapshot } from "./sync/storage.js";
const options = readOptions();
async function getReports() {
  if (options.sample && options.scope.district && !options.allowPartial) {
    try {
      return await fetchDistrict(options.scope);
    } catch {
      console.warn(
        "Full district download unavailable. Trying the paginated API.",
      );
    }
  }
  return fetchReports(options);
}
const reports = await getReports();
const snapshot = validate(reports, options, await previousMetadata());
await saveSnapshot(snapshot);
console.log("Snapshot ready:", snapshot.metadata);
