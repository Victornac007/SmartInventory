import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Camera,
  X,
  Flashlight,
  FlashlightOff,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Keyboard,
  Barcode,
  Repeat,
  ShoppingCart,
  Package,
  ArrowRight,
  SwitchCamera,
} from 'lucide-react';
import { BrowserMultiFormatReader, IScannerControls } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import { cn } from '../lib/utils';
import { useGenieMotion } from '../lib/genieMotion';
import { playBarcodeBeep } from '../hooks/useBarcodeScanner';

export interface CameraScanResult {
  matched: boolean;
  title: string;
  subtitle?: string;
  /** If true, the modal closes immediately even when continuous mode is active (e.g., weight/variant modal needs focus). */
  closeModal?: boolean;
}

interface CameraBarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDetect: (barcode: string) => CameraScanResult | void;
  mode?: 'pos' | 'inventory' | 'fill';
  defaultContinuous?: boolean;
  isDark?: boolean;
  title?: string;
  subtitle?: string;
}

type CameraStatus = 'initializing' | 'active' | 'error';

const SUPPORTED_ZXING_FORMATS = [
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
  BarcodeFormat.CODE_128,
  BarcodeFormat.CODE_39,
  BarcodeFormat.CODE_93,
  BarcodeFormat.ITF,
  BarcodeFormat.CODABAR,
  BarcodeFormat.QR_CODE,
];

const NATIVE_DETECTOR_FORMATS = [
  'ean_13',
  'ean_8',
  'upc_a',
  'upc_e',
  'code_128',
  'code_39',
  'code_93',
  'itf',
  'codabar',
  'qr_code',
];

const SAME_CODE_COOLDOWN_MS = 1450;
const ANY_CODE_COOLDOWN_MS = 500;

