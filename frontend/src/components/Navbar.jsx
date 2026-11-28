import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LogOut,
  Users,
  FileText,
  ShieldAlert,
  ClipboardList,
  ShieldCheck,
  CalendarDays,
  LayoutDashboard,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import NotificationDropdown from './NotificationDropdown.jsx';

export const Navbar = () => {
  const { user, roleName, isAdminOrHR, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-2.5 xl:px-3.5 py-2 rounded-lg text-xs xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
      isActive
        ? 'bg-slate-800 text-white shadow-xs ring-1 ring-slate-700/60'
        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
    }`;

  return (
    <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-40 text-slate-100 w-full">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 xl:gap-6 h-16">
          {/* Logo & Brand */}
          <Link
            to="/inicio"
            className="flex items-center gap-2.5 shrink-0 hover:opacity-90 transition-opacity"
          >
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white tracking-wider text-sm shadow-sm shrink-0">
              HR
            </div>
            <div className="flex items-center shrink-0">
              <span className="font-semibold text-base tracking-tight text-white whitespace-nowrap">
                HRMS
              </span>
              <span className="hidden 2xl:inline-block ml-2.5 text-xs text-slate-400 border-l border-slate-700 pl-2.5 whitespace-nowrap">
                Gestión Organizacional
              </span>
            </div>
          </Link>

          {/* Navigation Links (Desktop) */}
          <nav className="hidden md:flex items-center justify-center gap-1 xl:gap-1.5 flex-1">
            <NavLink to="/inicio" className={navLinkClass}>
              <LayoutDashboard className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Inicio</span>
            </NavLink>

            <NavLink to="/claims" className={navLinkClass}>
              <FileText className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Reclamos</span>
            </NavLink>

            <NavLink to="/solicitudes" className={navLinkClass}>
              <ClipboardList className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>Solicitudes</span>
            </NavLink>

            <NavLink to="/mi-legajo" className={navLinkClass}>
              <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0" />
              <span>Mi Legajo</span>
            </NavLink>

            <NavLink to="/turnos" className={navLinkClass}>
              <CalendarDays className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Turnos</span>
            </NavLink>

            {isAdminOrHR && (
              <>
                <NavLink to="/employees" className={navLinkClass}>
                  <Users className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Personal</span>
                </NavLink>

                <NavLink to="/audit-logs" className={navLinkClass}>
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Auditoría</span>
                </NavLink>
              </>
            )}
          </nav>

          {/* Right Section: Notifications & User Profile */}
          <div className="flex items-center gap-3 shrink-0">
            <NotificationDropdown />

            {/* User Info Interactive Link to /perfil */}
            <NavLink
              to="/perfil"
              title="Ver Mi Perfil"
              className={({ isActive }) =>
                `hidden sm:flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl border transition-all shrink-0 ${
                  isActive
                    ? 'bg-slate-800 border-blue-500/80 text-white shadow-xs ring-1 ring-blue-500/40'
                    : 'border-transparent hover:border-slate-700 hover:bg-slate-800/70 text-slate-200'
                }`
              }
            >
              <div className="w-7 h-7 rounded-lg bg-blue-600/20 border border-blue-500/30 text-blue-400 flex items-center justify-center font-bold text-xs shrink-0">
                {user?.first_name?.[0]}
                {user?.last_name?.[0]}
              </div>
              <div className="flex flex-col text-right shrink-0">
                <span className="text-xs font-semibold text-white whitespace-nowrap leading-tight">
                  {user?.first_name} {user?.last_name}
                </span>
                <span className="text-[11px] text-slate-400 whitespace-nowrap leading-tight">
                  {roleName}
                </span>
              </div>
            </NavLink>

            {/* Logout CTA */}
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-800 rounded-lg border border-slate-700 transition-colors whitespace-nowrap shrink-0"
              title="Cerrar sesión"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Cerrar sesión</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Row (wrapping cleanly without horizontal scrollbar) */}
        <div className="md:hidden flex flex-wrap items-center gap-1.5 py-2.5 border-t border-slate-800">
          <NavLink to="/inicio" className={navLinkClass}>
            <LayoutDashboard className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Inicio</span>
          </NavLink>

          <NavLink to="/claims" className={navLinkClass}>
            <FileText className="w-4 h-4 text-blue-400 shrink-0" />
            <span>Reclamos</span>
          </NavLink>

          <NavLink to="/solicitudes" className={navLinkClass}>
            <ClipboardList className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>Solicitudes</span>
          </NavLink>

          <NavLink to="/mi-legajo" className={navLinkClass}>
            <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0" />
            <span>Mi Legajo</span>
          </NavLink>

          <NavLink to="/turnos" className={navLinkClass}>
            <CalendarDays className="w-4 h-4 text-blue-400 shrink-0" />
            <span>Turnos</span>
          </NavLink>

          {isAdminOrHR && (
            <>
              <NavLink to="/employees" className={navLinkClass}>
                <Users className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Personal</span>
              </NavLink>

              <NavLink to="/audit-logs" className={navLinkClass}>
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Auditoría</span>
              </NavLink>
            </>
          )}

          <NavLink
            to="/perfil"
            title="Ver Mi Perfil"
            className={navLinkClass}
          >
            <User className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Mi Perfil ({user?.first_name})</span>
          </NavLink>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
