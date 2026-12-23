# WSZ-057: wire color sources (/guides/wire-color-code)

Retrieved 2026-12-22 and 2026-12-23. Registry domains: nec-conductor-colors, nec-phase-colors, nec-high-leg, nec-cord-colors, phase-color-owners, niosh-2009-113, uh-switch-wiring, osha-1910-304, esfi-test-wires, iet-cord-colors, nema-nm-jackets, mfr-cerrowire-nm (new); mfr-southwire-nm and nec-2026-edition (extended). Data: data/verified/nec-conductor-colors-2023.json, phase-color-owners.json, house-wire-colors.json, nm-cable-southwire.json.

## NEC (2023 edition)

NFPA files at https://docinfofiles.nfpa.org/files/AboutTheCodes/70/, page numbers of the PDF.

| Section | Record | What it says |
|---|---|---|
| 200.6(A), (B) | 70_A2025_NEC_P05_PISubmittals p. 81 (input 180); 70_A2022_NEC_P05_FD_BallotFinal p. 24 (FR-8029) | Neutral up to 6 AWG white, gray, or three white or gray stripes all along on a color other than green; from 4 AWG up a white or gray marking around it at its ends will do |
| 200.6(D) | same | Neutrals of different systems in one raceway or box are told apart |
| 200.7(A), (C)(1), note | 70_A2025_NEC_P05_PISubmittals p. 85 (input 3643); 70_A2022_NEC_P05_FD_BallotFinal p. 28 (FR-8275) | White and gray are for the neutral; a cable's white wire may be hot once re-marked for good around the insulation in a color other than white, gray or green; in a switch loop only as the supply to the switch; gray may have been a hot wire in the past |
| 200.10(B) | 70_A2022_NEC_P05_FD_BallotFinal p. 31 (FR-8277) | The neutral's terminal is white or silver |
| 250.119(A), (B), (C) | 70_A2025_NEC_P05_PISubmittals p. 419 (input 3001); 70_A2022_NEC_P05_FD_BallotFinal p. 134 (FR-8200) | Ground bare, green or green with yellow stripes and for nothing else (three exceptions); from 4 AWG up stripped, colored or taped green; any insulated wire of a cable likewise |
| 210.5(C)(1), (2) | 70_A2025_NEC_P02_PISubmittals p. 67 (input 781), p. 68 (input 782) | Where a building has more than one voltage system, hot wires are identified by phase and system at every termination, connection and splice, the method documented or posted at the panel, not handwritten; no color named. Dc over 60 V, 6 AWG or smaller: red positive, black negative, or stripe, or print |
| 215.12(C), 230.56 | 70_A2025_NEC_P10_PISubmittals p. 77 (input 3061), p. 305 (input 85) | The same for feeders; the high leg at the service |
| 230.41, Exception | 70_A2025_NEC_P10_PISubmittals p. 250 (input 141, which reprints Article 230 from p. 245) | A neutral may be bare as part of a service cable assembly |
| 408.3(E)(1), (F)(1) | 70_A2025_NEC_P10_FD_PrelimFR p. 131 (FR-8946) | The high leg is phase B in panels; the caution label |
| 110.15 | 70_A2025_NEC_P01_PISubmittals p. 225 (input 755) | High leg orange or by other effective means wherever it is connected and the neutral is present |
| 310.6(C) | 70_A2022_NEC_P06_FD_BallotFinal p. 91 (FR-8344) | A hot wire is clearly told from the neutral and the ground; no color named |
| 400.22(C), (F), 400.23 | 70_A2022_NEC_P06_FD_PIResponses pp. 1025, 1026 (2020 text) | The neutral and the ground of cords; a cord whose insulation is its jacket and that has no separate ground may be green (400.23, and 250.119(A), Exception No. 2: "Type SPT-2, 2 conductor"). The First Draft of the 2023 cycle has six revisions in Article 400, none in these sections; its Second Draft touched 400.4 only; no 2026 input touches them |

## NEC (2026 edition)

