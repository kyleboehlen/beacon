// `Key` lets a caller type its tab keys, for example with an enum; it defaults to any string.
export interface Tab<Key extends string = string> {
  key: Key
  label: string
  styles?: string
  activeStyles?: string
  inactiveStyles?: string
  unavailable?: boolean | (() => boolean)
  // Why the player can't open the tab. Shown in a tooltip while it's unavailable
  unavailableReason?: string | (() => string | undefined)
}
