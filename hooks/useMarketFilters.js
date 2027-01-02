import { useState, useEffect } from "react";
export function useMarketFilters(hierarchy) {
  const [state, setState] = useState(hierarchy[0]);
  const [district, setDistrict] = useState(state.districts[0]);
  const [market, setMarket] = useState("");
  const [commodity, setCommodity] = useState("");
  const [ready, setReady] = useState(false);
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
  return {
    state,
    district,
    market,
    commodity,
    setState,
    changeDistrict,
    changeMarket,
    setCommodity,
  };
}
