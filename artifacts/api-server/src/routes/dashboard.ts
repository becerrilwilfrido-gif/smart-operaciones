import { Router } from "express";
import { db } from "@workspace/db";
import { eventsTable } from "@workspace/db";
import { gte, lte, and, sql } from "drizzle-orm";

const router = Router();

router.get("/dashboard/stats", async (req, res) => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  const nextWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7);

  const allEvents = await db.select().from(eventsTable);

  const todayEvents = allEvents.filter(e =>
    e.startDate >= todayStart && e.startDate <= todayEnd
  );
  const pendingEvents = allEvents.filter(e => e.status === "pending" || e.status === "in_progress");
  const completedEvents = allEvents.filter(e => e.status === "completed");
  const upcomingEvents = allEvents.filter(e =>
    e.startDate > now && e.startDate <= nextWeek
  );

  const byStatus: Record<string, number> = {};
  const byPriority: Record<string, number> = {};
  const byType: Record<string, number> = {};

  for (const e of allEvents) {
    byStatus[e.status] = (byStatus[e.status] || 0) + 1;
    byPriority[e.priority] = (byPriority[e.priority] || 0) + 1;
    byType[e.type] = (byType[e.type] || 0) + 1;
  }

  res.json({
    todayCount: todayEvents.length,
    pendingCount: pendingEvents.length,
    completedCount: completedEvents.length,
    upcomingCount: upcomingEvents.length,
    totalCount: allEvents.length,
    byStatus: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
    byPriority: Object.entries(byPriority).map(([priority, count]) => ({ priority, count })),
    byType: Object.entries(byType).map(([type, count]) => ({ type, count })),
  });
});

router.get("/dashboard/upcoming", async (req, res) => {
  const now = new Date();
  const nextWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7, 23, 59, 59);
  const events = await db.select().from(eventsTable).where(
    and(gte(eventsTable.startDate, now), lte(eventsTable.startDate, nextWeek))
  );
  res.json(events.map(e => ({
    id: e.id,
    title: e.title,
    description: e.description,
    startDate: e.startDate.toISOString(),
    endDate: e.endDate.toISOString(),
    type: e.type,
    status: e.status,
    priority: e.priority,
    color: e.color,
    responsible: e.responsible,
    allDay: e.allDay,
    reminder: e.reminder,
    createdAt: e.createdAt.toISOString(),
  })));
});

router.get("/dashboard/today", async (req, res) => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  const events = await db.select().from(eventsTable).where(
    and(gte(eventsTable.startDate, todayStart), lte(eventsTable.startDate, todayEnd))
  );
  res.json(events.map(e => ({
    id: e.id,
    title: e.title,
    description: e.description,
    startDate: e.startDate.toISOString(),
    endDate: e.endDate.toISOString(),
    type: e.type,
    status: e.status,
    priority: e.priority,
    color: e.color,
    responsible: e.responsible,
    allDay: e.allDay,
    reminder: e.reminder,
    createdAt: e.createdAt.toISOString(),
  })));
});

export default router;
