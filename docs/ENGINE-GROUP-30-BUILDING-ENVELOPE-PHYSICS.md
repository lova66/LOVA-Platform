# LOVA Engine Group 30 — Building envelope physics
1. Multilayer envelope: series thermal resistance, U-value and steady heat flow.
2. Condensation risk: Magnus dew point and one-dimensional inside-surface temperature margin.
3. Solar shading: horizontal overhang and vertical fin geometric shade fractions.
4. Infiltration: ACH-derived airflow, mass flow, sensible load and annual sensible energy.

Validation: `node scripts/check-engine-group-30.js`.
Scope notes: plane-layer steady conduction excludes thermal bridges and moisture-dependent properties; condensation is a screening check, not transient hygrothermal simulation; shading uses section geometry at supplied solar angles and excludes diffuse/reflected radiation; infiltration depends on representative ACH and excludes latent loads and pressure-network modelling.