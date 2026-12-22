# Voltage-drop provisions (WSZ-050, 2026-12-22)

Data: data/verified/nec-voltage-drop-rules.json. The 2017 provisions, Chicago, ASHRAE 90.1-2016, Title 24 and ABYC come from
voltagedropcalculator.org's registry (read 2026-10-19 to 2026-11-15); the 2023 branch-circuit note is new.

## The 2023 branch-circuit note (closes a gap on both sites)

NFPA, 2023-cycle Second Draft of Code-Making Panel 2, **Second Revision No. 8042-NFPA 70-2021**, Section 210.19 [excluding any
sub-sections], submitted Oct 19, 2021, page 48 of 88:
https://docinfofiles.nfpa.org/files/AboutTheCodes/70/70_A2022_NEC_P02_SD_SRStatements.pdf
The note stands under 210.19 itself, before (A): branch-circuit conductors sized to keep the drop at the farthest outlet to
3 %, with at most 5 % on feeders and branch circuits together, provide reasonable efficiency of operation. It points to
215.2(A)(2) Informational Note No. 2 for feeders.
Cross-check: 215.2(A) Informational Note No. 3 of the 2023 edition, as NFPA's 2026-cycle Public Inputs 472 and 1824 print it
(70_A2025_NEC_P10_FD_PIResponses.pdf, pages 41 and 43 of 533), reads "See 210.19, Informational Note for voltage drop for
branch circuits." The note has no number there, as in SR-8042. Rendered as 2023 NEC under D-09.

## 2017 edition (Public.Resource.Org scan, full text)

- 90.5(C): informational notes "are informational only and are not enforceable as requirements of this Code".
- 210.19(A)(1) Informational Note No. 4 (branch circuits) and 215.2(A)(1) Informational Note No. 2 (feeders): 3 % and 5 %.
- 310.15(A)(1) Informational Note No. 1: the ampacities "do not take voltage drop into consideration".
- 647.1, 647.4(D)(1) and (2): separately derived 120 V line-to-line, 60 V to ground systems for sensitive electronic equipment:
  1.5 % on a branch circuit and 2.5 % in total for fixed equipment; 1 % on branch circuits supplying receptacles, with the
  load taken as 50 % of the branch-circuit rating, and 2.0 % in total for cord-connected equipment.
- 695.7(A) and (B): fire pumps: 15 % below normal at the controller's line terminals while the motor starts (an exception for
  emergency-run mechanical starting), 5 % below the motor's rating at the load terminals at 115 % of full-load current.

## Outside the NEC

- Chicago, 14E-2-210 and 14E-2-215 (Municipal Code): 3 % on branch circuits, 3 % on feeders, 5 % in total, mandatory.
- ANSI/ASHRAE/IES 90.1-2016, Addendum c (U.S. DOE's determination): 5 % on feeders and branch circuits together, in place of 2 %
  and 3 % apart.
- California Title 24, Part 6 (2025), §130.5(c): 5 % together, except drops the California Electrical Code permits in 647.4,
  695.6 and 695.7.
- ABYC E-11, as ABYC's own page states it: 3 % on critical circuits, 10 % on the others.

## Not verified

The values of 647.4(D) and 695.7 in the 2020, 2023 and 2026 editions; the note numbers in the 2020 edition; the 2026 edition's
final numbering of the feeder note (its First Draft moves 215.2 to 215.4).
