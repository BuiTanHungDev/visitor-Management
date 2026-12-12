import { useState, type CSSProperties } from 'react'
import {
  Building2,
  ChevronDown,
  ChevronRight,
  CirclePlus,
  Edit3,
  RefreshCw,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react'
import { TYPE_LABELS } from '../constants/organization.constants'
import type { OrganizationUnitManagementTreeNode } from '../types/organization.types'

interface UnitTreeItemProps {
  unit: OrganizationUnitManagementTreeNode
  level: number
  canCreate: boolean
  canUpdate: boolean
  deletingId: string | null
  onCreateChild: (unit: OrganizationUnitManagementTreeNode) => void
  onEdit: (unit: OrganizationUnitManagementTreeNode) => void
  onActivate: (unit: OrganizationUnitManagementTreeNode) => void
  onDeactivate: (unit: OrganizationUnitManagementTreeNode) => void
  onDelete: (unit: OrganizationUnitManagementTreeNode) => void
}

export function UnitTreeItem({
  unit,
  level,
  canCreate,
  canUpdate,
  deletingId,
  onCreateChild,
  onEdit,
  onActivate,
  onDeactivate,
  onDelete,
}: UnitTreeItemProps) {
  const [expanded, setExpanded] = useState(true)
  const hasChildren = unit.children.length > 0
  const isActive = unit.status === 'ACTIVE'

  const indentStyle = {
    marginLeft: `calc(var(--unit-indent, 12px) * ${Math.min(level, 6)})`,
  } as CSSProperties

  return (
    <div className="min-w-0">
      <div
        className={[
          'group flex flex-col gap-2.5 rounded-lg border px-2.5 py-2.5 transition sm:flex-row sm:items-center sm:gap-3 sm:px-3 sm:py-3',
          isActive
            ? 'border-slate-200 bg-white hover:border-blue-200'
            : 'border-slate-200 bg-slate-50 opacity-75',
        ].join(' ')}
        style={indentStyle}
      >
        <div className="flex min-w-0 flex-1 items-start gap-2 sm:items-center">
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-slate-500 hover:bg-slate-100 sm:h-7 sm:w-7"
            aria-label={
              hasChildren ? 'Mở hoặc thu gọn' : 'Đơn vị không có cấp dưới'
            }
            disabled={!hasChildren}
          >
            {hasChildren ? (
              expanded ? (
                <ChevronDown size={17} />
              ) : (
                <ChevronRight size={17} />
              )
            ) : (
              <Building2 size={16} />
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="break-words text-sm font-semibold text-slate-800 sm:text-base">
                {unit.unitName}
              </span>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                {unit.unitCode}
              </span>
              <span className="text-xs text-slate-500">
                {TYPE_LABELS[unit.unitType]}
              </span>
              <span
                className={[
                  'rounded-full px-2 py-0.5 text-[11px] font-semibold sm:text-xs',
                  isActive
                    ? 'bg-green-50 text-green-700'
                    : 'bg-slate-200 text-slate-600',
                ].join(' ')}
              >
                {isActive ? 'Đang hoạt động' : 'Ngừng hoạt động'}
              </span>
            </div>

            {unit.description && (
              <p className="mt-1 break-words text-xs text-slate-500">
                {unit.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-1 border-t border-slate-100 pt-2 sm:border-t-0 sm:pt-0">
          {canCreate &&
            isActive &&
            unit.unitType !== 'SQUAD' &&
            unit.unitType !== 'GUN_CREW' &&
            unit.unitType !== 'UNIT' && (
              <button
                type="button"
                onClick={() => onCreateChild(unit)}
                title="Thêm đơn vị cấp dưới"
                aria-label="Thêm đơn vị cấp dưới"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50"
              >
                <CirclePlus size={17} />
              </button>
            )}

          {canUpdate && (
            <>
              <button
                type="button"
                onClick={() => onEdit(unit)}
                title="Chỉnh sửa"
                aria-label="Chỉnh sửa"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
              >
                <Edit3 size={16} />
              </button>

              {isActive ? (
                <button
                  type="button"
                  onClick={() => onDeactivate(unit)}
                  title="Ngừng hoạt động"
                  aria-label="Ngừng hoạt động"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                >
                  <X size={17} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onActivate(unit)}
                  title="Kích hoạt lại"
                  aria-label="Kích hoạt lại"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-green-600 hover:bg-green-50"
                >
                  <RotateCcw size={17} />
                </button>
              )}

              <button
                type="button"
                onClick={() => onDelete(unit)}
                disabled={deletingId === unit.unitId}
                title="Xóa vĩnh viễn"
                aria-label="Xóa vĩnh viễn"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {deletingId === unit.unitId ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : (
                  <Trash2 size={16} />
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {hasChildren && expanded && (
        <div className="mt-2 space-y-2">
          {unit.children.map((child) => (
            <UnitTreeItem
              key={child.unitId}
              unit={child}
              level={level + 1}
              canCreate={canCreate}
              canUpdate={canUpdate}
              onCreateChild={onCreateChild}
              onEdit={onEdit}
              onActivate={onActivate}
              onDeactivate={onDeactivate}
              onDelete={onDelete}
              deletingId={deletingId}
            />
          ))}
        </div>
      )}
    </div>
  )
}