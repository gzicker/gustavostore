import { gql } from '@faststore/core/api'

export const fragment = gql(`
  fragment ClientProduct on Query {
    product(locator: $locator) {
      optionGroups {
        id
        label
        required
        minQuantity
        maxQuantity
        choices {
          id
          name
          image
          price
          seller
          minQuantity
          maxQuantity
          initialQuantity
          available
        }
        fields {
          name
          maxLength
          values
        }
      }
    }
  }
`)
