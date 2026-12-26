# LOVA Engine Group 11

Four dependency-free engines: chemistry, control systems, geotechnical engineering and statistics.

- Chemistry: molarity/mass concentration, dilution conservation, ideal-gas rearrangements (R = 8.314462618 J mol⁻¹ K⁻¹), Henderson–Hasselbalch buffer estimate and limiting reagent/theoretical yield. Units: mol, L, g/mol, Pa, m³, K.
- Control: discrete PID with output saturation and conditional-integration anti-windup; exact zero-order-hold first-order plant response; settling-time estimate. Time is seconds. This is a simple derivative estimate, not a complete industrial controller implementation.
- Geotechnical: soil phase relations, layered total/effective stress with hydrostatic pore pressure, Terzaghi strip-footing bearing estimate and primary consolidation with early-time degree-of-consolidation approximation. The Nγ factor is an explicit approximation; not a code-compliant design report.
- Statistics: descriptive summaries, interpolated quartiles, sample/population variance, Pearson correlation, ordinary least-squares simple linear regression and histograms.

Run `node scripts/check-engine-group-11.js`. Checks include analytical references, invariants and invalid-input cases. Engineering assumptions and site-specific parameters require professional verification before design use.