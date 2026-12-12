import { CirclePlus, Network, RefreshCw } from 'lucide-react'
import { useAuth } from '../../auth/context/AuthContext'
import { UnitFormModal } from '../components/UnitFormModal'
import { UnitStatsCards } from '../components/UnitStatsCards'
import { UnitTreeItem } from '../components/UnitTreeItem'
import { useOrganizationManagement } from '../hooks/useOrganizationManagement'

function OrganizationManagementPage() {
  const { user } = useAuth()

  const canCreate = Boolean(
    user?.permissions?.includes('ORGANIZATION_CREATE'),
  )
  const canUpdate = Boolean(
    user?.permissions?.includes('ORGANIZATION_UPDATE'),
  )

  const {
    units,
    flatUnits,
    loading,
    saving,
    error,
    success,
    formMode,
    editingId,
    deletingId,
    form,
    allowedTypes,
    activeCount,
    inactiveCount,
    setForm,
    loadTree,
    closeForm,
    openCreateForm,
    openEditForm,
    handleParentChange,
    handleSubmit,
    handleActivate,
    handleDeactivate,
    handleDelete,
  } = useOrganizationManagement()

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 overflow-x-hidden px-3 py-4 sm:space-y-6 sm:px-6 sm:py-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start sm:gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Network className="shrink-0 text-blue-700" size={24} />
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              Quản lý đơn vị
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Quản lý danh mục và cơ cấu tổ chức theo cấp đơn vị.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:shrink-0">
          <button
            type="button"
            onClick={() => void loadTree()}
            disabled={loading}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 sm:w-auto sm:px-3"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            <span>Làm mới</span>
          </button>

          {canCreate && (
            <button
              type="button"
              onClick={() => openCreateForm()}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 sm:w-auto"
            >
              <CirclePlus size={17} />
              <span>Thêm đơn vị gốc</span>
            </button>
          )}
        </div>
      </div>

      <UnitStatsCards
        totalCount={flatUnits.length}
        activeCount={activeCount}
        inactiveCount={inactiveCount}
      />

      {error && (
        <div className="break-words rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-700 sm:px-4 sm:text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="break-words rounded-lg border border-green-200 bg-green-50 px-3.5 py-3 text-xs text-green-700 sm:px-4 sm:text-sm">
          {success}
        </div>
      )}

      <UnitFormModal
        mode={formMode}
        editingId={editingId}
        form={form}
        flatUnits={flatUnits}
        allowedTypes={allowedTypes}
        saving={saving}
        onChangeForm={setForm}
        onParentChange={handleParentChange}
        onSubmit={(event) => void handleSubmit(event)}
        onClose={closeForm}
      />

      <section className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-5">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 sm:mb-4">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
              Cơ cấu tổ chức
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:mt-1">
              Chọn từng đơn vị để mở rộng hoặc thu gọn các cấp trực thuộc.
            </p>
          </div>
          <span className="shrink-0 text-xs text-slate-500">
            {flatUnits.length} đơn vị
          </span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-500 sm:text-sm">
            Đang tải danh sách đơn vị...
          </div>
        ) : units.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 sm:text-sm">
            Chưa có dữ liệu đơn vị.
          </div>
        ) : (
          <div className="space-y-2 [--unit-indent:10px] sm:[--unit-indent:22px]">
            {units.map((unit) => (
              <UnitTreeItem
                key={unit.unitId}
                unit={unit}
                level={0}
                canCreate={canCreate}
                canUpdate={canUpdate}
                onCreateChild={openCreateForm}
                onEdit={openEditForm}
                onActivate={(item) => void handleActivate(item)}
                onDeactivate={(item) => void handleDeactivate(item)}
                onDelete={(item) => void handleDelete(item)}
                deletingId={deletingId}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default OrganizationManagementPage