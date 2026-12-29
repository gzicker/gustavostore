import type { ProductOptionGroup } from '@faststore/core/api'

export type Group = ProductOptionGroup
export type Choice = Group['choices'][number]

/** What the shopper picked, per group: units per choice, or text per field. */
export type Selection = Record<string, Record<string, number | string>>

export type Problem = 'choose' | 'fill'

const ENOUGH_FOR_A_LIST = 8

export const isSingle = (group: Group) => group.choices.length > 0 && group.maxQuantity === 1

/** Too many choices to show as buttons, whatever the shopper prefers. */
export const needsList = (count: number) => count > ENOUGH_FOR_A_LIST

export const quantityOf = (selection: Selection, groupId: string, choiceId: string) =>
  Number(selection[groupId]?.[choiceId] ?? 0)

export const unitsIn = (selection: Selection, group: Group) =>
  group.choices.reduce((sum, { id }) => sum + quantityOf(selection, group.id, id), 0)

/** Units this choice can still reach, given its own limit and the group's. */
export const limitOf = (selection: Selection, group: Group, choice: Choice) =>
  Math.min(
    choice.maxQuantity,
    group.maxQuantity - unitsIn(selection, group) + quantityOf(selection, group.id, choice.id)
  )

/** The store's defaults, replaced by what the shopper picked and still exists. */
export function resolveSelection(groups: Group[], picked: Selection): Selection {
  return Object.fromEntries(
    groups.map((group) => {
      const own = picked[group.id]

      if (group.fields.length) {
        return [
          group.id,
          Object.fromEntries(
            group.fields.map(({ name, values }) => {
              const value = String(own?.[name] ?? '')
              return [name, values.length && !values.includes(value) ? '' : value]
            })
          ),
        ]
      }

      const kept = own && group.choices.filter(({ id, available }) => available && own[id])
      const isValid = own && (kept?.length || Object.keys(own).length === 0)

      return [
        group.id,
        Object.fromEntries(
          isValid
            ? (kept ?? []).map(({ id }) => [id, own[id]])
            : group.choices
                .filter(({ initialQuantity, available }) => initialQuantity > 0 && available)
                .map(({ id, initialQuantity }) => [id, initialQuantity])
        ),
      ]
    })
  )
}

const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/**
 * The optional choice a field is about, found by name: "Lado da gaveta" is about
 * "Gaveta slim com chave", so it is only asked (and then required) with the drawer.
 */
export function subjectOf(field: Group, groups: Group[]): { group: Group; choice: Choice } | undefined {
  if (!field.fields.some(({ values }) => values.length)) return undefined
  const words = fold(field.label + ' ' + field.fields.map(({ name }) => name).join(' ')).split(/\W+/)

  for (const group of groups) {
    if (group.minQuantity > 0) continue
    const choice = group.choices.find(({ name }) => {
      const [subject] = fold(name).split(/\W+/)
      return subject.length > 3 && words.includes(subject)
    })
    if (choice) return { group, choice }
  }

  return undefined
}

export function visibleGroups(groups: Group[], selection: Selection) {
  return groups.flatMap((group) => {
    if (group.choices.length) return [{ group, required: group.minQuantity > 0 }]
    const subject = subjectOf(group, groups)
    if (!subject) return [{ group, required: group.required }]
    return quantityOf(selection, subject.group.id, subject.choice.id) > 0
      ? [{ group, required: true }]
      : []
  })
}

export function findProblems(groups: Group[], selection: Selection): Record<string, Problem> {
  const problems: Record<string, Problem> = {}

  for (const { group, required } of visibleGroups(groups, selection)) {
    if (group.choices.length) {
      if (unitsIn(selection, group) < group.minQuantity) problems[group.id] = 'choose'
    } else if (required) {
      const empty = group.fields.find(({ name }) => !String(selection[group.id][name]).trim())
      if (empty) problems[group.id] = empty.values.length ? 'choose' : 'fill'
    }
  }

  return problems
}

export const extrasPrice = (groups: Group[], selection: Selection) =>
  groups.reduce(
    (total, group) =>
      group.choices.reduce(
        (sum, { id, price }) => sum + price * quantityOf(selection, group.id, id),
        total
      ),
    0
  )

/** The selection in the shape of the `addConfiguredItem` mutation. */
export const toInput = (groups: Group[], selection: Selection) =>
  visibleGroups(groups, selection).flatMap(({ group }) => {
    const fields = group.fields
      .map(({ name }) => ({ name, value: String(selection[group.id][name]).trim() }))
      .filter(({ value }) => value)
    if (group.fields.length && !fields.length) return []

    const choices = group.choices
      .map(({ id }) => ({ id, quantity: quantityOf(selection, group.id, id) }))
      .filter(({ quantity }) => quantity > 0)
    return [{ id: group.id, choices, fields }]
  })
