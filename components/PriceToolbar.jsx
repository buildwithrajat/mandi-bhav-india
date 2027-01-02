import { Search, List, LayoutGrid } from "lucide-react";
export default function PriceToolbar({
  search,
  setSearch,
  sort,
  setSort,
  view,
  setView,
  unit,
  setUnit,
}) {
  return (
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
          <button key={u} aria-pressed={unit === u} onClick={() => setUnit(u)}>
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
  );
}
