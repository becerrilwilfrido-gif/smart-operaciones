import { useState, useEffect } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  Calendar as CalendarIcon,
  Clock,
  AlignLeft,
  User,
  Tag,
  AlertCircle,
  Trash2,
  Check,
  Bell,
  Zap,
  RefreshCw,
} from "lucide-react";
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
import {
  useCreateEvent,
  useUpdateEvent,
  useDeleteEvent,
  Event,
  getListEventsQueryKey,
  getGetDashboardStatsQueryKey,
  getGetUpcomingEventsQueryKey,
  getGetTodayEventsQueryKey,
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

const GOLD = "#D4AF37";
const BLUE = "#2563EB";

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
  isUrgent: z.boolean(),
  repeatInterval: z.string().optional().nullable(),
});

type EventFormValues = z.infer<typeof eventSchema>;
type Tab = "event" | "reminder";

interface EventModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventToEdit?: Event | null;
  selectedDate?: Date | null;
}

const PRESET_COLORS = [
  "#2563EB",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#6366F1",
];

const REPEAT_OPTIONS = [
  { value: "none", label: "Sin repetición" },
  { value: "hourly", label: "Cada hora" },
  { value: "daily", label: "Cada día" },
  { value: "weekly", label: "Cada semana" },
  { value: "monthly", label: "Cada mes" },
];

