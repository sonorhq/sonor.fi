import { useId, useState } from "react";
import { SONOR_ID } from "../benchmark-results";
import type { CompareHostId } from "../compare-hosts";
import type { Comparison, PlayerScore } from "../comparison-types";
import { listed, points } from "./compare-format";

const W = 760;
const H = 440;
const L = 64;
const R = 28;
const T = 28;
const B = 56;
const STEP = 0.2;

type Nudge = [number, number, "start" | "middle" | "end"];

/** Label offsets [dx, dy, anchor] for the players whose dots sit close together; each machine's dots sit differently. */
const NUDGE: Record<CompareHostId, Record<string, Nudge>> = {
  desktop: {
    [SONOR_ID]: [12, 5, "start"],
    octoplayer: [0, 22, "middle"],
    feishin: [-10, 16, "end"],
    jellybox: [0, -12, "middle"],
    tauon: [0, -12, "middle"],
  },
  "low-end": {
    [SONOR_ID]: [12, 5, "start"],
    jellybox: [0, 24, "middle"],
    feishin: [-12, 7, "end"],
    octoplayer: [0, -14, "middle"],
    tauon: [10, 4, "start"],
  },
};

interface Tip {
  x: number;
  y: number;
  text: string;
}

/**
 * The speed-against-features map: x is the features a player has, y the share of its measurements in the top three.
 * Hovering or focusing a dot shows its numbers; the same numbers are in the table beside it.
 */
export function SpeedMap({ comparison, host }: { comparison: Comparison; host: CompareHostId }) {
  const id = useId();
  const [tip, setTip] = useState<Tip | null>(null);
  const { players, featureRows, headlineRows } = comparison;
  const sonor = players.find((player) => player.id === SONOR_ID);
  if (!sonor) return null;

  const maxFeatures = Math.max(...players.map((player) => player.features));
  const xmax = Math.max(5 * (Math.floor(maxFeatures / 5) + 1), 10);
  // The next step above the highest share, so a dot never sits on the top edge (a share of exactly 80% would).
  const topShare = Math.max(...players.map((player) => player.topThreeShare));
  const ymax = Math.min(1, (Math.floor(topShare / STEP + 1e-9) + 1) * STEP);
  const X = (features: number) => L + ((W - L - R) * features) / xmax;
  const Y = (share: number) => T + ((H - T - B) * (ymax - share)) / ymax;

  const more = players.filter((player) => player.features > sonor.features);
  const lower = more.every((player) => player.topThreeShare < sonor.topThreeShare);
  const highest = players.every((player) => player.id === SONOR_ID || player.topThreeShare < sonor.topThreeShare);
  const moreNames = listed(more.map((player) => player.name));
  const sentence =
    more.length === 0
      ? ""
      : `${moreNames} ${more.length === 1 ? "has" : "have"} more features${lower ? " and a lower share in the top three" : ""}.`;

  const ticks = Array.from({ length: Math.round(ymax / STEP) + 1 }, (_, index) => index * STEP);
  const ordered = [...players].sort((a, b) => Number(a.id === SONOR_ID) - Number(b.id === SONOR_ID));
  const describe = (player: PlayerScore) =>
    `${player.name}: ${player.topThree} of ${player.measured} in the top three, average place ${player.average.toFixed(2)}, ${points(player.features)} of ${featureRows} features`;

  return (
    <div className="cmp-map-wrap">
      <svg
        className="cmp-map"
        viewBox={`0 0 ${W} ${H}`}
        role="group"
        aria-labelledby={`${id}-t ${id}-d`}
        onKeyDown={(event) => {
          if (event.key === "Escape") setTip(null);
        }}
      >
        <title id={`${id}-t`}>{`Speed against features, ${players.length} players`}</title>
        <desc id={`${id}-d`}>
          {`Each player is placed by its share of ${headlineRows} measurements in the top three and by its features of ${featureRows}. ${highest ? "Sonor is the highest dot. " : ""}${sentence}`}
        </desc>
        {ticks.map((share) => (
          <g key={`y${share}`}>
            <line className="cmp-grid" x1={L} x2={W - R} y1={Y(share)} y2={Y(share)} />
            <text className="cmp-tick" x={L - 10} y={Y(share) + 4} textAnchor="end">
              {`${Math.round(share * 100)}%`}
            </text>
          </g>
        ))}
        {Array.from({ length: xmax / 5 + 1 }, (_, index) => index * 5).map((features) => (
          <g key={`x${features}`}>
            <line className="cmp-grid" x1={X(features)} x2={X(features)} y1={T} y2={H - B} />
            <text className="cmp-tick" x={X(features)} y={H - B + 18} textAnchor="middle">
              {features}
            </text>
          </g>
        ))}
        <text className="cmp-axis" x={(L + W - R) / 2} y={H - 8} textAnchor="middle">
          {`Features it has, of the ${featureRows} we checked  →`}
        </text>
        <text className="cmp-axis" transform={`translate(14 ${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle">
          {`In the top three, share of ${headlineRows} measurements  →`}
        </text>
        {ordered.map((player) => {
          const x = X(player.features);
          const y = Y(player.topThreeShare);
          const me = player.id === SONOR_ID;
          const [dx, dy, anchor] = NUDGE[host][player.id] ?? [10, 4, "start"];
          const text = describe(player);
          return (
            <g
              key={player.id}
              className={me ? "cmp-dot me" : "cmp-dot"}
              tabIndex={0}
              role="img"
              aria-label={text}
              onMouseEnter={() => setTip({ x, y, text })}
              onMouseLeave={() => setTip(null)}
              onFocus={() => setTip({ x, y, text })}
              onBlur={() => setTip(null)}
            >
              <circle className="cmp-hit" cx={x} cy={y} r={16} />
              <circle className="cmp-pt" cx={x} cy={y} r={me ? 8 : 6} />
              <text x={x + dx} y={y + dy} textAnchor={anchor}>
                {player.short}
              </text>
            </g>
          );
        })}
      </svg>
      {tip ? (
        <div className="cmp-tip" style={{ left: `${(tip.x / W) * 100}%`, top: `${(tip.y / H) * 100}%` }} aria-hidden="true">
          {tip.text}
        </div>
      ) : null}
    </div>
  );
}
