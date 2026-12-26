# LOVA Engine Group 24 — Electrical power engineering
- Cable design support: AC voltage drop, conductor resistance temperature correction and supplied ampacity derating.
- Three-phase short-circuit estimate from user-supplied Thevenin impedance.
- Radial balanced PQ load flow with backward/forward sweep, bus voltages and copper losses.
- Grounding support: adiabatic conductor cross-section and approximate vertical-rod resistance.
Validation: `node scripts/check-engine-group-24.js`.
All results depend on supplied network/material inputs. The radial solver is balanced and radial only; short-circuit calculation does not assemble network impedances; cable ampacity is supplied rather than selected from code tables. Ground rod estimate assumes uniform soil. These calculations are engineering screening tools and do not replace applicable standards, protection studies, site measurements or review by a qualified electrical engineer.

Runtime integration: all four modules are loaded by the web entry point and offline service-worker bundle, exposed through the program engine registry, and mounted as interactive calculation panels for electrical workspaces. The validation suite includes analytical reference checks and invalid-input cases.
