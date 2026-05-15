import { Router } from "express";
import { db } from "@workspace/db";
import { eventsTable } from "@workspace/db";
import { eq, and, gte, lte } from "drizzle-orm";
import { CreateEventBody, UpdateEventBody } from "@workspace/api-zod";

const router = Router();

router.get("/events", async (req, res) => {
  const { month, year, status } = req.query;
  const conditions = [];

  if (month && year) {
    const m = parseInt(month as string);
    const y = parseInt(year as string);
    const startOfMonth = new Date(y, m - 1, 1);
    const endOfMonth = new Date(y, m, 0, 23, 59, 59);
    conditions.push(gte(eventsTable.startDate, startOfMonth));
    conditions.push(lte(eventsTable.startDate, endOfMonth));
  }

  if (status) {
    conditions.push(eq(eventsTable.status, status as string));
  }

  const events = conditions.length > 0
    ? await db.select().from(eventsTable).where(and(...conditions)).orderBy(eventsTable.startDate)
    : await db.select().from(eventsTable).orderBy(eventsTable.startDate);

  res.json(events.map(formatEvent));
});

router.post("/events", async (req, res) => {
  const parsed = CreateEventBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const data = parsed.data;
  const [event] = await db.insert(eventsTable).values({
    title: data.title,
    description: data.description ?? null,
    startDate: new Date(data.startDate),
    endDate: new Date(data.endDate),
    type: data.type,
    status: data.status,
    priority: data.priority,
    color: data.color ?? null,
    responsible: data.responsible ?? null,
    allDay: data.allDay,
    reminder: data.reminder ?? null,
    isUrgent: (data as any).isUrgent ?? false,
    repeatInterval: (data as any).repeatInterval ?? null,
  }).returning();
  res.status(201).json(formatEvent(event));
});

router.get("/events/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [event] = await db.select().from(eventsTable).where(eq(eventsTable.id, id));
  if (!event) {
    res.status(404).json({ error: "Event not found" });
    return;
  }
  res.json(formatEvent(event));
});

router.patch("/events/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const parsed = UpdateEventBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const data = parsed.data;
  const updateData: Record<string, unknown> = {};
  if (data.title != null) updateData.title = data.title;
  if (data.description != null) updateData.description = data.description;
  if (data.startDate != null) updateData.startDate = new Date(data.startDate);
  if (data.endDate != null) updateData.endDate = new Date(data.endDate);
  if (data.type != null) updateData.type = data.type;
  if (data.status != null) updateData.status = data.status;
  if (data.priority != null) updateData.priority = data.priority;
  if (data.color != null) updateData.color = data.color;
  if (data.responsible != null) updateData.responsible = data.responsible;
  if (data.allDay != null) updateData.allDay = data.allDay;
  if (data.reminder != null) updateData.reminder = data.reminder;
  if ((data as any).isUrgent != null) updateData.isUrgent = (data as any).isUrgent;
  if ((data as any).repeatInterval !== undefined) updateData.repeatInterval = (data as any).repeatInterval;

  const [event] = await db.update(eventsTable).set(updateData).where(eq(eventsTable.id, id)).returning();
  if (!event) {
    res.status(404).json({ error: "Event not found" });
    return;
  }
  res.json(formatEvent(event));
});

router.delete("/events/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(eventsTable).where(eq(eventsTable.id, id));
  res.status(204).send();
});

function formatEvent(event: typeof eventsTable.$inferSelect) {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    startDate: event.startDate.toISOString(),
    endDate: event.endDate.toISOString(),
    type: event.type,
    status: event.status,
    priority: event.priority,
    color: event.color,
    responsible: event.responsible,
    allDay: event.allDay,
    reminder: event.reminder,
    isUrgent: event.isUrgent,
    repeatInterval: event.repeatInterval,
    createdAt: event.createdAt.toISOString(),
  };
}

export default router;
