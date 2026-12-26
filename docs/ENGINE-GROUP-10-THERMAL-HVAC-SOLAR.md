# LOVA Engine Group 10 — Thermal, HVAC and Solar Energy
## Engines
- Psychrometrics: ASHRAE moist-air relations, Hyland–Wexler saturation pressure over ice/water, humidity ratio, enthalpy, specific volume, density, dew point, wet-bulb estimate and dry-air mass/enthalpy mixing.
- Heat transfer: steady 1-D multilayer wall resistance, rectangular straight-fin approximation, lumped-capacitance transient and gray-surface radiation.
- HVAC loads: steady-state zone component accounting for envelope, ventilation/infiltration sensible load, people, equipment, lighting, supplied window solar gain and supplied latent ventilation; multi-zone aggregation.
- PV: timestep DC/AC estimate with NOCT cell-temperature approximation, module temperature coefficient, aggregate losses, inverter efficiency and AC clipping.
## Units and assumptions
SI units: °C, kPa, kg/kg dry air, kJ/kg dry air, m, m², W, kW, seconds, hours and kWh. The psychrometric core follows ASHRAE moist-air definitions and Hyland–Wexler saturation pressure equations. HVAC load calculation is explicitly a steady-state component estimate, not ASHRAE Heat Balance/RTS, Standard 183-2024 or ACCA Manual J. PV input irradiance must already be plane-of-array; this is not the NLR PVWatts/SAM implementation.
## Verification
Run `node scripts/check-engine-group-10.js`. Tests include a benchmark psychrometric state at 25 °C / 50% RH, saturation near 100 °C, a multilayer resistance network, the analytical lumped-capacitance exponential, radiation sign, zone-load arithmetic, PV ideal energy balance, inverter clipping and invalid-input rejection.
## References
- ASHRAE Fundamentals, Chapter 1 Psychrometrics: https://handbook.ashrae.org/Handbooks/F25/SI/F25_Ch01/F25_Ch01_si.aspx
- ASHRAE Fundamentals, Chapter 18 Nonresidential Cooling and Heating Loads: https://handbook.ashrae.org/handbooks/F25/SI/F25_Ch18/F25_Ch18_si.aspx
- ASHRAE technical FAQ on load calculations and Standard 183-2024: https://www.ashrae.org/technical-resources/technical-faqs
- NLR PVWatts V8: https://developer.nlr.gov/docs/solar/pvwatts/
These references inform the engineering basis; this group does not claim certification or full standards compliance.