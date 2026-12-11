import React, { useState, useEffect } from 'react';
import type { IconConfig } from '../types';
import { PRESET_ICON_MAP } from './iconRegistry';

interface ToolIconRendererProps {
  icon: IconConfig;
  name: string;
  className?: string;
}

export const ToolIconRenderer: React.FC<ToolIconRendererProps> = ({
  icon,
  name,
  className = 'w-12 h-12',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [icon]);

  if (icon.type === 'preset') {
    const IconComp = PRESET_ICON_MAP[icon.key];
    if (IconComp) {
      return <IconComp className={className} />;
    }
  }

  if (icon.type === 'emoji') {
    return (
      <div
        className={`${className} rounded-xl flex items-center justify-center shadow-sm select-none shrink-0`}
        style={{ backgroundColor: icon.bgColor || '#4F46E5' }}
        aria-hidden="true"
      >
        <span className="text-2xl leading-none">{icon.value || '✨'}</span>
      </div>
    );
  }

  if (icon.type === 'text') {
    const label = (icon.value || name.slice(0, 2) || 'AI').slice(0, 3);
    return (
      <div
        className={`${className} rounded-xl flex items-center justify-center font-bold shadow-sm select-none shrink-0 tracking-tight`}
        style={{
          backgroundColor: icon.bgColor || '#3B82F6',
          color: icon.textColor || '#FFFFFF',
        }}
        aria-hidden="true"
      >
        <span className={label.length >= 3 ? 'text-sm' : 'text-lg'}>{label}</span>
      </div>
    );
  }

  if (icon.type === 'image' && icon.src && !imgError) {
    return (
      <div
        className={`${className} rounded-xl overflow-hidden bg-slate-100 border border-black/10 flex items-center justify-center shrink-0 shadow-sm`}
      >
        <img
          src={icon.src}
          alt={name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      </div>
    );
  }

  // Fallback badge if preset missing or image fails to load
  const fallbackInitials = (name.trim().slice(0, 2) || 'AI').toUpperCase();
  return (
    <div
      className={`${className} rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-base shadow-sm select-none shrink-0`}
      aria-hidden="true"
    >
      {fallbackInitials}
    </div>
  );
};
