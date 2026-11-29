import { startAnalytics } from "../src/analytics";

// Loads the page counter after the page is interactive, so it never delays the first paint.
export default function onHydrationEnd() {
  void startAnalytics();
}
