import React, { useEffect } from 'react';
import { AlertCircle, AlertTriangle, RefreshCw } from 'lucide-react';
import { DuplicateCheckResult, DuplicateMatchItem } from '../types';
import { useI18n } from '../services/i18n';
import { formatDateLocale, formatMoneyLocale, formatNumberLocale } from '../services/formatters';

export interface DuplicateWarningModalProps {
  duplicateCheck: DuplicateCheckResult | null;
  isConfirming: boolean;
  errorMsg?: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

interface MatchCardDisplay {
  title: string;
  subtitle: string;
  dateLabel: string;
  contextLeft: string;
  contextRight: string;
  qtyLabel: string;
  amountLabel: string;
}

export const DuplicateWarningModal: React.FC<DuplicateWarningModalProps> = ({
  duplicateCheck,
  isConfirming,
  errorMsg,
  onCancel,
  onConfirm,
}) => {
  const { lang, bi, translateUnit } = useI18n();
  const isOpen = Boolean(duplicateCheck && duplicateCheck.matches && duplicateCheck.matches.length > 0);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isConfirming) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isConfirming, onCancel]);

  if (!isOpen || !duplicateCheck) return null;

  const buildMatchDisplay = (m: DuplicateMatchItem): MatchCardDisplay => {
    const dateLabel = m.fecha ? formatDateLocale(m.fecha, lang) : '';
    const campaignLabel = String(m.campanaNombre || '').trim();
    const machineName = String(m.maquinariaNombre || '').trim();
    const implementName = String(m.implementoNombre || '').trim();
    const conceptName = String(m.conceptoNombre || '').trim();
    const productName = String(m.productoNombre || '').trim();
    const lotName = String(m.loteNombre || '').trim();
    const lotsSummary = String(m.lotesResumen || '').trim();
    const clientName = String(m.clienteNombre || '').trim();

    const isJob = m.entityType === 'service_external' || m.entityType === 'job_property';
    const isHarvest = m.entityType === 'harvest';
    const isExpense = m.entityType === 'expense' || m.entityType === 'expense_allocated';

    let title = '';
    let subtitle = '';
    let contextLeft = '';

    if (isJob) {
      if (implementName) {
        title = implementName;
        subtitle = machineName;
      } else {
        title = machineName || bi('Maquinaria', 'Machinery');
      }
      if (m.entityType === 'service_external') {
        contextLeft =
          m.clientePendiente || !clientName
            ? bi('Cliente pendiente', 'Pending customer')
            : clientName;
      } else {
        contextLeft = lotName;
      }
    } else if (isHarvest) {
      title = productName || conceptName || bi('Cosecha', 'Harvest');
      contextLeft = lotName;
    } else if (isExpense) {
      title = conceptName || bi('Gasto', 'Expense');
      subtitle = [machineName, implementName].filter(Boolean).join(' · ');
      if (m.entityType === 'expense_allocated') {
        contextLeft = lotsSummary || lotName || bi('Múltiples lotes', 'Multiple lots');
      } else {
        contextLeft = lotName;
      }
    } else {
      title = conceptName || productName || bi('Registro', 'Record');
      subtitle = [machineName, implementName].filter(Boolean).join(' · ');
      contextLeft = clientName || lotName || lotsSummary;
    }

    const hasQty = typeof m.cantidad === 'number' && Number.isFinite(m.cantidad) && m.cantidad > 0;
    const isWholeQty =
      hasQty && Math.abs((m.cantidad as number) - Math.round(m.cantidad as number)) < 0.0001;
    const qtyLabel = hasQty
      ? `${formatNumberLocale(m.cantidad as number, lang, isWholeQty ? 0 : 2)}${
          m.unidad ? ` ${translateUnit(m.unidad)}` : ''
        }`
      : '';

    const hasAmount =
      !isHarvest &&
      typeof m.importe === 'number' &&
      Number.isFinite(m.importe) &&
      m.importe >= 0 &&
      Boolean(m.moneda);
    const amountLabel = hasAmount
      ? formatMoneyLocale(m.importe as number, m.moneda as 'BOB' | 'USD', lang)
      : '';

    return {
      title,
      subtitle,
      dateLabel,
      contextLeft,
      contextRight: campaignLabel,
      qtyLabel,
      amountLabel,
    };
  };

  const renderMatchCard = (m: DuplicateMatchItem, idx: number) => {
    const d = buildMatchDisplay(m);
    const hasContextRow = Boolean(d.contextLeft || d.contextRight);
    const hasFooterRow = Boolean(d.qtyLabel || d.amountLabel);

    return (
      <div
        key={m.id || idx}
        className="rounded-xl bg-[#F3F6F4] border border-[#DDE4DF] px-3.5 py-2.5"
      >
        {/* Row 1: Primary title + Date */}
        <div className="flex items-baseline justify-between gap-2.5">
          <p className="min-w-0 flex-1 text-[13px] font-bold text-[#1F2D26] leading-snug truncate">
            {d.title}
          </p>
          {d.dateLabel && (
            <span className="shrink-0 text-xs font-medium text-[#5E6D64] tabular-nums whitespace-nowrap">
              {d.dateLabel}
            </span>
          )}
        </div>

        {/* Row 2: Secondary line (e.g. machine under implement) */}
        {d.subtitle && (
          <p className="mt-0.5 text-xs text-[#5E6D64] leading-snug truncate">
            {d.subtitle}
          </p>
        )}

        {/* Row 3: Context (lot / customer) + Campaign on same line */}
        {hasContextRow && (
          <div className="mt-1 flex items-center justify-between gap-2.5 text-xs text-[#5E6D64] leading-snug">
            <span className="min-w-0 flex-1 truncate">{d.contextLeft}</span>
            {d.contextRight && (
              <span className="shrink-0 max-w-[45%] truncate text-right tabular-nums">
                {d.contextRight}
              </span>
            )}
          </div>
        )}

        {/* Row 4: Divider + Prominent Quantity & Amount */}
        {hasFooterRow && (
          <div className="mt-2 pt-2 border-t border-[#DCE4DF] flex items-baseline justify-between gap-2.5">
            {d.qtyLabel && (
              <span className="min-w-0 truncate text-[13px] font-bold text-[#1F2D26] tabular-nums">
                {d.qtyLabel}
              </span>
            )}
            {d.amountLabel && (
              <span className="ml-auto shrink-0 text-[13px] font-bold text-[#1F2D26] tabular-nums whitespace-nowrap">
                {d.amountLabel}
              </span>
            )}
          </div>
        )}
      </div>
    );
  };

  const count = duplicateCheck.matches.length;
  const countLabel =
    count === 1
      ? bi('1 registro coincidente', '1 matching record')
      : bi(`${count} registros coincidentes`, `${count} matching records`);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1C2621]/45 p-3.5 sm:p-4 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="duplicate-warning-modal-title"
    >
      <div className="w-full max-w-[380px] sm:max-w-[410px] rounded-[20px] bg-white p-4 sm:p-5 shadow-lg border border-[#E3E8E4] space-y-3.5">
        {/* Compact Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF3E8] text-[#D95B00]">
            <AlertTriangle className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h3
              id="duplicate-warning-modal-title"
              className="text-[15px] font-bold text-[#1F2D26] leading-tight truncate"
            >
              {bi('Posible registro duplicado', 'Possible duplicate record')}
            </h3>
            <p className="mt-0.5 text-xs text-[#5E6D64] leading-tight truncate">
              {countLabel}
            </p>
          </div>
        </div>

        {/* Concise Prompt */}
        <p className="text-[13px] text-[#4B5A52] leading-snug">
          {bi(
            'Ya existe un registro similar. ¿Deseas continuar?',
            'A similar record already exists. Do you want to continue?'
          )}
        </p>

        {/* Scrollable Matching Records List */}
        <div className="max-h-[42vh] overflow-y-auto overscroll-contain space-y-2 pr-0.5">
          {duplicateCheck.matches.map(renderMatchCard)}
        </div>

        {/* Error Banner */}
        {errorMsg && (
          <div className="rounded-xl border border-[#C44545]/30 bg-[#FCECEC] px-3 py-2 text-xs font-medium text-[#962D2D] flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#C44545]" aria-hidden="true" />
            <span className="break-words">{errorMsg}</span>
          </div>
        )}

        {/* Equal-width Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5 pt-0.5">
          <button
            type="button"
            disabled={isConfirming}
            onClick={onCancel}
            className="h-11 w-full rounded-xl border border-[#D4DDD7] bg-white px-2.5 sm:px-3 text-[12.5px] sm:text-[13px] font-semibold text-[#1F2D26] hover:bg-[#F5F7F5] active:bg-[#ECF0ED] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap truncate"
          >
            {bi('Cancelar', 'Cancel')}
          </button>
          <button
            type="button"
            disabled={isConfirming}
            onClick={onConfirm}
            className="h-11 w-full rounded-xl bg-[#D14B00] hover:bg-[#BA4200] active:bg-[#A33A00] px-2.5 sm:px-3 text-[12.5px] sm:text-[13px] font-bold text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            {isConfirming && <RefreshCw className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />}
            <span className="truncate">{bi('Guardar igualmente', 'Save anyway')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
