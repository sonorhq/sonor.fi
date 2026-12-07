import { SONOR_ID, type RowResult } from "../benchmark-results";
import type { Comparison } from "../comparison-types";
import { formatNumber, ordinal, profileOf } from "./compare-format";

/** The measurements where Sonor is strong, with its value, its place and the best other player, as numbers. */
export function CompareMeasured({ comparison }: { comparison: Comparison }) {
  const { measured, headlineRows } = comparison;
  const firsts = measured.filter((result) => result.sonor?.rank === 1).length;
  return (
    <section id="measured" className="cmp-band">
      <div className="col">
        <h2>Measured, not claimed</h2>
        <p className="lede">
          {`${measured.length} of the ${headlineRows} measurements this page leads with. Sonor is first or tied for first in ${firsts} of them.`}
        </p>
      </div>
      <div className="wrap">
        <ul className="cmp-proofs">
          {measured.map((result) => (
            <Proof key={result.row.id} result={result} />
          ))}
        </ul>
      </div>
    </section>
  );
}

function placeChip(result: RowResult): { className: string; text: string } {
  const sonor = result.sonor;
  if (!sonor) return { className: "none", text: "n/a" };
  const of = result.ranked.length;
  if (sonor.rank === 1) {
    return sonor.tied ? { className: "tie", text: `Tied 1st of ${of}` } : { className: "win", text: `1st of ${of}` };
  }
  return { className: "", text: `${ordinal(sonor.rank)} of ${of}` };
}

function Proof({ result }: { result: RowResult }) {
  const { row, sonor, best } = result;
  const unit = row.unit ? ` ${row.unit}` : "";
  const chip = placeChip(result);
  return (
    <li className="cmp-proof">
      <span className="cmp-proof-name">
        {row.label}
        <small>{profileOf(row.id)}</small>
      </span>
      <span className="cmp-proof-val">
        {sonor ? formatNumber(sonor.value) : "n/a"}
        <small>{unit}</small>
      </span>
      <span className="cmp-proof-place">
        <span className={`cmp-chip ${chip.className}`}>{chip.text}</span>
        <span className="cmp-strip" aria-hidden="true">
          {result.ranked.map((entry) => (
            <i key={entry.app.id} className={entry.app.id === SONOR_ID ? "me" : undefined} />
          ))}
        </span>
      </span>
      {best ? (
        <span className="cmp-proof-ref">
          {`Best other: ${best.app.name} `}
          <b>{`${formatNumber(best.value)}${unit}`}</b>
        </span>
      ) : null}
    </li>
  );
}
