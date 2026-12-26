# LOVA Engine Group 13 — Hydrology and water engineering
Four internal calculation engines are added:
- Hydrology: Rational peak runoff, SCS Curve Number event runoff, Kirpich time of concentration, and hydrograph integration.
- Open-channel hydraulics: Manning rectangular/trapezoidal sections, iterative normal depth, critical depth and rectangular hydraulic jump.
- Water networks: Darcy–Weisbach major/minor losses, pump hydraulic/input power, and single-loop Hardy Cross balancing with fixed friction factors.
- Wastewater: ideal plug-flow and completely mixed first-order BOD, activated-sludge F/M and HRT indicators, clarifier loading, and theoretical oxygen demand.

Inputs use SI units named in the API. The modules return assumptions/method labels where appropriate. They are calculation aids, not permit, code-compliance or final design certification; hydrology methods require locally appropriate rainfall/soil data, and water/wastewater designs require site measurements, calibrated parameters, safety factors and qualified review. Group reference tests: `scripts/check-engine-group-13.js`.
