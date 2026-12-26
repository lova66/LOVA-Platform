# LOVA Engine Group 25 — Power quality and protection
- Three-phase capacitor-bank sizing for a target power factor, with delta/star per-phase capacitance.
- Harmonic spectrum analysis: individual harmonic percentages, THD and total RMS.
- Induction motor full-load/locked-rotor starting current, apparent power and approximate voltage-dependent torque.
- IEC inverse-time relay curves, instantaneous element and primary/backup time-margin comparison.
Validation: `node scripts/check-engine-group-25.js`.
All ratings and curve settings are supplied by the user. The relay curves are standard inverse, very inverse and extremely inverse approximations; protection coordination must include CT/VT performance, breaker clearing times, tolerances, grounding and actual system fault levels. Capacitor switching/resonance and harmonic compliance need a full network study. Motor starting results are estimates, not manufacturer-specific dynamic simulations.
Runtime integration: the four calculation modules are included in the web entry point and offline asset cache, resolved through the electrical program registry, and mounted in the workspace panel. Validation includes analytical checks and invalid-input handling.
