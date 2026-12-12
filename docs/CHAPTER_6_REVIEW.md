# Mind at Large · Transition review

**Keep the phase order.** The player learns to change which objects are solid, uses that rule in flight, then learns that the same switch can change the direction of a fall. The last sprint asks for the first airborne relay trick at speed. The return from mirrored flight to platforms now gives the player a beat to watch the reflection become the next route.

## What happens at each handoff

Times below are music beats from the reference run at 144 BPM. One beat lasts about 417 ms. Overclock speeds up travel, so the authored position of a late object and the beat when the player reaches it differ.

| Passage | Gameplay read | Visual read after this pass |
| --- | --- | --- |
| Opening → first swap, 0–9.6 | The harmless green field establishes ghosting before the first red jump. The first wall makes a swap necessary. Keep this order. | The split opens evenly, then the active sky expands. Square and circle symbols match the relays. The thinner seam preserves the shape and position of hazards. |
| Parkour → wave, 25–31.6 | The blade gives way to a short clear approach. Jump at 28.3, enter the slit at 28.84 and start holding at 30.6. There is room to recognize the new control. | The dial picks up gold circuit traces. Gold lips mark the wave openings, and the active phase stays visible. |
| Wave → mirrored wave, 40.8–48.4 | Flight continues through the mirror at 42.04. Both sides use the player's phase for collisions even though the twin has the opposite color. On the reference route, the simultaneous Shift and rise at 43.8 clear the twin wall and the low knot. | The sky reflects, the rail thins, and the camera opens for both strands. The hint now explains that one Shift affects both sides. |
| Mirrored wave → bridges, 51.8–58.8 | Particle form returns at 54.04. The twin jump at 56.1 comes one beat later than before, then the first bridge jump follows at 58. | The detector freezes three segments of the reflected wave. They rise, straighten and become the landing edges. Gold, cyan and lavender diamonds mark the path from flight to platforms. |
| Bridges → gravity, 65.4–72 | The reference route has about 3.4 beats on the floor before jumping toward the gate. Gravity starts at 69.34, then the first upward fall starts at 72. Keep that pause. | Both rails come into view. The green floor and cyan ceiling stay fixed, and the selected side brightens. The sky opens into an infinity loop. |
| Gravity → Overclock, 91.7–97.66 | The two elevated gates require successive normal jumps. There is a safe landing at 92.84 before takeoff at 94.5. The pause in phase changes helps reset expectations. | Downward amber arrows mark the return to normal gravity. The ceiling dims and star trails converge toward the cathedral. |
| Sprint → Origin, 99.1–111.06 | The two relay presses bracket one Shift. The last Shift cue actually appears around beat 104, before the reference input at 105.4. The last jump at 110.4 gets a clear run-up. Keep it simple. | Hollow relays stay legible until they activate. The seam fades before the final aperture, and the rail dissolves as the cathedral takes over. |

## Implemented gameplay

**Observer Bridges.** The game samples the reflected wave at beats 45, 48 and 51. Each sample moves one bridge up or down by up to 0.3 world units. The detector locks the layout. Practice checkpoints retain both the partial recording and the frozen layout. With reduced motion, the recorded shapes appear directly above their bridges.

**Mirrored rise.** The lowered upper knot catches a wave coasting along the glass. The reference route clears it by holding Jump and tapping Shift at the same time.

**One extra beat after the detector.** The mirror exit, bridge sequence and clock blade all move one beat later. The blade retains its angle relative to the jumps. Gravity still starts at beat 69.34 on the reference route.

## Verification

The Chapter VI reference route finishes at beat 111.06 with all three Qualia. Tests cover a successful alternate flight that generates a different bridge height, all eight extreme layouts, and practice retries before and after the detector. Skipping the first rise on the reference route hits the knot at beat 45.12.
