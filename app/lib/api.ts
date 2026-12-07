import { ofetch } from 'ofetch'

export const api = ofetch.create({
  credentials: 'same-origin',
})
