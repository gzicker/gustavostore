import { useId } from 'react'

import {
  Image_unstable as Image,
  useFormattedPrice_unstable as useFormattedPrice,
} from '@faststore/core/experimental'

import { useConfigurator } from './ConfiguratorContext'
import { useLabels } from './labels'
import {
  isSingle,
  limitOf,
  needsList,
  quantityOf,
  unitsIn,
  type Choice,
  type Group,
} from './options'

type GroupProps = { group: Group }

export const Price = ({ value, plus = false }: { value: number; plus?: boolean }) => (
  <>{(plus ? '+ ' : '') + useFormattedPrice(value)}</>
)

function ChoicePrice({ choice, each = false }: { choice: Choice; each?: boolean }) {
  const labels = useLabels()

  return (
    <span data-choice-price>
      {!choice.available ? (
        labels.soldOut
      ) : choice.price > 0 ? (
        <>
          <Price value={choice.price} plus />
          {each && choice.maxQuantity > 1 && ` ${labels.each}`}
        </>
      ) : (
        labels.included
      )}
    </span>
  )
}

const ChoiceImage = ({ src }: { src?: string | null }) => (
  <span data-choice-image>{src && <Image src={src} alt="" width={96} height={96} />}</span>
)

function Stepper({ group, choice }: GroupProps & { choice: Choice }) {
  const { selection, pick } = useConfigurator()
  const labels = useLabels()
  const units = quantityOf(selection, group.id, choice.id)
  const set = (next: number) => {
    const { [choice.id]: _, ...others } = selection[group.id]
    pick(group.id, next > 0 ? { ...others, [choice.id]: next } : others)
  }

  return (
    <span data-stepper>
      <button type="button" aria-label={labels.less(choice.name)} disabled={!units} onClick={() => set(units - 1)}>
        −
      </button>
      <output aria-label={choice.name}>{units}</output>
      <button
        type="button"
        aria-label={labels.more(choice.name)}
        disabled={!choice.available || units >= limitOf(selection, group, choice)}
        onClick={() => set(units + 1)}
      >
        +
      </button>
    </span>
  )
}

/** One of the choices: cards with a photo. */
function SingleButtons({ group }: GroupProps) {
  const { selection, pick } = useConfigurator()
  const labels = useLabels()
  const name = useId()
  const nothing = unitsIn(selection, group) === 0

  return (
    <div data-choices>
      {group.minQuantity === 0 && (
        <label data-choice data-choice-plain>
          <input type="radio" name={name} checked={nothing} onChange={() => pick(group.id, {})} />
          <span data-choice-name>{labels.none}</span>
        </label>
      )}
      {group.choices.map((choice) => (
        <label key={choice.id} data-choice>
          <input
            type="radio"
            name={name}
            checked={quantityOf(selection, group.id, choice.id) > 0}
            disabled={!choice.available}
            onChange={() => pick(group.id, { [choice.id]: 1 })}
          />
          <ChoiceImage src={choice.image} />
          <span data-choice-name>{choice.name}</span>
          <ChoicePrice choice={choice} />
        </label>
      ))}
    </div>
  )
}

function SingleList({ group, labelId }: GroupProps & { labelId: string }) {
  const { selection, pick } = useConfigurator()
  const labels = useLabels()
  const chosen = group.choices.find(({ id }) => quantityOf(selection, group.id, id) > 0)

  return (
    <div data-list-row>
      {chosen && <ChoiceImage src={chosen.image} />}
      <select
        aria-labelledby={labelId}
        value={chosen?.id ?? ''}
        onChange={({ target }) => pick(group.id, target.value ? { [target.value]: 1 } : {})}
      >
        {(group.minQuantity === 0 || !chosen) && (
          <option value="" disabled={group.minQuantity > 0}>
            {group.minQuantity > 0 ? labels.pick : labels.none}
          </option>
        )}
        {group.choices.map((choice) => (
          <ChoiceOption key={choice.id} choice={choice} />
        ))}
      </select>
    </div>
  )
}

function ChoiceOption({ choice, disabled = false }: { choice: Choice; disabled?: boolean }) {
  const labels = useLabels()
  const price = useFormattedPrice(choice.price)
  const detail = !choice.available ? labels.soldOut : choice.price > 0 ? `+ ${price}` : labels.included

  return (
    <option value={choice.id} disabled={disabled || !choice.available}>
      {`${choice.name} (${detail})`}
    </option>
  )
}

/** Several units of several choices: a stepper on each one. */
function ManyButtons({ group }: GroupProps) {
  const { selection } = useConfigurator()

  return (
    <ul data-lines>
      {group.choices.map((choice) => (
        <li key={choice.id} data-selected={quantityOf(selection, group.id, choice.id) > 0}>
          <ChoiceImage src={choice.image} />
          <span data-line-text>
            <span data-choice-name>{choice.name}</span>
            <ChoicePrice choice={choice} each />
          </span>
          <Stepper group={group} choice={choice} />
        </li>
      ))}
    </ul>
  )
}

