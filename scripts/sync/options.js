import { SAMPLE_KEY } from "../../src/api/agmarknet.js";
export function readOptions() {
  const args = Object.fromEntries(
    process.argv.slice(2).map((s) => {
      const [k, ...v] = s.replace(/^--/, "").split("=");
      return [k, v.join("=") || true];
    }),
  );
  const scope = {
    state: String(args.state || process.env.MANDI_STATE || ""),
    district: String(args.district || process.env.MANDI_DISTRICT || ""),
  };
  if (scope.district && !scope.state) throw Error("District requires state");
  const key = process.env.AGMARKNET_API_KEY || SAMPLE_KEY;
  const sample = key === SAMPLE_KEY;
  const maxPages = Number(
    args["max-pages"] || process.env.MANDI_MAX_PAGES || 2000,
  );
  const requestedLimit = Number(
    process.env.MANDI_PAGE_SIZE || (sample ? 10 : 500),
  );
  const allowPartial = args.partial === true;
  if (sample && !scope.state && !args["allow-sample-national"])
    throw Error(
      "National sync requires a dedicated API key; use --state=Himachal Pradesh --district=Kangra for pilot",
    );
  if (
    !Number.isInteger(maxPages) ||
    maxPages < 1 ||
    !Number.isInteger(requestedLimit) ||
    requestedLimit < 1
  )
    throw Error("Invalid page settings");
  return { key, scope, sample, maxPages, requestedLimit, allowPartial, args };
}
