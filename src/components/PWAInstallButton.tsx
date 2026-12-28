import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'full' }> = ({
  variant = 'full',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[#142B49] text-white font-medium transition-colors hover:bg-[#111318] whitespace-nowrap shrink-0 ${
          variant === 'compact' ? 'px-3 py-1.5 text-xs' : 'w-full px-4 py-2.5 text-sm'
        }`}
      >
        <Download className="w-4 h-4" />
        Instalar aplicativo
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-lg border border-[#E3E7EC] bg-white text-[#111318] font-medium transition-colors hover:bg-[#F3F5F7] whitespace-nowrap shrink-0 ${
            variant === 'compact' ? 'px-3 py-1.5 text-xs' : 'w-full px-4 py-2.5 text-sm'
          }`}
        >
          <Share className="w-4 h-4" />
          Instalar no iPhone
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#111318]/50 p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-xl border border-[#E3E7EC] bg-white p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-[#111318]">
                  Instalar no iPhone ou iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 text-[#737B87] hover:text-[#111318]"
                  aria-label="Fechar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-[#111318] leading-relaxed">
                <li>1. Toque no botão <strong>Compartilhar</strong> na barra do Safari.</li>
                <li>2. Role para baixo e selecione <strong>Adicionar à Tela de Início</strong>.</li>
                <li>3. Confirme tocando em <strong>Adicionar</strong>.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#142B49] py-2.5 text-sm font-medium text-white hover:bg-[#111318]"
              >
                Entendi
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed toast-mobile-offset md:bottom-5 left-3.5 right-3.5 sm:right-auto z-50 flex items-center gap-2 rounded-lg border border-[#111318] bg-[#111318] px-3.5 py-2 text-xs font-medium text-white">
      <WifiOff className="w-3.5 h-3.5" />
      Modo offline ativo · Dados salvos localmente neste dispositivo
    </div>
  );
};
