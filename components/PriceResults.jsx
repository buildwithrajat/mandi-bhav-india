import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { sortedGroups } from "../src/lib/prices.js";
import PriceGallery from "./PriceGallery";
import PriceTable from "./PriceTable";

export default function PriceResults({ rows, view, sort, unit }) {
  const gallery = view === "grid";
  const pageSize = gallery ? 12 : 25;
  const [limit, setLimit] = useState(pageSize);
  const items = gallery ? sortedGroups(rows, sort) : rows;
  const visible = items.slice(0, limit);
  return (
    <>
      <div id="price-results">
        {gallery ? (
          <PriceGallery groups={visible} unit={unit} />
        ) : (
          <PriceTable rows={visible} unit={unit} />
        )}
      </div>
      {items.length > pageSize && (
        <div className="pagination">
          <span aria-live="polite">
            Showing {visible.length} of {items.length}{" "}
            {gallery ? "crops" : "records"}
          </span>
          {visible.length < items.length && (
            <button
              aria-controls="price-results"
              onClick={() => setLimit((count) => count + pageSize)}
            >
              Load more <ChevronDown size={18} />
            </button>
          )}
        </div>
      )}
    </>
  );
}
