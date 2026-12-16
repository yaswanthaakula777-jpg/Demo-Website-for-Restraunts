import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, Camera, MapPin, QrCode, RefreshCw, ShieldCheck, StopCircle } from 'lucide-react';
import { BrandEmblem } from '../assets/brandLogo';
import { useRestaurant } from '../context/RestaurantContext';
import { formatRadiusDisplay } from '../utils/geoHelpers';
import { GlassCard } from './GlassCard';

function extractTableIdFromQrText(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return null;
  try {
    const url = new URL(text);
    const param = url.searchParams.get('table');
    if (param) return param.trim().toUpperCase();
  } catch {
    // Ignore non-URL strings
  }
  const match = text.match(/[?&]table=([A-Za-z0-9_-]+)/i);
  if (match) return match[1].toUpperCase();
  if (/^T\d{1,3}$/i.test(text)) return text.toUpperCase();
  return null;
}

export function QrGateScreen({ initialError = '', onRetryScan = null }) {
  const { settings, tables, bookedTableId, scanTableQr } = useRestaurant();
  const navigate = useNavigate();

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scanTimerRef = useRef(null);

  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState(initialError);

  useEffect(() => {
    setScanError(initialError);
  }, [initialError]);

  const stopCamera = () => {
    if (scanTimerRef.current) {
      clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => () => stopCamera(), []);

  const availableTables = tables.filter((t) => t.status === 'Available');

  const handleStartCamera = async () => {
    setScanError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setScanError(
        'Camera access is unavailable in this browser. Point your phone camera directly at an available table QR code.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setScanning(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);

      if ('BarcodeDetector' in window) {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        scanTimerRef.current = setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return;
          try {
            const barcodes = await detector.detect(videoRef.current);
            if (barcodes.length > 0) {
              const tableId = extractTableIdFromQrText(barcodes[0].rawValue);
              if (tableId) {
                stopCamera();
                const res = await scanTableQr(tableId);
                if (res.success) {
                  navigate(`/menu?table=${encodeURIComponent(tableId)}`);
                } else {
                  setScanError(res.error);
                }
              } else {
                setScanError('Unrecognized QR code. Please scan an Aurum Bistro table QR.');
              }
            }
          } catch {
            // Ignore frame decode glitches
          }
        }, 450);
      } else {
        setScanError(
          'Live browser QR decoding is not supported here. Scan the table QR code using your phone camera.'
        );
      }
    } catch {
      setScanError(
        'Camera permission denied or unavailable. Please scan an available table QR code using your phone camera.'
      );
      stopCamera();
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-white/10 bg-charcoal-950/85">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-3">
            <BrandEmblem className="h-9 w-9" />
            <div>
              <span className="block font-serif text-xl font-bold text-cream-100 leading-none">
                {settings.restaurantName}
              </span>
              <span className="text-[11px] uppercase tracking-[0.2em] text-amber-300/80">
                Table QR Access
              </span>
            </div>
          </div>

          {!initialError && (
            <Link to="/manager" className="btn-glass py-2 px-3.5 text-xs">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-300" />
              Manager Login
            </Link>
          )}
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <GlassCard className="w-full max-w-xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold text-amber-200">
              <QrCode className="h-3.5 w-3.5 text-amber-300" />
              Table QR Scan Required
            </div>
            {settings.gpsGeofenceEnabled !== false && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-200">
                <MapPin className="h-3.5 w-3.5 text-emerald-300" />
                Inside Restaurant GPS Only ({formatRadiusDisplay(settings.allowedRadiusMeters)})
              </div>
            )}
          </div>

          {scanError && (
            <div className="flex items-start gap-3 rounded-xl border border-rose-400/50 bg-rose-500/15 px-4 py-3.5 text-xs sm:text-sm text-rose-100">
              <AlertTriangle className="h-5 w-5 shrink-0 text-rose-300 mt-0.5" />
              <div className="space-y-1.5">
                <p className="font-bold text-rose-200">{scanError}</p>
                <p className="text-[11px] text-rose-100/80">
                  Available tables right now:{' '}
                  {availableTables.length > 0
                    ? availableTables.map((t) => t.name).join(', ')
                    : 'All tables currently occupied — please wait for the Manager to clear a table.'}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {onRetryScan && (
                    <button
                      type="button"
                      onClick={onRetryScan}
                      className="btn-primary py-1.5 px-3 text-xs"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Retry GPS &amp; Table Check
                    </button>
                  )}
                  {bookedTableId && (
                    <button
                      type="button"
                      onClick={() => navigate(`/menu?table=${encodeURIComponent(bookedTableId)}`)}
                      className="btn-glass py-1.5 px-3 text-xs border-amber-300/40 text-amber-200"
                    >
                      Return to My Booked Table ({bookedTableId})
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-cream-100 leading-tight">
            Scan Your Table QR Code to Open the Website
          </h1>

          <p className="text-sm text-cream-300/80 leading-relaxed">
            QR ordering works only inside the restaurant (verified by GPS). Point your phone camera at an available table&apos;s QR stand or start the camera scanner below.
          </p>

          {scanning ? (
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-2xl border border-amber-400/40 bg-black aspect-video">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-44 w-44 rounded-2xl border-2 border-amber-400/80" />
                </div>
              </div>
              <button
                type="button"
                onClick={stopCamera}
                className="btn-glass w-full py-2.5 text-xs border-rose-400/35 text-rose-200"
              >
                <StopCircle className="h-4 w-4" />
                Stop Camera Scanner
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleStartCamera}
              className="btn-primary w-full py-3.5 text-sm"
            >
              <Camera className="h-4 w-4" />
              Open Camera &amp; Scan Table QR
            </button>
          )}
        </GlassCard>
      </main>
    </div>
  );
}
