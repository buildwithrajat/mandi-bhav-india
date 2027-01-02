import { ArrowUpRight, X, Leaf } from "lucide-react";
import { useRef, useState } from "react";
import { groupPrices, money, reportDate } from "../src/prices.mjs";

const art = {
  Apple: "red_apple",
  Banana: "banana",
  Brinjal: "eggplant",
  Cabbage: "leafy_green",
  Capsicum: "bell_pepper",
  Carrot: "carrot",
  Cucumbar: "cucumber",
  "French Beans": "beans",
  Garlic: "garlic",
  Ginger: "ginger_root",
  Grapes: "grapes",
  "Green Chilli": "hot_pepper",
  Lemon: "lemon",
  Mushroom: "mushroom",
  Onion: "onion",
  Orange: "tangerine",
  Kinnow: "tangerine",
  "Pea Pod/Pea Cod/हरी मटर": "pea_pod",
  "Peas Wet": "pea_pod",
  Pineapple: "pineapple",
  Potato: "potato",
  Spinach: "leafy_green",
  Tomato: "tomato",
  "Water Melon": "watermelon",
};
const featured = [
  "Tomato",
  "Onion",
  "Potato",
  "Carrot",
  "Apple",
  "Banana",
  "Brinjal",
  "Cabbage",
  "Capsicum",
  "Garlic",
  "Grapes",
  "Lemon",
];

function Table({ rows, unit }) {
  return (
    <div className="table">
      <table>
        <thead>
          <tr>
            {["Commodity", "Mandi", "Min", "Modal", "Max", "Reported"].map(
              (label) => (
                <th key={label}>{label}</th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              <td>
                <strong>{row.commodity}</strong>
                <small>
                  {[row.variety, row.grade].filter(Boolean).join(" · ")}
                </small>
              </td>
              <td>{row.market}</td>
              <td>{money(row.min_price, unit)}</td>
              <td>
                <strong>{money(row.modal_price, unit)}</strong>
              </td>
              <td>{money(row.max_price, unit)}</td>
              <td>{reportDate(row.date)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Results({ rows, unit, view, sort }) {
  const [selected, setSelected] = useState(null);
  const dialog = useRef(null);
  if (view === "table") return <Table rows={rows} unit={unit} />;
  const groups = groupPrices(rows);
  if (sort === "featured")
    groups.sort(
      (a, b) =>
        (featured.indexOf(a.name) + 1 || 100) -
        (featured.indexOf(b.name) + 1 || 100),
    );
  if (sort === "asc") groups.sort((a, b) => a.low - b.low);
  if (sort === "desc") groups.sort((a, b) => b.high - a.high);
  return (
    <>
      <div className="grid">
        {groups.map(({ name, records, low, high, date, markets }, index) => {
          const image = art[name.split("(")[0]];
          return (
            <button
              key={name}
              className="card"
              onClick={() => {
                setSelected({ name, records });
                dialog.current.showModal();
              }}
            >
              <div className={"art tint" + (index % 6)}>
                {image ? (
                  <img
                    width="110"
                    height="110"
                    src={"/produce/" + image + ".png"}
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
                  {markets} {markets === 1 ? "mandi" : "mandis"} ·{" "}
                  {reportDate(date)}
                </small>
              </div>
            </button>
          );
        })}
      </div>
      <dialog ref={dialog} aria-labelledby="details">
        <div className="bar">
          <h2 id="details">
            {selected?.name} · per {unit}
          </h2>
          <button onClick={() => dialog.current.close()} aria-label="Close">
            <X />
          </button>
        </div>
        {selected && <Table rows={selected.records} unit={unit} />}
      </dialog>
    </>
  );
}
