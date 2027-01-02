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

export default function MarketFilters({
  hierarchy,
  filters,
  markets,
  options,
  reset,
}) {
  const {
    state,
    district,
    market,
    commodity,
    setState,
    changeDistrict,
    changeMarket,
    setCommodity,
  } = filters;
  return (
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
  );
}
