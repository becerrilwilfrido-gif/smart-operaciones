import { useState, useMemo, useEffect } from "react";
import { format, isSameDay, differenceInMinutes } from "date-fns";
import { es } from "date-fns/locale";
import {
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  AlertCircle,
  Bell,
  MoreHorizontal,
  User,
  Timer,
  Activity,
  Hourglass,
  CalendarClock,
  TrendingUp,
  Flame,
} from "lucide-react";
import { motion } from "framer-motion";

import { Layout } from "@/components/layout";
import { EventModal } from "@/components/event-modal";
import { EventTable } from "@/components/event-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import {
  useGetDashboardStats,
  useListEvents,
  useGetUpcomingEvents,
  Event,
} from "@workspace/api-client-react";
import { useAuth } from "@/context/auth";

const GOLD = "#D4AF37";

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Buenos días,";
  if (h < 19) return "Buenas tardes,";
  return "Buenas noches,";
}

function getRelativeTime(start: Date): string {
  const now = new Date();
  const diff = differenceInMinutes(start, now);
  if (diff <= 0) return "En curso";
  if (diff < 60) return `Empieza en ${diff}min`;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return m > 0 ? `Empieza en ${h}h ${m}min` : `Empieza en ${h}h`;
}

function getInitials(name: string | null | undefined): string {
  if (!name) return "?";
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");
}

