import { useState } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Bell, Zap, MoreHorizontal, Edit2, Trash2, ArrowUpRight, Plus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Event,
  useDeleteEvent,
  getListEventsQueryKey,
  getGetDashboardStatsQueryKey,
  getGetUpcomingEventsQueryKey,
  getGetTodayEventsQueryKey,
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

const GOLD = "#D4AF37";

interface EventTableProps {
  events: Event[];
  isLoading: boolean;
  onEdit: (event: Event) => void;
  sectionTitle?: string;
  sectionDate?: string;
  showViewAll?: boolean;
  onViewAll?: () => void;
  onNewEvent?: () => void;
}

function getStatusLabel(status: string) {
  switch (status) {
    case "pending":     return { label: "Pendiente",   bg: "#FEF3C7", color: "#92400E" };
    case "in_progress": return { label: "En progreso", bg: "#DBEAFE", color: "#1E40AF" };
    case "completed":   return { label: "Completado",  bg: "#D1FAE5", color: "#065F46" };
    case "cancelled":   return { label: "Cancelado",   bg: "#FEE2E2", color: "#991B1B" };
    default:            return { label: status,         bg: "#F1F5F9", color: "#475569" };
  }
}

function getPriorityLabel(priority: string) {
  switch (priority) {
    case "low":    return { label: "Baja",     bg: "#F1F5F9", color: "#64748B" };
    case "medium": return { label: "Media",    bg: "#DBEAFE", color: "#1E40AF" };
    case "high":   return { label: "Alta",     bg: "#FEE2E2", color: "#991B1B" };
    case "urgent": return { label: "Urgente",  bg: "#FEE2E2", color: "#991B1B" };
    default:       return { label: priority,   bg: "#F1F5F9", color: "#64748B" };
  }
}

function getTypeLabel(type: string) {
  switch (type) {
    case "meeting":   return "Reunión";
    case "task":      return "Tarea";
    case "reminder":  return "Recordatorio";
    case "event":     return "Evento";
    case "deadline":  return "Fecha límite";
    default:          return type;
  }
}

function Tag({ label, bg, color }: { label: string; bg: string; color: string }) {
  return (
    <span
      className="inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap"
      style={{ backgroundColor: bg, color }}
    >
      {label}
    </span>
  );
}

