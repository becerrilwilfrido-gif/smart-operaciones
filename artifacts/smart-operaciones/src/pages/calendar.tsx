import { useState } from "react";
import { format, startOfWeek, addDays, startOfMonth, endOfMonth, endOfWeek, isSameMonth, isSameDay, addMonths, subMonths } from "date-fns";
import { es } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { motion } from "framer-motion";

import { Layout } from "@/components/layout";
import { EventModal } from "@/components/event-modal";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useListEvents, Event } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 }); // Start on Monday
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const { data: events = [], isLoading } = useListEvents({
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

  // Generate calendar days
  const calendarDays = [];
  let day = startDate;
  while (day <= endDate) {
    calendarDays.push(day);
    day = addDays(day, 1);
  }

  const getEventsForDay = (date: Date) => {
    return events.filter(event => isSameDay(new Date(event.startDate), date));
  };

  return (
    <Layout>
      <div className="h-[calc(100vh-8rem)] flex flex-col space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-bold tracking-tight capitalize">
              {format(currentDate, "MMMM yyyy", { locale: es })}
            </h1>
            <div className="flex items-center gap-1 bg-card rounded-md border p-1 shadow-sm">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={prevMonth}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 px-2 font-medium" onClick={goToToday}>
                Hoy
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={nextMonth}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <Button onClick={() => handleCreateEvent()} className="shadow-md">
            <Plus className="mr-2 h-4 w-4" /> Nuevo Evento
          </Button>
        </div>

        <Card className="flex-1 bg-card overflow-hidden flex flex-col shadow-sm border">
          {/* Calendar Header - Days of Week */}
          <div className="grid grid-cols-7 border-b bg-muted/30">
            {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((dayName) => (
              <div key={dayName} className="py-3 text-center text-sm font-medium text-muted-foreground">
                {dayName}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="flex-1 grid grid-cols-7 grid-rows-5 md:grid-rows-6 bg-border gap-px">
            {calendarDays.map((day, idx) => {
              const dayEvents = getEventsForDay(day);
              const isToday = isSameDay(day, new Date());
              const isCurrentMonth = isSameMonth(day, monthStart);

              return (
                <div
                  key={day.toISOString()}
                  onClick={() => handleCreateEvent(day)}
                  className={cn(
                    "min-h-[100px] bg-card p-2 flex flex-col transition-colors cursor-pointer hover:bg-muted/30",
                    !isCurrentMonth && "bg-muted/10 text-muted-foreground",
                    isToday && "bg-primary/5"
                  )}
                >
                  <div className="flex justify-between items-start">
                    <span
                      className={cn(
                        "text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full",
                        isToday ? "bg-primary text-primary-foreground" : "",
                        !isCurrentMonth && !isToday ? "text-muted-foreground" : ""
                      )}
                    >
                      {format(day, "d")}
                    </span>
                  </div>
                  
                  <div className="mt-1 flex-1 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                    {dayEvents.map(event => (
                      <div
                        key={event.id}
                        onClick={(e) => handleEditEvent(event, e)}
                        className="text-xs px-1.5 py-1 rounded truncate transition-opacity hover:opacity-80"
                        style={{ 
                          backgroundColor: event.color ? `${event.color}20` : '#e2e8f0',
                          color: event.color || '#475569',
                          borderLeft: `2px solid ${event.color || '#94a3b8'}`
                        }}
                        title={event.title}
                      >
                        {!event.allDay && (
                          <span className="font-semibold mr-1">
                            {format(new Date(event.startDate), "HH:mm")}
                          </span>
                        )}
                        {event.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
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