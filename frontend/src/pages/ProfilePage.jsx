import React, { useState, useEffect } from 'react';
import {
  User,
  Mail,
  Building2,
  Briefcase,
  Calendar,
  Hash,
  CreditCard,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';
import { useAuth, ROLE_LABELS } from '../context/AuthContext.jsx';
import { userService } from '../services/userService.js';

const ROLE_BADGE_STYLES = {
  1: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  2: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  3: 'bg-amber-100 text-amber-800 border-amber-200',
  4: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const ProfilePage = () => {
  const { user, roleName } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState('');

  // Estados del formulario de cambio de contraseña
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [submittingPassword, setSubmittingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      try {
        setLoadingProfile(true);
        setProfileError('');
        const res = await userService.getMyProfile();
        const fetchedUser = res?.data?.user || res?.user || res;
        if (isMounted && fetchedUser) {
          setProfile(fetchedUser);
        }
      } catch (err) {
        if (isMounted) {
          setProfileError(err.message || 'No se pudo cargar la ficha institucional.');
        }
      } finally {
        if (isMounted) {
          setLoadingProfile(false);
        }
      }
    };

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const displayUser = profile || user || {};
  const roleId = Number(displayUser.role_id) || 4;
  const displayRoleName =
    displayUser.role_name || ROLE_LABELS[roleId] || roleName || 'Colaborador';
  const displayPosition =
    displayUser.position || displayUser.role_name || ROLE_LABELS[roleId] || 'Sin especificar';
  const displayDni = displayUser.dni || displayUser.document_number || null;
  const displayEntryDate = displayUser.hire_date || displayUser.created_at || null;

  const initials = `${displayUser.first_name?.[0] || ''}${
    displayUser.last_name?.[0] || ''
  }`.toUpperCase() || 'HR';

  const formatDate = (dateValue) => {
    if (!dateValue) return 'No registrada';
    try {
      const d = new Date(dateValue);
      if (isNaN(d.getTime())) return String(dateValue);
      return new Intl.DateTimeFormat('es-AR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(d);
    } catch {
      return String(dateValue);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('Por favor completa todos los campos de contraseña.');
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('La nueva contraseña y su confirmación no coinciden.');
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError('La nueva contraseña debe ser diferente a la contraseña actual.');
      return;
    }

    try {
      setSubmittingPassword(true);
      const res = await userService.changeMyPassword({
        currentPassword,
        newPassword,
      });

      setPasswordSuccess(
        res?.message || 'Tu contraseña ha sido actualizada correctamente.'
      );
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordError(
        err.message || 'No se pudo actualizar la contraseña. Verifica tu clave actual.'
      );
    } finally {
      setSubmittingPassword(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Cabecera de la página */}
      <div className="border-b border-slate-200 pb-5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md mb-2">
          <User className="w-3.5 h-3.5" />
          <span>Cuenta Personal</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Mi Perfil Institucional
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Consulta tus datos registrados en la organización y administra la seguridad de tu cuenta.
        </p>
      </div>

      {profileError && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>{profileError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Columna / Bloque 1 — Ficha Institucional (Solo Lectura) */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-xl tracking-wider shadow-sm shrink-0">
              {initials}
            </div>
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-lg font-bold text-slate-900 truncate">
                  {displayUser.first_name} {displayUser.last_name}
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                    ROLE_BADGE_STYLES[roleId] || ROLE_BADGE_STYLES[4]
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {displayRoleName}
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">
                Ficha oficial de legajo y asignación organizacional (Solo lectura)
              </p>
            </div>
          </div>

          {loadingProfile ? (
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-16 rounded-xl bg-slate-100 animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Nombre y Apellido */}
              <div className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/40">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
                  <User className="w-3.5 h-3.5 text-blue-600" />
                  <span>Nombre Completo</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {displayUser.first_name} {displayUser.last_name}
                </p>
              </div>

              {/* Correo Institucional */}
              <div className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/40">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
                  <Mail className="w-3.5 h-3.5 text-blue-600" />
                  <span>Correo Institucional</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {displayUser.email || 'No registrado'}
                </p>
              </div>

              {/* DNI */}
              <div className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/40">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
                  <CreditCard className="w-3.5 h-3.5 text-blue-600" />
                  <span>DNI / Documento</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {displayDni || (
                    <span className="text-slate-400 font-normal italic">
                      Sin registrar
                    </span>
                  )}
                </p>
              </div>

              {/* Número de Legajo */}
              <div className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/40">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
                  <Hash className="w-3.5 h-3.5 text-blue-600" />
                  <span>Número de Legajo</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {displayUser.file_number ? (
                    `#${displayUser.file_number}`
                  ) : (
                    <span className="text-slate-400 font-normal italic">
                      Sin asignar
                    </span>
                  )}
                </p>
              </div>

              {/* Departamento */}
              <div className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/40">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
                  <Building2 className="w-3.5 h-3.5 text-blue-600" />
                  <span>Departamento</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {displayUser.department || 'General / Sin asignar'}
                </p>
              </div>

              {/* Cargo / Posición */}
              <div className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/40">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
                  <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                  <span>Cargo / Posición</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {displayPosition}
                </p>
              </div>

              {/* Fecha de ingreso / alta */}
              <div className="sm:col-span-2 p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/40">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
                  <Calendar className="w-3.5 h-3.5 text-blue-600" />
                  <span>Fecha de Ingreso / Alta en el Sistema</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {formatDate(displayEntryDate)}
                </p>
              </div>
            </div>
          )}

          <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500">
            Si necesitas actualizar algún dato institucional de tu legajo (DNI, departamento o nombre), solicita la modificación al área de Recursos Humanos.
          </div>
        </section>

        {/* Columna / Bloque 2 — Seguridad de la Cuenta */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50/60 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Seguridad de la Cuenta
              </h2>
              <p className="text-xs text-slate-500">
                Actualiza tu contraseña de acceso personal
              </p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} className="p-6 space-y-4">
            {passwordError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{passwordError}</span>
              </div>
            )}

            {passwordSuccess && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{passwordSuccess}</span>
              </div>
            )}

            {/* Contraseña actual */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contraseña actual
              </label>
              <div className="relative">
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Ingresa tu contraseña actual"
                  required
                  className="w-full px-3 py-2 pl-9 pr-10 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  aria-label="Mostrar u ocultar contraseña actual"
                >
                  {showCurrentPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Nueva contraseña */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nueva contraseña
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  minLength={8}
                  required
                  className="w-full px-3 py-2 pl-9 pr-10 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  aria-label="Mostrar u ocultar nueva contraseña"
                >
                  {showNewPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Debe contener al menos 8 caracteres y ser distinta de la actual.
              </p>
            </div>

            {/* Confirmar nueva contraseña */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Confirmar nueva contraseña
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repite la nueva contraseña"
                  minLength={8}
                  required
                  className="w-full px-3 py-2 pl-9 pr-10 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  aria-label="Mostrar u ocultar confirmación de contraseña"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submittingPassword}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold rounded-lg shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <KeyRound className="w-4 h-4" />
                <span>
                  {submittingPassword
                    ? 'Actualizando contraseña...'
                    : 'Actualizar Contraseña'}
                </span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};

export default ProfilePage;
