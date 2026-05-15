import { useState, useEffect } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Calendar as CalendarIcon, Clock, AlignLeft, User, Tag, AlertCircle, Trash2, Check, X, Bell } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useCreateEvent, useUpdateEvent, useDeleteEvent, Event, getListEventsQueryKey, getGetDashboardStatsQueryKey, getGetUpcomingEventsQueryKey, getGetTodayEventsQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

const eventSchema = z.object({
  title: z.string().min(1, "El título es requerido"),
  description: z.string().optional().nullable(),
  startDate: z.date({ required_error: "La fecha de inicio es requerida" }),
  startTime: z.string().optional(),
  endDate: z.date({ required_error: "La fecha de fin es requerida" }),
  endTime: z.string().optional(),
  type: z.enum(["meeting", "task", "reminder", "event", "deadline"]),
  status: z.enum(["pending", "in_progress", "completed", "cancelled"]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  color: z.string().optional().nullable(),
  responsible: z.string().optional().nullable(),
  allDay: z.boolean(),
  reminder: z.string().optional().nullable(),
});

type EventFormValues = z.infer<typeof eventSchema>;

interface EventModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventToEdit?: Event | null;
  selectedDate?: Date | null;
}

const PRESET_COLORS = [
  "#3B82F6", // Blue
  "#10B981", // Green
  "#F59E0B", // Yellow
  "#EF4444", // Red
  "#8B5CF6", // Purple
  "#6366F1", // Indigo
];

