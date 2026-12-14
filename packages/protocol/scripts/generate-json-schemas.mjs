// Writes the JSON Schemas generated from the Zod schemas into schemas/.
// Run `pnpm --filter @opengames-labs/protocol generate:schemas` after changing a schema and commit
// the result; a test fails when the committed files are out of date.
import { mkdir, writeFile } from "node:fs/promises";
import { catalogJsonSchema } from "../dist/index.js";

const outDir = new URL("../schemas/", import.meta.url);
await mkdir(outDir, { recursive: true });
await writeFile(
  new URL("catalog.v1.schema.json", outDir),
  `${JSON.stringify(catalogJsonSchema(), null, 2)}\n`,
);
