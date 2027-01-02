import { readOptions } from "./sync/options.js";
import { fetchReports } from "./sync/fetchReports.js";
import { validate } from "./sync/validate.js";
import { previousMetadata, saveSnapshot } from "./sync/storage.js";
const options = readOptions();
const reports = await fetchReports(options);
const snapshot = validate(reports, options, await previousMetadata());
await saveSnapshot(snapshot);
console.log("Snapshot ready:", snapshot.metadata);
