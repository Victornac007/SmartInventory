import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cn } from '../lib/utils';
import { useGenieMotion } from '../lib/genieMotion';

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export interface ToastOptions {
  message: string;
  title?: string;
  tone?: ToastTone;
  durationMs?: number;
}

interface ToastItem extends ToastOptions {
  id: string;
  tone: ToastTone;
}

export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'default' | 'warning' | 'danger';
}

export interface PromptOptions {
  title?: string;
  message: string;
  placeholder?: string;
  defaultValue?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  required?: boolean;
  variant?: 'default' | 'warning' | 'danger';
}

interface ActiveConfirm extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

interface ActivePrompt extends PromptOptions {
  resolve: (value: string | null) => void;
}

interface AppFeedbackContextValue {
  notify: (input: string | ToastOptions, tone?: ToastTone) => void;
  confirm: (input: string | ConfirmOptions) => Promise<boolean>;
  prompt: (input: string | PromptOptions) => Promise<string | null>;
}

const AppFeedbackContext = createContext<AppFeedbackContextValue | null>(null);

// Imperative bridge so any component or callback can invoke non-blocking feedback cleanly
let globalNotify: AppFeedbackContextValue['notify'] | null = null;
let globalConfirm: AppFeedbackContextValue['confirm'] | null = null;
let globalPrompt: AppFeedbackContextValue['prompt'] | null = null;

function inferTone(message: string): ToastTone {
  const lower = message.toLowerCase();
  if (
    lower.includes('error') ||
    lower.includes('no se pudo') ||
    lower.includes('insuficiente') ||
    lower.includes('agotado') ||
    lower.includes('no coincide') ||
    lower.includes('no tienes permisos') ||
    lower.includes('debes ') ||
    lower.includes('debe abrir') ||
    lower.includes('requeridos') ||
    lower.includes('incorrecta') ||
    lower.includes('no puede superar') ||
    lower.includes('no se encontró') ||
    lower.includes('por favor selecciona') ||
    lower.includes('por favor ingresa') ||
    lower.includes('por favor, confirme') ||
    lower.includes('ya está agregado')
  ) {
    return 'warning';
  }
  if (
    lower.includes('éxito') ||
    lower.includes('exitosa') ||
    lower.includes('completad') ||
    lower.includes('guardad') ||
    lower.includes('actualizad') ||
    lower.includes('restaurad') ||
    lower.includes('habilitad') ||
    lower.includes('reabastecidos') ||
    lower.includes('reestablecida') ||
    lower.includes('enviada') ||
    lower.includes(': ok')
  ) {
    return 'success';
  }
  return 'info';
}

export function appToast(input: string | ToastOptions, tone?: ToastTone): void {
  if (globalNotify) {
    globalNotify(input, tone);
    return;
  }
  const msg = typeof input === 'string' ? input : input.message;
  console.info('[Toast]', msg);
}

export function appConfirm(input: string | ConfirmOptions): Promise<boolean> {
  if (globalConfirm) {
    return globalConfirm(input);
  }
  return Promise.resolve(false);
}

export function appPrompt(input: string | PromptOptions): Promise<string | null> {
  if (globalPrompt) {
    return globalPrompt(input);
  }
  return Promise.resolve(null);
}

export function useAppFeedback(): AppFeedbackContextValue {
  const ctx = useContext(AppFeedbackContext);
  if (ctx) return ctx;
  return {
    notify: appToast,
    confirm: appConfirm,
    prompt: appPrompt,
  };
}