export function CameraBarcodeScannerModal({
  isOpen,
  onClose,
  onDetect,
  mode = 'pos',
  defaultContinuous,
  isDark = false,
  title,
  subtitle,
}: CameraBarcodeScannerModalProps) {
  const genie = useGenieMotion(isOpen);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const zxingControlsRef = useRef<IScannerControls | null>(null);
  const nativeRafRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const onDetectRef = useRef(onDetect);
  const onCloseRef = useRef(onClose);

  const lastScanRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [status, setStatus] = useState<CameraStatus>('initializing');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [engineLabel, setEngineLabel] = useState<'native' | 'zxing' | null>(null);
  const [continuousMode, setContinuousMode] = useState<boolean>(
    defaultContinuous ?? mode === 'pos'
  );
  const continuousRef = useRef(continuousMode);

  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  const [manualCode, setManualCode] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);
  const [scanCount, setScanCount] = useState(0);
  const [scanFlash, setScanFlash] = useState<'idle' | 'success' | 'miss'>('idle');
  const [lastFeedback, setLastFeedback] = useState<{
    code: string;
    matched: boolean;
    title: string;
    subtitle?: string;
    seq: number;
  } | null>(null);

  useEffect(() => {
    onDetectRef.current = onDetect;
  }, [onDetect]);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    continuousRef.current = continuousMode;
  }, [continuousMode]);

  useEffect(() => {
    if (isOpen) {
      setContinuousMode(defaultContinuous ?? mode === 'pos');
      setScanCount(0);
      setLastFeedback(null);
      setScanFlash('idle');
      setManualCode('');
      setShowManualInput(false);
      lastScanRef.current = { code: '', at: 0 };
    }
  }, [isOpen, mode, defaultContinuous]);

  const stopCamera = useCallback(() => {
    if (nativeRafRef.current !== null) {
      cancelAnimationFrame(nativeRafRef.current);
      nativeRafRef.current = null;
    }
    if (zxingControlsRef.current) {
      try {
        zxingControlsRef.current.stop();
      } catch {
        // Ignore teardown errors
      }
      zxingControlsRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchOn(false);
    setTorchSupported(false);
  }, []);

  const handleDetectedCode = useCallback(
    (rawCode: string, bypassCooldown = false) => {
      const code = rawCode.trim();
      if (!code) return;

      const now = Date.now();
      if (!bypassCooldown) {
        const elapsed = now - lastScanRef.current.at;
        if (elapsed < ANY_CODE_COOLDOWN_MS) return;
        if (code === lastScanRef.current.code && elapsed < SAME_CODE_COOLDOWN_MS) return;
      }

      lastScanRef.current = { code, at: now };

      playBarcodeBeep();
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(45);
        } catch {
          // Ignore vibrate errors on restricted devices
        }
      }

      const rawResult = onDetectRef.current(code);
      const result: CameraScanResult | undefined =
        rawResult && typeof rawResult === 'object' ? rawResult : undefined;
      const matched = result ? result.matched : true;
      const fbTitle = result?.title || `Código detectado`;
      const fbSubtitle = result?.subtitle || code;

      setScanFlash(matched ? 'success' : 'miss');
      setScanCount((prev) => (matched ? prev + 1 : prev));
      setLastFeedback({
        code,
        matched,
        title: fbTitle,
        subtitle: fbSubtitle,
        seq: now,
      });

      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = setTimeout(() => {
        if (mountedRef.current) setScanFlash('idle');
      }, 650);

      const shouldClose = Boolean(result?.closeModal) || !continuousRef.current;
      if (shouldClose) {
        if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        closeTimerRef.current = setTimeout(() => {
          stopCamera();
          onCloseRef.current();
        }, matched ? 420 : 280);
      }
    },
    [stopCamera]
  );

  const startCamera = useCallback(
    async (preferredDeviceId?: string | null) => {
      stopCamera();
      setStatus('initializing');
      setErrorMessage('');

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setStatus('error');
        setErrorMessage(
          'Tu navegador no permite acceso a la cámara. Puedes escribir el código manualmente abajo.'
        );
        return;
      }

      try {
        const videoConstraints: MediaTrackConstraints = preferredDeviceId
          ? { deviceId: { exact: preferredDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : {
              facingMode: { ideal: 'environment' },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            };

        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });

        if (!mountedRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;

        const videoEl = videoRef.current;
        if (videoEl) {
          videoEl.srcObject = stream;
          await videoEl.play().catch(() => {});
        }

        // Detect torch support
        const [track] = stream.getVideoTracks();
        if (track && typeof track.getCapabilities === 'function') {
          try {
            const caps = track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
            setTorchSupported(Boolean(caps?.torch));
          } catch {
            setTorchSupported(false);
          }
        }

        // Refresh camera list (labels only populate after permission grant)
        try {
          const allDevices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = allDevices.filter((d) => d.kind === 'videoinput');
          setDevices(videoInputs);
          const currentSettings = track?.getSettings?.();
          if (currentSettings?.deviceId && !preferredDeviceId) {
            setSelectedDeviceId(currentSettings.deviceId);
          }
        } catch {
          // Ignore enumerate errors
        }

        // Prefer native BarcodeDetector when available for ultra-fast hardware decoding
        const BarcodeDetectorCtor = (window as unknown as {
          BarcodeDetector?: {
            new (opts?: { formats?: string[] }): {
              detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
            };
            getSupportedFormats?: () => Promise<string[]>;
          };
        }).BarcodeDetector;

        let usedNative = false;
        if (BarcodeDetectorCtor) {
          try {
            const supported = BarcodeDetectorCtor.getSupportedFormats
              ? await BarcodeDetectorCtor.getSupportedFormats()
              : NATIVE_DETECTOR_FORMATS;
            const usable = NATIVE_DETECTOR_FORMATS.filter((f) => supported.includes(f));
            if (usable.length > 0 && videoEl) {
              const detector = new BarcodeDetectorCtor({ formats: usable });
              usedNative = true;
              setEngineLabel('native');
              setStatus('active');

              let busy = false;
              let lastDetectAt = 0;
              const loop = async (ts: number) => {
                if (!mountedRef.current || !streamRef.current) return;
                if (!busy && ts - lastDetectAt >= 90 && videoEl.readyState >= 2) {
                  busy = true;
                  lastDetectAt = ts;
                  try {
                    const results = await detector.detect(videoEl);
                    if (results && results.length > 0 && results[0].rawValue) {
                      handleDetectedCode(results[0].rawValue);
                    }
                  } catch {
                    // Ignore transient decode frame errors
                  } finally {
                    busy = false;
                  }
                }
                nativeRafRef.current = requestAnimationFrame(loop);
              };
              nativeRafRef.current = requestAnimationFrame(loop);
            }
          } catch {
            usedNative = false;
          }
        }

        if (!usedNative && videoEl) {
          const hints = new Map();
          hints.set(DecodeHintType.POSSIBLE_FORMATS, SUPPORTED_ZXING_FORMATS);
          hints.set(DecodeHintType.TRY_HARDER, true);

          const reader = new BrowserMultiFormatReader(hints, {
            delayBetweenScanAttempts: 120,
            delayBetweenScanSuccess: 300,
          });

          setEngineLabel('zxing');
          const controls = await reader.decodeFromStream(stream, videoEl, (result) => {
            if (result) {
              const text = result.getText();
              if (text) handleDetectedCode(text);
            }
          });
          if (!mountedRef.current) {
            controls.stop();
            return;
          }
          zxingControlsRef.current = controls;
          setStatus('active');
        }
      } catch (err: unknown) {
        if (!mountedRef.current) return;
        const name = err instanceof Error ? err.name : '';
        setStatus('error');
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setErrorMessage(
            'No se concedió permiso para usar la cámara. Activa el permiso en tu navegador o ingresa el código manualmente.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setErrorMessage(
            'No se detectó ninguna cámara disponible en este dispositivo.'
          );
        } else if (name === 'NotReadableError' || name === 'TrackStartError') {
          setErrorMessage(
            'La cámara está siendo usada por otra aplicación. Ciérrala e inténtalo de nuevo.'
          );
        } else {
          setErrorMessage(
            'No se pudo iniciar la cámara. Intenta de nuevo o ingresa el código manualmente.'
          );
        }
      }
    },
    [stopCamera, handleDetectedCode]
  );

  useEffect(() => {
    mountedRef.current = true;
    if (isOpen) {
      startCamera(selectedDeviceId);
    } else {
      stopCamera();
    }
    return () => {
      mountedRef.current = false;
      stopCamera();
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
    // Intentionally only restart when open state or explicitly chosen device changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, selectedDeviceId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        stopCamera();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, stopCamera]);

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()?.[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  const handleSwitchCamera = () => {
    if (devices.length < 2) return;
    const idx = devices.findIndex((d) => d.deviceId === selectedDeviceId);
    const nextIdx = (idx + 1) % devices.length;
    setSelectedDeviceId(devices[nextIdx].deviceId);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualCode.trim();
    if (!cleaned) return;
    handleDetectedCode(cleaned, true);
    setManualCode('');
  };

  const headerTitle =
    title ||
    (mode === 'pos'
      ? 'Escáner de Caja'
      : mode === 'fill'
        ? 'Capturar Código de Barras'
        : 'Buscar Producto por Cámara');

  const headerSubtitle =
    subtitle ||
    (mode === 'pos'
      ? continuousMode
        ? 'Modo continuo: escanea varios productos seguidos'
        : 'Apunta al código para agregarlo al carrito'
      : 'Apunta la cámara al código de barras del producto');

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-5 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="camera-scanner-title"
        >
          <motion.div
            initial={genie.backdropInitial}
            animate={genie.backdropAnimate}
            exit={genie.backdropExit}
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
          />

          <motion.div
            {...genie.panelProps}
            initial={genie.panelInitial}
            animate={genie.panelAnimate}
            exit={genie.panelExit}
            className={cn(
              'relative z-10 w-full max-w-lg rounded-3xl overflow-hidden border shadow-2xl flex flex-col max-h-[92dvh]',
              isDark
                ? 'bg-[#0b132b] border-white/15 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            )}
          >
            {/* Header */}
            <div className="px-5 py-4 flex items-center justify-between gap-3 border-b border-slate-200/80 dark:border-white/10 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-brand-gold text-on-accent flex items-center justify-center shrink-0 shadow-sm">
                  {mode === 'pos' ? (
                    <ShoppingCart size={18} />
                  ) : mode === 'fill' ? (
                    <Barcode size={18} />
                  ) : (
                    <Package size={18} />
                  )}
                </div>
                <div className="min-w-0">
                  <h3
                    id="camera-scanner-title"
                    className="font-display font-bold text-base sm:text-lg leading-tight truncate"
                  >
                    {headerTitle}
                  </h3>
                  <p
                    className={cn(
                      'text-xs truncate mt-0.5',
                      isDark ? 'text-slate-300' : 'text-slate-600'
                    )}
                  >
                    {headerSubtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  onClose();
                }}
                aria-label="Cerrar escáner de cámara"
                className={cn(
                  'min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0',
                  isDark
                    ? 'hover:bg-white/10 text-slate-300 hover:text-white'
                    : 'hover:bg-slate-100 text-slate-600 hover:text-slate-900'
                )}
              >
                <X size={20} />
              </button>
            </div>

            {/* Live Camera Viewfinder */}
            <div className="relative bg-slate-950 aspect-[4/3] sm:aspect-[16/11] w-full overflow-hidden shrink-0">
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className={cn(
                  'w-full h-full object-cover transition-opacity duration-300',
                  status === 'active' ? 'opacity-100' : 'opacity-0'
                )}
              />

              {/* Initializing shimmer state */}
              <AnimatePresence>
                {status === 'initializing' && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950 text-white p-6"
                  >
                    <div className="w-16 h-16 rounded-2xl border border-white/15 bg-white/5 flex items-center justify-center skeleton-shimmer">
                      <Camera size={28} className="text-brand-gold" />
                    </div>
                    <p className="text-sm font-semibold">Activando cámara...</p>
                    <p className="text-xs text-slate-400 text-center max-w-xs">
                      Acepta el permiso de cámara si tu navegador lo solicita.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Error state */}
              <AnimatePresence>
                {status === 'error' && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950 text-white p-6 text-center"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-red-500/15 border border-red-400/30 flex items-center justify-center text-red-400">
                      <AlertCircle size={28} />
                    </div>
                    <p className="text-sm font-bold">Cámara no disponible</p>
                    <p className="text-xs text-slate-300 max-w-xs leading-relaxed">
                      {errorMessage}
                    </p>
                    <button
                      type="button"
                      onClick={() => startCamera(selectedDeviceId)}
                      className="mt-1 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <RefreshCw size={14} />
                      Reintentar
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Reticle overlay when camera is active */}
              {status === 'active' && (
                <>
                  {/* Subtle dark vignette outside scanning frame */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/55" />

                  {/* Flash effect on scan */}
                  <AnimatePresence>
                    {scanFlash !== 'idle' && (
                      <motion.div
                        key={lastFeedback?.seq || scanFlash}
                        initial={{ opacity: 0.45 }}
                        animate={{ opacity: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.55, ease: 'easeOut' }}
                        className={cn(
                          'pointer-events-none absolute inset-0',
                          scanFlash === 'success' ? 'bg-emerald-400/45' : 'bg-amber-400/40'
                        )}
                      />
                    )}
                  </AnimatePresence>

                  {/* Scanning Frame & Corner Brackets */}
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 sm:p-10">
                    <motion.div
                      animate={
                        scanFlash === 'success'
                          ? { scale: [1, 1.045, 1] }
                          : scanFlash === 'miss'
                            ? { x: [0, -6, 6, -4, 4, 0] }
                            : { scale: 1, x: 0 }
                      }
                      transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                      className="relative w-full max-w-[310px] h-[155px] sm:h-[175px]"
                    >
                      {/* Outer glow outline */}
                      <div
                        className={cn(
                          'absolute inset-0 rounded-2xl border transition-colors duration-200',
                          scanFlash === 'success'
                            ? 'border-emerald-400/90 shadow-[0_0_28px_rgba(52,211,153,0.55)]'
                            : scanFlash === 'miss'
                              ? 'border-amber-400/90 shadow-[0_0_24px_rgba(251,191,36,0.45)]'
                              : 'border-white/25'
                        )}
                      />

                      {/* 4 crisp corner brackets */}
                      {[
                        'top-0 left-0 border-t-[3.5px] border-l-[3.5px] rounded-tl-2xl',
                        'top-0 right-0 border-t-[3.5px] border-r-[3.5px] rounded-tr-2xl',
                        'bottom-0 left-0 border-b-[3.5px] border-l-[3.5px] rounded-bl-2xl',
                        'bottom-0 right-0 border-b-[3.5px] border-r-[3.5px] rounded-br-2xl',
                      ].map((posClass, idx) => (
                        <span
                          key={idx}
                          className={cn(
                            'absolute w-7 h-7 transition-colors duration-200',
                            posClass,
                            scanFlash === 'success'
                              ? 'border-emerald-400'
                              : scanFlash === 'miss'
                                ? 'border-amber-400'
                                : 'border-brand-gold'
                          )}
                        />
                      ))}

                      {/* Animated Laser Beam */}
                      <div className="absolute inset-x-3 inset-y-3 overflow-hidden">
                        <div
                          className={cn(
                            'w-full h-[2px] rounded-full barcode-laser-beam transition-colors duration-150',
                            scanFlash === 'success'
                              ? 'bg-emerald-400 shadow-[0_0_12px_#34d399]'
                              : scanFlash === 'miss'
                                ? 'bg-amber-400 shadow-[0_0_12px_#fbbf24]'
                                : 'bg-brand-gold shadow-[0_0_12px_var(--app-brand-gold)]'
                          )}
                        />
                      </div>
                    </motion.div>
                  </div>

                  {/* Top floating camera utility controls */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md text-[11px] font-semibold text-white/95 border border-white/10">
                      <span
                        className={cn(
                          'w-1.5 h-1.5 rounded-full',
                          scanFlash === 'success'
                            ? 'bg-emerald-400'
                            : 'bg-brand-gold animate-pulse'
                        )}
                      />
                      {engineLabel === 'native' ? 'Lectura rápida' : 'Cámara activa'}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {torchSupported && (
                        <button
                          type="button"
                          onClick={handleToggleTorch}
                          aria-label={torchOn ? 'Apagar linterna' : 'Encender linterna'}
                          className={cn(
                            'min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center backdrop-blur-md border transition-colors cursor-pointer',
                            torchOn
                              ? 'bg-brand-gold text-on-accent border-brand-gold shadow-md'
                              : 'bg-black/55 text-white border-white/15 hover:bg-black/75'
                          )}
                        >
                          {torchOn ? <Flashlight size={17} /> : <FlashlightOff size={17} />}
                        </button>
                      )}
                      {devices.length > 1 && (
                        <button
                          type="button"
                          onClick={handleSwitchCamera}
                          aria-label="Cambiar cámara"
                          title="Cambiar cámara"
                          className="min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center bg-black/55 backdrop-blur-md text-white border border-white/15 hover:bg-black/75 transition-colors cursor-pointer"
                        >
                          <SwitchCamera size={17} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Bottom floating scan toast feedback */}
                  <div className="absolute bottom-3 left-3 right-3 flex justify-center pointer-events-none">
                    <AnimatePresence mode="wait">
                      {lastFeedback ? (
                        <motion.div
                          key={lastFeedback.seq}
                          initial={{ opacity: 0, y: 12, scale: 0.94 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 8, scale: 0.95 }}
                          transition={{ type: 'spring', stiffness: 480, damping: 28 }}
                          className={cn(
                            'max-w-full flex items-center gap-2.5 px-3.5 py-2 rounded-2xl backdrop-blur-md border shadow-lg',
                            lastFeedback.matched
                              ? 'bg-emerald-950/90 border-emerald-400/50 text-emerald-50'
                              : 'bg-amber-950/90 border-amber-400/50 text-amber-50'
                          )}
                        >
                          {lastFeedback.matched ? (
                            <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                          ) : (
                            <AlertCircle size={18} className="text-amber-400 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-bold leading-tight truncate">
                              {lastFeedback.title}
                            </p>
                            {lastFeedback.subtitle && (
                              <p className="text-[11px] opacity-85 truncate font-mono">
                                {lastFeedback.subtitle}
                              </p>
                            )}
                          </div>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="hint"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="px-3.5 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/10 text-[11px] font-medium text-white/90"
                        >
                          Ubica el código de barras dentro del marco
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </>
              )}
            </div>

            {/* Footer Controls */}
            <div className="p-4 sm:p-5 space-y-3 shrink-0 overflow-y-auto custom-scrollbar">
              {/* Continuous mode toggle & session counter (especially helpful for POS) */}
              {mode === 'pos' && (
                <div
                  className={cn(
                    'flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl border',
                    isDark
                      ? 'bg-white/5 border-white/10'
                      : 'bg-slate-50 border-slate-200'
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Repeat size={16} className="text-brand-gold shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold leading-tight">Modo continuo</p>
                      <p
                        className={cn(
                          'text-[11px] truncate',
                          isDark ? 'text-slate-300' : 'text-slate-600'
                        )}
                      >
                        {scanCount > 0
                          ? `${scanCount} ${scanCount === 1 ? 'producto agregado' : 'productos agregados'}`
                          : 'Mantén abierta la cámara entre productos'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={continuousMode}
                    aria-label="Activar modo continuo de escaneo"
                    onClick={() => setContinuousMode((prev) => !prev)}
                    className={cn(
                      'switch-track relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent focus:outline-none',
                      continuousMode
                        ? 'bg-emerald-500 justify-end'
                        : 'bg-slate-300 dark:bg-slate-600 justify-start'
                    )}
                  >
                    <motion.span
                      layout
                      transition={{ type: 'spring', stiffness: 560, damping: 30 }}
                      className="pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm"
                    />
                  </button>
                </div>
              )}

              {/* Manual fallback form (expandable or shown automatically on camera error) */}
              <AnimatePresence initial={false}>
                {(showManualInput || status === 'error') && (
                  <motion.form
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    onSubmit={handleManualSubmit}
                    className="overflow-hidden"
                  >
                    <div className="flex gap-2 pt-0.5">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={manualCode}
                        onChange={(e) => setManualCode(e.target.value)}
                        placeholder="Ej: 7801234567890"
                        className={cn(
                          'flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-gold/50',
                          isDark
                            ? 'bg-black/30 border-white/15 text-white placeholder-slate-400'
                            : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-500'
                        )}
                      />
                      <button
                        type="submit"
                        disabled={!manualCode.trim()}
                        className="px-4 py-2.5 rounded-xl bg-brand-gold text-on-accent font-bold text-xs flex items-center gap-1.5 transition-all disabled:opacity-40 cursor-pointer shrink-0"
                      >
                        Aplicar
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              {/* Footer Actions */}
              <div className="flex items-center justify-between gap-2 pt-1">
                {status !== 'error' ? (
                  <button
                    type="button"
                    onClick={() => setShowManualInput((prev) => !prev)}
                    className={cn(
                      'px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer',
                      isDark
                        ? 'border-white/10 hover:bg-white/10 text-slate-200'
                        : 'border-slate-200 hover:bg-slate-100 text-slate-700'
                    )}
                  >
                    <Keyboard size={14} />
                    {showManualInput ? 'Ocultar teclado' : 'Escribir código'}
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    onClose();
                  }}
                  className={cn(
                    'px-5 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer active:scale-95',
                    mode === 'pos' && scanCount > 0
                      ? 'bg-brand-gold text-on-accent shadow-sm'
                      : isDark
                        ? 'bg-white/10 hover:bg-white/15 text-white'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                  )}
                >
                  {mode === 'pos' && scanCount > 0 ? `Listo (${scanCount})` : 'Cerrar'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
