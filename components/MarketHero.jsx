import { MapPin } from "lucide-react";
import { reportDate } from "../src/lib/format.js";
import { distinct } from "../src/lib/prices.js";
export default function MarketHero({
  state,
  district,
  markets,
  data,
  metadata,
}) {
  return (
    <section className="hero">
      <div className="location">
        <MapPin size={16} />
        {district.name}, {state.name}
      </div>
      <h1>Wholesale mandi prices</h1>
      <p>
        {markets.length} reporting mandis · Daily snapshot ·{" "}
        {reportDate(distinct(data.rows, "date").at(-1) ?? metadata.latest_date)}
      </p>
    </section>
  );
}
