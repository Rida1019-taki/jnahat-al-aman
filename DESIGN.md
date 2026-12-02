# Open Threshold

*From silence to space. From fear to choice.*

[Original visual study, 1440 × 1080](./Open-Threshold.png)

A doorway is most generous when nothing stands in it. Two wing-like contours approach without closing. The interval between them belongs to the reader. A carefully drawn opening, rather than a figure to identify with, leaves room for more than one story.

Light falls across warm ivory and the cut edges of sand. Sage belongs to the landscape; forest ink carries the words. Champagne is a fine material detail, never a pale substitute for readable text. At night the ground becomes dark foliage, not black, and the light comes from the same opening.

Scale gives a page its pace. One generous line of type has space to be read twice; the smaller lines tell the reader what she can actually do. Arabic has its own baseline, line height and measure. The craft is in the typesetting, not in making one script behave like another.

The horizon is still. Contours repeat at measured intervals, like the pencil lines of an architectural study. Shadows belong to surfaces, not to words. No motion is needed to reveal a choice. On an urgent page, the drawing steps aside entirely.

The final measure of the work is practical: a hand can find the exit, a number is legible in either script, and a quiet paragraph never disguises who will receive a message. The same painstaking alignment in a professional workspace makes a case status discernible without turning a person's story into an ornament.

The [seven illustrated guides](./src/assets/formes) show a behaviour, not just an object. One voice crowds out another; a wrist is held in place; someone else keeps the key to the money; a location appears on a second phone; advances continue after a refusal; a shutter cuts off contact with friends; a private file is discussed in a public queue. These are individual examples, not definitions or a scale of severity. The original 8:5 scenes contain no injuries, explicit imagery or insults. Each has a localised description on both its card and its detail page. The artwork is bundled together so opening a guide does not reveal the category in an image request.

## Interface rules

- **First screen**: three text-labelled cards, with terracotta reserved for emergency numbers. Language, optional read-aloud, the full guide and Quick Exit are separate from those choices. The mobile exit bar states that leaving does not erase browser history. The directory, numbers and guide open without a call, a location request or an age gate.
- Shared light/night roles, control borders, focus, type, spacing, radii and minimum touch size live in [the tokens](./src/lib/design-tokens.css). Sand, sage and champagne are materials; actionable text uses the darker ink roles. Status always has a text label.
- Public: editorial headings, bounded line lengths, space between choices, explicit routes home and to emergency numbers. Professional: sans-serif headings, a forest masthead, labelled status badges, compact tables and clearly selected navigation.
- Use logical spacing and isolate phone numbers and case codes left-to-right. Do not track Arabic letters or italicise Arabic headings. Use only bundled fonts and local artwork.
- The public layout stacks its reading columns below 860px; at 640px navigation becomes a menu **beside** the emergency link. The portal rail becomes a menu below 800px. Controls target at least 44 CSS pixels on touch screens without enlarging geographic markers over one another.
- Consent and error messages belong beside the action. Local software, an outside AI service and an actual professional are different speakers; label them in words, not only colours. No new tracking, sounds, notifications or automatic sharing.
- Standard Arabic and Moroccan Darija share an RTL layout, not a second set of API language codes. The formal reading option translates the shell and key actions; some longer Moroccan guidance and local program responses remain in Darija. The partner portal follows the OS theme; the public reader can override it.
