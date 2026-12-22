# Conduit fill chart, wires of different sizes in one conduit, and burial depth (WSZ-056, 2026-12-22)

NFPA files come from its own server (https://docinfofiles.nfpa.org/files/AboutTheCodes/70/<file>.pdf), fetched on 2026-12-22.
Text layer and page images were read apart from each other. A public input of the 2026 cycle was filed in 2023 against the
published 2023 code and reprints it, its own changes marked with underlines and strikeouts.

## NEC 2023, Chapter 9 Table 4: the area inside a conduit

Column "over 2 wires, 40 %", in square inches. data/verified/nec-ch9-table4.json, block over_2_wires_40.

- EMT: First Revision 7626 of the 2023 cycle, 70_A2022_NEC_P08_FD_BallotFinal, page 169.
- IMC, RMC, PVC Schedule 80, PVC Schedule 40 with HDPE: public inputs 1875, 1876, 1878 and 1877 of the 2026 cycle,
  70_A2025_NEC_P08_PISubmittals, pages 556, 558, 560 and 562.
- On hold, and used nowhere: trade sizes 5 and 6 of EMT (printed 8.085 and 11.663, while the Annex C counts follow about 8.87 and
  12.52) and of IMC (its Annex C counts follow no single area).
- Not read: ENT, FMC, LFMC, LFNC, PVC Type A and Type EB.

## Wire areas, worked back from Annex C

Chapter 9 Table 5 prints the area of each insulated wire. No NFPA record we have read holds it, and other copies are not used.
Annex C is computed from it, so its counts give the areas back (src/lib/calculations/fill-areas.ts):

- A count n of wires means the 40 % area holds between n - 0.2 and n + 0.8 of them (Note 7 rounds up from 0.8). One and two wires
  follow the 53 % and 31 % limits. Each count so leaves a range for the wire's area, and the ranges of all trade sizes and
  raceways are cut with one another.
- For every insulation and size a range is left: one area per wire reproduces all 7,504 counts of the five raceways above
  (tests/wsz056-conduit-and-burial.test.ts). On common sizes the range is about a tenth of a percent wide: 12 AWG THHN is 0.130 in
  across and 0.0133 sq in.
- From 1 AWG up the ranges are wider. There a second fact narrows them: over the bare diameters of Chapter 9 Table 8, one thickness of
  insulation fits every size of a group (1 to 4/0, 250 to 500, 600 to 1000 and 1250 to 2000 kcmil), for every type. It fixes each
  diameter to a thousandth of an inch: 4/0 AWG THHN is 0.642 in across and 0.3237 sq in.
- Check: recomputing 12,432 cells of Annex C from these areas gives 12,369 of them exactly; the other 63 are off by one wire, at the
  edge of Note 7's rounding. Wires all of one size keep Annex C's own count, so none of these reaches a page.
- The raceways of Annex C without a verified Table 4 row get the smallest inside area their counts allow.

## NEC 2023, Chapter 9, notes to the tables

Notes 1 to 9 as First Revision 7763 of the 2026 cycle prints them as base text (nec-ch9-fill, WSZ-039): 53, 31 and 40 %; 60 % in a
nipple of 24 in or less, where the adjustment for bundling does not apply (Note 4); equipment grounding conductors count (Note 3);
actual dimensions for cables (Note 5); conductors of different sizes by Tables 4, 5 and 8 (Note 6); bare conductors by Table 8
(Note 8); a multiconductor cable as one conductor, a flat one by its larger side as a circle (Note 9).

## Conduit in inches

- EMT, rigid metal conduit and IMC: Wheatland Tube, EMT & Conduit brochure, WEL-041825. EMT's inside diameters equal the ones
  Table 4 prints; the others give Table 4's areas within 0.4 %.
- PVC Schedule 40 and 80: JM Eagle, Electrical Conduit, Schedule Series, one-sheet printed June 2018, revision 9.

## NM-B cable in inches

Southwire SPEC 10028, Romex Brand SIMpull Copper Type NM-B Cable, updated October 7, 2025, Table 1, "Approx. OD": 14/2 0.372,
14/3 0.478, 12/2 0.422, 12/3 0.524, 10/2 0.505, 10/3 0.630, 8/2 0.628, 8/3 0.585, 6/2 0.700, 6/3 0.672, 4/3 0.844, 2/3 0.887 in.
Read with the fetch tool; Southwire's product page and the search engine's copies agree on eleven of the twelve (10/2 was seen
once). Nominal sizes of one maker: the page says so and tells the reader to measure the cable.

## NEC 2023, Table 300.5(A): cover over buried wiring

70_A2025_NEC_P03_PISubmittals: public inputs 1616 (pages 184 to 188), 2268 (189 to 193) and 3078 (193 to 196) reprint the table with its
notes and agree in every cell; 1858 and 2193 reprint 300.5(D)(3), 2052 300.5(G), 1268 and 1999 300.5(J) (pages 197 to 201).

- Seven places by five columns, inches and millimeters. Electrical metallic tubing stands in column 3 with PVC, new in 2023.
- Note 1: cover is measured from the top of the wiring to the top of finished grade, concrete or similar cover. Note 3: less cover where the
  wiring rises for terminations or splices or where access is needed. Note 4: where one of columns 1 to 3 is used for a circuit of
  columns 4 and 5, the shallower depth is allowed. Note 5: over solid rock, in metal or in nonmetallic raceway permitted for direct burial,
  under 2 in of concrete down to the rock. Note 6: 358.10 for EMT.
- The row for runs under a building is 0 in every column, in a raceway or as Type MC or MI cable identified for direct burial.
- 340.10(1): Type UF cable may be buried directly (public input 2666, 70_A2025_NEC_P06_PISubmittals).
- The drafts of the 2026 edition renumber 300.5 as 300.7 (First Revision 9277, Second Revision 7529) and change no depth.
- 300.5(D)(1) and (D)(4), protection where the wiring comes up, are in no NFPA record read. Minnesota's inspection checklist for the 2023
  NEC (revised May 6, 2023, items 075 to 079) states the rule: rigid metal conduit, IMC or Schedule 80 PVC from 18 in below grade, or from
  the minimum cover, to the point of termination above ground. No height above ground is taken from it.

## NEC 2023, 680.11(A): buried wiring beside a pool

70_A2022_NEC_P17_SD_SRStatements, page 29, Second Revision 8389: within 5 ft horizontally from the inside wall of the pool these methods are
considered suitable: rigid metal conduit, intermediate metal conduit, rigid PVC conduit, RTRC, jacketed Type MC cable listed for burial, and
LFNC and LFMC listed for direct burial. Rendered as 2023 text under D-09. The section's cover depths and Article 680's rules for hot tubs
were not read, so the hot tub page does not link to the burial depths.

## Before digging

PHMSA (U.S. Department of Transportation), Damage Prevention: contact 811 before any project, whatever its size; the call is free; the
one-call center notifies the utilities, which mark their lines.

## NEC 2017, Table 310.15(B)(16)

2017 National Electrical Code as posted by Public.Resource.Org to the Internet Archive's government-law collection
(https://archive.org/details/gov.law.nfpa.nec.2017), page images read in Chrome on 2026-12-22.

- Page 70-150: "Table 310.15(B)(16) (formerly Table 310.16)", 30 rows by six columns, 167 values. Every one equals the 2023 Table 310.16.
- Page 70-147: Table 310.15(B)(2)(a), correction factors based on 30 °C, equal to the 2023 Table 310.15(B)(1)(1).
- Page 70-148: Table 310.15(B)(3)(a), adjustment factors, equal to the 2023 Table 310.15(C)(1).
- The renumbering stands in NFPA's record of the 2020 cycle, 70_A2019_NEC_P06_FD_PrelimFR, pages 91 to 93: 310.15(B)(2) becomes 310.15(B),
  310.15(B)(3) becomes 310.15(C), and the new section 310.16 names Table 310.16.

src/lib/verified/nec-2017-table.ts compares all three tables cell by cell when the site is built.

## Searches

Google Keyword Planner, United States, English, December 2025 to November 2026, read in the owner's own account on 2026-12-22, nothing
saved or changed there. The volumes stand in research/kw/keyword-ledger.csv. "Conduit fill chart" (18,100 a month) and "conduit fill
calculator" (14,800) share one of eight results on Google, so each has its own page; the burial questions add up to about 8,550.

## The six questions of the Google policy check, for both new pages

1. Data of its own: the chart covers every raceway and insulation of Annex C with how full each cell is and how many of the wires may carry
   current; the burial page turns the table into the trench to dig for each conduit size.
2. Beyond the commonplace: wire areas proven against 7,504 counts; EMT's new column, the 2026 renumbering, Note 4's shallower depth.
3. One question each, answered at the top: how many wires fit; how deep to bury it.
4. Every number from a source above or calculated from one; gaps are named.
5. No variants: the calculator keeps "conduit fill calculator" and "conduit size", the garage page keeps the feeder.
6. Drawings and pickers a table cannot offer, to scale.
