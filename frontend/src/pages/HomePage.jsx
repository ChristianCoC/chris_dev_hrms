import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  ClipboardList,
  FileText,
  CalendarDays,
  Clock,
  MapPin,
  Coffee,
  CalendarOff,
  Sparkles,
  PlusCircle,
  ShieldCheck,
  Bell,
  Megaphone,
  Mail,
  ArrowRight,
  Building2,
  Briefcase,
  AlertCircle,
  CheckCircle2,
  User,
} from 'lucide-react';
import { useAuth, ROLE_LABELS } from '../context/AuthContext.jsx';
import {
  shiftService,
  requestService,
  complaintService,
  notificationService,
  employeeService,
} from '../services/index.js';
import { StatusBadge } from '../components/ui/StatusBadge.jsx';

// Configuración visual por tipo de turno
const SHIFT_TYPE_CONFIG = {
  trabajo: {
    label: 'Trabajo',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    cardClass: 'border-blue-200/80 bg-blue-50/30',
    iconClass: 'bg-blue-100 text-blue-600',
    icon: Clock,
  },
  franco: {
    label: 'Franco',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    cardClass: 'border-emerald-200/80 bg-emerald-50/30',
    iconClass: 'bg-emerald-100 text-emerald-600',
    icon: Coffee,
  },
  licencia: {
    label: 'Licencia',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    cardClass: 'border-amber-200/80 bg-amber-50/30',
    iconClass: 'bg-amber-100 text-amber-600',
    icon: CalendarOff,
  },
  feriado: {
    label: 'Feriado',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
    cardClass: 'border-purple-200/80 bg-purple-50/30',
    iconClass: 'bg-purple-100 text-purple-600',
    icon: Sparkles,
  },
};

const ROLE_BADGE_STYLES = {
  1: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  2: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  3: 'bg-amber-100 text-amber-800 border-amber-200',
  4: 'bg-slate-100 text-slate-700 border-slate-200',
};

const REQUEST_TYPE_LABELS = {
  indumentaria: 'Indumentaria',
  licencia: 'Licencia',
  materiales: 'Materiales',
  herramientas: 'Herramientas',
  otro: 'Otro',
};

