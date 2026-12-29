import { SONOR_ID } from "../benchmark-results";
import type { Comparison, FeatureCell, Has, PlayerScore } from "../comparison-types";
import { listed, points } from "./compare-format";

const GLYPH: Record<Has, { glyph: string; word: string }> = {
  yes: { glyph: "✓", word: "Yes" },
  part: { glyph: "", word: "In part" },
  no: { glyph: "-", word: "No" },
  unknown: { glyph: "?", word: "Not confirmed" },
};

/** The feature matrix, its sources and the combinations: Sonor first, then the other players by feature total. */
export function FeatureMatrix({ comparison }: { comparison: Comparison }) {
  const { players, matrix, featureRows, checked, combinations, onlySonor } = comparison;
  const sonor = players.find((player) => player.id === SONOR_ID);
  if (!sonor) return null;
  const columns = [sonor, ...players.filter((player) => player.id !== SONOR_ID).sort((a, b) => b.features - a.features)];
  const width = columns.length + 1;

  return (
    <section id="feature-matrix" className="cmp-band">
      <div className="col">
        <h2>What each player can do</h2>
        <p className="lede">{`The same ${players.length} players as the measurements. Every answer for another player comes from its own website, README, release notes or source, read on ${checked}.`}</p>
      </div>
      <div className="wrap">
        <div className="cmp-scroll cmp-matrix-scroll" tabIndex={0} role="region" aria-label={`Feature matrix, ${players.length} players`}>
          <table className="cmp-matrix">
            <thead>
              <tr>
                <th scope="col" className="cmp-feat-col">
                  Feature
                </th>
                {columns.map((player) => (
                  <th key={player.id} scope="col" className={player.id === SONOR_ID ? "me" : undefined}>
                    {player.id === SONOR_ID ? (
                      player.short
                    ) : (
                      <a href={player.home} rel="noopener nofollow">
                        {player.short}
                      </a>
                    )}
                    <small>{`${points(player.features)} of ${featureRows}`}</small>
                  </th>
                ))}
              </tr>
            </thead>
            {matrix.map((group) => (
              <tbody key={group.label}>
                <tr className="cmp-group">
                  <th colSpan={width} scope="rowgroup">
                    <span className="cmp-group-label">{group.label}</span>
                  </th>
                </tr>
                {group.rows.map((row) => (
                  <tr key={row.id}>
                    <th scope="row" className="cmp-feat-col">
                      {row.label}
                      {row.note ? <small>{row.note}</small> : null}
                    </th>
                    {columns.map((player) => (
                      <AnswerCell
                        key={player.id}
                        player={player}
                        answer={row.answers[player.id] ?? { has: "unknown" }}
                        isSonor={player.id === SONOR_ID}
                      />
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>

        <ul className="cmp-legend">
          <li>
            <b>✓</b> Has it
          </li>
          <li>
            <span className="cmp-half" aria-hidden="true" /> In part; the cell says what is missing
          </li>
          <li>
            <b>-</b> Does not have it
          </li>
          <li>
            <b>?</b> Not confirmed in the player's own documentation; counted as no
          </li>
        </ul>
        <p className="cmp-fine">
          {`Features are read on ${checked} for each player's latest version. Speed is measured on the versions listed under the method. If an answer is wrong or out of date, `}
          <a href="https://github.com/sonorhq/sonor/issues">tell us</a> and we will correct it.
        </p>

        <div className="cmp-sources">
          <h3>Sources for every answer</h3>
          {columns.map((player) => (
            <SourceList key={player.id} player={player} comparison={comparison} />
          ))}
        </div>

        <div className="cmp-combos-block">
          <h3>What Sonor puts together</h3>
          {onlySonor.length === 0 ? (
            <p>No single feature here is Sonor's alone.</p>
          ) : (
            <>
              <p>Only Sonor has these:</p>
              <ul className="cmp-chips">
                {onlySonor.map((feature) => (
                  <li key={feature.id}>{feature.label}</li>
                ))}
              </ul>
            </>
          )}
          <ul className="cmp-combos">
            {combinations.map((combo) => {
              const others = combo.owners.filter((id) => id !== SONOR_ID).map((id) => players.find((p) => p.id === id)?.name ?? id);
              return (
                <li key={combo.title} className="cmp-combo">
                  <span className="cmp-chip">{others.length === 0 ? "Only Sonor" : `${listed(["Sonor", ...others])} only`}</span>
                  <h4>{combo.title}</h4>
                  <p>{combo.text}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

function AnswerCell({ player, answer, isSonor }: { player: PlayerScore; answer: FeatureCell; isSonor: boolean }) {
  const { glyph, word } = GLYPH[answer.has];
  const tip = `${player.name}: ${word}${answer.note ? `. ${answer.note}` : ""}`;
  return (
    <td className={`cmp-${answer.has}${isSonor ? " me" : ""}`} title={tip}>
      {answer.has === "part" ? <span className="cmp-half" aria-hidden="true" /> : <span aria-hidden="true">{glyph}</span>}
      <span className="sr-only">{word}</span>
      {answer.note ? <small>{answer.note}</small> : null}
    </td>
  );
}

function SourceList({ player, comparison }: { player: PlayerScore; comparison: Comparison }) {
  return (
    <details className="cmp-source">
      <summary>{`${player.name}: sources for its ${comparison.featureRows} answers`}</summary>
      <ul>
        {comparison.matrix.flatMap((group) =>
          group.rows.map((row) => {
            const answer = row.answers[player.id] ?? { has: "unknown" as const };
            const external = answer.source?.startsWith("https://");
            return (
              <li key={row.id}>
                {`${row.label}: `}
                <b>{GLYPH[answer.has].word}</b>
                {answer.note ? `. ${answer.note}` : ""}
                {answer.source ? (
                  <>
                    {" ("}
                    {external ? (
                      <a href={answer.source} rel="noopener nofollow">
                        link
                      </a>
                    ) : (
                      <a href={answer.source}>link</a>
                    )}
                    {")"}
                  </>
                ) : null}
              </li>
            );
          }),
        )}
      </ul>
    </details>
  );
}
