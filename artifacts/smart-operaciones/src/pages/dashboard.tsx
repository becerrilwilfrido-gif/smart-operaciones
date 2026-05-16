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
      icon: CalendarIcon,
      color: "text-blue-600",
      bg: "bg-blue-50",
      border: "border-l-blue-600",
      goldStyle: false,
    },
    {
      label: "Pendientes",
      value: stats?.pendingCount ?? 0,
      icon: Clock,
      color: "text-amber-500",
      bg: "bg-amber-50",
      border: "border-l-amber-500",
      goldStyle: false,
    },
    {
      label: "Terminadas",
      value: stats?.completedCount ?? 0,
      icon: CheckCircle2,
      color: "text-emerald-500",
      bg: "bg-emerald-50",
      border: "border-l-emerald-500",
      goldStyle: false,
    },
    {
      label: "Próximas",
      value: stats?.upcomingCount ?? 0,
      icon: AlertCircle,
      color: "text-violet-500",
      bg: "bg-violet-50",
      border: "border-l-violet-500",
      goldStyle: false,
    },
    {
      label: "Recordatorios",
      value: (stats as any)?.reminderCount ?? 0,
      icon: Bell,
      color: "",
      bg: "",
      border: "",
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
            >
              {card.goldStyle ? (
                <Card
                  className="shadow-sm hover:shadow-md transition-shadow border-l-4"
                  style={{ borderLeftColor: GOLD }}
                >
                  <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                    <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
                      {card.label}
                    </CardTitle>
                    <div
                      className="h-8 w-8 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: `${GOLD}22` }}
                    >
                      <card.icon className="h-4 w-4" style={{ color: GOLD }} />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold" style={{ color: GOLD }}>
                      {isStatsLoading ? <span className="text-muted-foreground/40">—</span> : card.value}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className={`border-l-4 ${card.border} shadow-sm hover:shadow-md transition-shadow`}>
                  <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                    <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
                      {card.label}
                    </CardTitle>
                    <div className={`h-8 w-8 ${card.bg} rounded-full flex items-center justify-center`}>
                      <card.icon className={`h-4 w-4 ${card.color}`} />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold">
                      {isStatsLoading ? <span className="text-muted-foreground/40">—</span> : card.value}
                    </div>
                  </CardContent>
                </Card>
              )}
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
