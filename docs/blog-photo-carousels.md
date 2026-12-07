# Blog photo carousels

On blog post pages, consecutive image-only Markdown paragraphs (or consecutive
images in one paragraph) form a horizontally scrollable, snap-aligned carousel.
Prose or another block ends the sequence; a lone image keeps its usual layout.
Images retain their original links and alt text. The carousel is keyboard
focusable and shows nonempty image alt text as a caption. A plain paragraph
immediately following the group is removed only when it exactly repeats the
last image's caption. The carousel is keyboard
operable and works without JavaScript. The article starts at the text column,
while its scrollable strip extends across the viewport. Space after the last
image lets even a two-image strip scroll. Feed rendering is unchanged.
