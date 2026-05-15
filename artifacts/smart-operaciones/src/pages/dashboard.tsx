import { useState } from "react";
import { format, startOfMonth, endOfMonth, isSameDay } from "date-fns";
import { es } from "date-fns/locale";
import { Plus, LayoutDashboard, Calendar as CalendarIcon, Clock, CheckCircle2, AlertCircle } from "lucide-react";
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
  Event 
} from "@workspace/api-client-react";

export default function Dashboard() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  
  const currentDate = new Date();
  
  const { data: stats, isLoading: isStatsLoading } = useGetDashboardStats();
  
  const monthStart = startOfMonth(selectedDate || currentDate);
  const monthEnd = endOfMonth(selectedDate || currentDate);
  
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
    ? events.filter(e => isSameDay(new Date(e.startDate), selectedDate))
    : events;

  return (
    <Layout>
      <div className="space-y-6 pb-20">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground mt-1">
              Resumen de operaciones y actividades programadas
            </p>
          </div>
          <Button onClick={handleCreateEvent} className="shadow-md">
            <Plus className="mr-2 h-4 w-4" /> Nuevo Evento
          </Button>
        </div>

        {/* Stats Row */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card className="border-l-4 border-l-primary shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">Actividades Hoy</CardTitle>
                <div className="h-8 w-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <CalendarIcon className="h-4 w-4 text-primary" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{isStatsLoading ? "-" : stats?.todayCount || 0}</div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card className="border-l-4 border-l-amber-500 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">Pendientes</CardTitle>
                <div className="h-8 w-8 bg-amber-500/10 rounded-full flex items-center justify-center">
                  <Clock className="h-4 w-4 text-amber-500" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{isStatsLoading ? "-" : stats?.pendingCount || 0}</div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card className="border-l-4 border-l-emerald-500 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">Terminadas</CardTitle>
                <div className="h-8 w-8 bg-emerald-500/10 rounded-full flex items-center justify-center">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{isStatsLoading ? "-" : stats?.completedCount || 0}</div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <Card className="border-l-4 border-l-blue-500 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">Próximas</CardTitle>
                <div className="h-8 w-8 bg-blue-500/10 rounded-full flex items-center justify-center">
                  <AlertCircle className="h-4 w-4 text-blue-500" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{isStatsLoading ? "-" : stats?.upcomingCount || 0}</div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Main Content Area */}
        <div className="grid gap-6 md:grid-cols-[1fr_300px] lg:grid-cols-[1fr_350px]">
          <div className="space-y-6 flex flex-col order-2 md:order-1">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold tracking-tight">
                {selectedDate 
                  ? `Eventos del ${format(selectedDate, "d 'de' MMMM", { locale: es })}`
                  : "Todos los eventos del mes"
                }
              </h2>
              {selectedDate && (
                <Button variant="ghost" size="sm" onClick={() => setSelectedDate(undefined)}>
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
          
          <div className="order-1 md:order-2">
            <Card className="shadow-sm sticky top-24">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Calendario</CardTitle>
              </CardHeader>
              <CardContent>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  locale={es}
                  className="rounded-md border p-3 w-full flex justify-center bg-card shadow-sm"
                  modifiers={{
                    hasEvent: (date) => events.some(e => isSameDay(new Date(e.startDate), date))
                  }}
                  modifiersStyles={{
                    hasEvent: { 
                      fontWeight: 'bold', 
                      textDecoration: 'underline',
                      textDecorationColor: 'var(--primary)'
                    }
                  }}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Floating Action Button for mobile */}
      <Button
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-xl md:hidden"
        size="icon"
        onClick={handleCreateEvent}
      >
        <Plus className="h-6 w-6" />
      </Button>

      <EventModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        eventToEdit={selectedEvent}
        selectedDate={selectedDate}
      />
    </Layout>
  );
}