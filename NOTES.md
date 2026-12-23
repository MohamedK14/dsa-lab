# DSA Lab notes

## How pages work

There is one HTML file. The home content is in `<div class="home">` and every
other page is a `<section class="page">`. Clicking a card changes the address
to `#NAME-page`. CSS in `base.css` shows the section that matches (`:target`)
and hides the home content. No JavaScript is needed to switch pages. The home
content is the cards, the "Did you know?" box and the "Story time" box.

Every page follows the same pattern: back link, title with an (i) button and a
3-bullet info panel, one-line intro, analogy box, stats, the visual, a message
line, buttons and Reset.

## Shared code

| File | Contents |
| --- | --- |
| `js/ui.js` | `setupInfo` (the (i) button), `readNumber` (input box), `sleep`, `createRunner` (run tokens), `onLeavePage`, `setDisabled` |
| `js/tree-draw.js` | `treeHeight`, `inorderNodes`, `drawTree` (used by all tree pages) |
| `js/tree-ops.js` | AVL and Red-Black: `createTree`, `rotateLeft`, `rotateRight`, `searchSteps` |
| `js/tree-page.js` | AVL and Red-Black: `setupTreePage`, their buttons and animation |

**Run tokens.** An animation takes a number from `runner.start()`. After each
pause it checks `runner.alive(token)`. Reset, Stop and leaving the page call
`runner.cancel()`, so the old animation sees that its number is out of date and
stops without touching the page again.

**Operations as generators (AVL and Red-Black).** Each insert, delete or search
is a generator. Every `yield` is one step to draw: `{ text, marks }`. The tree
only changes between yields, so the same code runs animated, instantly (Random
fill), or in a Node test. If you leave the page mid-animation, the rest of the
operation runs instantly, so a tree is never left half rotated.

**Logic files.** `avl-logic.js`, `red-black-logic.js`, `graph-logic.js` and
`algorithms.js` contain no page code. Their functions are global.

**Global names.** Scripts share one global scope. The newer page scripts are
wrapped in `(function () { ... })();` so their names stay private. `array.js`
was written earlier and still uses globals (`data`, `capacity`, `next`,
`draw`, `msg`), so avoid reusing those names globally.

## Pages

### Array (`array.js`)
A dynamic array. `capacity` starts at 0 and doubles when full: 1, 2, 4, 8, 16.
The demo stops at 15 items. Popping keeps the capacity.

#### Array animations
All durations are constants at the top of `js/array.js`:

| Constant | ms | What |
|---|---|---|
| `POP_IN_MS` | 350 | new value pops in (scale 0.4 > 1.15 > 1, overshoot easing, colour flash) |
| `POP_OUT_MS` | 400 | popped value shrinks and fades to a ghost |
| `RESIZE_PAUSE_MS` | 500 | "Room is full!" pause |
| `ROOM_SLIDE_MS` | 400 | new row slides in, and later slides up into place |
| `COPY_MS` | 450 | one value travelling along its arc (`ARC_PX` = 50 high) |
| `COPY_STAGGER_MS` | 120 | gap between values leaving |
| `FREE_MS` | 400 | old row fades and shrinks away |

A resize at capacity 8 takes about 3.1 seconds in total (capacity 4 about 2.6).

- A popped value stays in its slot as a struck-through ghost until push_back
  overwrites it, or a resize or Reset clears it. That shows pop only ignores
  the value. Ghosts are the `stale` array.
- The resize is `growAndPush()`. It uses the FLIP idea: measure the old and new
  slot positions, then animate a copy of the slot with the Web Animations API.
  `capacity`, `data` and `next` change only at the end, so cancelling leaves
  the old state intact.
- It runs on the shared run token. Reset (or leaving the page) cancels it and
  `clearStage()` removes the temporary rows and copies. push_back and pop_back
  are disabled while it runs, Reset stays enabled.
- With `prefers-reduced-motion` on, nothing travels: the rows swap with a
  150ms fade and the pop animations are skipped.
- Animation timing can't be checked with headless Chrome's virtual time (the
  animation clock does not advance), so the tests ran in real time.

