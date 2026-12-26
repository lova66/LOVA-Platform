# LOVA Engine Group 26 — Power electronics and motor drives
- Single/three-phase full-wave rectifier average DC output and ripple frequency.
- Ideal CCM buck, boost and inverting buck-boost converter voltage/current and first-order ripple estimates.
- Single/three-phase SPWM inverter fundamental RMS voltage in the linear modulation region.
- Scalar V/f induction-motor frequency, voltage and speed command estimates.
Validation: `node scripts/check-engine-group-26.js`.
Models are averaged/ideal screening calculations. Semiconductor losses, switching waveforms, control stability, magnetic saturation, EMI, thermal limits, protection, motor equivalent-circuit behaviour and drive commissioning are not solved. Use manufacturer data and hardware-specific validation before implementation.
Runtime integration: all four modules are loaded by the web entry point and offline cache, exposed through the electrical program registry, and mounted as interactive workspace panels. The validation suite includes analytical reference values and invalid-input tests.
