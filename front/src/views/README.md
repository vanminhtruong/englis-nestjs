# View structure

Use one feature directory per route or closely related group of routes.

- Keep route entry points named `*View.vue` at the feature root. The view wires up feature components and owns route-specific behavior.
- Keep feature-only UI in `component/`, reusable state and lifecycle logic in `composable/`, feature types in `interface/`, API calls in `service/`, and translations in `language/`.
- Keep small composables flat. Split into `manager-state/`, `manager-handle/`, or `manager-mount/` where state, actions, or lifecycle wiring are substantial. Simple views need no empty folders.
- Use the shared `src/components`, `src/composables` and `src/services` layers for app-wide code. Feature services should use the existing shared API client.
- Keep route paths/names, lazy-loading boundaries, props/events, and API contracts stable during structural refactors.
