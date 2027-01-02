import { ArrowUpRight, Leaf } from "lucide-react";
import { art } from "../src/lib/produce.js";
import { money, reportDate } from "../src/lib/format.js";
export default function PriceCard({ group, unit, index, onSelect }) {
  const { name, low, high, date, markets } = group;
  const image = art[name.split("(")[0]];
  return (
    <button className="card" onClick={() => onSelect(group)}>
      <div className={"art tint" + (index % 6)}>
        {image ? (
          <img
            width="110"
            height="110"
            src={"./produce/" + image + ".png"}
            loading={index < 8 ? "eager" : "lazy"}
            alt=""
          />
        ) : (
          <Leaf size={62} strokeWidth={1.3} />
        )}
        <span>
          <ArrowUpRight size={17} />
        </span>
      </div>
      <div className="info">
        <h3>{name}</h3>
        <b>
          {money(low, unit)}
          {low !== high && " – " + money(high, unit)}
        </b>{" "}
        / {unit}
        <small>
          {markets} {markets === 1 ? "mandi" : "mandis"} · {reportDate(date)}
        </small>
      </div>
    </button>
  );
}
