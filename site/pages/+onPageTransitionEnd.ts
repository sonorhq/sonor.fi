import { countPageview } from "../src/analytics";

// Vike's client navigations change the page without a load; count each one (the URL and title are already the new page's).
export default function onPageTransitionEnd() {
  countPageview();
}
