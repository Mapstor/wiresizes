---
name: WireSizes
description: Wire gauge charts, NEC table values and calculators, drawn in ink and cut copper on white
colors:
  ink: "#111111"
  paper: "#ffffff"
  copper-light: "#f3c193"
  copper: "#d6904f"
  copper-dark: "#a95a26"
  copper-rim: "#6b3112"
  copper-glint: "#ffe2c4"
  copper-label: "#2a1205"
  copper-line: "#b0571f"
  copper-deep: "#8a3d10"
  graphite: "#2b2b2b"
  caption-gray: "#3d3d3d"
  muted-gray: "#555555"
  rule-strong: "#8f877f"
  hairline: "#ebe7e2"
  aluminum-blue: "#2f6aa3"
  chart-copper-light: "#c8803f"
  edition-dark: "#2b2826"
  edition-mid: "#57514c"
  edition-light: "#a39b93"
  connector-gray: "#c4bdb5"
  row-tint: "#f4f1ed"
  column-tint: "#f9f7f4"
  marked-row: "#f5e3d3"
typography:
  display:
    fontFamily: "Archivo, Arial, sans-serif"
    fontSize: "96px"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "-0.04em"
  display-sub:
    fontFamily: "Archivo, Arial, sans-serif"
    fontSize: "31px"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Archivo, Arial, sans-serif"
    fontSize: "46px"
    fontWeight: 800
    lineHeight: 1.04
    letterSpacing: "-0.035em"
  headline-phone:
    fontFamily: "Archivo, Arial, sans-serif"
    fontSize: "34px"
    fontWeight: 800
    lineHeight: 1.04
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Archivo, Arial, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  lead:
    fontFamily: "Archivo, Arial, sans-serif"
    fontSize: "19.5px"
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: "Archivo, Arial, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.65
  caption:
    fontFamily: "Archivo, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Archivo, Arial, sans-serif"
    fontSize: "13.5px"
    fontWeight: 600
    lineHeight: 1.25
  figures:
    fontFamily: "Azeret Mono, ui-monospace, monospace"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.375
  control:
    fontFamily: "Azeret Mono, ui-monospace, monospace"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.25
rounded:
  none: "0px"
  control: "6px"
spacing:
  gutter-phone: "16px"
  gutter-tablet: "24px"
  gutter-desktop: "32px"
  cell-x: "14px"
  cell-y: "6px"
  block: "56px"
components:
  link:
    textColor: "{colors.ink}"
  link-hover:
    textColor: "{colors.copper-deep}"
  nav-link:
    textColor: "{colors.ink}"
    padding: "8px 0"
  menu-button:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "8px"
  consent-button:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "8px 16px"
  consent-button-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  table-header-cell:
    textColor: "{colors.graphite}"
    typography: "{typography.label}"
    padding: "10px 14px"
  table-cell:
    textColor: "{colors.ink}"
    typography: "{typography.figures}"
    padding: "{spacing.cell-y} {spacing.cell-x}"
  source-line:
    textColor: "{colors.muted-gray}"
    typography: "{typography.caption}"
---

# Design System: WireSizes

## Overview

**Creative North Star: "The Cut Conductor"**

The look is a reference sheet you could hold up to a spool of wire. Every drawing is the wire itself: the cut end of a solid copper conductor, drawn at its true size from the site's diameter data, so the picture proves the number next to it. The AWG chart opens with all 44 gauges as cut copper ends wound into a spiral, each one gauge step smaller than the last.

The feel is exact, plain and warm. Exact, because every figure sits in a ruled table with its source line under it and every drawing is to scale. Plain, because nothing is decorative: no cards, no shadows, no icons, no tinted panels, just ink type on white separated by ruled lines of different weights. Warm, because the one color is the copper of the conductors themselves, and it shows up only where copper belongs: the drawn wire, the underline of a link, the text selection.

Type does the hierarchy. A very large, tightly set Archivo H1 runs across the top of the page; headings are heavy and short; prose sits at a reading measure; figures in tables are set in Azeret Mono so columns line up digit for digit.

**Key Characteristics:**
- Ink on white with cut copper as the only color; in charts, Aluminum Blue marks aluminum and nothing else.
- Drawings built from real data at true scale, never illustrations.
- Ruled tables: a double rule on top, a stronger line every five rows, a heavy closing rule.
- A source line under every table and drawing.
- Flat surfaces; depth comes from the weight of a rule, never from a shadow.
- One clear moment of motion per drawing, off under reduced motion; a chart's marks grow in as it scrolls into view.
- A followed link opens the next page at its top, and Back returns to the old place, both at once; only a jump within a page glides.

