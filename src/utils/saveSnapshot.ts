import { writeFile } from 'fs/promises';
import path from 'path';

import { fetchCms, type Page } from '../queries/client.ts';
import { pageCV } from '../queries/cv.ts';
import { pageHome } from '../queries/home.ts';

/* Writes the committed fallback that getData serves when Hygraph is
   unreachable. Run before `next build` so the snapshot compiled into the
   bundle is the one this build fetched, which is what the old render-time
   write-back could never achieve. */

const snapshotDir = 'src/data/snapshot';
const indent = 2;

const errorMessage = 'Could not refresh the CMS snapshot:';

const fetchQuery = async <
  Result,
  Variables,
  Key extends keyof Result & string,
>({
  key,
  query,
  variables,
}: Page<Result, Variables, Key>): Promise<unknown> => {
  const { data, errors } = await fetchCms(query, variables);

  if (errors) throw new Error(errors.map(({ message }) => message).join(', '));

  const item = (data?.[key] as unknown[] | undefined)?.[0];

  if (!item) throw new Error(`No ${key} returned`);

  return item;
};

const pages: { name: string; request: () => Promise<unknown> }[] = [
  { name: 'home', request: () => fetchQuery(pageHome) },
  { name: 'cv', request: () => fetchQuery(pageCV) },
];

/* Fails soft on purpose — a stale snapshot still builds a working site,
   whereas a non-zero exit here would take the whole build down. */
const saveSnapshot = async (): Promise<void> => {
  try {
    for (const { name, request } of pages) {
      const item = await request();

      await writeFile(
        path.join(process.cwd(), `${snapshotDir}/${name}.json`),
        `${JSON.stringify(item, null, indent)}\n`,
      );

      console.log(`Snapshot updated: ${name}.json`);
    }
  } catch (error) {
    console.error(errorMessage, error);
  }
};

export { saveSnapshot, fetchQuery, pages, snapshotDir, errorMessage };
