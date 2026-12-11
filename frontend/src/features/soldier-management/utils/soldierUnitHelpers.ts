import type { SoldierManagementUnit } from '../types/soldier.types'

export interface UnitOption {
  unitId: string
  label: string
}

export interface SoldierFormData {
  fullName: string
  rankName: string
  positionTitle: string
  unitId: string
}

export const EMPTY_SOLDIER_FORM: SoldierFormData = {
  fullName: '',
  rankName: '',
  positionTitle: '',
  unitId: '',
}

export function buildUnitOptions(units: SoldierManagementUnit[]): UnitOption[] {
  const childrenMap = new Map<string | null, SoldierManagementUnit[]>()

  units.forEach((unit) => {
    const children = childrenMap.get(unit.parentUnitId) ?? []
    children.push(unit)
    childrenMap.set(unit.parentUnitId, children)
  })

  childrenMap.forEach((children) => {
    children.sort((a, b) => a.unitName.localeCompare(b.unitName, 'vi'))
  })

  const options: UnitOption[] = []
  const visited = new Set<string>()

  const visit = (parentId: string | null, level: number) => {
    const children = childrenMap.get(parentId) ?? []

    children.forEach((unit) => {
      if (visited.has(unit.unitId)) return

      visited.add(unit.unitId)

      options.push({
        unitId: unit.unitId,
        label: `${' '.repeat(level)}${unit.unitName}${unit.unitCode ? ` (${unit.unitCode})` : ''}`,
      })

      visit(unit.unitId, level + 1)
    })
  }

  visit(null, 0)

  units.forEach((unit) => {
    if (!visited.has(unit.unitId)) {
      options.push({
        unitId: unit.unitId,
        label: `${unit.unitName}${unit.unitCode ? ` (${unit.unitCode})` : ''}`,
      })
    }
  })

  return options
}

export interface UnitLevel {
  label: string
  units: SoldierManagementUnit[]
}

export function buildUnitLevels(
  units: SoldierManagementUnit[],
  unitPathIds: string[],
): UnitLevel[] {
  const levels: UnitLevel[] = []
  let parentUnitId: string | null = null

  for (let level = 0; level <= unitPathIds.length; level++) {
    const children = units
      .filter((unit) => unit.parentUnitId === parentUnitId)
      .sort((a, b) => a.unitName.localeCompare(b.unitName, 'vi'))

    if (children.length === 0) break

    levels.push({
      label:
        level === 0
          ? 'Đơn vị cấp cao nhất'
          : `Đơn vị trực thuộc cấp ${level}`,
      units: children,
    })

    const selectedId = unitPathIds[level]

    if (!selectedId || !children.some((unit) => unit.unitId === selectedId)) {
      break
    }

    parentUnitId = selectedId
  }

  return levels
}