export function EventModal({ isOpen, onClose, eventToEdit, selectedDate }: EventModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createMutation = useCreateEvent();
  const updateMutation = useUpdateEvent();
  const deleteMutation = useDeleteEvent();

  const isEditing = !!eventToEdit;

  const getInitialTab = (): Tab => {
    if (eventToEdit && eventToEdit.type === "reminder") return "reminder";
    return "event";
  };

  const [activeTab, setActiveTab] = useState<Tab>(getInitialTab);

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
      color: BLUE,
      responsible: "",
      allDay: false,
      reminder: "15",
      isUrgent: false,
      repeatInterval: "none",
    },
  });

  useEffect(() => {
    if (isOpen) {
      if (eventToEdit) {
        const start = new Date(eventToEdit.startDate);
        const end = new Date(eventToEdit.endDate);
        const tab: Tab = eventToEdit.type === "reminder" ? "reminder" : "event";
        setActiveTab(tab);
        form.reset({
          title: eventToEdit.title,
          description: eventToEdit.description || "",
          startDate: start,
          startTime: format(start, "HH:mm"),
          endDate: end,
          endTime: format(end, "HH:mm"),
          type: eventToEdit.type as EventFormValues["type"],
          status: eventToEdit.status as EventFormValues["status"],
          priority: eventToEdit.priority as EventFormValues["priority"],
          color: eventToEdit.color || BLUE,
          responsible: eventToEdit.responsible || "",
          allDay: eventToEdit.allDay,
          reminder: eventToEdit.reminder || "15",
          isUrgent: (eventToEdit as any).isUrgent ?? false,
          repeatInterval: (eventToEdit as any).repeatInterval || "none",
        });
      } else {
        setActiveTab("event");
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
          color: BLUE,
          responsible: "",
          allDay: false,
          reminder: "15",
          isUrgent: false,
          repeatInterval: "none",
        });
      }
    }
  }, [isOpen, eventToEdit, selectedDate, form]);

  const onSubmit = (data: EventFormValues) => {
    const isReminder = activeTab === "reminder";

    const startDateTime = new Date(data.startDate);
    if (!data.allDay && data.startTime) {
      const [h, m] = data.startTime.split(":");
      startDateTime.setHours(parseInt(h, 10), parseInt(m, 10), 0, 0);
    } else {
      startDateTime.setHours(0, 0, 0, 0);
    }

    const endDateTime = new Date(isReminder ? data.startDate : data.endDate);
    if (!data.allDay && (isReminder ? data.startTime : data.endTime)) {
      const timeStr = isReminder ? data.startTime! : data.endTime!;
      const [h, m] = timeStr.split(":");
      endDateTime.setHours(parseInt(h, 10), parseInt(m, 10), 0, 0);
    } else {
      endDateTime.setHours(23, 59, 59, 999);
    }

    const eventPayload: Record<string, unknown> = {
      title: data.title,
      description: data.description || null,
      startDate: startDateTime.toISOString(),
      endDate: endDateTime.toISOString(),
      type: isReminder ? "reminder" : data.type,
      status: isReminder ? "pending" : data.status,
      priority: isReminder ? "medium" : data.priority,
      color: isReminder ? GOLD : (data.color || BLUE),
      responsible: isReminder ? null : (data.responsible || null),
      allDay: isReminder ? false : data.allDay,
      reminder: isReminder ? null : (data.reminder || null),
      isUrgent: isReminder ? data.isUrgent : false,
      repeatInterval: isReminder ? (data.repeatInterval === "none" ? null : data.repeatInterval) : null,
    };

    const invalidateQueries = () => {
      queryClient.invalidateQueries({ queryKey: getListEventsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetUpcomingEventsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetTodayEventsQueryKey() });
    };

    const label = isReminder ? "Recordatorio" : "Evento";

    if (isEditing) {
      updateMutation.mutate(
        { id: eventToEdit.id, data: eventPayload as any },
        {
          onSuccess: () => {
            toast({ title: `${label} actualizado`, description: "Se guardó correctamente." });
            invalidateQueries();
            onClose();
          },
          onError: () => {
            toast({ title: "Error", description: `No se pudo actualizar el ${label.toLowerCase()}.`, variant: "destructive" });
          },
        }
      );
    } else {
      createMutation.mutate(
        { data: eventPayload as any },
        {
          onSuccess: () => {
            toast({ title: `${label} creado`, description: "Se creó correctamente." });
            invalidateQueries();
            onClose();
          },
          onError: () => {
            toast({ title: "Error", description: `No se pudo crear el ${label.toLowerCase()}.`, variant: "destructive" });
          },
        }
      );
    }
  };

  const handleDelete = () => {
    if (!eventToEdit) return;
    if (confirm("¿Estás seguro de que deseas eliminar este elemento?")) {
      deleteMutation.mutate(
        { id: eventToEdit.id },
        {
          onSuccess: () => {
            toast({ title: "Eliminado", description: "El elemento ha sido eliminado." });
            queryClient.invalidateQueries({ queryKey: getListEventsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetUpcomingEventsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetTodayEventsQueryKey() });
            onClose();
          },
          onError: () => {
            toast({ title: "Error", description: "No se pudo eliminar el elemento.", variant: "destructive" });
          },
        }
      );
    }
  };

  const allDay = form.watch("allDay");
  const isUrgentWatch = form.watch("isUrgent");
  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const isReminder = activeTab === "reminder";

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar actividad" : "Nueva actividad"}</DialogTitle>
        </DialogHeader>

        {/* Tab Selector */}
        <div className="flex rounded-xl overflow-hidden border border-slate-200 bg-slate-50 p-1 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab("event")}
            className={cn(
              "flex-1 py-2 px-4 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2",
              activeTab === "event"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-500 hover:text-slate-700 hover:bg-white"
            )}
          >
            <CalendarIcon className="w-4 h-4" />
            Evento
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("reminder")}
            className={cn(
              "flex-1 py-2 px-4 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2",
              activeTab === "reminder"
                ? "shadow-sm text-white"
                : "text-slate-500 hover:text-slate-700 hover:bg-white"
            )}
            style={activeTab === "reminder" ? { backgroundColor: GOLD } : {}}
          >
            <Bell className="w-4 h-4" />
            Recordatorio
          </button>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            {/* Title — always visible */}
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input
                      placeholder={isReminder ? "Título del recordatorio" : "Añade un título"}
                      className="text-xl font-semibold border-none px-0 h-auto focus-visible:ring-0 shadow-none placeholder:text-muted-foreground/60"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* ── REMINDER FORM ── */}
            {isReminder && (
              <div className="space-y-4">
                {/* Notes */}
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2 text-muted-foreground">
                        <AlignLeft className="w-4 h-4" /> Notas
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Notas opcionales..."
                          className="resize-none"
                          {...field}
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Date + Time */}
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="startDate"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel className="flex items-center gap-2 text-muted-foreground">
                          <CalendarIcon className="w-4 h-4" /> Fecha
                        </FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}
                              >
                                {field.value ? format(field.value, "PPP", { locale: es }) : <span>Seleccionar</span>}
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="startTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2 text-muted-foreground">
                          <Clock className="w-4 h-4" /> Hora
                        </FormLabel>
                        <FormControl>
                          <Input type="time" {...field} className="w-full" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Is Urgent */}
                <FormField
                  control={form.control}
                  name="isUrgent"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                      <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-red-500" />
                        <FormLabel className="font-medium">
                          ¿Es urgente?
                        </FormLabel>
                        {field.value && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700 border border-red-200">
                            <Zap className="w-3 h-3" /> URGENTE
                          </span>
                        )}
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          className="data-[state=checked]:bg-red-500"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                {/* Repeat */}
                <FormField
                  control={form.control}
                  name="repeatInterval"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2 text-muted-foreground">
                        <RefreshCw className="w-4 h-4" /> Repetir
                      </FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || "none"}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Sin repetición" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {REPEAT_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            {/* ── EVENT FORM ── */}
            {!isReminder && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Start */}
                  <div className="space-y-3">
                    <FormField
                      control={form.control}
                      name="startDate"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel className="flex items-center gap-2 text-muted-foreground">
                            <CalendarIcon className="w-4 h-4" /> Inicio
                          </FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button variant="outline" className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                                  {field.value ? format(field.value, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus />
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
                            <FormControl><Input type="time" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </div>

                  {/* End */}
                  <div className="space-y-3">
                    <FormField
                      control={form.control}
                      name="endDate"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel className="flex items-center gap-2 text-muted-foreground">
                            <CalendarIcon className="w-4 h-4 opacity-0" /> Fin
                          </FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button variant="outline" className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                                  {field.value ? format(field.value, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus />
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
                            <FormControl><Input type="time" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </div>
                </div>

                {/* All day */}
                <FormField
                  control={form.control}
                  name="allDay"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-muted-foreground" />
                        <FormLabel>Todo el día</FormLabel>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />

                {/* Type + Priority + Status + Responsible */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2 text-muted-foreground"><Tag className="w-4 h-4" /> Tipo</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Tipo" /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="meeting">Reunión</SelectItem>
                            <SelectItem value="task">Tarea</SelectItem>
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
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Prioridad" /></SelectTrigger></FormControl>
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
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Estado" /></SelectTrigger></FormControl>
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

                {/* Description */}
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2 text-muted-foreground"><AlignLeft className="w-4 h-4" /> Descripción</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Añade una descripción..." className="resize-none" {...field} value={field.value || ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Color + Reminder */}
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
                                "w-8 h-8 rounded-full border-2 transition-all",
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
                        <Select onValueChange={field.onChange} value={field.value || "15"}>
                          <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="0">A la hora</SelectItem>
                            <SelectItem value="5">5 min antes</SelectItem>
                            <SelectItem value="15">15 min antes</SelectItem>
                            <SelectItem value="30">30 min antes</SelectItem>
                            <SelectItem value="60">1 hora antes</SelectItem>
                            <SelectItem value="1440">1 día antes</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </>
            )}

            <DialogFooter className="flex sm:justify-between items-center w-full pt-2">
              {isEditing ? (
                <Button type="button" variant="destructive" onClick={handleDelete} disabled={deleteMutation.isPending} className="w-full sm:w-auto">
                  <Trash2 className="w-4 h-4 mr-2" />
                  Eliminar
                </Button>
              ) : (
                <div />
              )}
              <div className="flex gap-2 w-full sm:w-auto mt-4 sm:mt-0">
                <Button type="button" variant="outline" onClick={onClose} className="flex-1 sm:flex-none">
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 sm:flex-none text-white font-semibold transition-colors"
                  style={{ backgroundColor: isReminder ? GOLD : BLUE }}
                >
                  Aceptar
                </Button>
              </div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
