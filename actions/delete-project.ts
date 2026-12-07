import { defineAction } from "@agent-native/core/action";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { getDb, schema } from "../server/db.js";

export default defineAction({
  description: "Delete a project by id.",
  schema: z.object({ id: z.string().describe("Project id") }),
  run: async ({ id }) => {
    await getDb().delete(schema.projects).where(eq(schema.projects.id, id));
    return { id };
  },
});
