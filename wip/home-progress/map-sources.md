# How the farm maps were drawn

These are composite review scenarios. They preserve the orientation of the supplied Home study while borrowing layout patterns from working farms. Room names and sizes are illustrative. This schematic doesn't represent a surveyed plan, a route planner or a biosecurity protocol.

## Farm references

- **Hillside and Westfield** place service and gestation rooms under one roof. The University of Kentucky describes breeding and gestation areas within the same building at Coldstream Farm. Its grow-finish building also contains rooms of different capacities and pen layouts. The prototype tests those differences with short service rooms, a deeper pair of gestation rooms and mixed assignments within one building. [University of Kentucky, Coldstream Farm facilities](https://afs.mgcafe.uky.edu/research/swine)
- **Meadow** uses a long block of repeated rooms with service access at the ends, and shorter buildings opposite. The University of Minnesota's aerial of its Southern Research and Outreach Center shows the long gestation building and separate finishing and farrowing buildings facing it. [SROC aerial, page 6](https://umash.umn.edu/wp-content/uploads/2015/11/AIHce-Presentation-20150603.pdf#page=6)
- **Oakridge** groups buildings into zones with different footprints, offsets and orientations. The Ontario Swine Research Centre plan illustrates connected wings of different depths and a long passage to a separate facility. The prototype uses a similar distinction between an internal passage and an external connection. [University of Guelph, Ontario Swine Research Centre plan, page 13](https://swinehealthontario.ca/Portals/15/11-D-Vandenberg.pdf#page=13)
- **Circulation** follows the ends and sides of buildings. A commercial pig farm in Timoleague, County Cork, shows parallel dry-sow and weaner houses with access along the perimeter and between buildings. The phone map leaves the large apron, mill and service infrastructure out. [Timoleague site plan filed with Ireland’s EPA, page 56](https://epawebapp.epa.ie/licences/lic_eDMS/090151b2808a45b3.pdf#page=56)

## Decisions for the phone

- The overview keeps room targets at least 44 CSS pixels on the tested phones. A small building opens at reading size. Larger sites pan and have one additional level of detail. The same footprints and doors remain visible across levels.
- The person in focus has a dot for work due now. Initials keep teammates visible. A clock marks the next return and a tick marks completion. Restricted rooms remain locked.
- Tap a room to bring it forward. The close control or a tap in empty space restores the previous viewpoint. If a selected room is panned out of view, a single arrow labelled with its code returns to it.
- On the browsing map, up to two directional shortcuts lead to the closest groups of work beyond the viewport. Each number counts rooms in that direction. Tap a farm zone to move across a large site.
- Detail view names the main activity and identifies who covers the walk. The drawer carries counts, times and preparation. A reminder in the brief cannot create a map symbol.

Run `node atlas-check.cjs` from this directory after the build. It checks that rooms fit, exterior paths clear the room footprints, touch targets remain accessible, map symbols match the work model, and closing the drawer restores the camera.
