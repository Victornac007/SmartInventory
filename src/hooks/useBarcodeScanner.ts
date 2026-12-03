import { useEffect, useRef } from 'react';

let sharedBarcodeAudioCtx: AudioContext | null = null;

export function playBarcodeBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedBarcodeAudioCtx || sharedBarcodeAudioCtx.state === 'closed') {
      sharedBarcodeAudioCtx = new AudioCtx();
    }
    if (sharedBarcodeAudioCtx.state === 'suspended') {
      sharedBarcodeAudioCtx.resume().catch(() => {});
    }
    const oscillator = sharedBarcodeAudioCtx.createOscillator();
    const gainNode = sharedBarcodeAudioCtx.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(sharedBarcodeAudioCtx.destination);
    oscillator.type = 'sine';
    oscillator.frequency.value = 800;
    gainNode.gain.setValueAtTime(0.1, sharedBarcodeAudioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, sharedBarcodeAudioCtx.currentTime + 0.1);
    oscillator.start();
    oscillator.stop(sharedBarcodeAudioCtx.currentTime + 0.1);
  } catch (e) {
    console.warn('Barcode beep audio error:', e);
  }
}

export function useBarcodeScanner(onScan: (barcode: string) => void) {
  const onScanRef = useRef(onScan);
  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    let currentKeys = '';
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT'
      ) {
        return;
      }

      if (e.key === 'Enter') {
        if (currentKeys.length > 3) {
          onScanRef.current(currentKeys);
        }
        currentKeys = '';
        return;
      }

      if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        currentKeys += e.key;
        if (timeout) clearTimeout(timeout);
        timeout = setTimeout(() => {
          currentKeys = '';
        }, 50);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (timeout) clearTimeout(timeout);
    };
  }, []);
}
