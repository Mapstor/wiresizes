# NEC Chapter 9 Tables 8 and 9 (WSZ-050, 2026-12-22)

Closes the registry gap `nec-ch9-t8-t9`. The values come from voltagedropcalculator.org's verified registry (read and
cross-checked there on 2026-10-19), whose pages moved here.

## What was read

1. **NFPA 70-2017**, Table 8 (printed page 70-689) and Table 9 (the page after it), in the scan Public.Resource.Org posted
   to the Internet Archive's government-law collection: https://archive.org/details/gov.law.nfpa.nec.2017
2. **The 2023 edition's Table 8**, reprinted by NFPA in the 2026-cycle public inputs of Code-Making Panel 6: Public Input
   2158, page 290 of 295 (and Public Input 259, page 294), read 2026-12-22:
   https://docinfofiles.nfpa.org/files/AboutTheCodes/70/70_A2025_NEC_P06_PISubmittals.pdf
   The page is cut at its right margin: size, area, stranding, diameters and uncoated copper in ohm/km are whole; the
   ohm/kFT column shows its first digit only; coated copper and aluminum are off the page. The temperature note is whole:
   R2 = R1 [1 + a (T2 - 75)], 0.00323 for copper and 0.00330 for aluminum at 75 °C.
3. The 2007 California Electrical Code's reprint of Table 9 (every cell) and the 2014 NEC's Table 8 (spot checks).

## Checks

- Copper, 2023 against 2017: the same area, strand count, overall diameter and ohm/km in all 36 rows. Ohm/km ÷ 3.28084
  rounds to the printed ohm/kFT in 32 of them (12 AWG stranded 6.50 → 1.98, 4 AWG 1.010 → 0.308); in 6, 2 and 2/0 AWG and
  250 kcmil the two columns of the NEC's own table differ by up to 0.4 % (6 AWG: 1.608 ohm/km is 0.490, printed 0.491).
- Physics: all 60 stranded values re-derived from the constants of NBS Handbooks 100 (copper) and 109 (aluminum), +2 % for
  stranding: largest difference 0.5 % (rounding). tests/wsz050-nec-drop.test.ts repeats this at 0.6 %.
- Table 9: every cell of the 2017 scan against the 2007 California reprint; reading errors in the scan's text layer were
  settled by the second scan and by the ratio of the per-kilometer and per-1000-ft columns.

- Read again from the page images in Chrome on 2026-12-22 (the viewer's pages 70-689 and 70-690) and compared by a script
  with the two files: Table 8, uncoated copper, aluminum and strand counts of 30 stranded and 6 solid rows; Table 9, the
  reactance and resistance columns of all 21 rows. No difference. The pages' source link opens Table 8's page.

## How the pages use them

- DC: Table 8, stranded or solid, uncoated copper or aluminum.
- AC: Table 9's reactance, and the larger of Table 9's AC resistance and Table 8's stranded DC resistance. Table 9 prints
  small sizes to two figures (14 AWG copper: 3.1 against Table 8's 3.14), and AC resistance cannot be below DC resistance.
- Effective impedance: Table 9 note 2, Z = R cos θ + X sin θ, at the reader's power factor; with the power factor unknown,
  √(R² + X²), the largest value the formula can take. The printed "Effective Z at 0.85 PF" column is not used.

## Not verified

Table 9 of the 2020, 2023 and 2026 editions, and Table 8's aluminum and coated-copper columns after 2017. The change
summaries read for those editions list no change to Chapter 9 Tables 8 and 9. Pages name the 2017 edition.
