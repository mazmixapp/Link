import React from 'react';
import type { CategoryBox, ToolItem } from '../types';
import { ToolIconRenderer } from './ToolIconRenderer';
import type { ActiveDragState } from '../hooks/useLongPressDrag';

interface CategoryCardProps {
  category: CategoryBox;
  isEditing: boolean;
  canDeleteBox: boolean;
  dragState: ActiveDragState | null;
  onStartLongPress: (scope: string, index: number, label: string, e: React.PointerEvent<HTMLElement>) => void;
  shouldSuppressClick: () => boolean;
  onToggleEdit: () => void;
  onTitleChange: (newTitle: string) => void;
  onEditTool: (tool: ToolItem) => void;
  onAddTool: () => void;
  onDeleteTool: (toolId: string) => void;
  onMoveTool: (index: number, direction: -1 | 1) => void;
  onDeleteBox: () => void;
}

const CategoryCard: React.FC<CategoryCardProps> = ({
  category,
  isEditing,
  canDeleteBox,
  dragState,
  onStartLongPress,
  shouldSuppressClick,
  onToggleEdit,
  onTitleChange,
  onEditTool,
  onAddTool,
  onDeleteTool,
  onMoveTool,
  onDeleteBox,
}) => {
  const dragScope = `category:${category.id}`;
  const isBoxDragging = dragState?.scope === dragScope;

  return (
    <div
      className={`bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg p-5 transition-all ${
        isEditing ? 'ring-2 ring-amber-400' : ''
      }`}
    >
      <header className="flex justify-between items-center gap-3 mb-4">
        {isEditing ? (
          <input
            type="text"
            value={category.title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="ชื่อหัวข้อกล่อง"
            aria-label="แก้ไขชื่อหัวข้อกล่อง"
            className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-indigo-300 bg-indigo-50/50 text-lg font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        ) : (
          <h2 className="text-xl font-semibold text-gray-800 truncate">{category.title}</h2>
        )}

        <div className="flex items-center gap-1.5 shrink-0">
          {isEditing && canDeleteBox && (
            <button
              type="button"
              onClick={onDeleteBox}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 border border-red-200 transition-colors whitespace-nowrap"
              title="ลบกล่องนี้"
            >
              ลบกล่อง
            </button>
          )}
          <button
            type="button"
            onClick={onToggleEdit}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              isEditing
                ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                : 'bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
            }`}
            aria-label={isEditing ? `เสร็จสิ้นการแก้ไข ${category.title}` : `แก้ไขกล่อง ${category.title}`}
          >
            {isEditing ? (
              <>
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                <span>เสร็จสิ้น</span>
              </>
            ) : (
              <>
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
                <span>แก้ไข</span>
              </>
            )}
          </button>
        </div>
      </header>

      {isEditing && category.tools.length > 1 && (
        <p className="text-[11px] text-indigo-600/80 font-medium mb-3">
          กดค้างที่ปุ่มเพื่อลากย้ายตำแหน่งได้
        </p>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
        {category.tools.map((tool, index) => {
          const isBeingDragged = isBoxDragging && dragState.fromIndex === index;
          const isDropTarget =
            isBoxDragging && dragState.overIndex === index && dragState.fromIndex !== index;

          return isEditing ? (
            <div
              key={tool.id}
              data-drag-scope={dragScope}
              data-drag-index={index}
              onPointerDown={(e) => onStartLongPress(dragScope, index, tool.name, e)}
              onContextMenu={(e) => e.preventDefault()}
              className={`relative flex flex-col items-center justify-start p-2.5 rounded-xl bg-slate-50 border transition-all select-none cursor-grab active:cursor-grabbing group ${
                isBeingDragged
                  ? 'opacity-35 scale-95 border-dashed border-indigo-400'
                  : isDropTarget
                  ? 'border-indigo-500 ring-2 ring-indigo-400 bg-indigo-50 scale-[1.04] shadow-md'
                  : 'border-slate-200 hover:border-indigo-400'
              }`}
              title="แตะเพื่อแก้ไข หรือกดค้างเพื่อลากย้ายตำแหน่ง"
            >
              {/* Delete button */}
              <button
                type="button"
                data-no-drag="true"
                onClick={() => onDeleteTool(tool.id)}
                className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-sm transition-colors z-10 cursor-pointer"
                title={`ลบ ${tool.name}`}
                aria-label={`ลบ ${tool.name}`}
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

              {/* Clickable main area to edit */}
              <button
                type="button"
                onClick={() => {
                  if (shouldSuppressClick()) return;
                  onEditTool(tool);
                }}
                className="flex flex-col items-center w-full focus:outline-none cursor-inherit"
                title={`แก้ไข ${tool.name}`}
              >
                <div className="relative mb-2">
                  <ToolIconRenderer icon={tool.icon} name={tool.name} className="w-12 h-12 pointer-events-none" />
                  <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow">
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                  </span>
                </div>
                <span className="text-xs font-semibold text-gray-800 group-hover:text-indigo-600 truncate w-full">
                  {tool.name}
                </span>
              </button>

              {/* Reorder controls */}
              <div className="flex items-center justify-center gap-1 mt-1.5" data-no-drag="true">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => onMoveTool(index, -1)}
                  className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 text-[11px] cursor-pointer"
                  title="เลื่อนซ้าย"
                  aria-label="เลื่อนซ้าย"
                >
                  ←
                </button>
                <button
                  type="button"
                  disabled={index === category.tools.length - 1}
                  onClick={() => onMoveTool(index, 1)}
                  className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 text-[11px] cursor-pointer"
                  title="เลื่อนขวา"
                  aria-label="เลื่อนขวา"
                >
                  →
                </button>
              </div>
            </div>
          ) : (
            <a
              key={tool.id}
              href={tool.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center justify-start group transition-transform transform hover:scale-105"
              aria-label={`Visit ${tool.name} website`}
            >
              <ToolIconRenderer icon={tool.icon} name={tool.name} className="w-12 h-12 mb-2" />
              <span className="text-xs font-medium text-gray-600 group-hover:text-indigo-600 break-words w-full">
                {tool.name}
              </span>
            </a>
          );
        })}

        {isEditing && (
          <button
            type="button"
            onClick={onAddTool}
            className="flex flex-col items-center justify-center p-3 rounded-xl border-2 border-dashed border-indigo-300 bg-indigo-50/40 hover:bg-indigo-50 hover:border-indigo-500 text-indigo-600 transition-colors min-h-[104px]"
          >
            <svg className="w-7 h-7 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span className="text-xs font-semibold">เพิ่มเครื่องมือ</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default CategoryCard;