### Sorting (`sorting.js`, `algorithms.js`)
Each algorithm is a generator that sorts the array and `yield`s a step
(`compare`, `swap`, `move`, `pivot`, `sorted`). The page takes one step at a
time, counts it, draws the bars and waits. The speed slider works during a
sort. Reset brings back the last shuffled order, so you can compare algorithms
on the same bars. For merge sort, a second row shows the temporary copies, and
bars that are about to be overwritten are faded. Stop closes the generator,
and its `finally` block copies the unused values back into the array.

### Stack (`stack.js`)
A JavaScript array whose end is the top. Up to 10 plates.

### Queue (`queue.js`)
A JavaScript array whose index 0 is the front. `shift()` moves every item,
which is why the info panel mentions O(n) and circular buffers. Up to 10 items.

### Linked List (`linked-list.js`)
Real node objects `{ value, next }` and a `head` pointer. There is no tail
pointer, so `push_back` walks the list. Search highlights one node at a time.
Up to 12 nodes.

### Binary Tree (`binary-tree.js`)
Node objects `{ id, value, left, right }`. Insert uses a queue to find the
first free spot level by level. Preorder, inorder and postorder are recursive;
level-order uses a queue. Up to 15 nodes. Random fill makes 7 to 12.

### Binary Search Tree (`bst.js`)
Smaller values go left, bigger go right. `followPath` animates the walk used by
search and delete. Delete handles a leaf, one child (the child moves up) and
two children (the next bigger value takes its place). The tree is only changed
at the end of the animation, so cancelling a delete leaves it as it was. Up to
15 nodes.

### AVL Tree (`avl.js`, `avl-logic.js`)
After an insert or delete, the page walks back up the path and fixes each node
whose balance factor (left height minus right height) is +2 or -2. Rotations
are shown one at a time and named: Left, Right, Left-Right, Right-Left. The
number beside each node is its balance factor. Up to 15 nodes.

### Red-Black Tree (`red-black.js`, `red-black-logic.js`)
Insert only. New nodes are red. The message names each case: "root", "black
parent", "red uncle" (recolour and move up), "triangle" (rotate the parent) and
"line" (recolour and rotate the grandparent). Nodes are coloured and also
marked R or B. Black height counts the black nodes on a path from the root, not
counting empty spots. Up to 15 nodes.

### Graph (`graph.js`, `graph-logic.js`)
An undirected graph stored as an adjacency list. Nodes are lettered A to J and
spaced evenly on a circle. BFS uses a queue. DFS uses an explicit stack, so a
node can appear on it twice; the second time it is skipped. Neighbours are
visited in alphabetical order. Green edges show how each node was reached.
Random graphs have 6 to 9 nodes and are always connected.

### Tree drawing (`tree-draw.js`)
A node's column is its position in the in-order list and its row is its depth,
so nodes never overlap, even when the tree is a straight line. On narrow
screens a big tree scrolls inside its box and follows the highlighted node.

## Design system

The look is playful and chunky: grape background, bright colours, thick
borders and hard (not blurry) shadows. All of it comes from CSS variables at
the top of `css/base.css`.

**Colours.** `--bg` `--panel` `--ink` `--text` `--muted` and the accents
`--blue` `--pink` `--yellow` `--mint` `--orange` `--purple` `--cyan`. Two extras
were added: `--panel-2` (a lighter panel) and `--line` (neutral outlines).
No CSS file contains a hard-coded colour outside that list.

**Accents.** Each structure has a class on its page section and its home card:
`accent-blue` (array), `accent-pink` (stack, red-black), `accent-yellow`
(queue), `accent-mint` (linked list, graph), `accent-orange` (binary tree,
sorting), `accent-purple` (BST), `accent-cyan` (AVL). The class sets `--accent`,
plus `--accent-dark` (button shadows, edges) and `--accent-soft` (tinted
fills). Pages use `var(--accent)` for buttons, borders, links and filled items.

**Fixed meanings.** Some colours do not follow the accent, so they are never
confused with it: yellow is "looking at this", mint is "visited / found", pink
is "moving", purple is "pivot". Unsorted bars are blue, not orange. On the
linked list page (mint accent) "found" uses cyan. The Red-Black page uses pink
for red nodes and an ink fill for black nodes.

