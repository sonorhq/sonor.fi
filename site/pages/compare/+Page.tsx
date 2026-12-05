import { useData } from "vike-react/useData";
import { CompareBehind } from "../../src/components/CompareBehind";
import { CompareMeasured } from "../../src/components/CompareMeasured";
import { CompareOverview } from "../../src/components/CompareOverview";
import { FeatureMatrix } from "../../src/components/FeatureMatrix";
import type { Comparison } from "../../src/comparison-types";
import type { Data } from "./+data";

export default function Page() {
  const { comparison } = useData<Data>();
  if (!comparison) {
    return (
      <section className="cmp-overview">
        <div className="col">
          <h1 className="cmp-title">The comparison is on its way</h1>
          <p className="lede">The measured results and the feature answers are not in this build yet.</p>
        </div>
      </section>
    );
  }
  return (
    <>
      <CompareOverview comparison={comparison} />
      <CompareBehind comparison={comparison} />
      <FeatureMatrix comparison={comparison} />
      <CompareMeasured comparison={comparison} />
      <CompareMethod comparison={comparison} />
      <CompareCall />
    </>
  );
}

function CompareMethod({ comparison }: { comparison: Comparison }) {
  const { host, date, runs, players, headlineRows, featureRows } = comparison;
  const runsCopy = runs !== null ? `Median of ${runs} runs per app` : "Median of the runs listed for each app";
  return (
    <section id="method" className="cmp-band">
      <div className="col">
        <h2>How we measured</h2>
        <p className="lede">{`${headlineRows} measurements decide the speed, and ${featureRows} feature rows decide the features. Nothing is weighted.`}</p>
      </div>
      <div className="wrap">
        <dl className="cmp-run">
          <dt>Host</dt>
          <dd>{host}</dd>
          <dt>Run</dt>
          <dd>{`${runsCopy}, on ${date}. Same music library on the same machine for every app, each on the server type it supports.`}</dd>
          <dt>Rendering</dt>
          <dd>The measurements come in two rendering profiles, one with a GPU and one with software rendering. The page leads with rows from both.</dd>
          <dt>Versions</dt>
          <dd>
            {players.map((player) => (
              <span key={player.id} className="cmp-ver">
                <b>{player.name}</b> <i>{player.version}</i>
              </span>
            ))}
          </dd>
        </dl>
      </div>
    </section>
  );
}

function CompareCall() {
  return (
    <section className="cmp-cta">
      <div className="col">
        <h2>Try Sonor on the device you listen on</h2>
        <p className="lede">Download it for your platform, or read how we measured it above.</p>
      </div>
      <div className="wrap cmp-actions">
        <a className="btn btn-primary" href="/#download">
          Get Sonor
        </a>
        <a className="btn btn-ghost" href="#measured">
          Read the measurements
        </a>
      </div>
    </section>
  );
}