/** The same, compact: a dropdown adds, and only what was added is listed. */
function ManyList({ group, labelId }: GroupProps & { labelId: string }) {
  const { selection, pick } = useConfigurator()
  const labels = useLabels()
  const chosen = group.choices.filter(({ id }) => quantityOf(selection, group.id, id) > 0)
  const isFull = unitsIn(selection, group) >= group.maxQuantity

  return (
    <>
      <select
        aria-labelledby={labelId}
        value=""
        disabled={isFull}
        onChange={({ target }) =>
          pick(group.id, {
            ...selection[group.id],
            [target.value]: quantityOf(selection, group.id, target.value) + 1,
          })
        }
      >
        <option value="" disabled>
          {isFull ? labels.limit : labels.add}
        </option>
        {group.choices.map((choice) => (
          <ChoiceOption
            key={choice.id}
            choice={choice}
            disabled={quantityOf(selection, group.id, choice.id) >= limitOf(selection, group, choice)}
          />
        ))}
      </select>
      {chosen.length > 0 && (
        <ul data-lines data-compact>
          {chosen.map((choice) => (
            <li key={choice.id} data-selected>
              <span data-line-text>
                <span data-choice-name>{choice.name}</span>
                <ChoicePrice choice={choice} each />
              </span>
              <Stepper group={group} choice={choice} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function Fields({ group, required, labelId }: GroupProps & { required: boolean; labelId: string }) {
  const { selection, pick, view } = useConfigurator()
  const labels = useLabels()
  const radio = useId()
  const values = selection[group.id]
  const set = (name: string, value: string) => pick(group.id, { ...values, [name]: value })

  return (
    <>
      {group.fields.map(({ name, maxLength, values: domain }) => {
        const value = String(values[name] ?? '')
        const showName = group.fields.length > 1

        if (!domain.length) {
          return (
            <div key={name} data-text-field>
              {showName && <span data-field-name>{name}</span>}
              <input
                type="text"
                aria-label={name}
                value={value}
                maxLength={maxLength || undefined}
                autoComplete="off"
                onChange={({ target }) => set(name, target.value)}
              />
              {maxLength > 0 && <span data-counter>{`${value.length}/${maxLength}`}</span>}
            </div>
          )
        }

        const empty = required ? null : labels.noPreference

        return view === 'list' || needsList(domain.length) ? (
          <div key={name}>
            {showName && <span data-field-name>{name}</span>}
            <select
              aria-label={showName ? name : undefined}
              aria-labelledby={showName ? undefined : labelId}
              value={value}
              onChange={({ target }) => set(name, target.value)}
            >
              <option value="" disabled={required}>
                {empty ?? labels.pick}
              </option>
              {domain.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </div>
        ) : (
          <div key={name} role="radiogroup" aria-label={name}>
            {showName && <span data-field-name>{name}</span>}
            <div data-pills>
              {[...(empty ? [''] : []), ...domain].map((option) => (
                <label key={option} data-pill>
                  <input
                    type="radio"
                    name={`${radio}-${name}`}
                    checked={value === option}
                    onChange={() => set(name, option)}
                  />
                  {option || empty}
                </label>
              ))}
            </div>
          </div>
        )
      })}
    </>
  )
}

function OptionGroup({ group, required }: GroupProps & { required: boolean }) {
  const { selection, problems, showProblems, view } = useConfigurator()
  const labels = useLabels()
  const labelId = useId()
  const problem = showProblems ? problems[group.id] : undefined
  const asList = view === 'list' || needsList(group.choices.length)
  const single = isSingle(group)
  // The field says it better than the attachment that holds it
  const label = group.fields.length === 1 ? group.fields[0].name : group.label

  return (
    <fieldset data-option-group={group.id} data-invalid={Boolean(problem)} tabIndex={-1}>
      <legend id={labelId}>
        {label}
        {group.choices.length > 0 && !single ? (
          <span data-hint>{labels.upTo(unitsIn(selection, group), group.maxQuantity)}</span>
        ) : (
          !required && <span data-hint>{labels.optional}</span>
        )}
      </legend>
      {group.fields.length > 0 ? (
        <Fields group={group} required={required} labelId={labelId} />
      ) : single ? (
        asList ? <SingleList group={group} labelId={labelId} /> : <SingleButtons group={group} />
      ) : asList ? (
        <ManyList group={group} labelId={labelId} />
      ) : (
        <ManyButtons group={group} />
      )}
      {problem && (
        <p data-problem role="alert">
          {labels[problem]}
        </p>
      )}
    </fieldset>
  )
}

export default OptionGroup
