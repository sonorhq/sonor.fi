import type { CompareSummary } from "../comparison-types";
import { points } from "./compare-format";

/** The home page's comparison teaser: three facts from the measurements and the features, and the way to the page. */
export function CompareTeaser({ summary }: { summary: CompareSummary }) {
  const { phrase, players, topThree, measured, features, featureRows, memory, alsoOn } = summary;
  return (
    <section id="compare">
      <div className="col">
        <h2>How Sonor compares</h2>
        <p className="lede">{`We measured Sonor and ${players - 1} other players on the same library, and checked what each of them can do.`}</p>
      </div>
      <div className="wrap">
        <div className="cmp-facts">
          <div>
            <b>
              {topThree}
              <small>of {measured}</small>
            </b>
            <strong>Top three for speed</strong>
            <span>
              {`Sonor is in the first three in ${topThree} of the ${measured} headline measurements on ${phrase}${alsoOn ? ", and " : "."}`}
              {alsoOn ? (
                <>
                  <a href={alsoOn.href}>{`${alsoOn.topThree} of ${alsoOn.measured} on ${alsoOn.phrase}`}</a>
                  {"."}
                </>
              ) : null}
            </span>
          </div>
          <div>
            <b>
              {points(features)}
              <small>of {featureRows}</small>
            </b>
            <strong>Features</strong>
            <span>{`Sonor has ${points(features)} of the ${featureRows} features we checked, read from each player's own documentation.`}</span>
          </div>
          {memory ? (
            <div className="cmp-behind">
              <b>
                {memory.value}
                <small>{memory.unit}</small>
              </b>
              <strong>Where it is behind: memory</strong>
              <span>
                {`Idle on ${phrase}, Sonor uses ${memory.value} ${memory.unit}${memory.others.length > 0 ? `, against ${memory.others.map((other) => `${other.name} at ${other.value} ${memory.unit}`).join(" and ")}` : ""}.`}
              </span>
            </div>
          ) : null}
        </div>
        <p className="cmp-actions">
          <a className="btn btn-ghost" href="/compare">
            See how Sonor compares
          </a>
        </p>
      </div>
    </section>
  );
}
