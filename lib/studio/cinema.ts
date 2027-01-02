// The camera knowledge behind every picture and clip. Two jobs, both in words, neither costs an extra AI call:
// 1. shotGuide: the vocabulary a planner chooses from when it writes the camera and light for an ad.
// 2. holdShot: once a shot names a technique, the detail that stops the picture or video model drifting away from it.
// It is a vocabulary, never a list to work through or a house style. What the advertiser asks for always comes first.
//
// The choice of techniques follows the "Cinematic Bible" by @DavoCreates, which the owner supplied. The wording here is
// our own, because this repository is public. Looks that would change or hide a product (X-ray, heat vision, claymation,
// horror and so on) are left out of the vocabulary. An advertiser can still ask for one in their brief.

export type Use = "product" | "ugc" | "still";
type Group = "size" | "angle" | "frame" | "focus" | "move" | "time" | "light" | "colour" | "air";
type Technique = {
  name: string;
  group: Group;
  // The job it does, which is the only reason to choose it.
  job: string;
  // Said to the picture or video model: how to tell it came out right.
  hold: string;
  find: RegExp;
  // Left out: suits everything.
  only?: Use[];
};

const t = (group: Group, name: string, job: string, hold: string, find: RegExp, only?: Use[]): Technique => ({ group, name, job, hold, find, ...(only && { only }) });