- 110.15: Second Revision 7619 (70_A2025_NEC_P01_SD_PrelimSR p. 29): orange has to be visible at all splices and terminations; other means no longer replace it. The City of McKinney, Texas, lists it among the changes of the issued edition ("High-leg conductors must be orange").
- 200.7(A)(9): First Revision 8638 (70_A2025_NEC_P05_FD_PrelimFR p. 82), a white or gray neutral with one colored stripe other than green. The Minnesota Department of Labor and Industry's summary of the issued edition lists it under the new number (line 12).
- Numbers: 200.6 is 200.7 there (Minnesota's line 12) and 200.7 is 200.8: Second Revision 8332 (70_A2025_NEC_P05_SD_PrelimSR p. 16) prints the white wire rule as 200.8(C)(1), with the same content.
- 250.119(A): First Revision 8519 (70_A2025_NEC_P05_FD_PrelimFR p. 145) adds Class 4 cable to an exception; the colors stay.

## Who names phase colors

Seven documents, each opened: links, years and colors in data/verified/phase-color-owners.json. UFGS 26 20 00 (2.7.2.1, 2.7.2.2, p. 25); VA 26 05 19 (2.1 E, pp. 3 and 4); Chicago 14E-2-200, -210, -215 (colors by voltage to ground, no phase named); Tucson's amendments, Exhibit H (210.5(C)(1), 215.12, not required in homes); San Francisco 210.5(C)(1)(a) and 110.15 (high leg purple); Maryland 26 05 00, p. 2 (480/277 V: A orange, B brown, C yellow); Michigan DG260513, p. 5 for the hospitals (208/120 V yellow, orange, brown; 480/277 V red, blue, black) and p. 4 for the rest of the campus, which follows the custom.

"Custom" on the page means these seven, counted on the page: six of seven at 120/208 V, five of seven at 277/480 V. Many websites say the NEC gives the phase colors. It does not.

## Houses, cords, cable

- NIOSH 2009-113: p. 2 (most household wiring: black and red at 120 V, white at 0 V because it is connected to ground), p. 4 (a maintenance man took the fuse out of the black wire of a 277 V light and was killed stripping the white one, which a mistake had made hot), p. 48 (usual colors).
- University of Hawaiʻi Maui College, 5.6 Receptacle & Switch Wiring (CC BY 4.0): screws, switch loop, travelers, common terminal, 4-way switch. Its chapter 5.4 gives NM jacket colors that NEMA contradicts; nothing is taken from it.
- OSHA 29 CFR 1910.304(a)(1): neutral and ground distinguishable from all other conductors, no color named; its letter of December 18, 1997 says neither may share a color with any other conductor.
- ESFI Electrical Safety Workbook, p. 2: breaker off, then test black to box, black to white, white to box.
- IET Wiring Matters, March 2021: UK appliance leads since 1969 brown, blue, green and yellow.
- NEMA Bulletin 94 (2006, revised 2012): NM-B jackets by size since 2001, white 14, yellow 12, orange 10, none from 8 AWG up; neither the NEC nor UL 719 requires them.
- Southwire SPEC 10028 (updated October 7, 2025) and Cerrowire's CerroMax page: 14/3 blue (Cerrowire: light blue), 12/3 purple, 10/3 pink, 8 AWG and larger black.
- 208 V from the high leg to ground is worked out: 240 ÷ 2 × √3 = 207.8 (src/lib/calculations/high-leg.ts).

## Not used

- No primary source says which phase order is common in the whole country, so the page shows seven rules and says so.
- Old cloth-covered wiring, knob-and-tube and aluminum in houses: no source read.
- Thermostat, trailer, speaker and network cable colors: other trades, other pages.

## Gate before building (google-ai-content-policy)

1. Unique data: the code's own color rules read in NFPA's records, set apart from custom; seven owners' rules side by side with links; 96 answers by color and place from one tested table.
2. Beyond a general answer: that the NEC names no phase colors, that the University of Michigan's hospitals turn the custom around, that San Francisco's high leg is purple, what 2026 changes.
3. Intent: "what is this wire" is answered in the first sentence and by two menus.
4. Verified or left out: the list above; gaps are named on the page or left out.
5. No page variants: every color, "romex colors" and "3 phase colors" are sections of this one page.
6. Format: twelve wires led out of a conduit, to scale, that answer when tapped; three charts to save.