export function AppFeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [activeConfirm, setActiveConfirm] = useState<ActiveConfirm | null>(null);
  const [activePrompt, setActivePrompt] = useState<ActivePrompt | null>(null);
  const [promptValue, setPromptValue] = useState('');
  const promptInputRef = useRef<HTMLInputElement | null>(null);
  const timersRef = useRef<Map<string, number>>(new Map());
  const confirmGenie = useGenieMotion(Boolean(activeConfirm));
  const promptGenie = useGenieMotion(Boolean(activePrompt));

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const notify = useCallback(
    (input: string | ToastOptions, explicitTone?: ToastTone) => {
      const opts: ToastOptions = typeof input === 'string' ? { message: input } : input;
      const tone: ToastTone = explicitTone || opts.tone || inferTone(opts.message);
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const durationMs = opts.durationMs ?? (tone === 'error' || tone === 'warning' ? 5200 : 3800);

      setToasts(prev => [...prev.slice(-3), { ...opts, id, tone }]);

      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, durationMs);
      timersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  const confirm = useCallback((input: string | ConfirmOptions): Promise<boolean> => {
    const opts: ConfirmOptions = typeof input === 'string' ? { message: input } : input;
    return new Promise<boolean>(resolve => {
      setActiveConfirm({
        ...opts,
        resolve,
      });
    });
  }, []);

  const prompt = useCallback((input: string | PromptOptions): Promise<string | null> => {
    const opts: PromptOptions = typeof input === 'string' ? { message: input } : input;
    setPromptValue(opts.defaultValue ?? '');
    return new Promise<string | null>(resolve => {
      setActivePrompt({
        ...opts,
        resolve,
      });
    });
  }, []);

  useEffect(() => {
    globalNotify = notify;
    globalConfirm = confirm;
    globalPrompt = prompt;
    return () => {
      globalNotify = null;
      globalConfirm = null;
      globalPrompt = null;
      timersRef.current.forEach(t => window.clearTimeout(t));
      timersRef.current.clear();
    };
  }, [notify, confirm, prompt]);

  useEffect(() => {
    if (activePrompt) {
      const id = window.setTimeout(() => {
        promptInputRef.current?.focus();
        promptInputRef.current?.select();
      }, 40);
      return () => window.clearTimeout(id);
    }
  }, [activePrompt]);

  const handleCloseConfirm = useCallback(
    (result: boolean) => {
      if (!activeConfirm) return;
      const resolver = activeConfirm.resolve;
      setActiveConfirm(null);
      resolver(result);
    },
    [activeConfirm]
  );

  const handleClosePrompt = useCallback(
    (result: string | null) => {
      if (!activePrompt) return;
      const resolver = activePrompt.resolve;
      setActivePrompt(null);
      setPromptValue('');
      resolver(result);
    },
    [activePrompt]
  );

  // Global Escape handling for active dialogs
  useEffect(() => {
    if (!activeConfirm && !activePrompt) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (activePrompt) handleClosePrompt(null);
        else if (activeConfirm) handleCloseConfirm(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeConfirm, activePrompt, handleCloseConfirm, handleClosePrompt]);

  const toneIcon = (tone: ToastTone) => {
    switch (tone) {
      case 'success':
        return <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />;
      case 'error':
        return <XCircle size={18} className="text-red-600 dark:text-red-400 shrink-0 mt-0.5" />;
      case 'warning':
        return <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />;
      default:
        return <Info size={18} className="text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />;
    }
  };

  const toneSurface = (tone: ToastTone) => {
    switch (tone) {
      case 'success':
        return 'bg-white dark:bg-slate-900 border-emerald-300 dark:border-emerald-500/40 text-slate-900 dark:text-slate-100';
      case 'error':
        return 'bg-white dark:bg-slate-900 border-red-300 dark:border-red-500/40 text-slate-900 dark:text-slate-100';
      case 'warning':
        return 'bg-white dark:bg-slate-900 border-amber-300 dark:border-amber-500/40 text-slate-900 dark:text-slate-100';
      default:
        return 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100';
    }
  };

  return (
    <AppFeedbackContext.Provider value={{ notify, confirm, prompt }}>
      {children}

      {/* Unified Toast Stack */}
      <div
        className="fixed top-4 right-4 z-[9999] flex flex-col gap-2.5 w-[min(92vw,390px)] pointer-events-none no-print"
        aria-live="polite"
      >
        <AnimatePresence initial={false}>
          {toasts.map(toast => (
            <motion.div
              key={toast.id}
              role={toast.tone === 'error' ? 'alert' : 'status'}
              initial={{ opacity: 0, y: -12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={cn(
                'pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border shadow-lg',
                toneSurface(toast.tone)
              )}
            >
              {toneIcon(toast.tone)}
              <div className="flex-1 min-w-0 text-sm leading-snug">
                {toast.title && <p className="font-bold mb-0.5">{toast.title}</p>}
                <p className="whitespace-pre-line break-words text-[13px] text-slate-700 dark:text-slate-200">
                  {toast.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Cerrar notificación"
                className="p-1 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <X size={15} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Unified Confirm Modal */}
      <AnimatePresence>
        {activeConfirm && (
          <div
            className="fixed inset-0 z-[10000] flex items-center justify-center p-4 no-print"
            role="dialog"
            aria-modal="true"
            aria-labelledby="app-confirm-title"
          >
            <motion.div
              initial={confirmGenie.backdropInitial}
              animate={confirmGenie.backdropAnimate}
              exit={confirmGenie.backdropExit}
              onClick={() => handleCloseConfirm(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            />
            <motion.div
              {...confirmGenie.panelProps}
              initial={confirmGenie.panelInitial}
              animate={confirmGenie.panelAnimate}
              exit={confirmGenie.panelExit}
              className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl p-6 space-y-5"
            >
              <div className="flex items-start gap-3">
                <div
                  className={cn(
                    'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border',
                    activeConfirm.variant === 'danger'
                      ? 'bg-red-50 dark:bg-red-500/15 border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400'
                      : activeConfirm.variant === 'warning'
                        ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-400'
                        : 'bg-slate-100 dark:bg-white/10 border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200'
                  )}
                >
                  {activeConfirm.variant === 'danger' || activeConfirm.variant === 'warning' ? (
                    <AlertTriangle size={20} />
                  ) : (
                    <Info size={20} />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 id="app-confirm-title" className="text-base font-bold leading-snug">
                    {activeConfirm.title ||
                      (activeConfirm.variant === 'danger'
                        ? 'Confirmar acción'
                        : activeConfirm.variant === 'warning'
                          ? 'Atención'
                          : 'Confirmación')}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 whitespace-pre-line leading-relaxed">
                    {activeConfirm.message}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleCloseConfirm(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl text-sm font-semibold border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {activeConfirm.cancelLabel || 'Cancelar'}
                </button>
                <button
                  type="button"
                  autoFocus
                  onClick={() => handleCloseConfirm(true)}
                  className={cn(
                    'min-h-[40px] px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer',
                    activeConfirm.variant === 'danger'
                      ? 'bg-red-600 hover:bg-red-700 text-white'
                      : 'bg-brand-gold hover:opacity-90 text-brand-blue-dark'
                  )}
                >
                  {activeConfirm.confirmLabel || 'Confirmar'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Unified Prompt Modal */}
      <AnimatePresence>
        {activePrompt && (
          <div
            className="fixed inset-0 z-[10000] flex items-center justify-center p-4 no-print"
            role="dialog"
            aria-modal="true"
            aria-labelledby="app-prompt-title"
          >
            <motion.div
              initial={promptGenie.backdropInitial}
              animate={promptGenie.backdropAnimate}
              exit={promptGenie.backdropExit}
              onClick={() => handleClosePrompt(null)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            />
            <motion.form
              {...promptGenie.panelProps}
              initial={promptGenie.panelInitial}
              animate={promptGenie.panelAnimate}
              exit={promptGenie.panelExit}
              onSubmit={e => {
                e.preventDefault();
                if (activePrompt.required && !promptValue.trim()) return;
                handleClosePrompt(promptValue);
              }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl p-6 space-y-4"
            >
              <div>
                <h3 id="app-prompt-title" className="text-base font-bold leading-snug">
                  {activePrompt.title || 'Ingresar información'}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 whitespace-pre-line leading-relaxed">
                  {activePrompt.message}
                </p>
              </div>

              <input
                ref={promptInputRef}
                type="text"
                value={promptValue}
                onChange={e => setPromptValue(e.target.value)}
                placeholder={activePrompt.placeholder || ''}
                className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-slate-950 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400"
              />

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleClosePrompt(null)}
                  className="min-h-[40px] px-4 py-2 rounded-xl text-sm font-semibold border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {activePrompt.cancelLabel || 'Cancelar'}
                </button>
                <button
                  type="submit"
                  disabled={Boolean(activePrompt.required && !promptValue.trim())}
                  className={cn(
                    'min-h-[40px] px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer disabled:opacity-50',
                    activePrompt.variant === 'danger'
                      ? 'bg-red-600 hover:bg-red-700 text-white'
                      : 'bg-brand-gold hover:opacity-90 text-brand-blue-dark'
                  )}
                >
                  {activePrompt.confirmLabel || 'Aceptar'}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </AppFeedbackContext.Provider>
  );
}
