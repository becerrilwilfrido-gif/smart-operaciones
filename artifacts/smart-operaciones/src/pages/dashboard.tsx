import { useState, useMemo } from "react";
import { format, isSameDay } from "date-fns";
import { es } from "date-fns/locale";
import { Calendar as CalendarIcon, Clock, CheckCircle2, AlertCircle, Bell } from "lucide-react";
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

  const { data: events = [], isLoading: isEventsLoading } = useListEvents({
    month: (selectedDate || currentDate).getMonth() + 1,
    year: (selectedDate || currentDate).getFullYear(),
  });

  const handleCreateEvent = () => {
    setSelectedEvent(null);
    setIsModalOpen(true);
  };

  const handleEditEvent = (event: Event) => {
    setSelectedEvent(event);
    setIsModalOpen(true);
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
                      {isStatsLoading ? (
                        <span className="text-muted-foreground/40">—</span>
                      ) : (
                        card.value
                      )}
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
                      {isStatsLoading ? (
                        <span className="text-muted-foreground/40">—</span>
                      ) : (
                        card.value
                      )}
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

            <EventTable
              events={filteredEvents}
              isLoading={isEventsLoading}
              onEdit={handleEditEvent}
            />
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
                {/* Calendar Legend */}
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
