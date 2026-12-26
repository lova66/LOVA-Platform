# LOVA Engine Group 16 — Energy systems

- **Battery core:** nominal storage sizing from autonomy, depth of discharge and round-trip efficiency; interval charge/discharge dispatch with SOC, power caps, curtailment and unmet load.
- **Wind energy core:** steady-state rotor swept-area power calculation with user-supplied power coefficient, drivetrain efficiency, cut-in/cut-out and rated cap; time-series energy integration.
- **Transformer core:** turns ratio, loading, no-load and load-dependent copper losses, approximate efficiency and secondary-referred voltage regulation; three-phase line current.
- **Energy balance core:** load versus solar/wind generation, import/export limits, unserved demand, curtailment and interval energy totals.

Validation: `scripts/check-engine-group-16.js` covers sizing arithmetic, SOC transitions, turbine operating regions, transformer reference ratios and energy balance conservation cases.

Engineering assumptions: battery dispatch uses constant efficiencies and energy-only SOC (no voltage/thermal/electrochemical model); wind output uses a constant supplied power coefficient rather than a manufacturer power curve or site wind resource model; transformer voltage regulation is an approximate impedance model; interval balance excludes network losses and dynamic grid constraints.