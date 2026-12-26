# LOVA Engine Group 22 — Material behaviour and integrity
- Tensile material test interpretation: least-squares elastic modulus, 0.2% offset yield intersection, ultimate tensile strength and stress-strain area.
- Fatigue life: Basquin stress-life estimate with linear Goodman mean-stress correction.
- Fracture mechanics: Mode-I stress intensity, toughness ratio and critical crack depth.
- Thermal stress: free thermal expansion and fully restrained elastic stress/force.
Validation: `node scripts/check-engine-group-22.js`.
All material constants and curves are supplied inputs. Use traceable test data for the exact material, heat treatment, surface finish, environment and loading spectrum. Simplified linear-elastic screening is not a substitute for fracture assessment, fatigue design codes or certified material testing.