**Fonts.** Google Fonts, loaded in `index.html` with `display=swap`: Fredoka
(headings, buttons), Nunito (body), JetBrains Mono (numbers and values). The
variables are `--font-head`, `--font-body` and `--font-mono`, each with system
fallbacks, so the site still works offline.

**Components.**
- Buttons: filled with the accent, ink text, rounded, with a 4px darker shadow
  underneath. They wiggle on hover and sink into the shadow when pressed.
- Ghost buttons: transparent with a 3px accent outline.
- Panels (`.analogy`, `.info-panel`, cards, the home boxes): 3px accent border
  and a hard 6px offset shadow at low opacity.
- Cards lift, tilt about 1 degree and grow their shadow on hover.
- Inputs: 3px borders, rounded, accent border on focus.
- `prefers-reduced-motion: reduce` switches off every animation and
  transition (wiggles, bounces, slides).

The CSS needs `color-mix()` and `:has()`, which current Chrome, Edge, Firefox
and Safari all support.

## Readability rules

- Body text is 18px with a 1.6 line height. Nothing is smaller than 16px,
  except tiny index labels (queue and linked list labels, bar numbers), which
  are 14px at least. Numbers inside the SVG tree drawings are 14px, and the
  drawing scales with the screen.
- Every text colour is at least 4.5:1 against the background it sits on, and
  every border or outline that carries meaning is at least 3:1. The check is a
  small script that reads the colour variables from `css/base.css` and works out
  the WCAG ratio for each pair the site uses (all seven accents on the page
  and panel colours, ink text on every accent, muted text, outlines).
- Buttons, inputs and selects are at least 48px tall with 18px text.
- The Array page keeps its message line, buttons, and stats under the stage.
  The index badges and the "No slots yet. Press push_back." placeholder are
  rendered by `js/array.js`.

## Choices made

- IDs on each page have a prefix (`stack-`, `queue-`, `list-`, `bt-`, `bst-`,
  `avl-`, `rb-`, `graph-`, `sort-`). The Array page keeps its original
  unprefixed IDs.
- An empty number box means "pick a random number" when adding. Search and
  delete ask you to type one. Numbers must be whole, from -999 to 999.
- Pressing Enter in a number box adds the value (push, enqueue, push_back or
  insert).
- Buttons are disabled while an animation runs. Reset (and Stop) stay enabled.
- The search tree does not store duplicates.
- "Insert sorted 1..7" and "Random fill" replace the current tree.
- Sorting uses 5 to 15 bars with values from 5 to 99.
- Quick sort uses the last value as the pivot, because it is the easiest to
  follow.
- Animation steps on the AVL, Red-Black and Graph pages last 750 ms. `ui.js`
  has no shared speed slider, so these pages don't have one. Only Sorting does.
- The default sorting speed is 4 (700 ms per step). It used to be 500 ms.
- The other animations keep their earlier timing (600 to 800 ms).
- AVL delete with two children uses the next bigger value, like the BST page.
- Red-Black delete was left out: it has many more cases than insert.
- The graph has no way to remove a single node or edge; use Reset.
- The tagline style changed from `body>p` to `.home>p` when the home content
  was wrapped in `.home`.

## Known limitations

- Nothing is saved: reloading the page clears every structure.
- Leaving a page cancels its animation. Leaving during "Insert sorted 1..7"
  keeps the part of the tree built so far.
- There is no pause or single-step button for animations.
- The binary tree and Red-Black pages have no delete.
- Long AVL and Red-Black demos take a while: "Insert sorted 1..7" runs for
  about 20 to 30 seconds, with no way to skip other than leaving the page.
- On narrow screens the graph's queue or stack panel sits below the drawing.
- Edges in a busy graph cross each other.
- Large trees need sideways scrolling on phones.
- Screen readers are not told when the message line changes.
- Testing was done with temporary scripts in headless Chrome (including narrow
  frames for phone widths) and in Node for the sorting, AVL, Red-Black and
  graph logic. The scripts are not in the repo. Firefox, Safari and real phones
  have not been tested.

## Possible next steps

- Red-Black delete
- Hosting
- A tests folder