## Colors

One metal on paper: ink for words and rules, white for the ground, and a cut-copper family that belongs to the conductors.

### Primary
- **Cut Copper** (copper): the face of every drawn conductor, lit from the top left from Copper Light through Copper to Copper Dark. Used only in drawings of wire.
- **Copper Light** (copper-light) and **Copper Dark** (copper-dark): the two ends of the conductor's face gradient (top left to bottom right).
- **Oxide Rim** (copper-rim): the thin outline of each conductor, so discs that touch stay distinct.
- **Glint** (copper-glint): the inner ring just inside the rim of larger discs.
- **Copper Shadow Ink** (copper-label): gauge labels printed on the copper face; about 7:1 against the face's middle tone.
- **Cut Aluminum** (#f2f6fa through #bccbd9 to #7f98b0, rim #36536f): the face of a drawn aluminum conductor, a silver with the hue of Aluminum Blue, lit like the copper. Only beside a copper conductor at the same scale (the copper and aluminum guide, the chart pictures) or in the cross-section of an aluminum cable.
- **Copper Line** (copper-line): the underline of every link, 2 px thick. Never used for text.
- **Deep Copper** (copper-deep): link text on hover.

### Neutral
- **Ink** (ink): all text, headings, the heavy rules (table heads and closes, section and figure rules, the footer's top rule), and the focus outline.
- **Paper** (paper): the only page ground, including header and footer.
- **Graphite** (graphite): table header text.
- **Caption Gray** (caption-gray): figure captions and the text under drawings.
- **Muted Gray** (muted-gray): bylines, source lines, labels in definition lists; 7.5:1 on white.
- **Strong Rule** (rule-strong): the line under every fifth table row.
- **Hairline** (hairline): row lines, section dividers, the header's bottom line, chart gridlines and the 100 % track behind a percent bar.
- **Row Tint** (row-tint) and **Column Tint** (column-tint): the row and the column under a mouse in a ruled table; opaque, so the fixed first column still covers what scrolls under it.

### Chart colors
Charts take their colors by the job the color does, and every set was checked with the dataviz palette validator against white.
- **Copper and Aluminum Blue** (copper-dark, aluminum-blue): the two metals, wherever a chart compares them (the resistance line, the copper-beside-aluminum chart, the bars in the homepage table). The pair passes the colorblind and normal-vision checks.
- **Temperature ramp** (chart-copper-light, copper-dark, copper-rim): the 60, 75 and 90 °C columns, light to dark in one copper family, because the columns are ordered.
- **Edition ramp** (copper-dark, edition-dark, edition-mid, edition-light): the newest NEC edition in copper, older editions in grays, darker for newer; all pairs at least 15.8 apart for normal vision and 10.3 for colorblind readers. The lightest gray is 2.7:1 on white, so every tile names its state and a table on the same page lists each one.
- **Connector Gray** (connector-gray): the line joining a pair of dots.
- **Neutral bars**: a single series of bars (the adjustment percents) in Edition Mid, so copper keeps its meaning.

### Insulation colors
What a wire or a cable jacket is really wrapped in, for drawings of wires and nothing else (`src/lib/insulation.ts`): black #211f1e, red #c4262b, blue #2457a6, light blue #86bfe6, brown #7a4825, orange #f07c18, yellow #f5ca15, purple #70419b, pink #ee86ac, white #fdfcfa, gray #9a9896, green #1b8748 (with a #f7d61f stripe for green and yellow). Each has a rim, a darker step of itself, so white and yellow hold on white paper, and a lighter rim for ink ground.

### Named Rules
**The One Metal Rule.** Copper is the only accent color in a page's text, links and drawings. It appears as drawn conductors, link underlines, the text selection (Cut Copper at 30 %) and a marked table row (Marked Row, Cut Copper at 25 % on white), never as a background behind prose or controls, and no second accent joins it outside charts.

**The Material Color Rule.** In a chart, a series that stands for a metal wears that metal's color: copper for copper, Aluminum Blue for aluminum or copper-clad aluminum. Aluminum Blue appears nowhere else on the site; every other chart color is copper or a gray from the ramps above, and text in a chart stays ink or Muted Gray.

**The Measured Copper Rule.** Outside charts, a copper disc always stands for a real conductor at a stated scale (diameter in inches from the data times a fixed pixels-per-inch). Copper circles are never ornament; in a chart a 10 px copper dot marks one copper value on an axis.

**The Insulation Rule.** Insulation and cable jackets wear their real color, and only as a drawn wire or cable: never as text, a background, a key or a rule. The color's name always stands beside it in words, so nobody has to see it to read the page. Copper stays the only accent everywhere else (The One Metal Rule).

## Typography

**Display Font:** Archivo (with Arial, sans-serif)
**Body Font:** Archivo (with Arial, sans-serif)
**Label/Mono Font:** Azeret Mono (with ui-monospace, monospace)

**Character:** Archivo is a grotesque with real weight at 800 and clear, upright figures; it carries headlines and prose alike. Azeret Mono is a monospace with plain zeros, used only for figures in tables, where columns must line up.

**Files:** two, one per family, for every page: variable weights, cut down to the characters the site prints (`scripts/build-fonts.py`), served from our own domain, preloaded, with fallbacks of the same width so nothing moves when they arrive. A character outside the set needs a rebuild, not a third file.

### Hierarchy
- **Display** (800, 96 px on desktop, 76 px from 640 px, 54 px on phones and down to 40 px on a 320 px screen, so a long word fits; line height 0.92; tracking −0.04em): the H1's main line only, across the full width of the page.
- **Display sub** (500, 31 px, 23 px on phones; line height 1.15): the second line of the H1, after a colon kept for screen readers.
- **Headline** (800, 46 px, 34 px on phones; line height 1.04; tracking −0.035em): section headings (H2).
- **Title** (800, 22 px; line height 1.25; tracking −0.02em): H3s: a gauge's name, a question, a rule's heading word.
- **Lead** (400, 19.5 px, 18 px on phones; line height 1.6): the answer at the top of the page, its first sentence in bold.
- **Body** (400, 17 px; line height 1.65): prose, at most 35rem wide (about 70 characters a line).
- **Caption** (400, 15 px; line height 1.55): figure captions, definition lists, notes under tables.
- **Label** (600, 13.5 px; line height 1.25): table column headers, right-aligned over their figures.
- **Figures** (Azeret Mono 400, 14 px; the row label 600 at 14.5 px): every number inside a ruled table.

### Named Rules
**The Two Voices Rule.** Archivo speaks and Azeret Mono counts: inside ruled tables every figure is Azeret Mono; everywhere else, numbers included, the text is Archivo.

**The Measure Rule.** Prose stops at 35rem; tables, drawings and the H1 use the full width.

## Layout

A centered container with 16 px gutters on phones, 24 px from 640 px and 32 px from 1024 px, up to 1280 px wide. The header is sticky: 64 px tall with a hairline under it; in-page jumps land headings 80 to 96 px from the top so they clear it.

On the AWG chart the H1 runs across the top. Below it, from 1024 px, the answer sits in a 330 px column beside the drawing; from 1280 px the drawing's caption takes its own 230 px column at the right, and below 1280 px it drops under the drawing. Under the hero a hairline opens the body: the content column beside a 17rem guides column from 1024 px, 48 px apart; on phones the guides column follows the content.

**The Byline Last Rule.** "By Marko Visic, BSc Physics · Updated …" is the last line of a page, under its sources and a hairline, in Muted Gray at 15 px. The top of the page goes to the title, the answer and the tool.

**The Table First Rule.** On the two reference pages, the AWG chart and Table 310.16, a reader below 768 px came for the table: after the H1 and the answer comes the main table's section, then the drawing, then the page list, then the rest. The HTML keeps its order (the answer, the drawing, the page list, the table) and the move is made with `order` while the page's wrappers step aside (`display: contents` on plain divs only), so screen readers and every width from 768 px read the page as before. No other page moves its table.

Pages without a drawing of their own (the hubs, About, Contact, the legal pages, Methodology) keep the H1 across the top and set their text in one 35rem column under it; on the homepage the copper spiral takes the place of the AWG chart's. Sections are 56 px apart. Tables keep the full content width. Below 640 px their cells close up to their contents, headers of a group share a row, and a unit that every cell of a column repeats moves to the header (`unitFromSm`), so a table fits a 390 px screen; one that can't scrolls sideways inside its own frame, the first column staying in place, and shows that it goes on: its right edge fades to white with an ink chevron until the last column is in view. Gauge entries sit in two columns from 768 px, each a 96 px drawing column beside the values. Breakpoints: 640, 768, 1024 and 1280 px.

## Elevation & Depth

The system is flat. There are no shadows at all. Depth and grouping come from the weight of lines alone, in four steps: the hairline (1 px), the strong rule every fifth table row (1 px), the ink rule (2 px) that opens a figure caption, the table of contents, the source list and the footer, and the double rule (3 px) that heads a table.

### Named Rules
**The Flat Sheet Rule.** Nothing floats. If two things need separating, a rule separates them; if a thing needs emphasis, its rule gets heavier.

## Shapes

Square corners everywhere: tables, sections, the footer, chart tiles. Circles appear as conductors and, in charts, as 10 px data dots. The phone menu button is the single rounded control (6 px corners, hairline border). A chart bar has one rounded end: the value end, at a 4 px radius; its baseline end stays square.

## Components

### Buttons
Plain and quiet; the site's buttons are controls, not calls to action.
- **Shape:** gently rounded (6 px), hairline border.
- **Menu button:** white with an ink icon, 8 px padding; its border turns ink on hover. Its label reads "Open menu" or "Close menu" for screen readers.
- **Consent buttons:** white with a 1 px ink border, 8 by 16 px padding, Archivo 600 at 15 px; on hover they fill with ink and the text turns white. The banner itself is white over a 2 px ink rule at the bottom of the screen.
- **Focus:** a 2 px ink outline, 3 px from the element, on every focusable element in the body of a page in the look (the header and footer still show the browser's own focus ring).

### Navigation
- **Header:** the WireSizes wordmark in Archivo 800 at 24 px, ink, Deep Copper on hover; the section links in Archivo 500 at 16 px, ink, underlined in Copper Line (2 px, 6 px below the baseline). Phones: the same links stacked at 18 px behind the menu button; a tap outside the menu, Escape or a link closes it.
- **Guides column:** the headings "Guides" and "Calculators" in Archivo 800 at 20 px, the group names in Archivo 600 at 14 px in Muted Gray, links underlined in Copper Line, the open guide in bold ink without an underline. On phones, where the column follows the content, a 2 px ink rule opens it.
- **Footer:** white, a 2 px ink rule on top, five link groups, the site pages, the trademark notice and the disclaimer; links underlined in Copper Line at 1 px, 2 px on hover.

### Links
Every link is underlined: ink text, a Copper Line underline 2 px thick and 3 px below the baseline, Deep Copper text on hover. Color alone never marks a link.

### Ruled Table (signature)
The reference table. A caption in Archivo 600 at 16 px above it. A 3 px double ink rule on top; column headers in the label style, right-aligned, over a 1 px ink rule; rows with hairlines, every fifth row with the strong rule; figures right-aligned in Azeret Mono with 14 px by 6 px cell padding; the first column (the size) left-aligned, semibold and fixed while the rest scrolls; a 2 px ink rule closes it. A missing value is a dash hidden from screen readers plus the words "no value" for them. Under the table, a source line.
- **Reading aid:** under a mouse, the row takes Row Tint and its column Column Tint, so a figure can be followed across or down. A click or a tap on a row marks it in Marked Row until it is clicked again or Escape is pressed; the mark stays while the table scrolls sideways. A click that ends a text selection, or lands on a link, marks nothing. Headers never change.

### Text Table
A reference table of words instead of figures (TextTable): Archivo 15 px, left-aligned, the same double rule on top and 2 px close, cells that wrap. Below 640 px each row becomes a block, its name first at 17 px and every value behind its column name in Muted Gray, so nothing scrolls sideways.

### Figure
A drawing with its caption: no frame or panel; the caption sits under the drawing after a 2 px ink rule, in the caption style, at most 40rem wide. Schematic drawings (conductors in a raceway, a chain of correction factors, charts of counts, timelines) are drawn in ink and grays with square corners; copper is kept for conductors drawn to scale.

### Source Line
"Source:" and each source's short name from the registry, in 14 px Muted Gray, directly under a table or inside a figure caption. Every table and every drawing carries one; a chart picture has it printed on itself.

### Charts
A chart sits in a Figure (caption, 2 px ink rule, source line) next to the ruled table that holds its numbers, so nothing depends on reading the picture.
- **Form follows the data's job:** a line on a logarithmic scale for resistance across all gauges; dots joined by a line for copper beside aluminum at each size; step lines for correction factors by temperature band; bars on a light 100 % track for adjustment percents; a tile map, one square per state, for editions; bars for counts; thin bars inside a ruled table for a column of amperes. Never a pie, a dual axis or a gradient fill.
- **Anatomy:** no frame or panel. Gridlines in Hairline, tick labels and axis titles in Archivo 13 px Muted Gray. Two or more series get a legend at the top left (10 px dots or 18 px line keys, Archivo 14 px ink); a few direct labels carry the story (the last value, a bracket over a ratio), never a number on every point.
- **Marks:** 2 px lines; 10 px dots with a 2 px white ring so neighbors stay apart; bars up to 24 px thick; tiles with a 2 px white gap (1 px on phones) and their state code in Archivo 700, white on dark tiles and ink on light ones.
- **Text:** at least 13 px on screen at every width; a chart wider than a phone gets its own narrow drawing (288 px) below 768 px (640 px for the tile map and the counts), swapped by visibility and size, never by display. A 720-unit drawing whose column can be narrower than that (beside a form, or beside a guide's opening) gets `.fit-text` on its wrapper: the text grows as the column narrows, so it still reads at 13 px in 512 px, and a label that then has no room carries `.fit-spare`. A phone drawing wider than 288 units takes its text size from `phoneText()`.
- **Hover:** pointing at a mark shows its values in a white box with a 1 px ink outline and no shadow. On a touch screen a tap shows the same box until the next tap.
- **Motion:** tied to the scroll. As a chart comes into view, its lines draw from the first point, bars grow from the baseline and dots and tiles appear, through CSS scroll-driven animation with no script. Every motion starts as its mark enters at the bottom of the screen and is finished within the bottom fifth to third of it (bars first, on an exponential ease-out, since a bar's length is its value), so a chart at rest shows true values. Browsers without scroll timelines, and readers who ask for reduced motion, see the finished chart.
- **Shaded chart** (voltage drop chart): a ruled table whose cells carry the band of their value: within the notes' first figure on a copper tint (#efd8c5, ink at medium weight), up to the second on a pale one (#faf1e9), above on white in gray (#5a5a5a); a current the wire may not carry is hatched and holds no figure. The reading aids are off there; the chosen cell takes a 2 px ink outline and a sentence above the chart reads it out.
- **Table bars:** under each figure in an ampere column, a 5 px bar on a fixed track (44 px on phones, 88 px from 640 px) that ends under the figure, so every column in the table shares one scale.

### Chart Picture
A page's chart as one PNG to save, print or find through image search (32 on 29 pages, drawn by `npm run charts` from the same data as the tables). It is a finished object, not a panel of the page: this is the one place where ink becomes a ground.
- **Layout:** 1600 by 1200 px. Left, an ink panel 640 px wide with the title in Archivo 800 at up to 112 px, one line of what it covers, a drawing and wiresizes.com over a white rule; right, one or two ruled tables on white, notes, and the source line at 16 px.
- **Drawing:** conductors cut across at one scale, Cut Copper and Cut Aluminum. Where a page has none to draw (motors, kVA, kW, box volumes), a second table, the formula or bars take its place. The practice test's cheat sheet shows the test itself, its panel on white.
- **Tables:** the Ruled Table; a drawn wire stands on its own axis left of its size. The figures that decide the answer sit on Marked Row (#f5e3d3) in bold, and a note says what the mark means. A long list keeps its groups as headings inside the table, Archivo 800 over an ink rule, with its figures in Archivo 800 as on the page (the cheat sheet's 35 numbers).
- **On the page:** after the table it repeats, the width of the column, a 1 px hairline round it, then the caption under the 2 px ink rule: "The … chart as one picture, sources included. Open it full size or save it." The table stays the readable version, above all on a phone.
- **Drawing alone** (public/drawings, 1200 by 630 px): the same wires on ink without a word, for sharing tags and structured data; the 40 to 200 A guides add the ground wire, which tells one rating from another; the practice test's is its panel with nine breakers on and one tripped. Every other page shares the site card: the name in Archivo 800 beside the Copper Spiral.

### Calculator
A calculator is a form on the page, not a card: a 2 px ink rule above it, no frame, no fill.
- **Fields:** the label in Archivo 600 at 15 px above the control; a hint in Muted Gray at 14 px below it. Inputs and selects are 44 px tall, white, with a 1 px Strong Rule border and 6 px corners; their text is Azeret Mono at 16 px (Control), the size below which phones zoom into a field. A menu of names (a conduit, a welder) takes Archivo instead, which is narrower, so a long name isn't cut off on a phone (`words`). An invalid field takes a 2 px ink border, and its message replaces the hint in ink at 14 px, semibold.
- **Choices:** a short set of options (copper or aluminum, ft or m, °C or °F) is a row of segments inside one 1 px ink border; the chosen segment is filled with ink and its text turns white.
- **Buttons:** Calculate is the one filled control on the page: ink, white text, 44 px tall, 6 px corners, Archivo 600. Reset, the quick values (20 °C, 75 °C), Copy link and Print are white with a 1 px ink border and fill with ink on hover.
- **Result:** appears as soon as a change to the form gives a valid answer, a quarter of a second after the last keystroke, and follows every later change, under its own 2 px ink rule. Calculate does the same and brings the answer into view: to the top of the screen on a phone, only as far as needed on a wider one, where the form stays in sight. A 15 px label says what was calculated; the main value follows in Azeret Mono at 34 px (46 px from 640 px); then one ruled table of the values side by side, short paragraphs that explain each number, the result chart, the assumptions with a link to the methodology, and the next pages. From 1024 px it stands in two columns: the answer, its values and the buttons on the left, how it was worked out on the right, so a laptop shows both at once (`RESULT_SPLIT`); a result that opens with panels keeps them across the page, with the steps on the left and the note and buttons on the right (`RESULT_STEPS`). Phones and tablets keep one column in the same order. Calculated values keep the significant figures of their source, and a worked sum says ≈ where its rounded factors don't give the shown result. While an input is empty or out of range, the last answer stays and a status line above it says it is for the earlier inputs. Under the result: "Change the inputs", which goes back to the form without opening a keyboard, then Copy link and Print.
- **Result on a wide screen** (voltage drop calculator): the answer, its sentence and the run drawing in the left half, the table and the result chart in the right; under them the working on the left and the wire, the assumptions and the buttons on the right (`RESULT_STEPS`), so no half of the page stands empty. The answer may carry two companions beside it (the voltage left at the load, the size to use) in Azeret Mono at 22 to 26 px, a hairline between them, never in boxes.
- **Run drawing:** the supply voltage as a level ink line, the voltage on the wire falling to the load in the metal's color, the notes' percents (or the reader's target) as dashed lines, and the distance where the drop crosses each. The line draws once in 0.9 s, then its labels appear (none under reduced motion).
- **Result chart:** one bar per nearby size on a shared scale, each value in its own right-aligned column; the chosen size in its metal's color (The Material Color Rule), the others in Strong Rule. The bars grow once, in 0.7 s, when the result appears (none under reduced motion).

### Cut Conduit (conduit fill calculator and chart)
A conduit cut across with the reader's own wires lying in it, all to scale: the wall in steel gray, or a lighter gray for plastic, at the maker's outside diameter; the inside at the diameter the NEC's areas stand for; each wire at the diameter its Annex C counts give, insulation in near-black, the conductor in Cut Copper, or in a pale gray for aluminum. Wires rest on the bottom as they would in the pipe. A flat cable is drawn flat, inside the thin circle the NEC counts it as; on the chart, wires there is room for but no current for are outlines. No text inside the drawing: the count and the percent stand beside it in the page's type. Motion: the wires drop in one after another, once, and none under reduced motion.

### Buried Run (conduit burial depth guide)
The ground cut open along a trench, one column for each place of Table 300.5(A) from the house to the street, with the conduit stepping down and up to the cover each one asks for. Depths and the conduit are to scale (8.6 px an inch, 7 px on phones), what stands on the ground is not: a table, a car and a truck in ink. The soil is a warm near-white with pebbles, the only tinted ground on the site; the chosen place is a column in Marked Row, its depth in Archivo 800. The conduit is cut open too, so the copper shows in it; a cable lies in the soil by itself. Another choice moves the run to its new depths in one motion, and the wire is pulled through once as the drawing appears; both are still under reduced motion. Phones get five places instead of six, swapped at 768 px.

### Dressed Wires (wire color code)
Twelve wires led out of a conduit and bent at right angles the way an electrician dresses a panel: 12 AWG THHN from trade size 3/4 EMT, diameters to scale (132 px an inch, 92 on phones), each in its insulation down to a stripped copper end; the bare one is copper all along. The outermost wire turns out first, so none crosses another. The wires a place normally has hang at full length, the others are pulled back 32 px, the chosen one comes down 20 px further in a column of Marked Row. Under each stands its name, and under the usual ones their job: at 16 px and more on a wide screen, turned upright on phones, where the drawing swaps at 640 px. A tap on a wire picks it; the two menus beside the drawing do the same for everyone. Another choice slides the ends and the column to their places in one motion; the wires come out of the conduit once as the drawing appears; both are still under reduced motion.
- **Wire Chip:** a 40 by 14 px piece of wire, or of cable jacket with round corners, before a color's name in a table: insulation with its rim, a stripped end in Cut Copper. Where a cell lists three phases, the three chips stand in a row over their names.
- **Cables cut back and tape** (the same page): NM-B cables with their jackets cut back over the wires inside (seven, six on phones), and neutrals and grounds colored all along or taped at the end, widths to scale.
- **Opening:** from 1280 px the answer stands at the right of the H1, bottom lines level, so title, answer, menus and drawing fit on a laptop's first screen.

### Wire Lineup (guides by breaker size)
What to buy for a breaker, standing side by side at one scale: Romex with its jacket cut back in its real color, single wires out of their conduit (colored through 6 AWG, black with tape above it), aluminum SER cable with its stripes, and the size people often take that is too thin, crossed out in ink. Diameters from Southwire's sheets, NEC Annex C and Table 8; 40 to 128 px an inch, the same for every wire in one drawing. Under each stand its shelf name in Archivo 800, the kind of cable, its amps and one short note ("at 75 °C", "house service", "too thin"). Four at 720 px, three at 358 px, swapped at 640 px. The wires come out of their jackets once as the drawing appears (none under reduced motion).
- **Opening:** the answer as one bold sentence in the words people search with ("A 50 amp breaker needs 6 gauge copper wire in Romex cable."), then what to buy by kind of cable as a ruled table with the amps under each size. From 1024 px they fill the left 27rem, and the drawing with how far each size runs under it the right, so all the answers share a laptop's first screen and neither side stands empty. Phones get the answer, the drawing and the table, in that order; the distances wait in their own section.

### The Panel (electrician practice test)
A test drawn as the panel its questions are about: one breaker for each question, in two columns, its topic on it, odd numbers left and even ones right, the main breaker on top with the score. A right answer switches its breaker on (ink, handle to the middle) and its wire comes alive, black or red by the row as the two hot legs feed a real panel; a wrong answer leaves the handle halfway, as a tripped breaker does, in a thick ink outline; a skipped one stays off in gray. The current question sits on Marked Row. The wires run down the two gutters, one lane each, and thin to a line when fifty questions share them. The panel is 360 px wide beside the question from 1024 px; below that the same buttons are one row of ten small breakers, handle up for on, and a test of 25 or 50 shows the ten around the current one. Rows are 46, 31 or 22 px high for 10, 25 or 50 questions. A handle moves in 0.25 s and a wire comes in once in 0.6 s, both on an exponential ease-out (none under reduced motion).
- **Answers:** four outlined boxes, two abreast from 640 px, letter in Azeret Mono. After a choice the right one stands on Marked Row in a 2 px ink outline, the reader's own keeps the outline, and each wrong one says which mistake leads to it. Wire sizes show their cut end, all four at one scale, in the metal's color.
- **Exam drawings:** what a booklet prints beside a question, from the question's own numbers: a nameplate and an air conditioner's plate as ink outlines with four screws, resistors on a supply, cables with their jacket color entering a box, conduits at a pull box, a run from the panel. No drawing gives the answer away.
- **On paper:** a white exam sheet with lines for name, date and score, the questions with their drawings, then the answers with their working in two columns on a page of their own.
- **Worked problem:** the question, its drawing and its four answers in the open; the answer and its working in a fold under a chevron, so a reader can try first. All of it is in the page's HTML.

### Metal Swap (copper and aluminum guide)
A slider over the copper sizes, 44 px high to the touch: a 2 px ink track, a 22 by 30 px ink handle with a 4 px white gap around it, the sizes under it in 13 px (eight of them on a phone, the chosen one in ink). It stands beside the page's opening paragraph from 1024 px, with the answer in a sentence under it. Below, three columns: the copper, the aluminum with its rating, the aluminum that loses no more voltage, each as a stranded cut end with every strand drawn, diameters and strand counts from NEC Chapter 9 Table 8, one scale for all three, a dashed ink ring for the copper's size on the aluminum. Their figures stand under them in Azeret Mono with 6 px bars in the metal's color, one scale per row. The row of conductors is only as high as the largest of the three. Conductors, row and bars change in 0.35 s on an exponential ease-out (none under reduced motion).

### Night Run (landscape lighting calculator)
The one dark drawing on the site, because light can only be drawn against dark: an ink ground, square corners, no frame. The cable leaves the transformer at its voltage and falls to every light in Cut Copper, 1.6 to 7 px thick with its share of the current; each light hangs at the height of the voltage it gets, a white 9 px dot in a glow of Glint. The reader's lowest voltage is a dotted line in Connector Gray, and a light under it is drawn as a ring without a glow. White labels at 13 px or more stand up and to the right of a light, where the falling cable never passes; as many lights carry one as have the room, the last always. The scale starts at the same place for every wire size, so a thicker cable lifts the whole string. It stands beside the fields from 1024 px and above them on phones, and follows them from the start; lights and cable move to their new heights in 0.55 s on an exponential ease-out, and short glints run along the cable, faster where it carries more (none under reduced motion). Nothing else on the site takes a dark ground.
- **Wiring sketches:** five plans of the same lights beside their figures in a ruled table: the transformer an ink square, the lights white rings, the cable in Copper Line. Schematic, eight lights at most.

### Voltage Stairs and Current Branches (resistor calculator)
A circuit as two pictures of one idea. In series the voltage goes down a stair in Copper Dark, 6 px (4 px on phones), level along the wires and falling across each resistor, whose ink zigzag stands under its step and is as wide as its share of the ohms; the drop is written at the step in Archivo 800. In parallel the wires make a ladder, 1.6 to 12 px thick with their share of the current, and every ink zigzag reaches from the top wire to the bottom one. An ink dot follows the current down the stair, glints run along the branches (none under reduced motion). A label that would touch another is left out, the largest value first; the table under the drawing has them all. Beside text the narrow drawing stands alone (`alone`).

### Pairs (`LOOK_PAIR`)
Two to four short paragraphs, or the questions of a page, stand two abreast from 768 px in the 56rem column, about 50 characters a line, so a wide screen isn't half empty. One column on phones, in the same order.

### Formula Board (voltage drop formula)
The formula as a line of terms at 38 to 70 px in Archivo 800, each with the reader's value in Azeret Mono and its meaning in Muted Gray under it, the operators in gray (#8a8178); the wire's own term wears its metal's color. The fields stand above it in one row from 1280 px and wrap below. Under 768 px the formula keeps one line at 21 to 34 px and its terms become a ruled list that ends in the answer. The terms rise in one after the other as the page opens, 80 ms apart (none under reduced motion). Root signs in a formula come from Archivo (`FormulaText`): the figures font draws them too small to tell √3 from v3.

### Gauge Entry
One gauge per entry: a 96 px square column holding its conductor drawn at 200 px per inch, the gauge as a title, then a definition list (diameter, area, resistance, one row per ampacity column) in 15 px with tabular figures and Muted Gray terms, and a note when the code limits the size. A hairline above each entry.

### Copper Spiral (signature)
All 44 AWG sizes from 4/0 to 40 as cut conductors at one scale (455 px per inch on screens 640 px and wider, 268 px per inch below), each placed one 45° step further along a logarithmic spiral that shrinks by the same ratio as the gauges, so neighbors touch. Labels in Copper Shadow Ink at 13 px or more on screen (14 px in the narrow version, which may shrink to 94 % at 320 px). Motion: each disc grows in from nothing in 0.5 s on an exponential ease-out, 55 ms after the one before, starting with 4/0; from 3.4 s a soft highlight passes across the discs and repeats every 6 s. Reduced motion shows the finished spiral. The wide and narrow drawings swap with visibility and size, never with display. On the AWG chart a disc is a way into the table: a click scrolls to that gauge's row and marks it, and under a mouse the disc's outline turns ink; the homepage spiral stays a drawing.

## Do's and Don'ts

### Do:
- **Do** underline every link in Copper Line (2 px, 3 px offset) over ink text.
- **Do** draw conductors from the data at a stated pixels-per-inch, so the drawing proves the number.
- **Do** put a source line under every table and every drawing.
- **Do** keep text in drawings at 13 px or more on screen at every width; give a wide drawing a narrow version below 640 px rather than shrinking it.
- **Do** set figures in ruled tables in Azeret Mono and prose in Archivo at a 35rem measure.
- **Do** show drawings finished, without motion, when the reader asks for reduced motion.
- **Do** give every chart a source line, a legend when it has two or more series, and a table of its numbers on the same page.

### Don't:
- **Don't** add shadows, rounded cards, tinted panels or gradients behind text (The Flat Sheet Rule).
- **Don't** add a second accent color outside charts; the blue of the older pages goes as they move to this look (The One Metal Rule). A drawn wire's insulation is not an accent (The Insulation Rule).
- **Don't** use Aluminum Blue for anything but aluminum in a chart (The Material Color Rule).
- **Don't** draw copper circles that are not conductors at a stated scale (The Measured Copper Rule).
- **Don't** put small capital-letter labels above headings, number the sections, or put icons beside links.
- **Don't** hide an animated drawing with display: none, even inside a media query that does not match: Chrome stops painting it while its animation runs.