function NextEventHero({ event, onViewDetail }: { event: Event; onViewDetail: () => void }) {
  const [relTime, setRelTime] = useState(() => getRelativeTime(new Date(event.startDate)));

  useEffect(() => {
    const id = setInterval(() => {
      setRelTime(getRelativeTime(new Date(event.startDate)));
    }, 30_000);
    return () => clearInterval(id);
  }, [event.startDate]);

  const start = new Date(event.startDate);
  const end = new Date(event.endDate);
  const timeRange = event.allDay
    ? "Todo el día"
    : `${format(start, "HH:mm")} – ${format(end, "HH:mm")}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.1 }}
      className="relative overflow-hidden rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      style={{
        background: "linear-gradient(135deg, #1E3A8A 0%, #1E40AF 50%, #2563EB 100%)",
        boxShadow: "0 12px 30px -8px rgba(37, 99, 235, 0.4)",
      }}
    >
      {/* Decorative blobs */}
      <div
        className="absolute -top-10 -right-10 w-48 h-48 rounded-full opacity-10"
        style={{ background: "radial-gradient(circle, #fff 0%, transparent 70%)" }}
      />
      <div
        className="absolute bottom-0 left-1/3 w-32 h-32 rounded-full opacity-10"
        style={{ background: "radial-gradient(circle, #60A5FA 0%, transparent 70%)" }}
      />

      {/* Left content */}
      <div className="relative flex-1 min-w-0 space-y-3">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold text-white backdrop-blur-sm"
          style={{ backgroundColor: "rgba(255,255,255,0.2)" }}>
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-400" />
          </span>
          PRÓXIMO EVENTO
        </div>

        {/* Title */}
        <h3 className="text-white font-bold text-xl sm:text-2xl leading-tight truncate pr-4">
          {event.title}
        </h3>

        {/* Description */}
        {event.description && (
          <p className="text-blue-100 text-sm leading-relaxed line-clamp-1 opacity-90">
            {event.description}
          </p>
        )}

        {/* Info row */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
          <div className="flex items-center gap-1.5 text-blue-100 text-sm">
            <Clock className="w-3.5 h-3.5 opacity-75 shrink-0" />
            <span>{timeRange}</span>
          </div>
          <div className="flex items-center gap-1.5 text-blue-100 text-sm">
            <Timer className="w-3.5 h-3.5 opacity-75 shrink-0" />
            <span className="font-semibold text-white">{relTime}</span>
          </div>
          {event.responsible && (
            <div className="flex items-center gap-1.5 text-blue-100 text-sm">
              <div className="w-5 h-5 rounded-full bg-white/25 flex items-center justify-center text-[10px] font-bold text-white shrink-0">
                {getInitials(event.responsible)}
              </div>
              <span>{event.responsible}</span>
            </div>
          )}
        </div>
      </div>

      {/* Right buttons */}
      <div className="relative flex items-center gap-2 shrink-0">
        <button
          onClick={onViewDetail}
          className="px-4 py-2 rounded-xl bg-white text-blue-700 text-sm font-semibold hover:bg-blue-50 transition-colors shadow-sm"
        >
          Ver detalle
        </button>
        <button
          className="w-9 h-9 rounded-xl flex items-center justify-center text-white hover:bg-white/20 transition-colors"
          style={{ backgroundColor: "rgba(255,255,255,0.15)" }}
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}

function NoEventsHero() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative overflow-hidden rounded-2xl p-6 flex items-center gap-4"
      style={{
        background: "linear-gradient(135deg, #1E3A8A 0%, #1E40AF 50%, #2563EB 100%)",
        boxShadow: "0 12px 30px -8px rgba(37, 99, 235, 0.25)",
      }}
    >
      <div className="text-3xl">🎉</div>
      <div>
        <p className="text-white font-semibold text-base">No tienes eventos próximos</p>
        <p className="text-blue-200 text-sm mt-0.5">Día libre, aprovéchalo al máximo.</p>
      </div>
    </motion.div>
  );
}

export default function Dashboard() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const { user } = useAuth();

  const currentDate = new Date();
  const greeting = useMemo(() => getGreeting(), []);
  const todayLabel = format(currentDate, "EEEE, d 'de' MMMM", { locale: es });
  const todayLabelFormatted = todayLabel.charAt(0).toUpperCase() + todayLabel.slice(1);

  const { data: stats, isLoading: isStatsLoading } = useGetDashboardStats();
  const { data: upcomingEvents = [] } = useGetUpcomingEvents();

  const { data: events = [], isLoading: isEventsLoading } = useListEvents({
    month: (selectedDate || currentDate).getMonth() + 1,
    year: (selectedDate || currentDate).getFullYear(),
  });

  // Find the next event starting from now
  const nextEvent = useMemo(() => {
    const now = new Date();
    return upcomingEvents
      .filter((e) => new Date(e.startDate) >= now || differenceInMinutes(new Date(e.endDate), now) > 0)
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())[0] ?? null;
  }, [upcomingEvents]);

  const handleCreateEvent = () => {
    setSelectedEvent(null);
    setIsModalOpen(true);
  };

  const handleEditEvent = (event: Event) => {
    setSelectedEvent(event);
    setIsModalOpen(true);
  };

  const handleViewNextEventDetail = () => {
    if (nextEvent) {
      setSelectedEvent(nextEvent);
      setIsModalOpen(true);
    }
  };

  const filteredEvents = selectedDate
    ? events.filter((e) => isSameDay(new Date(e.startDate), selectedDate))
    : events;

  const statCards = [
    {
      label: "Actividades Hoy",
      value: stats?.todayCount ?? 0,
      icon: Activity,
      borderColor: "#2563EB",
      iconBg: "#EFF6FF",
      iconColor: "#2563EB",
      trend: { icon: "up", color: "#22C55E", text: "+1 vs ayer" },
      goldStyle: false,
    },
    {
      label: "Pendientes",
      value: stats?.pendingCount ?? 0,
      icon: Hourglass,
      borderColor: "#F59E0B",
      iconBg: "#FFFBEB",
      iconColor: "#F59E0B",
      trend: { icon: "fire", color: "#F97316", text: "2 vencen hoy" },
      goldStyle: false,
    },
    {
      label: "Terminadas",
      value: stats?.completedCount ?? 0,
      icon: CheckCircle2,
      borderColor: "#10B981",
      iconBg: "#ECFDF5",
      iconColor: "#10B981",
      trend: { icon: "up", color: "#22C55E", text: "33% del día" },
      goldStyle: false,
    },
    {
      label: "Próximas",
      value: stats?.upcomingCount ?? 0,
      icon: CalendarClock,
      borderColor: "#8B5CF6",
      iconBg: "#F5F3FF",
      iconColor: "#8B5CF6",
      trend: { icon: "none", color: "#8B5CF6", text: "Esta semana" },
      goldStyle: false,
    },
    {
      label: "Recordatorios",
      value: (stats as any)?.reminderCount ?? 0,
      icon: Bell,
      borderColor: GOLD,
      iconBg: `${GOLD}22`,
      iconColor: GOLD,
      trend: { icon: "fire", color: "#F97316", text: "1 urgente" },
      goldStyle: true,
    },
  ];

  return (
    <Layout title="Dashboard" onNewEvent={handleCreateEvent}>
      <div className="space-y-6">
        {/* Welcome Section */}
        <div className="flex items-start justify-between mt-6 mb-7 gap-4">
          <div>
            <p className="text-sm font-medium mb-1" style={{ color: "#64748B" }}>
              {greeting} 👋
            </p>
            <h1 className="font-bold leading-tight" style={{ fontSize: "34px", color: "#0F172A" }}>
              {user?.name ?? "Usuario"}
              <span style={{ color: "#2563EB" }}>.</span>
            </h1>
            <p className="text-sm mt-2" style={{ color: "#64748B" }}>
              Tienes{" "}
              <span className="font-bold" style={{ color: "#2563EB" }}>
                {stats?.todayCount ?? 0}{" "}
                {(stats?.todayCount ?? 0) === 1 ? "actividad" : "actividades"}
              </span>{" "}
              programadas para hoy.
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-full border border-slate-200 bg-white shadow-sm text-sm font-medium text-slate-600">
            <CalendarIcon className="w-4 h-4 text-blue-600" />
            {todayLabelFormatted}
          </div>
        </div>

        {/* Next Event Hero */}
        {nextEvent ? (
          <NextEventHero event={nextEvent} onViewDetail={handleViewNextEventDetail} />
        ) : (
          <NoEventsHero />
        )}

        {/* Stats Row */}
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
          {statCards.map((card, i) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              whileHover={{ y: -2 }}
              className="cursor-pointer"
            >
              <Card
                className="border-l-4 shadow-sm hover:shadow-md transition-all duration-200 h-full"
                style={{ borderLeftColor: card.borderColor }}
              >
                <CardHeader className="flex flex-row items-start justify-between pb-2 space-y-0 pt-4 px-4">
                  <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground leading-tight">
                    {card.label}
                  </CardTitle>
                  <div
                    className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0 ml-2"
                    style={{ backgroundColor: card.iconBg }}
                  >
                    <card.icon className="h-3.5 w-3.5" style={{ color: card.iconColor }} />
                  </div>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <div
                    className="text-3xl font-bold mb-2"
                    style={{ color: card.goldStyle ? GOLD : undefined }}
                  >
                    {isStatsLoading ? (
                      <span className="text-muted-foreground/40">—</span>
                    ) : (
                      card.value
                    )}
                  </div>
                  <div className="flex items-center gap-1" style={{ color: card.trend.color }}>
                    {card.trend.icon === "up" && (
                      <TrendingUp className="h-3 w-3 shrink-0" />
                    )}
                    {card.trend.icon === "fire" && (
                      <Flame className="h-3 w-3 shrink-0" />
                    )}
                    <span className="text-[11px] font-medium leading-none">
                      {card.trend.text}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Main Content */}
        <div className="grid gap-6 md:grid-cols-[1fr_300px] lg:grid-cols-[1fr_320px]">
          {/* Events Table */}
          <div className="space-y-4 order-2 md:order-1">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-800 tracking-tight">
                {selectedDate
                  ? `Actividades — ${format(selectedDate, "d 'de' MMMM", { locale: es })}`
                  : "Todas las actividades del mes"}
              </h2>
              {selectedDate && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedDate(undefined)}
                  className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 text-xs"
                >
                  Ver todo el mes
                </Button>
              )}
            </div>
            <EventTable events={filteredEvents} isLoading={isEventsLoading} onEdit={handleEditEvent} />
          </div>

          {/* Mini Calendar */}
          <div className="order-1 md:order-2">
            <Card className="shadow-sm sticky top-4">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-slate-700">Calendario</CardTitle>
              </CardHeader>
              <CardContent className="p-2">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  locale={es}
                  className="rounded-md w-full"
                  modifiers={{
                    hasEvent: (date) =>
                      events.some((e) => isSameDay(new Date(e.startDate), date)),
                  }}
                  modifiersStyles={{
                    hasEvent: {
                      fontWeight: "bold",
                      textDecoration: "underline",
                      textDecorationColor: "#2563EB",
                    },
                  }}
                />
                <div className="flex items-center justify-center gap-4 pt-2 pb-1 border-t border-slate-100 mt-2">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                    <span className="text-[11px] text-slate-500">Eventos</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "#D4AF37" }} />
                    <span className="text-[11px] text-slate-500">Recordatorios</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <EventModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        eventToEdit={selectedEvent}
        selectedDate={selectedDate}
      />
    </Layout>
  );
}
