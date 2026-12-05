import { useRef } from "react";
import { SONOR_ID } from "../benchmark-results";
import type { Comparison, PlayerScore } from "../comparison-types";
import { ordinal, placeClass, points } from "./compare-format";

/** The scorecard: every player's places and feature points, opened from a button into a native dialog. */
export function Scorecard({ comparison }: { comparison: Comparison }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button ref={opener} type="button" className="btn btn-ghost cmp-open" onClick={() => dialog.current?.showModal()}>
        Open the scorecard
      </button>
      <dialog
        ref={dialog}
        className="compare-modal"
        aria-labelledby="compare-scorecard-title"
        onClick={(event) => {
          // A click on the dialog itself lands on the backdrop; its content is inside a padded box.
          if (event.target === dialog.current) close();
        }}
        onClose={() => opener.current?.focus()}
      >
        <div className="cmp-modal-body">
          <div className="cmp-modal-head">
            <h2 id="compare-scorecard-title">Scorecard</h2>
            <button type="button" className="cmp-close" onClick={close} aria-label="Close the scorecard">
              ×
            </button>
          </div>
          <ScorecardTable comparison={comparison} />
          <ul className="cmp-legend">
            <li>
              <span className="cmp-pl top">1st</span> In the first three of the {comparison.players.length}
            </li>
            <li>
              <span className="cmp-pl mid">4th</span> Upper half
            </li>
            <li>
              <span className="cmp-pl low">8th</span> Lower half
            </li>
            <li>
              <span className="cmp-pl none" title="The player has no comparable measurement in this group">n/a</span> The player
              cannot run those measurements
            </li>
            <li>Sorted by speed, fastest first.</li>
          </ul>
        </div>
      </dialog>
    </>
  );
}

function ScorecardTable({ comparison }: { comparison: Comparison }) {
  const { players, categories, groups } = comparison;
  const count = players.length;

  return (
    <div className="cmp-scroll" tabIndex={0} role="region" aria-label={`Scorecard, ${count} players`}>
      <table className="cmp-card-table">
        <thead>
          <tr>
            <th rowSpan={2} scope="col" className="cmp-app-col">
              Player
            </th>
            <th colSpan={categories.length + 1} scope="colgroup" className="cmp-grp">
              Speed: place among the {count}, by group of measurements
            </th>
            <th colSpan={groups.length + 1} scope="colgroup" className="cmp-grp">
              Features: points in each group
            </th>
          </tr>
          <tr>
            <th scope="col" className="cmp-tot">
              Overall
            </th>
            {categories.map((category) => (
              <th key={category.label} scope="col">
                {category.label}
                <small>of {category.of}</small>
              </th>
            ))}
            <th scope="col" className="cmp-tot">
              Total
            </th>
            {groups.map((group) => (
              <th key={group.label} scope="col">
                {group.label}
                <small>of {group.rows}</small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {players.map((player) => (
            <ScorecardRow key={player.id} player={player} comparison={comparison} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ScorecardRow({ player, comparison }: { player: PlayerScore; comparison: Comparison }) {
  const count = comparison.players.length;
  return (
    <tr className={player.id === SONOR_ID ? "me" : undefined}>
      <th scope="row" className="cmp-app-col">
        {player.name}
      </th>
      <td className="cmp-tot">
        <Chip place={player.speedPlace} of={count} />
        <small>
          {player.topThree} of {player.measured} in the top three
        </small>
      </td>
      {comparison.categories.map((category) => {
        const place = category.places[player.id];
        return (
          <td key={category.label}>
            {place === null || place === undefined ? (
              <span className="cmp-pl none" title="No comparable measurement in this group">
                n/a
              </span>
            ) : (
              <Chip place={place} of={category.of} />
            )}
          </td>
        );
      })}
      <td className="cmp-tot">
        <b>{points(player.features)}</b>
        <small>of {comparison.featureRows}</small>
      </td>
      {comparison.groups.map((group) => {
        const value = player.groups[group.label] ?? 0;
        const width = Math.round((100 * value) / group.rows);
        return (
          <td key={group.label}>
            <span className="cmp-meter" title={`${points(value)} of ${group.rows}`}>
              <i style={{ width: `${width}%` }} />
            </span>
            <span className="cmp-mv">{points(value)}</span>
          </td>
        );
      })}
    </tr>
  );
}

function Chip({ place, of }: { place: number; of: number }) {
  return <span className={`cmp-pl ${placeClass(place, of)}`}>{ordinal(place)}</span>;
}
