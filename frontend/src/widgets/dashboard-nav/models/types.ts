// The dashboard panels DashboardNav switches between: one per tab, plus the Settings button's panel.
// Each tab value is also the tab's key, so it shows up in the `tab-<key>` and `tab-panel-<key>` ids.
export enum PanelKey {
  Dashboard = 'dashboard',
  Econ = 'econ',
  Fleet = 'fleet',
  Intel = 'intel',
  Battle = 'battle',
  Settings = 'settings',
}