// Formatear Date a 'YYYY-MM-DD' en tiempo local
function formatDateYMD(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Normalizar fecha de BD ('YYYY-MM-DD' o ISO) a 'YYYY-MM-DD'
function normalizeDateStr(rawDate) {
  if (!rawDate) return '';
  if (typeof rawDate === 'string') {
    return rawDate.slice(0, 10);
  }
  if (rawDate instanceof Date) {
    return formatDateYMD(rawDate);
  }
  return String(rawDate).slice(0, 10);
}

// Formatear hora 'HH:MM:SS' a 'HH:MM'
function formatTime(timeStr) {
  if (!timeStr) return '';
  return String(timeStr).slice(0, 5);
}

export const HomePage = () => {
  const { user, roleName } = useAuth();
  const roleId = Number(user?.role_id) || 4;
  const isAdminOrHR = [1, 2].includes(roleId);
  const isManagement = [1, 2, 3].includes(roleId);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Estados de Gestión (KPIs)
  const [activeEmployeesCount, setActiveEmployeesCount] = useState(0);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [openClaimsCount, setOpenClaimsCount] = useState(0);

  // Estados del Bloque Operativo
  const [myShifts, setMyShifts] = useState([]);
  const [myRecentRequests, setMyRecentRequests] = useState([]);
  const [recentNotifications, setRecentNotifications] = useState([]);

  // Fechas de Hoy y Mañana
  const { todayDate, tomorrowDate, todayYMD, tomorrowYMD, formattedTodayHeader } = useMemo(() => {
    const now = new Date();
    const tmrw = new Date(now);
    tmrw.setDate(now.getDate() + 1);

    const formatted = new Intl.DateTimeFormat('es-AR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(now);

    return {
      todayDate: now,
      tomorrowDate: tmrw,
      todayYMD: formatDateYMD(now),
      tomorrowYMD: formatDateYMD(tmrw),
      formattedTodayHeader: formatted.charAt(0).toUpperCase() + formatted.slice(1),
    };
  }, []);

  useEffect(() => {
    if (!user?.id) return;

    let isMounted = true;

    const loadDashboardData = async () => {
      try {
        setLoading(true);
        setError('');

        // 1. Promesas del Bloque Operativo (Comunes a los 4 roles)
        const shiftsPromise = shiftService
          .getShifts({
            startDate: todayYMD,
            endDate: tomorrowYMD,
            userId: user.id,
          })
          .catch(() => null);

        const myRequestsPromise = requestService.getMy().catch(() => null);
        const notificationsPromise = notificationService.getMy().catch(() => null);

        // 2. Promesas del Bloque de Gestión según el rol
        const employeesPromise = isManagement
          ? employeeService.getAll().catch(() => null)
          : Promise.resolve(null);

        const allRequestsPromise = isAdminOrHR
          ? requestService.getAll({ status: 'pending' }).catch(() => null)
          : Promise.resolve(null);

        const allClaimsPromise = isAdminOrHR
          ? complaintService.getAll().catch(() => null)
          : Promise.resolve(null);

        const [
          shiftsRes,
          myRequestsRes,
          notificationsRes,
          employeesRes,
          allRequestsRes,
          allClaimsRes,
        ] = await Promise.all([
          shiftsPromise,
          myRequestsPromise,
          notificationsPromise,
          employeesPromise,
          allRequestsPromise,
          allClaimsPromise,
        ]);

        if (!isMounted) return;

        // Procesar Mis Próximos Turnos (filtrando por user.id por seguridad adicional)
        const rawShifts =
          shiftsRes?.data?.shifts ||
          shiftsRes?.shifts ||
          (Array.isArray(shiftsRes?.data) ? shiftsRes.data : []) ||
          (Array.isArray(shiftsRes) ? shiftsRes : []);
        const userShifts = (Array.isArray(rawShifts) ? rawShifts : []).filter(
          (s) => String(s.user_id) === String(user.id)
        );
        setMyShifts(userShifts);

        // Procesar Últimas 3 Solicitudes Propias
        const rawMyReqs =
          myRequestsRes?.data?.requests ||
          myRequestsRes?.requests ||
          (Array.isArray(myRequestsRes?.data) ? myRequestsRes.data : []) ||
          (Array.isArray(myRequestsRes) ? myRequestsRes : []);
        const sortedMyReqs = [...(Array.isArray(rawMyReqs) ? rawMyReqs : [])].sort(
          (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)
        );
        setMyRecentRequests(sortedMyReqs.slice(0, 3));

        // Procesar Últimas 3 Notificaciones / Comunicados
        const rawNotifs =
          notificationsRes?.data?.notifications ||
          notificationsRes?.notifications ||
          (Array.isArray(notificationsRes?.data) ? notificationsRes.data : []) ||
          (Array.isArray(notificationsRes) ? notificationsRes : []);
        const sortedNotifs = [...(Array.isArray(rawNotifs) ? rawNotifs : [])].sort(
          (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)
        );
        setRecentNotifications(sortedNotifs.slice(0, 3));

        // Procesar KPI: Colaboradores Activos (Roles 1, 2 y 3)
        if (isManagement && employeesRes) {
          const rawEmps =
            employeesRes?.data?.employees ||
            employeesRes?.employees ||
            (Array.isArray(employeesRes?.data) ? employeesRes.data : []) ||
            (Array.isArray(employeesRes) ? employeesRes : []);
          const activeEmps = (Array.isArray(rawEmps) ? rawEmps : []).filter(
            (e) => e.is_active !== false
          );
          setActiveEmployeesCount(activeEmps.length);
        }

        // Procesar KPI: Solicitudes Pendientes (Roles 1 y 2)
        if (isAdminOrHR && allRequestsRes) {
          const rawAllReqs =
            allRequestsRes?.data?.requests ||
            allRequestsRes?.requests ||
            (Array.isArray(allRequestsRes?.data) ? allRequestsRes.data : []) ||
            (Array.isArray(allRequestsRes) ? allRequestsRes : []);
          const pendingReqs = (Array.isArray(rawAllReqs) ? rawAllReqs : []).filter(
            (r) => r.status === 'pending'
          );
          setPendingRequestsCount(pendingReqs.length);
        }

        // Procesar KPI: Reclamos Abiertos / En Proceso (Roles 1 y 2)
        if (isAdminOrHR && allClaimsRes) {
          const rawClaims =
            allClaimsRes?.data?.claims ||
            allClaimsRes?.claims ||
            (Array.isArray(allClaimsRes?.data) ? allClaimsRes.data : []) ||
            (Array.isArray(allClaimsRes) ? allClaimsRes : []);
          const unresolvedClaims = (Array.isArray(rawClaims) ? rawClaims : []).filter(
            (c) =>
              c.status === 'pending' ||
              c.status === 'in_progress' ||
              (!['approved', 'rejected', 'resolved', 'closed'].includes(c.status))
          );
          setOpenClaimsCount(unresolvedClaims.length);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'No se pudo cargar la información del panel de inicio.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadDashboardData();

    return () => {
      isMounted = false;
    };
  }, [user?.id, roleId, isManagement, isAdminOrHR, todayYMD, tomorrowYMD]);

  // Turno de Hoy y de Mañana
  const todayShift = useMemo(
    () => myShifts.find((s) => normalizeDateStr(s.shift_date) === todayYMD) || null,
    [myShifts, todayYMD]
  );

  const tomorrowShift = useMemo(
    () => myShifts.find((s) => normalizeDateStr(s.shift_date) === tomorrowYMD) || null,
    [myShifts, tomorrowYMD]
  );

  const formatShortDayDate = (dateObj) => {
    return new Intl.DateTimeFormat('es-AR', {
      weekday: 'long',
      day: '2-digit',
      month: 'short',
    }).format(dateObj);
  };

  const formatDateCompact = (isoStr) => {
    if (!isoStr) return '';
    try {
      return new Intl.DateTimeFormat('es-AR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date(isoStr));
    } catch {
      return '';
    }
  };

  const renderShiftCard = (label, dateObj, shiftData) => {
    const dayFormatted = formatShortDayDate(dateObj);

    if (!shiftData) {
      return (
        <div className="p-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {label}
              </span>
              <p className="text-xs font-semibold text-slate-700 capitalize">{dayFormatted}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border bg-slate-100 text-slate-600 border-slate-200">
              Sin asignar
            </span>
          </div>

          <div className="py-2 flex items-center gap-2.5 text-slate-400">
            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
              <CalendarDays className="w-4 h-4 text-slate-400" />
            </div>
            <p className="text-xs text-slate-500">
              No tienes turno ni jornada registrada para esta fecha.
            </p>
          </div>
        </div>
      );
    }

    const typeKey = String(shiftData.shift_type || 'trabajo').toLowerCase();
    const config = SHIFT_TYPE_CONFIG[typeKey] || SHIFT_TYPE_CONFIG.trabajo;
    const IconComponent = config.icon;

    return (
      <div
        className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-all ${config.cardClass}`}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {label}
            </span>
            <p className="text-xs font-semibold text-slate-800 capitalize">{dayFormatted}</p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${config.badgeClass}`}
          >
            <IconComponent className="w-3 h-3" />
            {config.label}
          </span>
        </div>

        {typeKey === 'trabajo' ? (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>
                {formatTime(shiftData.start_time) || '08:00'} -{' '}
                {formatTime(shiftData.end_time) || '16:00'} hs
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">
                {shiftData.location || 'Ubicación principal / Presencial'}
              </span>
            </div>
            {shiftData.notes && (
              <p className="text-[11px] text-slate-500 italic line-clamp-1 pt-0.5">
                “{shiftData.notes}”
              </p>
            )}
          </div>
        ) : (
          <div className="py-1.5 flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${config.iconClass}`}
            >
              <IconComponent className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-800">
                Jornada de {config.label}
              </p>
              <p className="text-[11px] text-slate-500 line-clamp-1">
                {shiftData.notes || 'Día sin actividad laboral presencial programada.'}
              </p>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderNotificationIcon = (type) => {
    switch (type) {
      case 'announcement':
        return (
          <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
            <Megaphone className="w-4 h-4" />
          </div>
        );
      case 'direct_message':
        return (
          <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
            <Mail className="w-4 h-4" />
          </div>
        );
      case 'request_update':
        return (
          <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
            <ClipboardList className="w-4 h-4" />
          </div>
        );
      case 'claim_update':
        return (
          <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </div>
        );
      default:
        return (
          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </div>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* 1. Cabecera de Bienvenida */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                ¡Hola, {user?.first_name} {user?.last_name}!
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                  ROLE_BADGE_STYLES[roleId] || ROLE_BADGE_STYLES[4]
                }`}
              >
                <Briefcase className="w-3 h-3" />
                {ROLE_LABELS[roleId] || roleName}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <Building2 className="w-3.5 h-3.5 text-slate-400" />
                Departamento: {user?.department || 'General / Sin asignar'}
              </span>
              {user?.file_number && (
                <span className="text-slate-400">Legajo #{user.file_number}</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-center px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600">
            <CalendarDays className="w-4 h-4 text-blue-600 shrink-0" />
            <span className="font-medium">{formattedTodayHeader}</span>
          </div>
        </div>
      </section>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* 2. Bloque de Gestión (Visible únicamente para Admin 1, RRHH 2 y Líder de Área 3) */}
      {isManagement && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Resumen de Gestión
            </h2>
          </div>

          <div
            className={`grid grid-cols-1 ${
              isAdminOrHR ? 'sm:grid-cols-3' : 'sm:grid-cols-1 max-w-md'
            } gap-4`}
          >
            {/* KPI 1: Colaboradores Activos (Visible para 1, 2 y 3) */}
            <Link
              to={isAdminOrHR ? '/empleados' : '/turnos'}
              className="group bg-white rounded-xl border border-slate-200 p-5 hover:border-blue-300 hover:shadow-md transition-all flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-500">Colaboradores Activos</p>
                <p className="text-2xl font-bold text-slate-900">
                  {loading ? '...' : activeEmployeesCount}
                </p>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 group-hover:translate-x-0.5 transition-transform">
                  <span>{isAdminOrHR ? 'Gestionar nómina' : 'Ver equipo en turnos'}</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </div>
              <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
            </Link>

            {/* KPI 2: Solicitudes Pendientes (Visible para Admin 1 y RRHH 2) */}
            {isAdminOrHR && (
              <Link
                to="/solicitudes"
                className="group bg-white rounded-xl border border-slate-200 p-5 hover:border-indigo-300 hover:shadow-md transition-all flex items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-500">Solicitudes Pendientes</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {loading ? '...' : pendingRequestsCount}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                    <span>Revisar bandeja</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
                <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                  <ClipboardList className="w-5 h-5" />
                </div>
              </Link>
            )}

            {/* KPI 3: Reclamos Abiertos / En Proceso (Visible para Admin 1 y RRHH 2) */}
            {isAdminOrHR && (
              <Link
                to="/reclamos"
                className="group bg-white rounded-xl border border-slate-200 p-5 hover:border-amber-300 hover:shadow-md transition-all flex items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-500">
                    Reclamos Abiertos / En Proceso
                  </p>
                  <p className="text-2xl font-bold text-slate-900">
                    {loading ? '...' : openClaimsCount}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 group-hover:translate-x-0.5 transition-transform">
                    <span>Atender reclamos</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
                <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
              </Link>
            )}
          </div>
        </section>
      )}

      {/* 3. Bloque Operativo (Visible para los 4 roles) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Mis Próximos Turnos (Hoy y Mañana) */}
        <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <CalendarDays className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Mis Próximos Turnos (Hoy y Mañana)
                </h2>
                <p className="text-xs text-slate-500">
                  Consulta tu esquema horario y modalidad asignada
                </p>
              </div>
            </div>

            <Link
              to="/turnos"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              <span>Ver grilla completa</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4">
              <div className="h-28 rounded-xl bg-slate-100 animate-pulse" />
              <div className="h-28 rounded-xl bg-slate-100 animate-pulse" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {renderShiftCard('Hoy', todayDate, todayShift)}
              {renderShiftCard('Mañana', tomorrowDate, tomorrowShift)}
            </div>
          )}
        </section>

        {/* Accesos Rápidos */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Accesos Rápidos</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Acciones directas a tus gestiones frecuentes
            </p>
          </div>

          <div className="space-y-2.5">
            <Link
              to="/solicitudes"
              className="w-full p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-all flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <PlusCircle className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800 group-hover:text-indigo-700">
                    Nueva Solicitud
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Licencias, indumentaria o materiales
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
            </Link>

            <Link
              to="/turnos"
              className="w-full p-3 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition-all flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <CalendarDays className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800 group-hover:text-blue-700">
                    Grilla de Turnos
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Cronograma semanal y francos
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
            </Link>

            <Link
              to="/mi-legajo"
              className="w-full p-3 rounded-xl border border-slate-200 hover:border-teal-300 hover:bg-teal-50/40 transition-all flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800 group-hover:text-teal-700">
                    Mi Legajo
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Historial y antecedentes personales
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-600 group-hover:translate-x-0.5 transition-all" />
            </Link>

            <Link
              to="/perfil"
              className="w-full p-3 rounded-xl border border-slate-200 hover:border-sky-300 hover:bg-sky-50/40 transition-all flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800 group-hover:text-sky-700">
                    Mi Perfil
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Ficha institucional y contraseña
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all" />
            </Link>
          </div>
        </section>
      </div>

      {/* 4. Actividad Reciente */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Últimas 3 solicitudes propias */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <ClipboardList className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Mis Últimas Solicitudes</h2>
                <p className="text-xs text-slate-500">
                  Estado de tus últimas 3 gestiones registradas
                </p>
              </div>
            </div>

            <Link
              to="/solicitudes"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              <span>Ver todas</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-2.5 py-2">
              <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />
              <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />
            </div>
          ) : myRecentRequests.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
              <ClipboardList className="w-7 h-7 text-slate-300 mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-slate-600">
                Aún no has registrado solicitudes
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Tus pedidos de licencias o insumos aparecerán aquí.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {myRecentRequests.map((req) => (
                <div
                  key={req.id}
                  className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {REQUEST_TYPE_LABELS[req.type] || req.type || 'Solicitud'}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatDateCompact(req.created_at)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-800 truncate mt-1">
                      {req.title}
                    </p>
                  </div>
                  <div className="shrink-0">
                    <StatusBadge status={req.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Últimos 3 comunicados / notificaciones recibidos */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Últimos Comunicados y Notificaciones
                </h2>
                <p className="text-xs text-slate-500">
                  Avisos institucionales y novedades recientes
                </p>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="space-y-2.5 py-2">
              <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />
              <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />
            </div>
          ) : recentNotifications.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
              <CheckCircle2 className="w-7 h-7 text-slate-300 mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-slate-600">
                Sin comunicados recientes
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                No tienes notificaciones ni anuncios registrados por el momento.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentNotifications.map((notif) => (
                <div
                  key={notif.id}
                  className="py-3 first:pt-1 last:pb-1 flex items-start gap-3"
                >
                  {renderNotificationIcon(notif.type)}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-800 truncate">
                        {notif.title || 'Comunicado del sistema'}
                      </p>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {formatDateCompact(notif.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">
                      {notif.message}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default HomePage;
