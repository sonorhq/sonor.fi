import { compareHost, type CompareHostId } from "../compare-hosts";
import type { HostOption } from "../comparison-types";

/**
 * The machine switch: one link per machine, so each machine's view has its own URL and works without a script.
 * `keep-scroll-position` keeps the reader where they are when the numbers change.
 */
export function HostSwitch({ hosts, host, date }: { hosts: HostOption[]; host: CompareHostId; date: string }) {
  if (hosts.length < 2) return null;
  return (
    <>
      <nav className="tabs two cmp-hosts" aria-label="Machine">
        {hosts.map((option) => (
          <a key={option.id} href={option.href} aria-current={option.id === host ? "true" : undefined} keep-scroll-position="">
            {option.label}
          </a>
        ))}
      </nav>
      <p className="cmp-host-line">{`Measured on ${compareHost(host).phrase}, ${date}.`}</p>
    </>
  );
}
