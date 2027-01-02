import { RefreshCw, Download } from "lucide-react";
import { download } from "../src/lib/csv.js";
import { distinct } from "../src/lib/prices.js";
export default function PriceActions({ rows, data }) {
  return (
    <div className="bar title">
      <h2>
        Market prices{" "}
        {data.rows.length > 0 && <em>{distinct(rows, "commodity").length}</em>}
      </h2>
      <div className="tools">
        <button disabled={data.loading} onClick={data.refresh}>
          <RefreshCw size={16} />
          Refresh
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
  );
}
