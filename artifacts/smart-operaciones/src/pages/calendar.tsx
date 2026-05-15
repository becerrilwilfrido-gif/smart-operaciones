import { useState } from "react";
import {
  format,
  startOfWeek,
  addDays,
  startOfMonth,
  endOfMonth,
  endOfWeek,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from "date-fns";
import { es } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Bell, Zap } from "lucide-react";

import { Layout } from "@/components/layout";
import { EventModal } from "@/components/event-modal";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useListEvents, Event } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

const GOLD = "#D4AF37";
const BLUE = "#2563EB";

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const { data: events = [] } = useListEvents({
    month: currentDate.getMonth() + 1,
    year: currentDate.getFullYear(),
  });

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const goToToday = () => setCurrentDate(new Date());

  const handleCreateEvent = (date?: Date) => {
    setSelectedEvent(null);
    setSelectedDate(date || new Date());
    setIsModalOpen(true);
  };

  const handleEditEvent = (event: Event, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedEvent(event);
    setIsModalOpen(true);
  };

  const calendarDays: Date[] = [];
  let day = startDate;
  while (day <= endDate) {
    calendarDays.push(day);
    day = addDays(day, 1);
  }

  const getEventsForDay = (date: Date) =>
    events.filter((event) => isSameDay(new Date(event.startDate), date));

  const getEventColor = (event: Event): string => {
    if (event.type === "reminder") return GOLD;
    return event.color || BLUE;
  };

  return (
    <Layout title="Agenda" onNewEvent={() => handleCreateEvent()}>
      <div className="flex flex-col gap-4" style={{ height: "calc(100vh - 7rem)" }}>
        {/* Month navigation bar */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-white rounded-lg border border-slate-200 p-1 shadow-sm">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={prevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs font-medium" onClick={goToToday}>
              Hoy
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={nextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <h2 className="text-base font-semibold text-slate-800 capitalize">
            {format(currentDate, "MMMM yyyy", { locale: es })}
          </h2>
        </div>

        {/* Calendar grid */}
        <Card className="flex-1 overflow-hidden flex flex-col shadow-sm border border-slate-200 bg-white">
          {/* Day headers */}
          <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50">
            {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => (
              <div key={d} className="py-2.5 text-center text-xs font-semibold text-slate-500 uppercase tracking-wide">
                {d}
              </div>
            ))}
          </div>

          {/* Grid cells */}
          <div className="flex-1 grid grid-cols-7 bg-slate-200 gap-px overflow-auto">
            {calendarDays.map((day) => {
              const dayEvents = getEventsForDay(day);
              const isToday = isSameDay(day, new Date());
              const isCurrentMonth = isSameMonth(day, monthStart);

              return (
                <div
                  key={day.toISOString()}
                  onClick={() => handleCreateEvent(day)}
                  className={cn(
                    "min-h-[90px] bg-white p-2 flex flex-col cursor-pointer transition-colors hover:bg-blue-50/40",
                    !isCurrentMonth && "bg-slate-50/60",
                    isToday && "bg-blue-50"
                  )}
                >
                  <span
                    className={cn(
                      "text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full mb-1 self-start",
                      isToday
                        ? "bg-blue-600 text-white font-bold"
                        : isCurrentMonth
                        ? "text-slate-800"
                        : "text-slate-400"
                    )}
                  >
                    {format(day, "d")}
                  </span>

                  <div className="flex-1 space-y-0.5 overflow-hidden">
                    {dayEvents.slice(0, 3).map((event) => {
                      const isReminder = event.type === "reminder";
                      const isUrgent = (event as any).isUrgent as boolean;
                      const color = getEventColor(event);

                      return (
                        <div
                          key={event.id}
                          onClick={(e) => handleEditEvent(event, e)}
                          className="text-[11px] px-1.5 py-0.5 rounded truncate hover:opacity-80 transition-opacity font-medium flex items-center gap-1"
                          style={{
                            backgroundColor: `${color}22`,
                            color: color,
                            borderLeft: `2px solid ${color}`,
                          }}
                          title={event.title}
                        >
                          {isReminder && (
                            isUrgent
                              ? <Zap className="w-2.5 h-2.5 shrink-0" />
                              : <Bell className="w-2.5 h-2.5 shrink-0" />
                          )}
                          {!event.allDay && !isReminder && (
                            <span className="opacity-70 mr-0.5">
                              {format(new Date(event.startDate), "HH:mm")}
                            </span>
                          )}
                          {isReminder && (
                            <span className="opacity-70 mr-0.5">
                              {format(new Date(event.startDate), "HH:mm")}
                            </span>
                          )}
                          <span className="truncate">{event.title}</span>
                        </div>
                      );
                    })}
                    {dayEvents.length > 3 && (
                      <div className="text-[10px] text-slate-500 pl-1 font-medium">
                        +{dayEvents.length - 3} más
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Legend */}
        <div className="flex items-center gap-4 px-1">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: BLUE }} />
            <span className="text-xs text-slate-500 font-medium">Eventos</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: GOLD }} />
            <span className="text-xs text-slate-500 font-medium">Recordatorios</span>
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
