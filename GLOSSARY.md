# Buffer Overflow

A side-view stealth puzzle game. The player draws a sound wave that becomes the ground, and every change to the ground makes noise that drones can hear.

## The room

**Room**:
One hand-made level, 24 **Tiles** wide and 12 high, made of two **Ledges** and the **Wave**.
_Avoid_: Level (that word means height), stage, map

**Tile**:
The unit of position and size in a **Room**. Tile 0 is the far left; the middle of tile 5 is x = 5.5.
_Avoid_: Cell (that is the **Editor**), block

**Level**:
The whole-number height of the ground in a **Column** or on a **Ledge**, from 0 to 8. Ground at level n is n **Tiles** above the bottom of the **Room**.
_Avoid_: Height, value

**Hole**:
A **Column** at **Level** 0, open to the bottom edge.
_Avoid_: Pit, gap

**Ledge**:
The fixed ground at either end of a **Room**: tiles 0 to 3 on the left, 20 to 23 on the right.
_Avoid_: Platform

**Column**:
One of the 16 changeable pieces of ground between the **Ledges**. Column 1 is tile 4, column 16 is tile 19.
_Avoid_: Bar, slot

**Wave**:
The 16 **Column** **Levels** of a **Room** taken together.
_Avoid_: Terrain, ground (when the columns are meant)

**Door**:
The tile that clears the **Room** when the **Hacker** enters it.
_Avoid_: Exit, goal

**Data**:
The item in room 6 that must be touched before its **Door** opens.
_Avoid_: Disk, key, loot

## The player

**Hacker**:
The figure the player walks through a **Room**.
_Avoid_: Player (the person), character, hero

## Drawing

**Editor**:
The 16 × 8 grid under the **Room** where the player draws a new **Wave**.
_Avoid_: Mixer, pad, equalizer

**Drawing**:
A proposed **Wave** in the **Editor** that has not been **Committed** yet. While a **Drawing** exists, the world is **Frozen**.
_Avoid_: Draft, edit, preview (the preview is how a drawing is shown)

**Ink**:
The most that all 16 **Column** **Levels** of a **Drawing** may add up to in a **Room**.
_Avoid_: Budget, mana, energy

**Commit**:
Applying a **Drawing** to the **Wave** in one step. A **Commit** that changes nothing counts as **Cancel**.
_Avoid_: Apply, play, submit

**Cancel**:
Throwing a **Drawing** away without changing the **Wave**.

**Lock**:
The 1 second of **World time** after a **Commit** during which the **Editor** ignores presses. The **Hacker** can still walk.
_Avoid_: Cooldown

**Frozen**:
The state in which **World time** does not pass: while a **Drawing** exists, while paused, and while the failure screen shows.
_Avoid_: Paused (that is only one cause)

**World time**:
Time that passes only when the world is not **Frozen**. Every timer and the room clock count it.
_Avoid_: Real time, game time

## Noise

**Noise**:
How loud one **Commit** is: the total **Level** change across all **Columns**, counting lowering and raising the same.
_Avoid_: Volume, sound, cost

**Room noise**:
The total **Noise** of all **Commits** since the **Room** last started. It is the score, and lower is better.
_Avoid_: Score, total

**Source**:
The x position a **Commit** is heard from: the middle of its changed **Columns**, weighted by how much each changed.
_Avoid_: Origin, epicentre

**Reach**:
How far from the **Source** a **Commit** can be heard, in **Tiles**.
_Avoid_: Radius, range

## Drones

**Drone**:
A watcher hovering 10 **Tiles** above the bottom of the **Room** that catches the **Hacker** with its **Light**. It is either a **Listener** or a **Sentry**.
_Avoid_: Guard, enemy

**Listener**:
A **Drone** with antennae that hears **Commits** within **Reach** and flies to their **Source**.

**Sentry**:
A **Drone** that hears nothing and never moves.

**Post**:
The place and facing a **Listener** starts from and returns to.
_Avoid_: Home, spawn

**Light**:
The cone below and ahead of a **Drone**. The **Hacker**'s head inside it, and not in shadow, is lit.
_Avoid_: Vision, view cone, beam

**Seen**:
Failing because the **Hacker**'s head stayed lit for 0.4 s of **World time** without a break.
_Avoid_: Caught, spotted, detected

**Fell**:
Failing because the **Hacker**'s middle went over a **Hole**.

## Progress

**Medal**:
Gold, silver or bronze, given for clearing a **Room**, depending on its **Room noise**.
_Avoid_: Rank, grade, stars

**Best**:
The lowest **Room noise** with which a **Room** has been cleared.
_Avoid_: High score, record
