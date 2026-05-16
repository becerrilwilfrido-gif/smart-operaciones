import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Calendar,
  LayoutDashboard,
  LogOut,
  Loader2,
  Menu,
  Plus,
  X,
  ClipboardList,
  BarChart3,
  Search,
  Bell,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth";
import { motion, AnimatePresence } from "framer-motion";

interface LayoutProps {
  children: ReactNode;
  title?: string;
  onNewEvent?: () => void;
}

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/calendar", label: "Agenda", icon: Calendar },
];

const futureItems = [
  { label: "Tareas", icon: ClipboardList, disabled: true },
  { label: "Reportes", icon: BarChart3, disabled: true },
];

function SidebarContent({
  location,
  user,
  logout,
  isLoggingOut,
  onClose,
}: {
  location: string;
  user: { name: string; email: string };
  logout: () => void;
  isLoggingOut: boolean;
  onClose?: () => void;
}) {
  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-sm">
            <Calendar className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-[15px] tracking-tight text-slate-900">
            Smart Operaciones
          </span>
        </div>
        {onClose && (
          <Button variant="ghost" size="icon" onClick={onClose} className="md:hidden text-slate-400 hover:text-slate-700">
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <p className="px-3 py-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Módulos
        </p>

        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = location === href;
          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                isActive
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
            </Link>
          );
        })}

        <div className="pt-4">
          <p className="px-3 py-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Próximamente
          </p>
          {futureItems.map(({ label, icon: Icon }) => (
            <div
              key={label}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 cursor-not-allowed select-none"
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
              <span className="ml-auto text-[10px] font-semibold uppercase tracking-wide bg-slate-100 text-slate-400 px-1.5 py-0.5 rounded">
                Pronto
              </span>
            </div>
          ))}
        </div>
      </nav>

      {/* User footer */}
      <div className="p-3 border-t border-slate-100 flex-shrink-0">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
          <div className="w-9 h-9 rounded-full bg-blue-600/10 flex items-center justify-center text-blue-600 font-bold text-sm flex-shrink-0">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-800 truncate">{user.name}</p>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={logout}
            disabled={isLoggingOut}
            title="Cerrar sesión"
            className="flex-shrink-0 text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
          >
            {isLoggingOut ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LogOut className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function Layout({ children, title, onNewEvent }: LayoutProps) {
  const [location] = useLocation();
  const { user, logout, isLoggingOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!user) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-60 flex-shrink-0 flex-col bg-white border-r border-slate-200 shadow-sm">
        <SidebarContent
          location={location}
          user={user}
          logout={logout}
          isLoggingOut={isLoggingOut}
        />
      </aside>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed left-0 top-0 bottom-0 z-50 w-60 bg-white shadow-2xl md:hidden flex flex-col"
            >
              <SidebarContent
                location={location}
                user={user}
                logout={logout}
                isLoggingOut={isLoggingOut}
                onClose={() => setSidebarOpen(false)}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top header */}
        <header className="h-14 flex-shrink-0 sticky top-0 z-30 border-b border-slate-200 flex items-center justify-between px-4 md:px-6 gap-3 shadow-sm backdrop-blur-md"
          style={{ backgroundColor: "rgba(255,255,255,0.95)" }}>

          {/* Left: hamburger + search */}
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden text-slate-500 shrink-0"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </Button>

            {/* Search bar */}
            <div className="relative w-full" style={{ maxWidth: 400 }}>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Buscar actividades, recordatorios..."
                className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg bg-slate-100 text-slate-700 placeholder:text-slate-400 outline-none transition-all duration-150 hover:bg-slate-200/80 focus:bg-white focus:ring-2 focus:ring-blue-300 focus:ring-offset-0 border border-transparent focus:border-blue-200"
              />
            </div>
          </div>

          {/* Right: bell + new event */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Notification bell */}
            <button className="relative w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors duration-150">
              <Bell className="w-4 h-4" />
              {/* Red dot */}
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white" />
            </button>

            {onNewEvent && (
              <Button
                onClick={onNewEvent}
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
                style={{ boxShadow: "0 4px 14px -4px rgba(37,99,235,0.5)" }}
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={3} />
                <span className="hidden sm:inline">Nuevo Evento</span>
                <span className="sm:hidden">Nuevo</span>
              </Button>
            )}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
