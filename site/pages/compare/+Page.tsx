import { useData } from "vike-react/useData";
import { CompareBehind } from "../../src/components/CompareBehind";
import { CompareMeasured } from "../../src/components/CompareMeasured";
import { CompareOverview } from "../../src/components/CompareOverview";
import { FeatureMatrix } from "../../src/components/FeatureMatrix";
import { compareHost, type CompareHostId } from "../../src/compare-hosts";
import type { Comparison, HostOption } from "../../src/comparison-types";
import type { Data } from "./+data";

export default function Page() {
  const { comparison, host, hosts } = useData<Data>();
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
      <CompareOverview comparison={comparison} host={host} hosts={hosts} />
      <CompareBehind comparison={comparison} />
      <FeatureMatrix comparison={comparison} />
      <CompareMeasured comparison={comparison} />
      <CompareMethod comparison={comparison} host={host} hosts={hosts} />
      <CompareCall />
    </>
  );
}

function CompareMethod({ comparison, host, hosts }: { comparison: Comparison; host: CompareHostId; hosts: HostOption[] }) {
  const { date, runs, players, headlineRows, featureRows } = comparison;
  const runsCopy = runs !== null ? `Median of ${runs} runs per app` : "Median of the runs listed for each app";
  const other = hosts.find((option) => option.id !== host);
  return (
    <section id="method" className="cmp-band">
      <div className="col">
        <h2>How we measured</h2>
        <p className="lede">{`${headlineRows} measurements decide the speed, and ${featureRows} feature rows decide the features. Nothing is weighted.`}</p>
      </div>
      <div className="wrap">
        <dl className="cmp-run">
          <dt>Machine</dt>
          <dd>
            {`${compareHost(host).label}: ${comparison.host}.`}
            {other ? (
              <>
                {" The same players were measured on "}
                <a href={other.href}>{compareHost(other.id).phrase}</a>
                {", too."}
              </>
            ) : null}
          </dd>
          <dt>Run</dt>
          <dd>{`${runsCopy}, on ${date}; Sonor was measured again later, ${compareHost(host).sonorRun}. Same music library on the same machine for every app, each on the server type it supports.`}</dd>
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
