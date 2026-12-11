import type { CV } from "@/queries/cv";
import type { Home } from "@/queries/home";

import cv from "./cv.json";
import home from "./home.json";

/* The double assertion is the point, not a wart: it is the single seam
   between generated JSON and the type graph, so a schema change can no
   longer break `tsc` until megabytes of data are hand-edited. It is also
   unavoidable — Link.icon is an enum in the schema, which raw JSON can only
   ever infer as `string`. The types are the page queries' own results, and
   `pnpm snapshot` writes the JSON from those same queries. */

const snapshotCV = cv as unknown as CV;
const snapshotHome = home as unknown as Home;

export { snapshotCV, snapshotHome };
