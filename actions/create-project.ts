import { defineAction } from "@agent-native/core/action";
import { z } from "zod";

import { getDb, schema } from "../server/db.js";

export default defineAction({
  description: "Create a project.",
  schema: z.object({
    name: z.string().min(1).describe("Project name"),
    description: z.string().optional().describe("Short description"),
  }),
  run: async ({ name, description }) => {
    const [row] = await getDb()
      .insert(schema.projects)
      .values({
        id: crypto.randomUUID(),
        name: name.trim(),
        description: description?.trim() ?? "",
        createdAt: new Date().toISOString(),
      })
      .returning();
    return row;
  },
});
