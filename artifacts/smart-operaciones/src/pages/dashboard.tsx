import { useState } from "react";
import { format, isSameDay } from "date-fns";
import { es } from "date-fns/locale";
import { Calendar as CalendarIcon, Clock, CheckCircle2, AlertCircle } from "lucide-react";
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

export default function Dashboard() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  const currentDate = new Date();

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
    },
    {
      label: "Pendientes",
      value: stats?.pendingCount ?? 0,
      icon: Clock,
      color: "text-amber-500",
      bg: "bg-amber-50",
      border: "border-l-amber-500",
    },
    {
      label: "Terminadas",
      value: stats?.completedCount ?? 0,
      icon: CheckCircle2,
      color: "text-emerald-500",
      bg: "bg-emerald-50",
      border: "border-l-emerald-500",
    },
    {
      label: "Próximas",
      value: stats?.upcomingCount ?? 0,
      icon: AlertCircle,
      color: "text-violet-500",
      bg: "bg-violet-50",
      border: "border-l-violet-500",
    },
  ];

  return (
    <Layout title="Dashboard" onNewEvent={handleCreateEvent}>
      <div className="space-y-6">
        {/* Stats Row */}
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          {statCards.map((card, i) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
            >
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
                  ? `Eventos — ${format(selectedDate, "d 'de' MMMM", { locale: es })}`
                  : "Todos los eventos del mes"}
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
                <CardTitle className="text-sm font-semibold text-slate-700">
                  Calendario
                </CardTitle>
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
