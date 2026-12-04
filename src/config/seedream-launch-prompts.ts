import type { LaunchRecipe } from '@/config/seedream-launch';

const transparentSubjects = [
  'An opal jellyfish with long translucent tentacles',
  'A crystal moth with gaps between the wings',
  'A glass orchid with a sharply outlined stem',
  'A holographic origami crane with thin transparent folds',
  'A frosted glass bubble letter A',
  'A cut-paper comet with two distinct paper layers',
  'A tiny weather radar made of smoked acrylic',
  'A liquid chrome garden snail',
  'A coral jelly keycap with an open lattice',
  'A patchwork moon rover with stitched fabric edges',
  'A blue enamel squid badge with small negative spaces',
  'A pair of clear yellow architectural earrings',
  'A translucent ribbon shaped like a spiral',
  'A miniature rain cloud in pale blue resin',
  'A painted ceramic cicada with lattice wings',
  'A pearl-white koi with delicate translucent fins',
  'A brushed titanium desk fan',
  'An amber glass shell pendant',
  'A copper wire-frame seed pod',
  'A hand-painted paper dragon with fine whiskers',
];
const editingChanges = [
  'Change only the earbud shells to acid-green glass',
  'Change the plinth to brushed aluminum',
  'Soften only the cast shadow on the table',
  'Move the key light slightly to the left',
  'Make the case lid satin instead of mirrored',
  'Replace the background with pale cool gray',
  'Change the right earbud only to translucent amber',
  'Bring back the original violet tone',
  'Remove the blue reflection from the plinth edge',
  'Make the optical plinth half as tall',
  'Add faint condensation to the plinth surface',
  'Reduce the highlight on the top of the chrome case',
  'Change the background to warm linen',
  'Add a subtle teal rim light',
  'Make the two earbud shells matte ivory',
];
const posterCopy = [
  ['NIGHT FERRY', 'LAST DEPARTURE', '23:40 · PIER 12'],
  ['SIGNAL GARDEN', 'SOUND INSTALLATION', '09 DEC · ROOM B'],
  ['OPEN CIRCUIT', 'MAKER WORKSHOP', '14:00 · LAB 03'],
  ['MOSS ATLAS', 'BOTANICAL DRAWING', '22 MAY · STUDIO A'],
  ['CITY ECHO', 'FIELD RECORDING WALK', '07:30 · STATION 2'],
  ['PAPER WEATHER', 'PRINT EDITION', 'ISSUE 04 · AUTUMN'],
  ['SOFT ORBIT', 'PLANETARIUM SCREENING', '19:15 · DOME 1'],
  ['LOOP STUDIES', 'EXPERIMENTAL DANCE', '16 JUN · STAGE 3'],
  ['WATER TABLE', 'CERAMICS EXHIBITION', '11 JUL · GALLERY 6'],
  ['COLOR INDEX', 'DYE RESEARCH ARCHIVE', 'VOL. 02 · PAGE 18'],
  ['STILL CURRENT', 'RIVER FILM FESTIVAL', '18:25 · HALL 05'],
  ['TIN ROOF', 'COMMUNITY RADIO', '94.2 FM · 20:00'],
  ['NEAR FIELD', 'AUDIO DESIGN CLASS', '08 AUG · STUDIO 2'],
  ['OTHER LIGHT', 'PHOTO BOOK FAIR', '10:00 · NORTH ROOM'],
  ['BRIGHT STATIC', 'TYPE DESIGN TALK', '21 NOV · 19:30'],
  ['FIELD NOTES', 'URBAN NATURE MAP', 'ROUTE 03 · 2.4 KM'],
  ['THREAD SIGNAL', 'TEXTILE OPEN STUDIO', '13 SEP · FLOOR 4'],
  ['CLEAR FORM', 'GLASS DEMONSTRATION', '17:45 · BAY 02'],
  ['BLUE HOUR', 'COASTAL CINEMA', '20:10 · SCREEN 2'],
  ['SEED LIBRARY', 'SPRING EXCHANGE', '03 APR · TABLE 7'],
];

export const launchPromptGroups = {
  'transparent-assets': transparentSubjects.map(
    (subject) =>
      `${subject}. Center the full silhouette, keep delicate edges and open gaps, and use side lighting to reveal the material. Transparent background.`
  ),
  'multi-round-editing': editingChanges.map(
    (change) =>
      `Change: ${change}. Keep: the nautilus case and earbuds recognizable, with the original camera angle, framing and all other details.`
  ),
  'small-text': posterCopy.map(
    ([title, subtitle, footer]) =>
      `Design a two-color print poster on uncoated paper. Large headline: "${title}". Medium subtitle: "${subtitle}". Small, high-contrast footer: "${footer}". Use a clear grid and keep the quoted text intact.`
  ),
};

export type LaunchPromptGroup = keyof typeof launchPromptGroups;
export const launchPromptModels: Record<LaunchPromptGroup, LaunchRecipe> = {
  'transparent-assets': 'alpha',
  'multi-round-editing': 'edit',
  'small-text': 'poster',
};

export function launchPromptId(group: LaunchPromptGroup, index: number) {
  return `launch-${group}-${index + 1}`;
}
