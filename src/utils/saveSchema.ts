import { generateOutput, generateSchema } from '@gql.tada/cli-utils';

/* Introspects Hygraph into src/queries/schema.graphql, then writes gql.tada's
   graphql-env.d.ts from it, both at the paths tsconfig's gql.tada plugin
   names. Run by hand when the CMS model changes rather than in the build, so
   an edit in Hygraph can never block a deploy, and CI type-checks the
   committed files without CMS credentials.

   One standard introspection request: Hygraph refuses batched operations
   with "concurrent operations limit exceeded". The token goes in a header
   object rather than on the command line, so it never shows in a process
   list or a shell history. */

const missingMessage = 'HYGRAPH_ENDPOINT and HYGRAPH_TOKEN must be set';

const saveSchema = async (): Promise<void> => {
  const { HYGRAPH_ENDPOINT: endpoint, HYGRAPH_TOKEN: token } = process.env;

  if (!endpoint || !token) throw new Error(missingMessage);

  await generateSchema({
    input: endpoint,
    headers: { Authorization: `Bearer ${token}` },
    output: undefined,
    tsconfig: undefined,
  });

  await generateOutput({ output: undefined, tsconfig: undefined });
};

export { saveSchema, missingMessage };
