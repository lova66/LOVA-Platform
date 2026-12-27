# LOVA Engine Group 28 — Environmental modelling
- Emissions inventory using activity data, emission factors and optional supplied global-warming potentials.
- Steady Gaussian point-source plume concentration at a receptor.
- One-dimensional groundwater advection-dispersion-decay pulse approximation.
- Lifecycle impact aggregation across stages and user-supplied indicators.
Validation: `node scripts/check-engine-group-28.js`.
All factors and boundary conditions are user-supplied. The Gaussian plume is a simplified steady-state flat-terrain model; groundwater transport is a 1D homogeneous-medium pulse approximation; lifecycle assessment aggregates supplied impact values but does not provide a certified LCA database or characterization method. Use verified local inventories, site data and recognized methodologies for regulatory reporting or design decisions.