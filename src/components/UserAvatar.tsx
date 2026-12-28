import React from 'react';
import { getInitials } from '../utils/image';

export const UserAvatar: React.FC<{
  name: string;
  fotoUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}> = ({ name, fotoUrl, size = 'md', className = '' }) => {
  const sizeCls =
    size === 'sm'
      ? 'w-8 h-8 text-[11px]'
      : size === 'lg'
        ? 'w-12 h-12 text-sm'
        : size === 'xl'
          ? 'w-20 h-20 text-xl'
          : 'w-9 h-9 text-xs';

  if (fotoUrl) {
    return (
      <img
        src={fotoUrl}
        alt={name || 'Foto de perfil'}
        referrerPolicy="no-referrer"
        className={`${sizeCls} rounded-full object-cover border border-[#E3E7EC] shrink-0 bg-[#F3F5F7] ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name || 'Avatar'}
      className={`${sizeCls} rounded-full bg-[#142B49] text-white font-semibold flex items-center justify-center shrink-0 select-none tracking-wide ${className}`}
    >
      {getInitials(name)}
    </div>
  );
};
