"use client";
import { useState } from "react";
import { useSnapshot } from "../hooks/useSnapshot";
import { useMarketFilters } from "../hooks/useMarketFilters";
import { distinct, selectPrices } from "../src/lib/prices.js";
import MarketHero from "./MarketHero";
import MarketFilters from "./MarketFilters";
import PriceActions from "./PriceActions";
import PriceToolbar from "./PriceToolbar";
import PriceStatus from "./PriceStatus";
import PriceResults from "./PriceResults";
import PriceSkeleton from "./PriceSkeleton";
export default function Dashboard({ hierarchy, metadata }) {
  const selection = useMarketFilters(hierarchy);
  const { state, district, market, commodity, changeMarket } = selection;
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("featured");
  const [view, setView] = useState("grid");
  const [unit, setUnit] = useState("kg");
  const data = useSnapshot(district.file);
  function reset() {
    changeMarket("");
    setSearch("");
    setSort("featured");
    setUnit("kg");
  }
  const markets = data.rows.length
    ? distinct(data.rows, "market")
    : district.markets;
  const options = distinct(
    data.rows.filter((row) => !market || row.market === market),
    "commodity",
  );
  if (commodity && !options.includes(commodity)) options.push(commodity);
  const rows = selectPrices(data.rows, { market, commodity, search, sort });
  return (
    <>
      <MarketHero {...{ state, district, markets, data, metadata }} />
      <MarketFilters
        hierarchy={hierarchy}
        filters={selection}
        markets={markets}
        options={options}
        reset={reset}
      />
      <PriceActions rows={rows} data={data} />
      <PriceToolbar
        {...{ search, setSearch, sort, setSort, view, setView, unit, setUnit }}
      />
      <PriceStatus {...{ data, metadata, rows, view, unit }} />
      {data.loading && !data.rows.length ? (
        <PriceSkeleton view={view} />
      ) : rows.length ? (
        <PriceResults
          key={JSON.stringify([
            district.file,
            market,
            commodity,
            search,
            sort,
            view,
          ])}
          rows={rows}
          view={view}
          sort={sort}
          unit={unit}
        />
      ) : (
        data.rows.length > 0 && (
          <p>
            No matching prices. <button onClick={reset}>Clear filters</button>
          </p>
        )
      )}
    </>
  );
}
