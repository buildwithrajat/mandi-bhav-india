import { useState } from "react";
import { sortedGroups } from "../src/lib/prices.js";
import PriceCard from "./PriceCard";
import ComparisonDialog from "./ComparisonDialog";
export default function PriceGallery({ rows, sort, unit }) {
  const [selection, setSelection] = useState(null);
  const groups = sortedGroups(rows, sort);
  const selected = groups.find((group) => group.name === selection);
  return (
    <>
      <div className="grid">
        {groups.map((group, index) => (
          <PriceCard
            key={group.name}
            group={group}
            index={index}
            unit={unit}
            onSelect={() => setSelection(group.name)}
          />
        ))}
      </div>
      {selected && (
        <ComparisonDialog
          selected={selected}
          unit={unit}
          onClose={() => setSelection(null)}
        />
      )}
    </>
  );
}
