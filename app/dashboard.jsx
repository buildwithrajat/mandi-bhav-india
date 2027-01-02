"use client";
import { useState, useEffect } from "react";
import {
  Search,
  LayoutGrid,
  List,
  Download,
  RefreshCw,
  MapPin,
} from "lucide-react";
import Results from "./results";
import { usePrices } from "./use-prices";
import { csv, selectPrices, distinct, reportDate } from "../src/prices.js";

function Filter({ label, value, options, onChange, empty }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {empty && <option value="">{empty}</option>}
        {options.map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
    </label>
  );
}

function download(rows) {
  const url = URL.createObjectURL(
    new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "mandi-prices-per-quintal.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Dashboard({ hierarchy, metadata }) {
  const [state, setState] = useState(hierarchy[0]);
  const [district, setDistrict] = useState(state.districts[0]);
  const [market, setMarket] = useState("");
  const [commodity, setCommodity] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("featured");
  const [view, setView] = useState("grid");
  const [unit, setUnit] = useState("kg");
  const [live, setLive] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [ready, setReady] = useState(false);
  const filters = {
    state: state.name,
    district: district.name,
    market,
    commodity,
  };
  const data = usePrices(district.file, filters, live, refresh);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const region =
      hierarchy.find((s) => s.name === params.get("state")) ?? hierarchy[0];
    const area =
      region.districts.find((d) => d.name === params.get("district")) ??
      region.districts[0];
    setState(region);
    setDistrict(area);
    if (area.markets.includes(params.get("market")))
      setMarket(params.get("market"));
    setCommodity(params.get("commodity") || "");
    setReady(true);
  }, [hierarchy]);
  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams({
      state: state.name,
      district: district.name,
    });
    if (market) params.set("market", market);
    if (commodity) params.set("commodity", commodity);
    history.replaceState(null, "", "?" + params);
  }, [ready, state, district, market, commodity]);

  function changeMarket(value) {
    setMarket(value);
    setCommodity("");
  }
  function changeDistrict(value) {
    setDistrict(value);
    changeMarket("");
  }
  function reset() {
    changeMarket("");
    setSearch("");
    setLive(false);
    setSort("featured");
    setUnit("kg");
  }
  const markets = data.saved.length
    ? distinct(data.saved, "market")
    : district.markets;
  const options = distinct(
    [...data.saved, ...data.rows].filter(
      (row) => !market || row.market === market,
    ),
    "commodity",
  );
  if (commodity && !options.includes(commodity)) options.push(commodity);
  const rows = selectPrices(data.rows, { market, commodity, search, sort });
  return (
    <>
      <section className="hero">
        <div className="location">
          <MapPin size={16} />
          {district.name}, {state.name}
        </div>
        <h1>Wholesale mandi prices</h1>
        <p>
          {markets.length} reporting mandis ·{" "}
          {data.isLive ? "Live results" : "Saved snapshot"} ·{" "}
          {reportDate(
            data.isLive
              ? distinct(data.rows, "date").at(-1)
              : (distinct(data.saved, "date").at(-1) ?? metadata.latest_date),
          )}
        </p>
      </section>
      <div className="filters">
        <Filter
          label="State"
          value={state.name}
          options={hierarchy.map((s) => s.name)}
          onChange={(name) => {
            const region = hierarchy.find((s) => s.name === name);
            setState(region);
            changeDistrict(region.districts[0]);
          }}
        />
        <Filter
          label="District"
          value={district.name}
          options={state.districts.map((d) => d.name)}
          onChange={(name) =>
            changeDistrict(state.districts.find((d) => d.name === name))
          }
        />
        <Filter
          label="Mandi"
          value={market}
          options={markets}
          empty="All mandis"
          onChange={changeMarket}
        />
        <Filter
          label="Commodity"
          value={commodity}
          options={options}
          empty="All commodities"
          onChange={setCommodity}
        />
        <button onClick={reset}>Reset</button>
      </div>
      <div className="bar title">
        <h2>
          Market prices <em>{distinct(rows, "commodity").length}</em>
        </h2>
        <div className="tools">
          <button
            aria-pressed={live && !data.failed}
            disabled={data.loading}
            onClick={() => {
              setLive(!live || !!data.failed);
              setRefresh(refresh + 1);
            }}
          >
            <RefreshCw size={16} />
            {live && !data.failed ? "Use snapshot" : "Check live"}
          </button>
          <button
            disabled={!rows.length}
            onClick={() => download(rows)}
            title="Download loaded records in rupees per quintal"
          >
            <Download size={16} />
            CSV
          </button>
        </div>
      </div>
      <div className="toolbar">
        <div className="search">
          <Search size={18} />
          <input
            type="search"
            aria-label="Search prices"
            placeholder="Search crops, mandis or varieties"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Sort prices"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="featured">Featured</option>
          <option value="name">Name A–Z</option>
          <option value="asc">Price low to high</option>
          <option value="desc">Price high to low</option>
          <option value="date">Latest first</option>
        </select>
        <div className="toggle">
          {["kg", "quintal"].map((u) => (
            <button
              key={u}
              aria-pressed={unit === u}
              onClick={() => setUnit(u)}
            >
              ₹/{u}
            </button>
          ))}
        </div>
        <div className="toggle">
          <button
            aria-label="Gallery"
            aria-pressed={view === "grid"}
            onClick={() => setView("grid")}
          >
            <LayoutGrid size={18} />
          </button>
          <button
            aria-label="Table"
            aria-pressed={view === "table"}
            onClick={() => setView("table")}
          >
            <List size={18} />
          </button>
        </div>
      </div>
      <p role="status">
        {data.loading
          ? "Loading prices…"
          : data.missing
            ? "Saved prices unavailable. Try checking live prices."
            : data.failed
              ? "Live prices unavailable. Showing saved prices."
              : data.isLive
                ? "Live results include loaded pages only."
                : !metadata.complete
                  ? "Partial snapshot. "
                  : ""}{" "}
        {rows.length} records ·{" "}
        {view === "grid"
          ? "Ranges show modal prices on each crop’s latest reporting date. Select a crop to compare mandis."
          : "Prices per " + unit + "."}{" "}
        CSV uses ₹/quintal.
      </p>
      {rows.length ? (
        <Results rows={rows} view={view} sort={sort} unit={unit} />
      ) : (
        !data.loading && (
          <p>
            No matching prices. <button onClick={reset}>Clear filters</button>
          </p>
        )
      )}
      {data.more && (
        <button className="more" disabled={data.loading} onClick={data.more}>
          Load more live prices
        </button>
      )}
    </>
  );
}
