// Environment: server
// Runs on the Worker for each request to /compare. The comparison is computed here, so the page's code and its data
// carry only the view, and the hidden apps never leave the server. The machine comes from ?host=; an unknown one, or one
// with no view, shows the default machine.
import { availableHosts, shownComparisons } from "../../src/comparison-server";
import { DEFAULT_HOST, parseHost } from "../../src/compare-hosts";

export { data };
export type Data = Awaited<ReturnType<typeof data>>;

function data(pageContext: { urlParsed?: { search?: Record<string, string> } }) {
  const views = shownComparisons();
  const hosts = availableHosts(views);
  const requested = parseHost(pageContext.urlParsed?.search?.host);
  const host = hosts.some((option) => option.id === requested) ? requested : DEFAULT_HOST;
  return { comparison: views[host], host, hosts };
}
