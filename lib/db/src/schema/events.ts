import { pgTable, text, serial, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const eventsTable = pgTable("events", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  type: text("type").notNull().default("event"),
  status: text("status").notNull().default("pending"),
  priority: text("priority").notNull().default("medium"),
  color: text("color"),
  responsible: text("responsible"),
  allDay: boolean("all_day").notNull().default(false),
  reminder: text("reminder"),
  isUrgent: boolean("is_urgent").notNull().default(false),
  repeatInterval: text("repeat_interval"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertEventSchema = createInsertSchema(eventsTable).omit({ id: true, createdAt: true });
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type Event = typeof eventsTable.$inferSelect;
