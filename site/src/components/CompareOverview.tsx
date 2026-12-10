import { useState, type KeyboardEvent } from "react";
import { SONOR_ID } from "../benchmark-results";
import { compareHost, type CompareHostId } from "../compare-hosts";
import type { Comparison, HostOption, PlayerScore } from "../comparison-types";
import { listed, points } from "./compare-format";
import { HostSwitch } from "./HostSwitch";
import { Scorecard } from "./Scorecard";
import { SpeedMap } from "./SpeedMap";

type View = "map" | "table";
const VIEWS: View[] = ["map", "table"];
const VIEW_NAMES: Record<View, string> = { map: "Map", table: "Table" };

/** The /compare overview: the headline, three facts, the map or table, the scorecard and the fine print. */
export function CompareOverview({ comparison, host, hosts }: { comparison: Comparison; host: CompareHostId; hosts: HostOption[] }) {
  const [view, setView] = useState<View>("map");
  const sonor = comparison.players.find((player) => player.id === SONOR_ID);
  if (!sonor) return null;

  const select = (next: View, focus: boolean) => {
    setView(next);
    if (focus) document.getElementById(`tab-cmp-${next}`)?.focus();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const targets: Record<string, number> = {
      ArrowRight: (index + 1) % VIEWS.length,
      ArrowLeft: (index - 1 + VIEWS.length) % VIEWS.length,
      Home: 0,
      End: VIEWS.length - 1,
    };
    const target = targets[event.key];
    if (target === undefined) return;
    event.preventDefault();
    select(VIEWS[target], true);
  };

  const { players, featureRows, headlineRows, dominators, date, checked, runs } = comparison;
  const { phrase } = compareHost(host);
  const others = players.filter((player) => player.id !== SONOR_ID);
  const count = players.length;
  const bestAverage = players.every((player) => player.average >= sonor.average);
  const fastest = others.slice(0, 2);
  const fewer = fastest.filter((player) => player.features < sonor.features);
  const more = others.filter((player) => player.features > sonor.features).sort((a, b) => b.features - a.features);
  const mostFeatures = others.every((player) => player.features < sonor.features);
  const fastestAverage = others.every((player) => player.average > sonor.average);
  // The memory fact is null when Sonor is the lightest, or when the memory row is missing.
  const lightest = comparison.memory === null;
  const motto = mostFeatures && fastestAverage && lightest;
  const dominatorNames = dominators.map((dominator) => players.find((player) => player.id === dominator)?.name ?? dominator);
  const otherPlayers = others.length === 1 ? "1 other player" : `${others.length} other players`;
  const withScore = (player: PlayerScore) => `${player.short} (${points(player.features)})`;
  const headToHead = more.map((player, index) => {
    const record = player.headToHead;
    const total = record ? record.wins + record.ties + record.losses : 0;
    return `${record?.wins ?? 0} of ${total}${index === 0 ? " measurements" : ""} against ${player.name}`;
  });
  const memory = comparison.memory;

  return (
    <section id="speed-and-features" className="cmp-overview">
      <div className="col">
        <h1 className="cmp-title">
          {motto
            ? "Way more, for far less."
            : dominators.length === 0
              ? "Faster than the players that do more. Does more than the players that keep up."
              : `Sonor's speed and features, against ${otherPlayers}`}
        </h1>
        {motto ? (
          <p className="lede">
            {`More features than any other player here, ${points(sonor.features)} of ${featureRows}, the best average place for speed, ${sonor.average.toFixed(2)}, and the least memory when idle.`}
          </p>
        ) : null}
        <p className="lede">
          {`We ran Sonor and ${otherPlayers} through the same ${headlineRows} measurements on ${phrase}, then went through what each of them can do, from its own documentation.`}
        </p>
        <p className="lede">
          {dominators.length === 0
            ? "No player is ahead of Sonor on both speed and features."
            : `${listed(dominatorNames)} ${dominatorNames.length === 1 ? "is" : "are"} ahead of Sonor on both speed and features.`}
        </p>
      </div>

      <div className="wrap">
        <HostSwitch hosts={hosts} host={host} date={date} />
        <div className="cmp-facts">
          <div>
            <b>
              {sonor.topThree}
              <small>of {sonor.measured}</small>
            </b>
            <strong>Top three for speed</strong>
            <span>
              {`Sonor is in the first three in ${sonor.topThree} of the ${sonor.measured} measurements this page leads with, and first or tied for first in ${sonor.firsts}. ${bestAverage ? `Its average place, ${sonor.average.toFixed(2)}, is the best of the players measured.` : `Its average place is ${sonor.average.toFixed(2)}.`}`}
            </span>
          </div>
          <div>
            <b>
              {points(sonor.features)}
              <small>of {featureRows}</small>
            </b>
            <strong>{fewer.length === fastest.length && fastest.length > 0 ? "More features than the fast ones" : "Features"}</strong>
            <span>
              {`Sonor has ${points(sonor.features)} of the ${featureRows} features we checked${fewer.length > 0 ? `; ${listed(fewer.map(withScore))} ${fewer.length === 1 ? "has" : "have"} fewer` : ""}.`}
              {more.length > 0
                ? ` ${listed(more.map(withScore))} ${more.length === 1 ? "has" : "have"} more, and Sonor is the faster one in ${listed(headToHead)}.`
                : ""}
            </span>
          </div>
          {memory ? (
            <div className="cmp-behind">
              <b>
                {memory.value}
                <small>{memory.unit}</small>
              </b>
              <strong>Where it is behind: memory</strong>
              <span>
                {`Idle, Sonor uses ${memory.value} ${memory.unit}. ${memory.others.map((other) => `${other.name} uses ${other.value} ${memory.unit}`).join(" and ")}. `}
                <a href="#behind">What else it loses</a>
              </span>
            </div>
          ) : null}
        </div>

        <div className="tabs two cmp-switch" role="tablist" aria-label="How to read the comparison">
          {VIEWS.map((name, index) => (
            <button
              key={name}
              type="button"
              role="tab"
              id={`tab-cmp-${name}`}
              aria-controls={`panel-cmp-${name}`}
              aria-selected={view === name}
              tabIndex={view === name ? 0 : -1}
              onClick={() => select(name, false)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              {VIEW_NAMES[name]}
            </button>
          ))}
        </div>

        <div
          className="cmp-panel cmp-map-panel"
          role="tabpanel"
          tabIndex={0}
          id="panel-cmp-map"
          aria-labelledby="tab-cmp-map"
          hidden={view !== "map"}
        >
          <h2>Speed against features</h2>
          <p>
            {`Higher is faster; further right does more. One dot per player. ${
              dominators.length === 0
                ? "No dot is above and to the right of Sonor."
                : `${listed(dominatorNames)} ${dominatorNames.length === 1 ? "is" : "are"} above and to the right of Sonor.`
            }`}
          </p>
          <SpeedMap comparison={comparison} host={host} />
        </div>

        <div
          className="cmp-panel cmp-table-panel"
          role="tabpanel"
          tabIndex={0}
          id="panel-cmp-table"
          aria-labelledby="tab-cmp-table"
          hidden={view !== "table"}
        >
          <h2>The same numbers</h2>
          <p>Sorted by speed, fastest first. A lower average place is better.</p>
          <div className="cmp-scroll" tabIndex={0} role="region" aria-label={`The same numbers, ${count} players`}>
          <table className="cmp-rank">
            <thead>
              <tr>
                <th scope="col">Player</th>
                <th scope="col">In the top three</th>
                <th scope="col">Average place</th>
                <th scope="col">
                  Features
                  <small>{`of ${featureRows}`}</small>
                </th>
              </tr>
            </thead>
            <tbody>
              {players.map((player) => (
                <tr key={player.id} className={player.id === SONOR_ID ? "me" : undefined}>
                  <th scope="row">{player.short}</th>
                  <td>{`${player.topThree} of ${player.measured}`}</td>
                  <td>{player.average.toFixed(2)}</td>
                  <td>{points(player.features)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>

        <div className="cmp-actions">
          <Scorecard comparison={comparison} />
        </div>

        <p className="cmp-fine">
          {`Speed: each player's place in each of the ${headlineRows} headline measurements, averaged; a tie shares the place, and a player that cannot run a measurement is not ranked in it. The players are ordered by the share of their measurements in the top three, ties by average place. Measured on Linux on ${date} (${comparison.host}), with a GPU and with software rendering, ${runs !== null ? `median of ${runs} runs` : "median of the runs listed for each app"}. Features: one point for each feature a player has, half for one it has in part, none for one we could not confirm in its own documentation. Features as read on ${checked}. We do not add speed and features into one score, because any weighting would be ours. `}
          <a href="#measured">The measurements</a> · <a href="#feature-matrix">The features</a>
        </p>
      </div>
    </section>
  );
}
