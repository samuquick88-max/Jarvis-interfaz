import { defineAction } from "@agent-native/core/action";
import { desc } from "drizzle-orm";
import { z } from "zod";

import { getDb, schema } from "../server/db.js";

export default defineAction({
  description: "List projects, newest first.",
  schema: z.object({}),
  http: { method: "GET" },
  run: async () =>
    getDb().select().from(schema.projects).orderBy(desc(schema.projects.createdAt)),
});
