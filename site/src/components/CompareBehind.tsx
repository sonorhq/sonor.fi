import { SONOR_ID } from "../benchmark-results";
import type { Comparison, LossCard } from "../comparison-types";
import { formatNumber, ordinal } from "./compare-format";

/** Where another player is ahead: the loss cards with their bars, then the features Sonor does not have. */
export function CompareBehind({ comparison }: { comparison: Comparison }) {
  const { lossCards, sonorLacks, featureRows } = comparison;
  return (
    <section id="behind" className="cmp-band">
      <div className="col">
        <h2>Where another player is ahead</h2>
        <p className="lede">The measurements where another player is ahead of Sonor, and the features Sonor does not have.</p>
      </div>
      <div className="wrap">
        <div className="cmp-behind-grid">
          {lossCards.map((card) => (
            <LossCardView key={card.result.row.id} card={card} />
          ))}
        </div>
        <div className="cmp-lacks">
          <div>
            <h3>Not in Sonor</h3>
            <p>{`${sonorLacks.length} of the ${featureRows} features we checked.`}</p>
          </div>
          <ul className="cmp-chips">
            {sonorLacks.map((feature) => (
              <li key={feature.id}>{feature.label}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function LossCardView({ card }: { card: LossCard }) {
  const { result, bars, text } = card;
  const sonor = result.sonor;
  if (!sonor) return null;
  const unit = result.row.unit;
  const top = Math.max(...bars.map((bar) => bar.value));
  return (
    <div className="cmp-card">
      <span className="cmp-chip loss">
        <span aria-hidden="true">▼</span>
        {` ${ordinal(sonor.rank)} of ${result.ranked.length}`}
      </span>
      <h3>{result.row.label}</h3>
      <p>{text}</p>
      <div className="cmp-vs">
        {bars.map((bar) => {
          const me = bar.app.id === SONOR_ID;
          return (
            <div key={bar.app.id} className={me ? "cmp-vs-row me" : "cmp-vs-row"}>
              <span>{bar.app.name}</span>
              <span className="cmp-bar" aria-hidden="true">
                <i style={{ width: `${(100 * bar.value) / top}%` }} />
              </span>
              <span>{`${formatNumber(bar.value)}${unit ? ` ${unit}` : ""}`}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