export function EventModal({ isOpen, onClose, eventToEdit, selectedDate }: EventModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createMutation = useCreateEvent();
  const updateMutation = useUpdateEvent();
  const deleteMutation = useDeleteEvent();

  const isEditing = !!eventToEdit;

  const form = useForm<EventFormValues>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      title: "",
      description: "",
      startDate: selectedDate || new Date(),
      startTime: "09:00",
      endDate: selectedDate || new Date(),
      endTime: "10:00",
      type: "event",
      status: "pending",
      priority: "medium",
      color: PRESET_COLORS[0],
      responsible: "",
      allDay: false,
      reminder: "15",
    },
  });

  useEffect(() => {
    if (isOpen) {
      if (eventToEdit) {
        const start = new Date(eventToEdit.startDate);
        const end = new Date(eventToEdit.endDate);
        
        form.reset({
          title: eventToEdit.title,
          description: eventToEdit.description || "",
          startDate: start,
          startTime: format(start, "HH:mm"),
          endDate: end,
          endTime: format(end, "HH:mm"),
          type: eventToEdit.type as any,
          status: eventToEdit.status as any,
          priority: eventToEdit.priority as any,
          color: eventToEdit.color || PRESET_COLORS[0],
          responsible: eventToEdit.responsible || "",
          allDay: eventToEdit.allDay,
          reminder: eventToEdit.reminder || "15",
        });
      } else {
        form.reset({
          title: "",
          description: "",
          startDate: selectedDate || new Date(),
          startTime: "09:00",
          endDate: selectedDate || new Date(),
          endTime: "10:00",
          type: "event",
          status: "pending",
          priority: "medium",
          color: PRESET_COLORS[0],
          responsible: "",
          allDay: false,
          reminder: "15",
        });
      }
    }
  }, [isOpen, eventToEdit, selectedDate, form]);

  const onSubmit = (data: EventFormValues) => {
    // Combine date and time
    const startDateTime = new Date(data.startDate);
    if (!data.allDay && data.startTime) {
      const [hours, minutes] = data.startTime.split(":");
      startDateTime.setHours(parseInt(hours, 10), parseInt(minutes, 10), 0, 0);
    } else {
      startDateTime.setHours(0, 0, 0, 0);
    }

    const endDateTime = new Date(data.endDate);
    if (!data.allDay && data.endTime) {
      const [hours, minutes] = data.endTime.split(":");
      endDateTime.setHours(parseInt(hours, 10), parseInt(minutes, 10), 0, 0);
    } else {
      endDateTime.setHours(23, 59, 59, 999);
    }

    const eventPayload = {
      title: data.title,
      description: data.description || null,
      startDate: startDateTime.toISOString(),
      endDate: endDateTime.toISOString(),
      type: data.type,
      status: data.status,
      priority: data.priority,
      color: data.color || null,
      responsible: data.responsible || null,
      allDay: data.allDay,
      reminder: data.reminder || null,
    };

    const invalidateQueries = () => {
      queryClient.invalidateQueries({ queryKey: getListEventsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetUpcomingEventsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetTodayEventsQueryKey() });
    };

    if (isEditing) {
      updateMutation.mutate(
        { id: eventToEdit.id, data: eventPayload },
        {
          onSuccess: () => {
            toast({ title: "Evento actualizado", description: "El evento se guardó correctamente." });
            invalidateQueries();
            onClose();
          },
          onError: () => {
            toast({ title: "Error", description: "No se pudo actualizar el evento.", variant: "destructive" });
          }
        }
      );
    } else {
      createMutation.mutate(
        { data: eventPayload },
        {
          onSuccess: () => {
            toast({ title: "Evento creado", description: "El evento se creó correctamente." });
            invalidateQueries();
            onClose();
          },
          onError: () => {
            toast({ title: "Error", description: "No se pudo crear el evento.", variant: "destructive" });
          }
        }
      );
    }
  };

  const handleDelete = () => {
    if (!eventToEdit) return;
    
    if (confirm("¿Estás seguro de que deseas eliminar este evento?")) {
      deleteMutation.mutate(
        { id: eventToEdit.id },
        {
          onSuccess: () => {
            toast({ title: "Evento eliminado", description: "El evento ha sido eliminado." });
            queryClient.invalidateQueries({ queryKey: getListEventsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetUpcomingEventsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetTodayEventsQueryKey() });
            onClose();
          },
          onError: () => {
            toast({ title: "Error", description: "No se pudo eliminar el evento.", variant: "destructive" });
          }
        }
      );
    }
  };

  const allDay = form.watch("allDay");

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar Evento" : "Nuevo Evento"}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input 
                      placeholder="Añade un título" 
                      className="text-xl font-semibold border-none px-0 h-auto focus-visible:ring-0 shadow-none placeholder:text-muted-foreground/60"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel className="flex items-center gap-2 text-muted-foreground"><CalendarIcon className="w-4 h-4" /> Inicio</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "w-full pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value ? (
                                format(field.value, "PPP", { locale: es })
                              ) : (
                                <span>Seleccionar fecha</span>
                              )}
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {!allDay && (
                  <FormField
                    control={form.control}
                    name="startTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input type="time" {...field} className="w-full" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>

              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="endDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel className="flex items-center gap-2 text-muted-foreground"><CalendarIcon className="w-4 h-4 opacity-0" /> Fin</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "w-full pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value ? (
                                format(field.value, "PPP", { locale: es })
                              ) : (
                                <span>Seleccionar fecha</span>
                              )}
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {!allDay && (
                  <FormField
                    control={form.control}
                    name="endTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input type="time" {...field} className="w-full" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>
            </div>

            <FormField
              control={form.control}
              name="allDay"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                  <div className="space-y-0.5 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <FormLabel>Todo el día</FormLabel>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2 text-muted-foreground"><Tag className="w-4 h-4" /> Tipo</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona un tipo" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="meeting">Reunión</SelectItem>
                        <SelectItem value="task">Tarea</SelectItem>
                        <SelectItem value="reminder">Recordatorio</SelectItem>
                        <SelectItem value="event">Evento</SelectItem>
                        <SelectItem value="deadline">Fecha límite</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2 text-muted-foreground"><AlertCircle className="w-4 h-4" /> Prioridad</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona prioridad" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="low">Baja</SelectItem>
                        <SelectItem value="medium">Media</SelectItem>
                        <SelectItem value="high">Alta</SelectItem>
                        <SelectItem value="urgent">Urgente</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2 text-muted-foreground"><Check className="w-4 h-4" /> Estado</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona estado" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="pending">Pendiente</SelectItem>
                        <SelectItem value="in_progress">En progreso</SelectItem>
                        <SelectItem value="completed">Completado</SelectItem>
                        <SelectItem value="cancelled">Cancelado</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="responsible"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2 text-muted-foreground"><User className="w-4 h-4" /> Responsable</FormLabel>
                    <FormControl>
                      <Input placeholder="Nombre del responsable" {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2 text-muted-foreground"><AlignLeft className="w-4 h-4" /> Descripción</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Añade una descripción..."
                      className="resize-none"
                      {...field}
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex gap-4">
              <FormField
                control={form.control}
                name="color"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormLabel className="text-muted-foreground">Color</FormLabel>
                    <div className="flex gap-2">
                      {PRESET_COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          className={cn(
                            "w-8 h-8 rounded-full border-2 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-all",
                            field.value === color ? "border-foreground scale-110" : "border-transparent hover:scale-110"
                          )}
                          style={{ backgroundColor: color }}
                          onClick={() => field.onChange(color)}
                        />
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="reminder"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormLabel className="flex items-center gap-2 text-muted-foreground"><Bell className="w-4 h-4" /> Recordatorio</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value || "15"}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Recordatorio" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="0">A la hora</SelectItem>
                        <SelectItem value="5">5 minutos antes</SelectItem>
                        <SelectItem value="15">15 minutos antes</SelectItem>
                        <SelectItem value="30">30 minutos antes</SelectItem>
                        <SelectItem value="60">1 hora antes</SelectItem>
                        <SelectItem value="1440">1 día antes</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="flex sm:justify-between items-center w-full">
              {isEditing ? (
                <Button 
                  type="button" 
                  variant="destructive" 
                  onClick={handleDelete}
                  disabled={deleteMutation.isPending}
                  className="w-full sm:w-auto"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Eliminar
                </Button>
              ) : (
                <div /> // Spacer
              )}
              <div className="flex gap-2 w-full sm:w-auto mt-4 sm:mt-0">
                <Button type="button" variant="outline" onClick={onClose} className="flex-1 sm:flex-none">
                  Cancelar
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="flex-1 sm:flex-none">
                  Guardar
                </Button>
              </div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