export const techniques: Technique[] = [
  // How much of the subject is in view.
  t("size", "Macro", "one tiny detail sells it: texture, stitching, a droplet, a grain", "Only a small part of the subject is in view, its real texture sharp; the rest falls into soft blur.", /\bmacro\b(?![- ]?nutri)/i),
  t("size", "Extreme close-up", "a single part matters more than the whole", "One detail fills the picture; the camera stays that near.", /\bextreme close[- ]?up/i),
  t("size", "Medium close-up", "someone is talking, and face and posture both count", "A person in view is framed from mid-chest to just above the head, shoulders included.", /\bmedium close[- ]?up/i, ["ugc", "still"]),
  t("size", "Close-up", "the viewer should read an expression or a label", "The subject fills most of the picture with a simple background, and its edges are not cut off by accident.", /\bclose[- ]?up|\bclose view/i),
  t("size", "Insert shot", "a cut to the object itself between wider shots", "The object fills most of the picture, alone and instantly readable.", /\binsert shot/i),
  t("size", "Hands shot", "a small action tells the story: twisting, pouring, fastening", "One simple action, both hands and every finger clear, the face out of view.", /\bhands shot|\bhands[- ]only/i),
  t("size", "Product hero shot", "the product has to look worth buying", "The whole product stands clear of its surroundings, with crisp edges and at most one or two props.", /\bhero shot|\bpack ?shot/i, ["product", "still"]),
  t("size", "Medium shot", "someone is using their hands", "A person in view is framed from the waist up, with working hands fully inside the picture; an object takes about half the height.", /\bmedium shot|\bwaist[- ]up/i),
  t("size", "Medium long shot", "body language and some of the place", "A person in view is framed from the knees up, with the place readable on both sides.", /\bmedium (?:long|wide|full)\b|\bknees up/i),
  t("size", "Full shot", "an outfit, a pose or a large object", "The whole subject from top to bottom, with a little space at both ends.", /\bfull shot|\bfull[- ]length/i),
  t("size", "Wide shot", "the place matters as much as the subject", "The subject takes about a third of the height and the real place opens around it.", /\bwide shot|\bwide view/i),
  t("size", "Establishing shot", "the viewer needs to know where this is", "The place itself gives a clear clue to where we are.", /\bestablishing shot/i),

  // Where the camera stands.
  t("angle", "Eye level", "honest and equal, the way people meet", "The lens is at the subject's own height, with a straight horizon and natural proportions.", /\beye[- ]level/i),
  t("angle", "Shoulder level", "relaxed, like standing beside someone", "The lens sits just below eye height, close enough to feel present.", /\bshoulder[- ]level/i),
  t("angle", "Tabletop level", "a small product should have presence", "The lens is down at the surface the product stands on, and that surface runs out of focus towards us.", /\btable(?:top)?[- ]level|\bcounter[- ]level|\bsurface level/i),
  t("angle", "Low angle", "the subject should feel strong or tall", "The camera looks up from a little below, without stretching the subject.", /\blow[- ]angle|\bfrom below/i),
  t("angle", "High angle", "show the whole set-up around the subject", "The camera clearly looks down from above, with the surface behind the subject.", /\bhigh[- ]angle|\bfrom above/i),
  t("angle", "Top-down", "things laid out flat: food, tools, a kit, a routine", "The lens points straight down, with no horizon and no side faces in view.", /\btop[- ]?down|\boverhead|\bflat[- ]?lay|\bbird'?s[- ]eye/i),
  t("angle", "Three-quarter view", "show the front and some depth at once", "The front and one side are visible together, in true perspective.", /\bthree[- ]quarter|\b3\/4/i),
  t("angle", "Side view", "a shape, a pour or an action seen clearly", "Seen exactly side on, so the outline is clear.", /\bside[- ]view|\bside[- ]on\b|\bprofile view/i),
  t("angle", "Front view", "direct and formal", "Square to the camera, both sides even.", /\bfront view|\bstraight[- ]on|\bfront[- ]on\b/i),
  t("angle", "Over the shoulder", "watch someone use it, from just behind them", "A soft, blurred shoulder on one edge only; the product beyond it is sharp.", /\bover[- ](?:the[- ])?(?:\w+[- ])?shoulder/i),
  t("angle", "First person", "the viewer should feel it in their own hands", "Two hands reach in from the bottom edge, as if they were ours, and no face is seen.", /\bfirst[- ]person|\bpoint of view|\bPOV\b/i),
  t("angle", "Ground level", "feet, wheels or anything that touches the ground", "The camera rests on the ground, which is close and blurred in front.", /\bground[- ]level/i),
  t("angle", "Tilted horizon", "restless energy, rarely", "The whole picture leans a little to one side, clearly on purpose.", /\bdutch (?:angle|tilt)|\btilted horizon|\bcanted/i),

  // How the picture is arranged.
  t("frame", "Rule of thirds", "balanced without being stiff", "The subject sits on one third, with open space on the other side.", /\brule of thirds|\b(?:left|right) third/i),
  t("frame", "Centred", "calm, confident attention", "The subject is exactly in the middle, with equal space on both sides.", /\bcent(?:er|re)d?[- ]fram|\bcent(?:er|re)d (?:composition|subject|product)|(?:^|[,.;] ?)cent(?:er|re)d\b/i),
  t("frame", "Symmetry", "order and precision", "Both sides mirror each other, with nothing extra on one of them.", /\bsymmetr/i),
  t("frame", "Negative space", "one idea read in a second, or room for words", "The empty area stays empty: one plain surface with a natural change of light.", /\bnegative space|\bempty space/i),
  t("frame", "Filled frame", "impact with no distraction", "The subject runs edge to edge, with no border around it.", /\bfill(?:s|ing|ed)? the (?:frame|picture)|\bedge[- ]to[- ]edge|\bfilled frame/i),
  t("frame", "Foreground layer", "give a flat scene depth", "Something soft and out of focus passes close to the lens along one edge and never covers the product.", /\bforeground (?:layer|element|blur)|\bshoot(?:ing)? through|\bblurred foreground/i),
  t("frame", "Three layers of depth", "a scene that feels rich and real", "Something near, the subject, and something far sit at clearly different distances.", /\blayers of depth|\bthree layers|\blayered depth/i),
  t("frame", "Frame within a frame", "draw the eye in through a doorway, mirror or shelf", "The surrounding shape is darker or softer, and the subject is inside it.", /\bframe (?:with)?in a frame|\bframed (?:by|through) (?:a|the) (?:door|window|mirror|arch|shelf)/i),
  t("frame", "Leading lines", "the place should point at the subject", "Real edges in the place, such as a counter or floor, lead to the subject and end there.", /\bleading lines?/i),
  t("frame", "Diagonal", "energy in a still picture", "The subject or its action runs corner to corner while the horizon stays level.", /\bdiagonal (?:composition|line|arrangement|framing)|(?:^|[,.;] ?)diagonal\b/i),
  t("frame", "Repetition with one difference", "make one item stand out from many", "Every repeated item is even and alike; only one differs.", /\brepetition|\bbroken pattern|\brepeated (?:rows|items)/i, ["product", "still"]),
  t("frame", "Contrast of size", "show how small, large or light it is", "A familiar object beside it gives a true sense of scale.", /\bcontrast of (?:size|scale)|\bfor scale\b/i),
  t("frame", "Reflection", "two views at once, or a polished feel", "The reflection matches the subject's pose, colour and light exactly.", /\breflection\b|\breflected in/i),

  // Lens and focus.
  t("focus", "Natural lens", "the way the eye sees it", "True proportions, like a normal lens, with modest background blur.", /\bnatural (?:lens|perspective)|\b(?:35|40|50) ?mm\b/i),
  t("focus", "Portrait lens", "a flattering face, or a product without distortion", "Photographed from a little further back with a longer lens: no stretched nose or bulging edges, background softly melted.", /\bportrait lens|\b(?:85|100|105) ?mm\b/i),
  t("focus", "Wide lens", "a person and their surroundings together", "More of the room is in view; the subject stays away from the edges so it isn't stretched.", /\bwide[- ]?(?:angle )?lens|\bwide[- ]angle|\b(?:24|28) ?mm\b/i),
  t("focus", "Long lens", "seen from across the way, background pulled close", "The camera stands far off, so the background looks large and near behind the subject.", /\btelephoto|\blong lens|\bcompressed background/i),
  t("focus", "Shallow focus", "one thing to look at", "The subject is sharp, including its edges; only what is in front or behind is soft.", /\bshallow (?:focus|depth)|\bbokeh|\bblurred background/i),
  t("focus", "Deep focus", "near and far both matter", "Everything from front to back is sharp.", /\bdeep focus|\beverything sharp/i),

  // One move per shot, or none.
  t("move", "Focus pull", "move attention from one thing to another", "The camera stays put. The first thing goes soft as the second becomes sharp, once.", /\bfocus pull|\brack(?:s|ing)? focus|\bfocus shifts?/i, ["product", "ugc"]),
  t("move", "Push in", "interest grows, or a detail is coming", "The camera itself travels forward at one slow, even speed, so near things pass faster than far ones. It is not a zoom.", /\bpush(?:es|ing)?[- ]in\b|\bslow push\b|\bdoll(?:y|ies|ying) (?:in|forward)|\bcamera (?:\w+ )?(?:moves|glides|travels) (?:\w+ )?(?:forward|closer|in|towards?)\b/i, ["product", "ugc"]),
  t("move", "Pull back", "reveal what surrounds it, or close the ad", "The camera itself travels backward, and more of the same place comes into view.", /\bpull(?:s|ing)?[- ](?:back|out)\b|\bdoll(?:y|ies|ying) (?:out|back)|\bcamera (?:\w+ )?(?:moves|glides|travels) (?:\w+ )?(?:backward|away)/i, ["product", "ugc"]),
  t("move", "Small slide", "bring a quiet shot to life", "A few centimetres sideways at one slow speed, in one direction, so the background shifts gently behind the subject.", /\b(?:small|slow|gentle|tiny|short) (?:\w+ )?(?:slide|slider|drift)|\bslid(?:es|ing) (?:left|right|sideways|past)|\bslider\b|\btruck(?:s|ing) (?:left|right)/i, ["product", "ugc"]),
  t("move", "Slide reveal", "uncover the product from behind something", "The camera slides out from behind a near object. The subject is hidden at the start and fully clear at the end.", /\bslide reveal|\breveal(?:s|ing)? from behind|\bfrom behind (?:a|an|the) \w+(?: \w+)? to reveal/i, ["product", "ugc"]),
  t("move", "Tilt", "show height, or save the best part for last", "The camera stays in one spot and only turns up or down.", /\btilt(?:s|ing)? (?:\w+ )?(?:up|down|upward|downward)|\bslow tilt\b/i, ["product", "ugc"]),
  t("move", "Pan", "connect two things in one place", "The camera stays in one spot and only turns, landing on the subject and resting there.", /\bcamera (?:\w+ )?pans?\b|\b(?:slow|gentle|quick|smooth|whip) pan\b|\bpan(?:s|ning)? (?:left|right|across|over|to|from)\b/i, ["product", "ugc"]),
  t("move", "Rise", "a small, clean change of height", "The camera lifts or lowers straight up or down and stays level.", /\bcamera (?:\w+ )?(?:rises|lifts|lowers|descends)|\bpedestal (?:up|down)|\bslow rise\b/i, ["product", "ugc"]),
  t("move", "Short arc", "show a new side of the product", "The camera curves a little way around a subject that stays still, keeping the same distance. The side it reveals matches the photo and nothing is invented there.", /\b(?:short|quarter|half|slow|gentle|small) (?:arc|orbit|circle)|\barc(?:s|ing) (?:around|left|right)|\borbit(?:s|ing)?\b/i, ["product"]),
  t("move", "Track alongside", "go along with someone who is moving", "The camera keeps pace beside them at a steady distance; their steps meet the ground and the place really passes by.", /\btrack(?:s|ing)? (?:alongside|beside|shot|with)|\btracking\b/i, ["product", "ugc"]),
  t("move", "Follow behind", "discover a place with someone", "The camera stays a few steps behind and they don't turn round.", /\bfollow(?:s|ing)? (?:\w+ ){0,3}behind|\bfollow shot/i, ["product", "ugc"]),
  t("move", "Lead in front", "see a face while someone walks and talks", "The camera moves backward ahead of them, at a constant distance.", /\blead(?:s|ing)? in front|\bwalk[- ]and[- ]talk|\bcamera (?:moves|walks) backward in front/i, ["ugc"]),
  t("move", "Handheld", "real, close and unposed", "A phone in a steady hand: faint breathing movement and slightly imperfect framing, never shaking.", /\bhand-?held|\bhand[- ]held/i, ["product", "ugc"]),
  t("move", "Zoom", "draw attention without coming nearer", "The camera stays where it is; only the framing tightens or widens, slowly.", /\bzoom(?:s|ing)?\b/i, ["product", "ugc"]),
  t("move", "Turntable", "show the product from several sides", "The product turns slowly on its base while the camera stays still. Sides the photo doesn't show stay plain.", /\bturntable|\brotating (?:platform|base|plinth)/i, ["product"]),
  t("move", "Still camera", "the action should do the work", "The camera does not move at all, and the framing is the same at the end. Only the subject and the light move.", /\bstill camera|\bcamera (?:is |stays |remains |completely )*(?:still|static|locked|fixed|steady)|\b(?:static|locked|locked-off|fixed|stationary)\b|\btripod\b|\bpropped\b/i, ["product", "ugc"]),

  t("time", "Slow motion", "a splash, pour or fabric deserves to be felt", "Everything slows down together, liquid and hands alike.", /\bslow[- ]?mo(?:tion)?\b/i, ["product", "ugc"]),

  // Where the light comes from.
  t("light", "Window light", "gentle, believable daylight", "Soft daylight enters from the window's side only; the far side is darker and every shadow points away from it.", /\bwindow[- ]?light|\b(?:from|by|beside|near|through) (?:[\w-]+ ){0,3}window\b/i),
  t("light", "Golden hour", "warmth and ease", "The sun itself is low: long shadows and a warm edge on one side, not an orange tint over everything.", /\bgolden hour|\blow (?:\w+ )?sun\b|\bbefore sunset/i),
  t("light", "Hard sunlight", "heat, punch, strong texture", "One sun, with crisp, dark shadows all falling the same way.", /\bhard (?:sun|light)|\bdirect sun|\bmidday sun/i),
  t("light", "Overcast", "soft and true to colour", "An open, cloudy sky; no hard shadows.", /\bovercast|\bcloudy/i),
  t("light", "Ordinary daylight", "honest and unposed", "Plain daylight with simple shadows, and no studio polish.", /\b(?:natural|ordinary|plain) daylight|\bnatural light/i),
  t("light", "Practical lamp", "a lived-in room in the evening", "The lamp can be seen or clearly placed, and the light really falls from it.", /\b(?:table|desk|floor|bedside|pendant) lamp|\blamplight|\bpractical (?:lamp|light)/i),
  t("light", "Side light", "texture, shape and material", "Light from one side only; the surface texture shows and the other side stays darker.", /\bside[- ]?li(?:ght|t)\b|\braking light|\blight from (?:the|one) (?:left|right|side)/i),
  t("light", "Backlight", "glow through liquid, glass, steam or fabric", "The light is behind the subject, its edges glow, and just enough fill keeps the front readable.", /\bback-?li(?:ght|t)\b|\blight (?:from )?behind/i),
  t("light", "Rim light", "lift a dark product off a dark background", "A thin, natural line of light along the edges, never a neon outline.", /\brim[- ]?li(?:ght|t)\b|\bedge light/i),
  t("light", "Soft light", "kind to skin and glossy packs", "A broad source with a smooth change from light to shadow, and still one clear direction.", /\bsoft-?box|\bsoft,? light\b|\bdiffused?\b/i),
  t("light", "Bright and cheerful", "friendly, clean, everyday", "Bright and even, with detail kept in whites and skin.", /\bhigh[- ]key|\bbright and cheerful|\bbright(?:,)? (?:even|airy) light/i),
  t("light", "Dark and moody", "premium, evening, indulgent", "Mostly dark with one clear pool of light on the subject, whose label stays readable.", /\blow[- ]key|\bmoody|\bdark and moody/i),
  t("light", "Candlelight", "festive, intimate", "Small warm flames that are in the scene light what is near them; the rest stays dim.", /\bcandle-?light|\b(?:lit|light|glow|flames?) (?:\w+ )?(?:by|from|of) (?:\w+ ){0,3}(?:candles?|diyas?)\b/i),
  t("light", "Dappled shade", "summer, outdoors, easy", "Leaf shadows bend over every surface they fall on.", /\bdappled|\bleaf shadows?/i),
  t("light", "Blue hour", "a calm city evening", "A deep blue sky that isn't black, with the first warm windows lit.", /\bblue hour|\bdusk\b|\btwilight/i),
  t("light", "Neon", "nightlife and energy", "The sign's colour really falls on nearby surfaces, while the product keeps its own colour where it faces us.", /\bneon (?:sign|light|glow|tube)|\bneon-lit|^neon\b/i),

  // Colour belongs to the place. The product keeps its own.
  t("colour", "Natural colour", "truth, with no visible style", "True skin tones and balanced colour, with no filter.", /\bnatural colou?rs?|\btrue colou?rs?/i),
  t("colour", "Warm inside, cool outside", "home as the good place to be", "Warm light in the room and blue beyond the glass, without mixing.", /\bwarm (?:inside|interior)/i),
  t("colour", "Earth tones", "craft, nature, honesty", "Clay, sand, olive and brown around the product.", /\bearth(?:y)? tones?/i),
  t("colour", "Pastel", "sweet, light, playful", "Pale, clean colour around the product, with no heavy darks.", /\bpastel (?:\w+ )?(?:colou?rs?|tones?|palette|background|set|room)|^pastel\b/i),
  t("colour", "One-colour world", "a bold, designed look", "Walls and props are shades of one colour; the product's own colours are untouched.", /\bmonochrom|\bsingle[- ]colou?r|\bone[- ]colou?r|\btone[- ]on[- ]tone/i, ["product", "still"]),
  t("colour", "Two opposite colours", "tension that stops the scroll", "Two clean colours that stay separate and never turn muddy.", /\bcomplementary colou?rs?|\bopposite colou?rs?/i, ["product", "still"]),
  t("colour", "Deep and rich", "weight and luxury", "Deep shadows that still hold detail.", /\bdeep (?:and|,) rich|\brich (?:dark|deep) (?:tones|colou?rs)/i),
  t("colour", "Muted", "quiet and grown-up", "Gentle contrast and low saturation around a product that keeps its true colour.", /\bmuted\b|\bdesaturated/i),

  t("air", "Steam", "heat and freshness", "Thin steam rises from the hot thing itself and drifts away.", /\bsteam (?:rises|rising|curls|curling|drifts|drifting)|\b(?:rising|thin|soft|gentle|visible) steam\b|^steam\b/i),
  t("air", "Water droplets", "cold and refreshing", "Small, uneven drops sit on the surface and follow its curve, without covering the label.", /\bdroplets?\b|\bcondensation/i),
  t("air", "Wet ground", "an evening street with reflections", "The rain has stopped; lights reflect softly on the ground.", /\bwet (?:street|road|ground|pavement)/i),
  t("air", "Dust in sunlight", "a quiet, warm room", "A few tiny specks, seen only inside the beam of light.", /\bdust (?:motes|specks|in)/i),
  t("air", "Breeze", "fabric, hair or leaves come alive", "One gentle wind moves everything the same way.", /\bbreez|\bgentle wind/i),
];

const fits = (x: Technique, use: Use) => !x.only || x.only.includes(use);
const headings: Record<Group, string> = {
  size: "Shot size", angle: "Angle", frame: "Composition", focus: "Lens and focus", move: "Camera move", time: "Time", light: "Light", colour: "Colour around the product", air: "Air and surface",
};

const METHOD: Record<Use, string> = {
  product: `- Per shot: one shot size, one angle, one light, and one camera move or a still camera. Add one composition, lens or colour choice only if it helps.
- Begin "camera" with the names of the size, angle and move you chose, then say where the camera starts, how fast it goes and where it stops. Begin "light" with the name of the light, then its direction.
- Give each shot a different job. Change the size or the angle clearly between neighbouring shots, so every cut feels intended.
- Move the camera only when the move shows something new. If hands or the product are already moving, prefer a still camera or a very small move.
- Keep one light direction through a scene. Add one true detail of the place, such as the time of day.`,
  ugc: `- Per shot: one shot size, one angle, one light, and one camera move or a still camera. Unless the brief asks for a produced look, choose what one person with a phone could really do: a phone propped up or held, daylight or a lamp that is in the room.
- Begin "camera" with the names of the size, angle and move you chose, then say where the camera starts, how fast it goes and where it stops. Begin "light" with the name of the light, then its direction.
- Talking shots want the face and both hands in view. Demonstrations want the action large and clear.
- Change the size or the angle clearly between neighbouring shots, so every cut feels intended.
- If the person is already doing something, keep the camera still or gently handheld.`,
  still: `- For a photographic ad: one shot size, one angle, one light with a clear source and direction, and one composition. Add a lens, colour or surface choice only if it helps.
- Name what you chose in the visual description and add one true detail of the place, such as the time of day.
- If you plan several ads, don't reuse the same combination of size, angle and light.
- Skip this for an illustrated or purely graphic ad.`,
};

// Added to a planner's own rules. fields: the plan has separate "camera" and "light" lines to fill in.
export function shotGuide(use: Use, fields = use !== "still") {
  const lines = (Object.keys(headings) as Group[]).flatMap((group) => {
    const list = techniques.filter((x) => x.group === group && fits(x, use));
    return list.length ? [`${headings[group]}: ${list.map((x) => `${x.name} (${x.job})`).join("; ")}.`] : [];
  });
  return `

Camera and light vocabulary. Use it to make the ad look photographed or filmed by someone who knows why the camera is there. It is not a style list or a sequence to work through, and the advertiser's own direction always wins. Use another technique when the brief asks for one.
- First decide what the viewer must notice or feel, then choose the technique that does that job.
${fields ? METHOD[use] : METHOD[use].replace(/^- Begin .*\n/m, "")}
${lines.join("\n")}`;
}

// The storyboard editor writes short labels, such as "Overhead · Close-up · Slow push".
const labels: Record<string, string> = { medium: "medium shot", wide: "wide shot", pan: "camera pans", steady: "camera steady" };
const spoken = (s = "") => s.split(" · ").map((part) => labels[part.trim().toLowerCase()] ?? part).join(" · ")
  // "No zoom" and "without a push in" ask for the opposite.
  .replace(/\b(?:no|not|without|never|avoid|instead of|rather than)\b[^.,;·]*/gi, " ");

// The first technique named in each group. A tie goes to the one listed first.
function named(text: string, groups: Group[], use?: Use) {
  return groups.flatMap((group) => {
    let best: Technique | undefined;
    let at = Infinity;
    for (const x of techniques) {
      if (x.group !== group || (use && !fits(x, use))) continue;
      // In a plan's own camera or light line, the bare name counts too: "Close-up, eye level, tilt."
      let found = text.search(x.find);
      if (found < 0 && !use) found = text.search(new RegExp(`(?:^|[,.;:·]) ?${x.name}\\b`, "i"));
      if (found >= 0 && found < at) [best, at] = [x, found];
    }
    return best ? [best] : [];
  });
}
const say = (list: Technique[]) => (list.length ? "Camera craft: " + list.map((x) => `${x.name}: ${x.hold}`).join(" ") : "");

// For one planned shot. "frame" is its first picture, which can't move. Says nothing when the plan names nothing we know.
export function holdShot(shot: { camera?: string; light?: string }, part: "frame" | "clip") {
  const camera = spoken(shot.camera);
  const move = part === "clip" ? named(camera, ["move"]) : [];
  // A moving camera leaves its opening size and angle behind, so those are only held in the first picture or a still shot.
  const moving = move.some((x) => x.name !== "Still camera" && x.name !== "Handheld");
  return say([
    ...(moving ? [] : named(camera, ["size", "angle", "frame"])),
    ...named(camera, ["focus"]), ...move, ...(part === "clip" ? named(camera, ["time"]) : []),
    ...named(spoken(shot.light), ["light", "colour"]),
  ]);
}

// ---- The Look choice in the studio: the same vocabulary, offered as buttons. Auto is no choice at all.
const LOOK = "Look I want: ";
export const MAX_LOOKS = 3;
const lookTabs: [string, Group[]][] = [["Light", ["light"]], ["Camera", ["size", "angle", "focus"]], ["Layout", ["frame"]], ["Movement", ["move", "time"]], ["Colour", ["colour", "air"]]];
export const lookChoices = (use: Use) => lookTabs
  .map(([label, groups]) => ({ label, looks: techniques.filter((x) => groups.includes(x.group) && fits(x, use)).map(({ name, job }) => ({ name, job })) }))
  .filter((x) => x.looks.length && !(use === "still" && x.label === "Movement"));
// One of each kind, because two lights or two angles in one shot fight each other. Choosing again takes it away.
export function pickLook(chosen: string[], name: string): string[] {
  if (chosen.includes(name)) return chosen.filter((x) => x !== name);
  const group = techniques.find((x) => x.name === name)?.group;
  const rest = chosen.filter((x) => techniques.find((t) => t.name === x)?.group !== group);
  return group && rest.length < MAX_LOOKS ? [...rest, name] : chosen;
}
// Goes to the planners as part of the advertiser's own brief.
export const lookText = (names: string[] = []) => (names.length ? `${LOOK}${names.join(", ")}.` : "");
export const withLook = (brief: string, names?: string[]) => [brief.trim(), lookText(names)].filter(Boolean).join("\n");
// Reads the choice back out of a saved brief.
export function lookIn(text = ""): string[] {
  const said = text.split(LOOK)[1]?.split(/[.\n]/)[0].split(", ") ?? [];
  return techniques.filter((x) => said.includes(x.name)).map((x) => x.name).slice(0, MAX_LOOKS);
}

// For a picture described in free words. A look chosen by name always counts.
export const holdStill = (text: string) => {
  const chosen = techniques.filter((x) => lookIn(text).includes(x.name));
  const groups = (["size", "angle", "frame", "focus", "light", "colour", "air"] as Group[]).filter((g) => !chosen.some((x) => x.group === g));
  return say([...chosen, ...named(spoken(text), groups, "still")]);
};
