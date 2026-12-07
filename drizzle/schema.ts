import { sql } from "drizzle-orm";
import { pgTable, text } from "drizzle-orm/pg-core";

export const projects = pgTable("projects", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  status: text("status").notNull().default("activo"),
  createdAt: text("created_at").notNull().default(sql`now()`),
});
