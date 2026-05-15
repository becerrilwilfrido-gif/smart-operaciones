import { useState } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Edit2, MoreHorizontal, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Event, useDeleteEvent, getListEventsQueryKey, getGetDashboardStatsQueryKey, getGetUpcomingEventsQueryKey, getGetTodayEventsQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

interface EventTableProps {
  events: Event[];
  isLoading: boolean;
  onEdit: (event: Event) => void;
}

export function EventTable({ events, isLoading, onEdit }: EventTableProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const deleteMutation = useDeleteEvent();

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="outline" className="bg-amber-100 text-amber-800 border-amber-200">Pendiente</Badge>;
      case "in_progress":
        return <Badge variant="outline" className="bg-blue-100 text-blue-800 border-blue-200">En progreso</Badge>;
      case "completed":
        return <Badge variant="outline" className="bg-emerald-100 text-emerald-800 border-emerald-200">Completado</Badge>;
      case "cancelled":
        return <Badge variant="outline" className="bg-red-100 text-red-800 border-red-200">Cancelado</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "low":
        return <Badge variant="outline" className="text-gray-500 border-gray-200">Baja</Badge>;
      case "medium":
        return <Badge variant="outline" className="text-blue-500 border-blue-200">Media</Badge>;
      case "high":
        return <Badge variant="outline" className="text-orange-500 border-orange-200">Alta</Badge>;
      case "urgent":
        return <Badge variant="destructive" className="bg-red-500 hover:bg-red-600">Urgente</Badge>;
      default:
        return <Badge variant="outline">{priority}</Badge>;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "meeting": return "Reunión";
      case "task": return "Tarea";
      case "reminder": return "Recordatorio";
      case "event": return "Evento";
      case "deadline": return "Fecha límite";
      default: return type;
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("¿Estás seguro de que deseas eliminar este evento?")) {
      deleteMutation.mutate(
        { id },
        {
          onSuccess: () => {
            toast({ title: "Evento eliminado", description: "El evento ha sido eliminado correctamente." });
            queryClient.invalidateQueries({ queryKey: getListEventsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetUpcomingEventsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetTodayEventsQueryKey() });
          },
          onError: () => {
            toast({ title: "Error", description: "No se pudo eliminar el evento.", variant: "destructive" });
          }
        }
      );
    }
  };

  if (isLoading) {
    return (
      <div className="w-full bg-card rounded-lg border shadow-sm p-8 flex flex-col items-center justify-center space-y-4">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-r-transparent"></div>
        <p className="text-muted-foreground">Cargando eventos...</p>
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="w-full bg-card rounded-lg border shadow-sm p-12 flex flex-col items-center justify-center space-y-4 text-center">
        <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
          <span className="text-xl">📅</span>
        </div>
        <div>
          <h3 className="text-lg font-medium">No hay eventos</h3>
          <p className="text-muted-foreground text-sm max-w-sm mx-auto mt-1">
            No se encontraron eventos para el período seleccionado. Crea un nuevo evento para comenzar.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-card rounded-lg border shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-[250px]">Título</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Prioridad</TableHead>
              <TableHead>Responsable</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {events.map((event) => (
              <TableRow key={event.id} className="hover:bg-muted/30 transition-colors">
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full shrink-0" 
                      style={{ backgroundColor: event.color || "#3B82F6" }} 
                    />
                    <span className="truncate max-w-[200px] block" title={event.title}>{event.title}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="text-sm">
                    {format(new Date(event.startDate), "dd MMM, yyyy", { locale: es })}
                    {!event.allDay && (
                      <span className="text-muted-foreground ml-1">
                        {format(new Date(event.startDate), "HH:mm")}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {getTypeLabel(event.type)}
                </TableCell>
                <TableCell>
                  {getStatusBadge(event.status)}
                </TableCell>
                <TableCell>
                  {getPriorityBadge(event.priority)}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {event.responsible || "—"}
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <span className="sr-only">Abrir menú</span>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onEdit(event)} className="cursor-pointer">
                        <Edit2 className="mr-2 h-4 w-4" />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDelete(event.id)} className="text-destructive focus:text-destructive cursor-pointer">
                        <Trash2 className="mr-2 h-4 w-4" />
                        Eliminar
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
