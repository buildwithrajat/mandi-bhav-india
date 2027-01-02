import { Sprout, ExternalLink } from "lucide-react";
import hierarchy from "../public/data/hierarchy.json";
import metadata from "../public/data/metadata.json";
import Dashboard from "../components/Dashboard";

export default function Home() {
  return (
    <>
      <header>
        <div className="wrap bar">
          <a className="brand" href="./">
            <span>
              <Sprout size={25} />
            </span>
            Mandi Bhav India
          </a>
          <a href={metadata.source_url} target="_blank" rel="noreferrer">
            AGMARKNET <ExternalLink size={15} />
          </a>
        </div>
      </header>
      <main className="wrap">
        <Dashboard hierarchy={hierarchy} metadata={metadata} />
      </main>
      <footer className="wrap">
        Independent project using{" "}
        <a href={metadata.source_url}>AGMARKNET via data.gov.in</a> ·{" "}
        <a href="https://data.gov.in/Godl">Open Government Data Licence</a>.
        Wholesale prices may differ from retail prices. Reporting dates are
        shown in each market record.
      </footer>
    </>
  );
}
