# Mind at Large · Transition review

The player learns to change which objects are solid, uses that rule in flight, then learns that the same switch can change the direction of a fall. The last sprint asks for the first airborne relay trick at speed. The return from mirrored flight to platforms now gives the player a beat to watch the reflection become the next route.

## What happens at each handoff

Times below are music beats from the reference run at 144 BPM. One beat lasts about 417 ms. Overclock speeds up travel, so the authored position of a late object and the beat when the player reaches it differ.

| Passage | Gameplay read | Visual cues |
| --- | --- | --- |
| Opening → parkour, 0–25 | The first blade teaches ghosting. The next two pairs require a change between blades at 17 and 23.4. | The clock hubs and curved blades brighten in the active phase. The first airborne switch also lights the relay. |
| Parkour → wave, 28–41.45 | Jump at 28.3. Hold to rise, switch to cyan at 33 and back to green at 38.4. | The active ribbon brightens. Two split diamonds mark the exchanges. |
| Wave → duet, 42–54 | Shift and rise at 43.8 to clear the twin wall and low knot together. The same phase governs both paths. | The sky reflects, the rail thins and the camera opens for both strands. |
| Duet → bridges, 54–68 | The detector restores particle form. Jump at 56.1, cross three platforms and switch between blades at 63.5. | The detector freezes the reflected wave into landing edges. Reduced motion places the recorded shapes directly above the bridges. |
| Bridges → twist, 68–91 | Enter gravity at 69.34. Jump off the narrowing rail at 81.55 and change faces at 82.3. | The view turns with the track and levels by 90.2. The gravity indicator follows the view. |
| Twist → freefall, 91–101 | Shift at 91.2 to enter the first arc. Alternate direction through three openings. | Chevrons point into the next arc. Red marks the outer limits and gold marks the openings. |
| Freefall → black hole, 101–110.46 | Switch to cyan at 103 to skim above the core, then green at 104.9 to bend back down. Return to green at 108.45 before landing. | The seam fades as the star field bends around the core. The last Qualia sits above it. |
| Landing → Overclock, 110.46–121.70 | Jump over the spikes, leave gravity at 116.24 and enter Overclock at 119.04. | The ceiling dims and star trails converge on the cathedral. |
| Sprint → Origin, 121.70–135.06 | At ×1.5, tap Jump at 123.1 and 124.6 with Shift at 123.8. Switch again at 130 after the green blade, jump the spikes at 131 and 133, and leap into the aperture on the landing at 134.55. | Two relay hits open the glass. The recorded flight and mirrored duet remain visible as the window blooms into the supernova. |

## Verification

Run `npm run sim -- 6` for the reference route with all three Qualia. The Chapter VIII tests cover alternate bridge heights, all eight extreme layouts, early or late shifts at the blades, tunnel and core, and practice retries during recording, freefall and the relay chain.
