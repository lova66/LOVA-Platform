# LOVA Engine Group 31 — Room acoustics and noise control
1. Room acoustics: octave-band RT60 using Sabine or Eyring from user-supplied absorption coefficients.
2. Sound insulation: area-weighted composite transmission loss and idealized level difference.
3. Room modes: rectangular-room axial, tangential and oblique eigenfrequencies, plus approximate Schroeder transition frequency.
4. Noise control: energetic sound-level summation and Maekawa single-edge barrier insertion-loss screening.

Validation: `node scripts/check-engine-group-31.js`.
Scope: room acoustics assumes a diffuse field and omits air absorption/coupling; partition results omit flanking transmission and are not an ISO apparent sound reduction index; room modes assume rigid rectangular boundaries; barrier loss is a single-edge screening estimate, not a site-specific propagation model.