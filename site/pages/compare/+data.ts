// Environment: server
// Runs on the Worker for each request to /compare. The comparison is computed here, so the page's code and its data
// carry only the view, and the hidden apps never leave the server.
import { shownComparison } from "../../src/comparison-server";

export { data };
export type Data = Awaited<ReturnType<typeof data>>;

function data() {
  return { comparison: shownComparison() };
}
