export default function PriceSkeleton({ view }) {
  if (view === "table")
    return (
      <div className="table skeleton-table" aria-hidden="true">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index}>
            {Array.from({ length: 6 }, (_, cell) => (
              <span className="placeholder" key={cell} />
            ))}
          </div>
        ))}
      </div>
    );
  return (
    <div className="grid skeleton-grid" aria-hidden="true">
      {Array.from({ length: 12 }, (_, index) => (
        <div className="skeleton-card" key={index}>
          <div className="art placeholder" />
          <div className="info">
            <span className="placeholder" />
            <span className="placeholder" />
            <span className="placeholder" />
          </div>
        </div>
      ))}
    </div>
  );
}