export function EventTable({
  events,
  isLoading,
  onEdit,
  sectionTitle,
  sectionDate,
  showViewAll,
  onViewAll,
  onNewEvent,
}: EventTableProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const deleteMutation = useDeleteEvent();
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);

  const handleDelete = (id: number) => {
    if (confirm("¿Estás seguro de que deseas eliminar este elemento?")) {
      deleteMutation.mutate(
        { id },
        {
          onSuccess: () => {
            toast({ title: "Eliminado", description: "El elemento ha sido eliminado." });
            queryClient.invalidateQueries({ queryKey: getListEventsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetUpcomingEventsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetTodayEventsQueryKey() });
          },
          onError: () => {
            toast({ title: "Error", description: "No se pudo eliminar el elemento.", variant: "destructive" });
          },
        }
      );
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">

      {/* Section header */}
      {(sectionTitle || showViewAll) && (
        <div className="flex items-start justify-between px-5 pt-4 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-800 leading-tight">
              {sectionTitle ?? "Actividades"}
            </h2>
            {sectionDate && (
              <p className="text-[11px] text-slate-400 mt-0.5">{sectionDate}</p>
            )}
          </div>
          {showViewAll && (
            <button
              onClick={onViewAll}
              className="group flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium transition-colors"
            >
              Ver todo el mes
              <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          )}
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex flex-col items-center justify-center py-12 gap-3">
          <div className="h-7 w-7 animate-spin rounded-full border-3 border-blue-600 border-r-transparent" />
          <p className="text-sm text-slate-400">Cargando actividades...</p>
        </div>
      )}

      {/* Empty */}
      {!isLoading && events.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 gap-2 text-center">
          <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-lg">
            📅
          </div>
          <p className="text-sm font-medium text-slate-600">No hay actividades</p>
          <p className="text-xs text-slate-400">No se encontraron actividades para este período.</p>
        </div>
      )}

      {/* Timeline rows */}
      {!isLoading && events.length > 0 && (
        <ul>
          {events.map((event, idx) => {
            const isReminder = event.type === "reminder";
            const isUrgent = (event as any).isUrgent as boolean;
            const barColor = isReminder ? GOLD : (event.color || "#2563EB");
            const start = new Date(event.startDate);
            const end = new Date(event.endDate);
            const status = getStatusLabel(event.status);
            const priority = getPriorityLabel(event.priority);
            const typeLabel = getTypeLabel(event.type);
            const isLast = idx === events.length - 1;
            const isHovered = hoveredRow === event.id;

            return (
              <li
                key={event.id}
                onMouseEnter={() => setHoveredRow(event.id)}
                onMouseLeave={() => setHoveredRow(null)}
                className={`flex items-stretch gap-0 transition-colors duration-100 cursor-default ${
                  !isLast ? "border-b border-slate-100" : ""
                } ${isHovered ? "bg-slate-50/70" : "bg-white"}`}
              >
                {/* Time column */}
                <div className="w-14 shrink-0 flex flex-col items-end justify-center pr-3 py-3.5 gap-0.5">
                  {event.allDay ? (
                    <span className="text-[11px] font-bold text-slate-700">Todo el día</span>
                  ) : (
                    <>
                      <span className="text-[12px] font-bold text-slate-800 leading-none">
                        {format(start, "HH:mm")}
                      </span>
                      <span className="text-[10px] text-slate-400 leading-none mt-0.5">
                        {format(end, "HH:mm")}
                      </span>
                    </>
                  )}
                </div>

                {/* Color bar */}
                <div
                  className="w-1 shrink-0 rounded-full my-3"
                  style={{ backgroundColor: barColor, minWidth: 4 }}
                />

                {/* Center: title + description + badges */}
                <div className="flex-1 min-w-0 py-3.5 pl-3 pr-2 flex flex-col justify-center gap-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-semibold text-slate-800 truncate">
                      {event.title}
                    </span>
                    {isReminder && (
                      <span
                        className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap"
                        style={{ backgroundColor: `${GOLD}22`, color: GOLD, border: `1px solid ${GOLD}44` }}
                      >
                        <Bell className="w-2.5 h-2.5" />
                        RECORDATORIO
                      </span>
                    )}
                    {isUrgent && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200 whitespace-nowrap">
                        <Zap className="w-2.5 h-2.5" />
                        URGENTE
                      </span>
                    )}
                  </div>
                  {event.description && (
                    <p className="text-[11px] text-slate-400 truncate leading-tight">
                      {event.description}
                    </p>
                  )}
                </div>

                {/* Right: tags */}
                <div className="shrink-0 py-3.5 pr-3 pl-2 flex items-center gap-1.5 flex-wrap justify-end">
                  {!isReminder && (
                    <>
                      <Tag label={typeLabel} bg="#F1F5F9" color="#475569" />
                      <Tag label={status.label} bg={status.bg} color={status.color} />
                      <Tag label={priority.label} bg={priority.bg} color={priority.color} />
                    </>
                  )}
                  {isReminder && event.responsible && (
                    <Tag label={event.responsible} bg="#F1F5F9" color="#475569" />
                  )}

                  {/* Actions — visible on hover */}
                  <div className={`transition-opacity duration-100 ${isHovered ? "opacity-100" : "opacity-0"}`}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button className="w-7 h-7 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors">
                          <MoreHorizontal className="w-3.5 h-3.5" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-36">
                        <DropdownMenuItem onClick={() => onEdit(event)} className="cursor-pointer text-sm">
                          <Edit2 className="mr-2 h-3.5 w-3.5" />
                          Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDelete(event.id)}
                          className="text-red-600 focus:text-red-600 cursor-pointer text-sm"
                        >
                          <Trash2 className="mr-2 h-3.5 w-3.5" />
                          Eliminar
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Footer */}
      <div className="bg-slate-50 border-t border-slate-100 px-5 py-2.5 flex items-center justify-center">
        <button
          onClick={onNewEvent}
          className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-blue-600 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Agregar actividad
        </button>
      </div>
    </div>
  );
}
