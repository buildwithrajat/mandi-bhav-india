import { X } from "lucide-react";
import PriceTable from "./PriceTable";
import { useEffect, useRef } from "react";
export default function ComparisonDialog({ selected, unit, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return (
    <dialog onClose={onClose} ref={dialog} aria-labelledby="details">
      <div className="bar">
        <h2 id="details">
          {selected?.name} · per {unit}
        </h2>
        <button onClick={() => dialog.current.close()} aria-label="Close">
          <X />
        </button>
      </div>
      {selected && <PriceTable rows={selected.records} unit={unit} />}
    </dialog>
  );
}
