import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, Clock, Loader2, Mail, X } from 'lucide-react';
import type { Tenant, UserProfile } from '../types';
import { cn } from '../lib/utils';

interface AssignOwnerModalProps {
  tenant: Tenant | null;
  isDark: boolean;
  existingUsers: UserProfile[];
  onClose: () => void;
  onAssign: (tenantId: string, ownerEmail: string) => Promise<'assigned' | 'invited' | 'self'>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AssignOwnerModal({
  tenant,
  isDark,
  existingUsers,
  onClose,
  onAssign,
}: AssignOwnerModalProps) {
  const prefersReduced = useReducedMotion();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!tenant) return;
    setEmail(tenant.ownerEmail || '');
    setError(null);
    setIsSubmitting(false);
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 80);
    return () => window.clearTimeout(id);
  }, [tenant]);

  useEffect(() => {
    if (!tenant) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [tenant, isSubmitting, onClose]);

  const normalized = email.trim().toLowerCase();
  const isValid = normalized.length > 0 && EMAIL_REGEX.test(normalized);

  const matchedUser = useMemo(() => {
    if (!isValid) return undefined;
    return existingUsers.find((u) => (u.email || '').trim().toLowerCase() === normalized);
  }, [existingUsers, isValid, normalized]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant) return;
    if (!isValid) {
      setError('Ingresa un correo electrónico válido.');
      inputRef.current?.focus();
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await onAssign(tenant.id, normalized);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'No se pudo asignar el dueño.');
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {tenant && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="assign-owner-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => !isSubmitting && onClose()}
          className="fixed inset-0 z-[125] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden',
              isDark ? 'bg-[#0f172a] border-white/15 text-white' : 'bg-white border-slate-200 text-slate-900'
            )}
          >
            <div
              className={cn(
                'px-6 py-4 border-b flex items-center justify-between gap-4',
                isDark ? 'border-white/10' : 'border-slate-200'
              )}
            >
              <div className="min-w-0">
                <h2 id="assign-owner-modal-title" className="text-base font-bold tracking-tight">
                  Asignar dueño
                </h2>
                <p className={cn('text-xs mt-0.5 truncate', isDark ? 'text-slate-400' : 'text-slate-500')}>
                  {tenant.name}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                aria-label="Cerrar"
                className={cn(
                  'w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40',
                  isDark ? 'hover:bg-white/10 text-slate-400 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'
                )}
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label
                  htmlFor="assign-owner-email-input"
                  className={cn('block text-xs font-bold uppercase tracking-wider mb-1.5', isDark ? 'text-slate-300' : 'text-slate-600')}
                >
                  Correo electrónico del dueño *
                </label>
                <div className="relative">
                  <Mail
                    size={16}
                    className={cn(
                      'absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none',
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    )}
                  />
                  <input
                    id="assign-owner-email-input"
                    ref={inputRef}
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="dueno@correo.com"
                    maxLength={200}
                    className={cn(
                      'w-full pl-10 pr-4 py-3 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2',
                      error
                        ? 'border-red-500 focus:ring-red-500/30'
                        : isDark
                          ? 'bg-black/25 border-white/15 text-white placeholder:text-slate-500 focus:ring-brand-gold/40'
                          : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400 focus:ring-brand-gold/40'
                    )}
                  />
                </div>
                {error ? (
                  <p className="mt-1.5 text-xs font-semibold text-red-500">{error}</p>
                ) : isValid ? (
                  matchedUser ? (
                    <div
                      className={cn(
                        'mt-2.5 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs',
                        isDark
                          ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      )}
                    >
                      <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
                      <span>
                        Usuario encontrado: <strong>{matchedUser.displayName || matchedUser.email}</strong>. Se le otorgará acceso inmediato como administrador dueño.
                      </span>
                    </div>
                  ) : (
                    <div
                      className={cn(
                        'mt-2.5 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs',
                        isDark
                          ? 'bg-brand-gold/10 border-brand-gold/25 text-brand-gold'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      )}
                    >
                      <Clock size={14} className="shrink-0 mt-0.5" />
                      <span>
                        Aún no está registrado. Se creará una invitación para que entre directo al negocio al iniciar sesión con Google.
                      </span>
                    </div>
                  )
                ) : (
                  <p className={cn('mt-1.5 text-[11px] leading-relaxed', isDark ? 'text-slate-400' : 'text-slate-500')}>
                    Si el usuario ya tiene cuenta, entrará de inmediato. Si es nuevo, quedará invitado con rol de dueño.
                  </p>
                )}
              </div>
            </div>

            <div
              className={cn(
                'px-6 py-4 border-t flex items-center justify-end gap-2.5',
                isDark ? 'border-white/10 bg-black/15' : 'border-slate-200 bg-slate-50/70'
              )}
            >
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className={cn(
                  'px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50',
                  isDark ? 'text-slate-300 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-200/70'
                )}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !email.trim()}
                className="px-5 py-2.5 rounded-xl bg-brand-gold text-brand-blue-dark text-sm font-bold hover:brightness-105 transition-all disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Guardando...
                  </>
                ) : (
                  'Guardar dueño'
                )}
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
