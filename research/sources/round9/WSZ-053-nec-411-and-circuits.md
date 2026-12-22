# NEC Article 411, series and parallel circuits, meters and resistor values (WSZ-053, 2026-12-22)

## NEC 2023, Article 411 Low-Voltage Lighting

Source: NFPA 70, public inputs of the 2026 cycle to Code-Making Panel 18
(https://docinfofiles.nfpa.org/files/AboutTheCodes/70/70_A2025_NEC_P18_PISubmittals.pdf), submitted from April to September
2023, after the 2023 edition was issued; they reprint its text and mark their own changes with underlines and strikeouts.
The PDF was read on 2026-12-22, text and page images.

- 411.3 Voltage Limitations (public inputs 2262, 2263 and 3728; PDF pages 243, 245 and 256): operating voltage at most 30 V ac
  or 60 V dc; where wet contact is likely, at most 15 V ac or 30 V dc. An informational note points to 680.1 for swimming
  pools, fountains and similar installations.
- 411.4 Low-Voltage Lighting Systems (public inputs 2262 and 2263, PDF pages 243 and 245): an isolating power supply,
  low-voltage luminaires and associated equipment, all identified for the use; the output circuits of the power supply are rated
  for at most 25 A under all load conditions.
- 411.8 Branch Circuit (public input 4479, PDF page 258): the systems are supplied from a branch circuit of at most 20 A.

Second look: NFPA's second draft for the 2023 edition (70_A2022_NEC_P18_SD_SRStatements.pdf, Second Revision 8186) created
411.3 with the same four voltages. Both files were fetched from NFPA's own server.

Correction to the old site's registry: voltagedropcalculator.org noted the 25 A limit as found only in sources before 2005.
It stands in the 2023 text (411.4).

Not read: the 2026 edition's Article 411 (its first draft merges 411.3 and 411.4). The page names the 2023 edition.

## U.S. DOE, DOE-HDBK-1011/1-92, Electrical Science, Volume 1

https://www.energy.gov/documents/doe-hdbk-1011-92vol1, fetched and read on 2026-12-22 (Module 2, Basic DC Theory).

- Equation 2-3: RT = R1 + R2 + R3 for resistors in series; the current is the same throughout a series circuit (page 27).
- The voltages across series resistors are called voltage drops or IR drops, and their sum equals the applied voltage.
- Resistors in parallel: 1/RT = 1/R1 + 1/R2 + ...; the total is always smaller than any single branch (page 33).
- Voltage divider, page 36: 24 V over 4, 8 and 12 ohms in series: 1 A, 4 V, 8 V and 12 V.
- Kirchhoff's laws, page 42: the voltage drops around a closed loop equal the sum of its sources; the current arriving at a
  junction equals the current leaving it.

## U.S. DOE, DOE-HDBK-1011/4-92, Electrical Science, Volume 4

https://www.energy.gov/sites/default/files/2026-04/DOE-HDBK-1011-92_VOL4.pdf, fetched and read on 2026-12-22 (Module 14).

- Page 5: voltmeters are connected in parallel with the load being measured.
- Pages 8 and 9: across one of two 100 kilohm resistors on 220 V a meter of 4.4 megohms reads 108.9 V where 110 V stand.
- Page 10: an ammeter is placed in series with the circuit to be tested, and adds its own resistance to it.

## Vishay Dale, document 31001, Standard Electronic Decade Value Tables

https://www.vishay.com/docs/31001/dectable.pdf, revision of 4 October 2006, read in Chrome on 2026-12-22: the E24 series for
2 % and 5 % resistors (10 11 12 13 15 16 18 20 22 24 27 30 33 36 39 43 47 51 56 62 68 75 82 91) and the E12 series for 10 %
(10 12 15 18 22 27 33 39 47 56 68 82), multiplied by powers of 10.
