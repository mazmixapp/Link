import React, { useState, useEffect, useMemo } from 'react';
import type { IconConfig, ToolItem } from '../types';
import { PRESET_ICONS } from './iconRegistry';
import { ToolIconRenderer } from './ToolIconRenderer';

interface ToolEditorModalProps {
  isOpen: boolean;
  boxTitle: string;
  initialTool: ToolItem | null; // null means adding a new tool
  onClose: () => void;
  onSave: (tool: ToolItem) => void;
  onDelete?: (toolId: string) => void;
}

const POPULAR_EMOJIS = [
  '🤖', '✨', '🎨', '🎬', '🎵', '📝', '💻', '🚀', '🔍', '📊',
  '🛒', '🌐', '💡', '⚡', '🎯', '🛠️', '🧠', '📸', '🎙️', '📁',
];

const COLOR_SWATCHES = [
  '#4F46E5', '#2563EB', '#0EA5E9', '#10B981', '#F59E0B',
  '#EF4444', '#EC4899', '#8B5CF6', '#1E293B', '#0F172A',
];

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^javascript:/i.test(trimmed) || /^data:/i.test(trimmed)) {
    return '';
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

function extractDomain(rawUrl: string): string | null {
  try {
    const normalized = normalizeUrl(rawUrl);
    if (!normalized) return null;
    const parsed = new URL(normalized);
    return parsed.hostname || null;
  } catch {
    return null;
  }
}

async function resizeImageFileToDataUrl(file: File): Promise<string> {
  if (file.type === 'image/svg+xml') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read SVG'));
      reader.readAsDataURL(file);
    });
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        const x = (size - w) / 2;
        const y = (size - h) / 2;
        ctx.drawImage(img, x, y, w, h);
        resolve(canvas.toDataURL('image/png', 0.9));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export const ToolEditorModal: React.FC<ToolEditorModalProps> = ({
  isOpen,
  boxTitle,
  initialTool,
  onClose,
  onSave,
  onDelete,
}) => {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [icon, setIcon] = useState<IconConfig>({ type: 'preset', key: 'gemini' });
  const [activeTab, setActiveTab] = useState<'preset' | 'badge' | 'image'>('preset');
  const [presetSearch, setPresetSearch] = useState('');
  const [emojiOrText, setEmojiOrText] = useState('✨');
  const [badgeMode, setBadgeMode] = useState<'emoji' | 'text'>('emoji');
  const [bgColor, setBgColor] = useState('#4F46E5');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setPresetSearch('');

    if (initialTool) {
      setName(initialTool.name);
      setUrl(initialTool.url);
      setIcon(initialTool.icon);
      if (initialTool.icon.type === 'preset') {
        setActiveTab('preset');
      } else if (initialTool.icon.type === 'emoji') {
        setActiveTab('badge');
        setBadgeMode('emoji');
        setEmojiOrText(initialTool.icon.value);
        setBgColor(initialTool.icon.bgColor);
      } else if (initialTool.icon.type === 'text') {
        setActiveTab('badge');
        setBadgeMode('text');
        setEmojiOrText(initialTool.icon.value);
        setBgColor(initialTool.icon.bgColor);
      } else if (initialTool.icon.type === 'image') {
        setActiveTab('image');
        setImageUrlInput(initialTool.icon.src);
      }
    } else {
      setName('');
      setUrl('https://');
      setIcon({ type: 'preset', key: 'gemini' });
      setActiveTab('preset');
      setEmojiOrText('✨');
      setBadgeMode('emoji');
      setBgColor('#4F46E5');
      setImageUrlInput('');
    }
  }, [isOpen, initialTool]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredPresets = useMemo(() => {
    const q = presetSearch.trim().toLowerCase();
    if (!q) return PRESET_ICONS;
    return PRESET_ICONS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.key.toLowerCase().includes(q)
    );
  }, [presetSearch]);

  if (!isOpen) return null;

  const handleSelectBadge = (nextMode: 'emoji' | 'text', nextValue: string, nextColor: string) => {
    setBadgeMode(nextMode);
    setEmojiOrText(nextValue);
    setBgColor(nextColor);
    if (nextMode === 'emoji') {
      setIcon({ type: 'emoji', value: nextValue || '✨', bgColor: nextColor });
    } else {
      setIcon({ type: 'text', value: (nextValue || 'AI').slice(0, 3), bgColor: nextColor, textColor: '#FFFFFF' });
    }
  };

  const handleFetchFavicon = () => {
    const domain = extractDomain(url);
    if (!domain) {
      setErrorMsg('กรุณากรอกลิงก์เว็บไซต์ที่ถูกต้องก่อนดึงไอคอน');
      return;
    }
    setErrorMsg('');
    const faviconSrc = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
    setImageUrlInput(faviconSrc);
    setIcon({ type: 'image', src: faviconSrc });
    setActiveTab('image');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setErrorMsg('');
      const dataUrl = await resizeImageFileToDataUrl(file);
      setImageUrlInput(dataUrl);
      setIcon({ type: 'image', src: dataUrl });
      setActiveTab('image');
    } catch {
      setErrorMsg('ไม่สามารถอ่านไฟล์รูปภาพนี้ได้ กรุณาลองไฟล์อื่น');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const normalizedUrl = normalizeUrl(url);

    if (!trimmedName) {
      setErrorMsg('กรุณากรอกชื่อเครื่องมือ');
      return;
    }
    if (!normalizedUrl) {
      setErrorMsg('กรุณากรอกลิงก์ (URL) ที่ถูกต้อง');
      return;
    }

    const savedTool: ToolItem = {
      id: initialTool?.id || `tool-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: trimmedName,
      url: normalizedUrl,
      icon,
    };
    onSave(savedTool);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tool-editor-title"
    >
      <div
        className="w-full max-w-xl bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div>
            <h3 id="tool-editor-title" className="text-lg font-bold text-slate-900">
              {initialTool ? 'แก้ไขรายการเครื่องมือ' : 'เพิ่มเครื่องมือใหม่'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">กล่อง: {boxTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200 transition-colors"
            aria-label="ปิดหน้าต่าง"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5 flex-1">
          {/* Live Preview */}
          <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-100 border border-slate-200">
            <ToolIconRenderer icon={icon} name={name || 'AI'} className="w-14 h-14" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-slate-500 mb-0.5">ตัวอย่างการแสดงผล</p>
              <p className="text-base font-semibold text-slate-900 truncate">
                {name.trim() || 'ชื่อเครื่องมือ'}
              </p>
              <p className="text-xs text-indigo-600 truncate">
                {normalizeUrl(url) || 'https://example.com'}
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
              {errorMsg}
            </div>
          )}

          {/* Name & URL Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tool-name-input" className="block text-sm font-semibold text-slate-700 mb-1.5">
                ชื่อเครื่องมือ
              </label>
              <input
                id="tool-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="เช่น Gemini, ChatGPT"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            <div>
              <label htmlFor="tool-url-input" className="block text-sm font-semibold text-slate-700 mb-1.5">
                ลิงก์ (URL)
              </label>
              <div className="flex gap-2">
                <input
                  id="tool-url-input"
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://flow.google/"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Quick Fetch Favicon Bar */}
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-indigo-50/70 border border-indigo-100">
            <span className="text-xs text-slate-600">
              ต้องการใช้โลโก้จริงของเว็บไซต์จากลิงก์ด้านบนหรือไม่?
            </span>
            <button
              type="button"
              onClick={handleFetchFavicon}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              ดึงไอคอนจากเว็บ
            </button>
          </div>

          {/* Icon Picker Tabs */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-slate-700">เลือกไอคอน</span>
              <div className="flex p-1 bg-slate-100 rounded-lg gap-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('preset')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    activeTab === 'preset'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ไอคอนในระบบ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('badge');
                    if (icon.type !== 'emoji' && icon.type !== 'text') {
                      handleSelectBadge(badgeMode, emojiOrText, bgColor);
                    }
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    activeTab === 'badge'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  อีโมจิ / ตัวอักษร
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('image')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    activeTab === 'image'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  รูปภาพ / อัปโหลด
                </button>
              </div>
            </div>

            {/* Tab 1: Preset SVGs */}
            {activeTab === 'preset' && (
              <div className="space-y-3">
                <input
                  type="text"
                  value={presetSearch}
                  onChange={(e) => setPresetSearch(e.target.value)}
                  placeholder="ค้นหาไอคอน เช่น Gemini, Suno, Shopee..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <div className="grid grid-cols-5 sm:grid-cols-6 gap-2.5 max-h-52 overflow-y-auto p-1">
                  {filteredPresets.map((preset) => {
                    const isSelected = icon.type === 'preset' && icon.key === preset.key;
                    const Comp = preset.component;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => setIcon({ type: 'preset', key: preset.key })}
                        className={`flex flex-col items-center p-2 rounded-xl border transition-all ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50 ring-2 ring-indigo-500/30'
                            : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50'
                        }`}
                        title={preset.label}
                      >
                        <Comp className="w-10 h-10 mb-1" />
                        <span className="text-[11px] text-slate-700 font-medium truncate w-full text-center">
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                  {filteredPresets.length === 0 && (
                    <p className="col-span-full text-center text-xs text-slate-500 py-6">
                      ไม่พบไอคอนที่ค้นหา
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Tab 2: Emoji or Text Badge */}
            {activeTab === 'badge' && (
              <div className="space-y-4 p-4 rounded-xl border border-slate-200 bg-slate-50">
                <div className="flex items-center gap-3">
                  <div className="flex p-1 bg-slate-200 rounded-lg gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSelectBadge('emoji', emojiOrText || '✨', bgColor)}
                      className={`px-3 py-1 text-xs font-semibold rounded-md ${
                        badgeMode === 'emoji' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      อีโมจิ
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectBadge(
                          'text',
                          (name.trim().slice(0, 2) || 'AI').toUpperCase(),
                          bgColor
                        )
                      }
                      className={`px-3 py-1 text-xs font-semibold rounded-md ${
                        badgeMode === 'text' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      ตัวอักษรย่อ
                    </button>
                  </div>

                  <input
                    type="text"
                    value={emojiOrText}
                    maxLength={badgeMode === 'text' ? 3 : 4}
                    onChange={(e) => handleSelectBadge(badgeMode, e.target.value, bgColor)}
                    placeholder={badgeMode === 'emoji' ? 'ใส่อีโมจิ' : 'เช่น AI, FX'}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {badgeMode === 'emoji' && (
                  <div className="grid grid-cols-10 gap-1.5">
                    {POPULAR_EMOJIS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => handleSelectBadge('emoji', em, bgColor)}
                        className={`h-9 rounded-lg text-lg flex items-center justify-center transition-colors ${
                          emojiOrText === em && icon.type === 'emoji'
                            ? 'bg-indigo-100 ring-2 ring-indigo-500'
                            : 'bg-white hover:bg-slate-200 border border-slate-200'
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}

                <div>
                  <span className="block text-xs font-semibold text-slate-600 mb-2">สีพื้นหลังไอคอน</span>
                  <div className="flex flex-wrap items-center gap-2">
                    {COLOR_SWATCHES.map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => handleSelectBadge(badgeMode, emojiOrText, swatch)}
                        className={`w-7 h-7 rounded-lg border-2 transition-transform hover:scale-110 ${
                          bgColor === swatch ? 'border-slate-900 scale-110' : 'border-white shadow-sm'
                        }`}
                        style={{ backgroundColor: swatch }}
                        aria-label={`เลือกสี ${swatch}`}
                      />
                    ))}
                    <label className="flex items-center gap-1.5 text-xs text-slate-600 ml-1 cursor-pointer">
                      <span>กำหนดเอง:</span>
                      <input
                        type="color"
                        value={bgColor}
                        onChange={(e) => handleSelectBadge(badgeMode, emojiOrText, e.target.value)}
                        className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Image URL or Upload */}
            {activeTab === 'image' && (
              <div className="space-y-3 p-4 rounded-xl border border-slate-200 bg-slate-50">
                <div>
                  <label htmlFor="icon-image-url" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    วางลิงก์รูปภาพ (Image URL)
                  </label>
                  <input
                    id="icon-image-url"
                    type="text"
                    value={imageUrlInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setImageUrlInput(val);
                      if (val.trim()) {
                        setIcon({ type: 'image', src: val.trim() });
                      }
                    }}
                    placeholder="https://example.com/logo.png"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-slate-500">หรืออัปโหลดรูปภาพจากเครื่อง (PNG, JPG, SVG)</span>
                  <label className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap shrink-0 transition-colors">
                    เลือกไฟล์รูปภาพ
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-200">
            <div>
              {initialTool && onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(initialTool.id)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors"
                >
                  ลบเครื่องมือนี้
                </button>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-colors"
              >
                บันทึก
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
