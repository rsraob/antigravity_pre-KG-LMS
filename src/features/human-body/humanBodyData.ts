export type LayerId = 'skin' | 'muscle' | 'nerves' | 'lymph' | 'blood' | 'bones';

export interface LayerMeta {
    id: LayerId;
    name: string;
    systemName: string;
    shortTag: string;
    orderOutsideIn: number;
    color: string;
    bgClass: string;
    borderClass: string;
    textClass: string;
    pillActiveClass: string;
    description: string;
    funFact: string;
}

export interface BodyPartItem {
    id: string;
    name: string;
    simpleName?: string;
    layer: LayerId;
    shape?: string;
    shapeDetail?: string;
    role: string;
    funFact: string;
    /** SVG hotspot center in 420x740 viewBox for guiding attention / fallback tap */
    focusPoint: { x: number; y: number };
    /** Approximate zoom target for Shape Spotlight */
    spotlightBox?: { x: number; y: number; w: number; h: number };
}

export type QuizQuestion =
    | {
          id: string;
          type: 'hotspot';
          prompt: string;
          hint: string;
          targetPartId: string;
          requiredLayer: LayerId;
      }
    | {
          id: string;
          type: 'choice';
          prompt: string;
          options: string[];
          correctIndex: number;
          explanation: string;
          highlightPartId?: string;
          requiredLayer: LayerId;
      }
    | {
          id: string;
          type: 'layer-select';
          prompt: string;
          targetLayer: LayerId;
          explanation: string;
      };

export interface Lesson {
    id: string;
    levelId: LevelId;
    number: string;
    title: string;
    subtitle: string;
    defaultLayer: LayerId;
    allowedLayers?: LayerId[];
    partIds: string[];
    quiz: QuizQuestion[];
}

export type LevelId = 'level-1' | 'level-2' | 'level-3';

export interface CourseLevel {
    id: LevelId;
    badge: string;
    title: string;
    difficulty: 'Easy' | 'Intermediate' | 'Mastery';
    description: string;
    accentColor: string;
    defaultLayer: LayerId;
    lessons: Lesson[];
}

export const ANATOMY_LAYERS: LayerMeta[] = [
    {
        id: 'skin',
        name: 'Skin',
        systemName: 'Integumentary System',
        shortTag: 'Outer Coat',
        orderOutsideIn: 1,
        color: '#f59e0b',
        bgClass: 'bg-amber-50',
        borderClass: 'border-amber-300',
        textClass: 'text-amber-800',
        pillActiveClass: 'bg-amber-500 text-white border-amber-600 shadow-amber-200',
        description:
            'Your body’s waterproof outer coat. It holds everything safely inside, senses heat, cold, and touch, and keeps germs out.',
        funFact: 'Your skin is the largest organ on your body and renews itself every few weeks!',
    },
    {
        id: 'muscle',
        name: 'Muscle (Flesh)',
        systemName: 'Muscular System',
        shortTag: 'Movers',
        orderOutsideIn: 2,
        color: '#e11d48',
        bgClass: 'bg-rose-50',
        borderClass: 'border-rose-300',
        textClass: 'text-rose-800',
        pillActiveClass: 'bg-rose-600 text-white border-rose-700 shadow-rose-200',
        description:
            'Soft, stretchy red bundles right under your skin. Muscles pull on bones so you can run, jump, chew, blink, and smile.',
        funFact: 'You have over 600 muscles—even smiling uses around 12 muscles at once!',
    },
    {
        id: 'nerves',
        name: 'Nerves',
        systemName: 'Nervous System',
        shortTag: 'Messengers',
        orderOutsideIn: 3,
        color: '#eab308',
        bgClass: 'bg-yellow-50',
        borderClass: 'border-yellow-400',
        textClass: 'text-yellow-900',
        pillActiveClass: 'bg-yellow-500 text-slate-900 border-yellow-600 shadow-yellow-200',
        description:
            'Your brain, spinal cord, and branching golden nerve wires. They carry lightning-fast electrical signals between your brain and every part of you.',
        funFact: 'Nerve signals can zoom through your body faster than a race car—over 250 mph!',
    },
    {
        id: 'lymph',
        name: 'Lymph',
        systemName: 'Lymphatic System',
        shortTag: 'Defenders',
        orderOutsideIn: 4,
        color: '#10b981',
        bgClass: 'bg-emerald-50',
        borderClass: 'border-emerald-300',
        textClass: 'text-emerald-800',
        pillActiveClass: 'bg-emerald-600 text-white border-emerald-700 shadow-emerald-200',
        description:
            'A green cleanup network of vessels and bean-shaped lymph nodes (plus thymus & spleen) that trap germs and train immune cells.',
        funFact: 'When you have a sore throat, the lymph nodes in your neck swell slightly while fighting germs!',
    },
    {
        id: 'blood',
        name: 'Blood',
        systemName: 'Circulatory System',
        shortTag: 'Life River',
        orderOutsideIn: 5,
        color: '#dc2626',
        bgClass: 'bg-red-50',
        borderClass: 'border-red-300',
        textClass: 'text-red-800',
        pillActiveClass: 'bg-red-600 text-white border-red-700 shadow-red-200',
        description:
            'Your heart pumps oxygen-rich blood out through red arteries and brings used blood back through blue veins.',
        funFact: 'Laid end to end, all the blood vessels in one person would stretch tens of thousands of miles!',
    },
    {
        id: 'bones',
        name: 'Bones',
        systemName: 'Skeletal System',
        shortTag: 'Frame',
        orderOutsideIn: 6,
        color: '#475569',
        bgClass: 'bg-slate-100',
        borderClass: 'border-slate-300',
        textClass: 'text-slate-800',
        pillActiveClass: 'bg-slate-800 text-white border-slate-900 shadow-slate-300',
        description:
            'Your sturdy inner framework of 206 living bones. Bones give you your shape, shield soft organs, and work with muscles to move.',
        funFact: 'Your bones are alive inside—they even make fresh blood cells in their soft marrow!',
    },
];

export const LAYER_BY_ID: Record<LayerId, LayerMeta> = ANATOMY_LAYERS.reduce(
    (acc, item) => {
        acc[item.id] = item;
        return acc;
    },
    {} as Record<LayerId, LayerMeta>
);

export const BODY_PARTS: Record<string, BodyPartItem> = {
    // --- LEVEL 1: OUTER BODY PARTS (SKIN LAYER) ---
    eyes: {
        id: 'eyes',
        name: 'Eyes',
        layer: 'skin',
        role: 'Your eyes capture light and colors so you can see faces, read books, and explore the world.',
        funFact: 'You blink about 15 to 20 times every minute to keep your eyes clean and moist!',
        focusPoint: { x: 210, y: 78 },
    },
    ears: {
        id: 'ears',
        name: 'Ears',
        layer: 'skin',
        role: 'Your ears catch sound waves so you can hear music and voices—and the inner ear helps you keep your balance!',
        funFact: 'The tiniest bones in your entire body are tucked safely inside your middle ear.',
        focusPoint: { x: 168, y: 82 },
    },
    nose: {
        id: 'nose',
        name: 'Nose',
        layer: 'skin',
        role: 'Your nose warms and filters the air you breathe and detects thousands of different smells.',
        funFact: 'Your nose and mouth work together—smell helps you taste delicious food!',
        focusPoint: { x: 210, y: 92 },
    },
    mouth: {
        id: 'mouth',
        name: 'Mouth',
        layer: 'skin',
        role: 'Your mouth lets you chew food with your teeth, taste flavors with your tongue, speak words, and smile.',
        funFact: 'Every human tongue has a completely unique print, just like a fingerprint!',
        focusPoint: { x: 210, y: 112 },
    },
    head: {
        id: 'head',
        name: 'Head',
        layer: 'skin',
        role: 'Your head houses your brain (the body’s control center) and holds your eyes, ears, nose, and mouth.',
        funFact: 'Hair on your head helps keep warmth in and protects your scalp from the sun.',
        focusPoint: { x: 210, y: 54 },
    },
    neck: {
        id: 'neck',
        name: 'Neck',
        layer: 'skin',
        role: 'Your neck supports your head, lets it nod and turn, and acts like a bridge for food, air, blood, and nerves.',
        funFact: 'Even a giraffe has only 7 neck bones—the exact same number as a human!',
        focusPoint: { x: 210, y: 146 },
    },
    shoulders: {
        id: 'shoulders',
        name: 'Shoulders',
        layer: 'skin',
        role: 'Your shoulders connect your arms to your torso with flexible ball-and-socket joints so your arms can swing in circles.',
        funFact: 'Your shoulder is the most flexible joint in your entire body!',
        focusPoint: { x: 142, y: 180 },
    },
    arms: {
        id: 'arms',
        name: 'Arms',
        layer: 'skin',
        role: 'Your arms reach out, lift objects, throw balls, and give hugs, bending smoothly at the elbows.',
        funFact: 'When you stretch both arms wide, your fingertip-to-fingertip span is close to your height!',
        focusPoint: { x: 118, y: 254 },
    },
    hands: {
        id: 'hands',
        name: 'Hands',
        layer: 'skin',
        role: 'Your hands and thumbs let you grip pencils, tie shoes, wave hello, and feel textures.',
        funFact: 'Over a quarter of all the bones in your body are in your hands and wrists!',
        focusPoint: { x: 85, y: 414 },
    },
    chest: {
        id: 'chest',
        name: 'Chest',
        layer: 'skin',
        role: 'Your chest expands every time you breathe in and shields your heart and lungs underneath.',
        funFact: 'Put your hand on the left-center of your chest to feel your heart beating!',
        focusPoint: { x: 210, y: 222 },
    },
    tummy: {
        id: 'tummy',
        name: 'Tummy (Abdomen)',
        layer: 'skin',
        role: 'Your tummy holds your stomach and intestines, turning food into energy to power your whole day.',
        funFact: 'Your belly button marks the spot where you were connected before you were born.',
        focusPoint: { x: 210, y: 312 },
    },
    legs: {
        id: 'legs',
        name: 'Legs',
        layer: 'skin',
        role: 'Your legs carry your body weight so you can stand tall, walk, jump, and sprint.',
        funFact: 'The largest muscles and longest bone in your body are in your upper legs!',
        focusPoint: { x: 173, y: 465 },
    },
    knees: {
        id: 'knees',
        name: 'Knees',
        layer: 'skin',
        role: 'Your knees work like sturdy door hinges so your legs can bend to sit, squat, climb stairs, and kick.',
        funFact: 'Babies are born with soft cartilage kneecaps that slowly turn into hard bone as they grow.',
        focusPoint: { x: 170, y: 536 },
    },
    feet: {
        id: 'feet',
        name: 'Feet',
        layer: 'skin',
        role: 'Your feet balance your entire body, absorb shock with curved arches, and push off the ground when you walk.',
        funFact: 'Each foot has 26 bones, 33 joints, and more than 100 muscles, tendons, and ligaments!',
        focusPoint: { x: 162, y: 696 },
    },

    // --- LEVEL 2: BODY LAYERS (WHOLE-SYSTEM ITEMS) ---
    'layer-skin': {
        id: 'layer-skin',
        name: 'Skin Layer',
        layer: 'skin',
        role: 'The outermost waterproof armor that senses touch, keeps moisture in, and blocks germs out.',
        funFact: 'Skin also makes Vitamin D when gentle sunlight touches it!',
        focusPoint: { x: 210, y: 240 },
    },
    'layer-muscle': {
        id: 'layer-muscle',
        name: 'Muscle (Flesh) Layer',
        layer: 'muscle',
        role: 'Fibrous red muscle sheets and bundles that contract and relax to pull bones and create every movement.',
        funFact: 'Muscles always pull—they never push! That is why they work in pairs.',
        focusPoint: { x: 210, y: 240 },
    },
    'layer-nerves': {
        id: 'layer-nerves',
        name: 'Nerves Layer',
        layer: 'nerves',
        role: 'Brain, spinal cord, and branching nerve fibers carrying instant sensations to the brain and commands to muscles.',
        funFact: 'Your brain uses about 20% of your body’s energy just sending signals and thinking!',
        focusPoint: { x: 210, y: 180 },
    },
    'layer-lymph': {
        id: 'layer-lymph',
        name: 'Lymph Layer',
        layer: 'lymph',
        role: 'Thymus, spleen, lymph nodes, and green vessels that drain extra fluid and trap harmful bacteria and viruses.',
        funFact: 'You have hundreds of tiny lymph node filter stations—especially in your neck, armpits, and groin.',
        focusPoint: { x: 210, y: 245 },
    },
    'layer-blood': {
        id: 'layer-blood',
        name: 'Blood Layer',
        layer: 'blood',
        role: 'The heart pumps oxygen-rich red blood through arteries to every cell, and veins return blood back to be refreshed.',
        funFact: 'Your heart beats roughly 100,000 times every single day without resting!',
        focusPoint: { x: 216, y: 226 },
    },
    'layer-bones': {
        id: 'layer-bones',
        name: 'Bones Layer (Skeleton)',
        layer: 'bones',
        role: 'The deepest rigid framework of 206 bones that gives your body height, shape, and armor for vital organs.',
        funFact: 'Ounce for ounce, healthy bone is stronger than reinforced concrete!',
        focusPoint: { x: 210, y: 270 },
    },

    // --- INTERACTIVE MUSCLE PARTS ---
    'muscle-pectorals': {
        id: 'muscle-pectorals',
        name: 'Chest & Shoulder Muscles',
        simpleName: 'Pectorals & Deltoids',
        layer: 'muscle',
        role: 'Fan-shaped chest muscles and rounded shoulder caps that pull your arms forward, hug, and lift.',
        funFact: 'Your deltoid muscle is shaped like an upside-down triangle—named after the Greek letter Delta!',
        focusPoint: { x: 175, y: 202 },
    },
    'muscle-arms': {
        id: 'muscle-arms',
        name: 'Arm Muscles',
        simpleName: 'Biceps & Forearms',
        layer: 'muscle',
        role: 'Biceps bend your elbows to lift heavy things, while forearm muscles wiggle your wrist and fingers.',
        funFact: 'Make a muscle with your arm—the bump you feel is your biceps shortening and pulling!',
        focusPoint: { x: 112, y: 256 },
    },
    'muscle-abs': {
        id: 'muscle-abs',
        name: 'Core & Tummy Muscles',
        simpleName: 'Abdominals & Obliques',
        layer: 'muscle',
        role: 'Layered sheets across your belly that help you sit up, twist, laugh, and protect your stomach.',
        funFact: 'Your core muscles even help push air out fast when you cough or sneeze!',
        focusPoint: { x: 210, y: 286 },
    },
    'muscle-legs': {
        id: 'muscle-legs',
        name: 'Leg Muscles',
        simpleName: 'Quadriceps & Calves',
        layer: 'muscle',
        role: 'Powerful thigh and calf muscles straighten your knees, push you uphill, and power every jump.',
        funFact: 'Your quadriceps are actually a team of 4 strong muscles in the front of each thigh!',
        focusPoint: { x: 172, y: 455 },
    },

    // --- INTERACTIVE NERVE PARTS ---
    'nerve-brain': {
        id: 'nerve-brain',
        name: 'Brain',
        simpleName: 'Control Center',
        layer: 'nerves',
        role: 'Processes sights, sounds, thoughts, memories, and sends movement commands down your nerves.',
        funFact: 'Your brain has around 86 billion nerve cells (neurons) chatting nonstop!',
        focusPoint: { x: 210, y: 64 },
    },
    'nerve-spinal-cord': {
        id: 'nerve-spinal-cord',
        name: 'Spinal Cord',
        simpleName: 'Main Nerve Highway',
        layer: 'nerves',
        role: 'A thick bundle of nerves running down inside your spine, linking your brain to the rest of your body.',
        funFact: 'Quick reflexes (like pulling back from something hot) happen right in the spinal cord for extra speed!',
        focusPoint: { x: 210, y: 224 },
    },
    'nerve-arms': {
        id: 'nerve-arms',
        name: 'Arm & Hand Nerves',
        simpleName: 'Brachial & Radial Nerves',
        layer: 'nerves',
        role: 'Carries touch sensations from your fingertips and movement signals to your shoulders, arms, and hands.',
        funFact: 'Your fingertips have thousands of nerve endings per square inch so you can feel tiny details!',
        focusPoint: { x: 112, y: 284 },
    },
    'nerve-legs': {
        id: 'nerve-legs',
        name: 'Leg Nerves',
        simpleName: 'Femoral & Sciatic Nerves',
        layer: 'nerves',
        role: 'Long nerve cables branching from your lower spine all the way down to your toes.',
        funFact: 'The sciatic nerve is the thickest, longest nerve in the whole human body!',
        focusPoint: { x: 170, y: 472 },
    },

    // --- INTERACTIVE LYMPH PARTS ---
    'lymph-thymus': {
        id: 'lymph-thymus',
        name: 'Thymus',
        simpleName: 'Immune Training Gland',
        layer: 'lymph',
        role: 'Sits in your upper chest and trains special white blood cells (T-cells) to recognize and defeat germs.',
        funFact: 'Your thymus works hardest when you are a kid and teenager, building your lifelong immune memory!',
        focusPoint: { x: 210, y: 198 },
    },
    'lymph-spleen': {
        id: 'lymph-spleen',
        name: 'Spleen',
        simpleName: 'Blood & Germ Filter',
        layer: 'lymph',
        role: 'Filters your blood, recycles old red blood cells, and stores infection-fighting white blood cells.',
        funFact: 'Your spleen tucks safely under your left lower ribs and is about the size of your fist!',
        focusPoint: { x: 248, y: 282 },
    },
    'lymph-nodes': {
        id: 'lymph-nodes',
        name: 'Lymph Nodes & Vessels',
        simpleName: 'Germ Checkpoints',
        layer: 'lymph',
        role: 'Bean-shaped filter stations in your neck, armpits, chest, and groin linked by green vessels that trap germs.',
        funFact: 'You have 500 to 600 lymph nodes acting like tiny security checkpoints throughout your body!',
        focusPoint: { x: 150, y: 204 },
    },

    // --- INTERACTIVE BLOOD PARTS ---
    'blood-heart': {
        id: 'blood-heart',
        name: 'Heart',
        simpleName: 'Muscular Blood Pump',
        layer: 'blood',
        role: 'Pumps oxygen-rich blood out through red arteries and receives returning blood from blue veins.',
        funFact: 'Your heart is about the size of your clenched fist and never takes a day off!',
        focusPoint: { x: 215, y: 224 },
    },
    'blood-arteries': {
        id: 'blood-arteries',
        name: 'Arteries (Red Vessels)',
        simpleName: 'Oxygen Delivery Highways',
        layer: 'blood',
        role: 'Thick, elastic red tubes carrying fresh oxygen-rich blood away from the heart to your brain, muscles, and toes.',
        funFact: 'The pulse you feel in your wrist is blood surging through an artery with every heartbeat!',
        focusPoint: { x: 170, y: 418 },
    },
    'blood-veins': {
        id: 'blood-veins',
        name: 'Veins (Blue Vessels)',
        simpleName: 'Return Highways',
        layer: 'blood',
        role: 'Carries used blood back toward the heart and lungs to pick up fresh oxygen again.',
        funFact: 'Veins have tiny one-way flap valves inside so blood flows upward against gravity without slipping back!',
        focusPoint: { x: 204, y: 176 },
    },

    // --- LEVEL 3: MASTERING THE SKELETON (NAMES & SHAPES) ---
    skull: {
        id: 'skull',
        name: 'Skull',
        simpleName: 'Cranium & Mandible',
        layer: 'bones',
        shape: 'Smooth Helmet Dome + Hinged U-Jaw',
        shapeDetail: 'Curved interlocking plates form a hollow helmet for the brain, with two round eye sockets and a U-shaped lower jaw (mandible).',
        role: 'Protects your delicate brain and sense organs, and holds your upper and lower teeth for chewing.',
        funFact: 'Your lower jaw (mandible) is the only skull bone that moves when you talk and chew!',
        focusPoint: { x: 210, y: 80 },
        spotlightBox: { x: 155, y: 22, w: 110, h: 120 },
    },
    clavicle: {
        id: 'clavicle',
        name: 'Clavicle',
        simpleName: 'Collarbone',
        layer: 'bones',
        shape: 'Slender S-Curved Bar',
        shapeDetail: 'Shaped like a gentle horizontal letter "S" bridging your breastbone to each shoulder tip.',
        role: 'Acts like a strut holding your shoulders out wide so your arms can swing freely.',
        funFact: 'You can gently feel your own S-shaped collarbone right below your neck!',
        focusPoint: { x: 174, y: 170 },
        spotlightBox: { x: 125, y: 145, w: 170, h: 60 },
    },
    sternum: {
        id: 'sternum',
        name: 'Sternum',
        simpleName: 'Breastbone',
        layer: 'bones',
        shape: 'Flat Dagger / Necktie Shield',
        shapeDetail: 'A flat, vertical blade-like bone shaped like a necktie right down the center of your chest.',
        role: 'Locks the front of your ribcage together and sits directly in front of your heart.',
        funFact: 'Doctors divide the sternum into three parts: the handle (manubrium), body, and tiny tip!',
        focusPoint: { x: 210, y: 214 },
        spotlightBox: { x: 170, y: 160, w: 80, h: 115 },
    },
    ribcage: {
        id: 'ribcage',
        name: 'Ribcage',
        simpleName: 'Ribs',
        layer: 'bones',
        shape: 'Curved Springy Basket / C-Arches',
        shapeDetail: '12 pairs of thin, curved C-shaped ribbons wrapping around from your spine to the front.',
        role: 'Forms a flexible protective cage around your heart and lungs while expanding as you breathe.',
        funFact: 'Your bottom two pairs of ribs are called "floating ribs" because they don’t attach in front!',
        focusPoint: { x: 174, y: 228 },
        spotlightBox: { x: 135, y: 165, w: 150, h: 135 },
    },
    spine: {
        id: 'spine',
        name: 'Spine',
        simpleName: 'Vertebral Column',
        layer: 'bones',
        shape: 'Stacked Ring-Blocks in a Gentle S-Wave',
        shapeDetail: '33 small spool-and-ring bones (vertebrae) stacked like building blocks with spongy cushions between them.',
        role: 'Supports your upright posture, lets you bend and twist, and shields your delicate spinal cord inside its hollow tunnel.',
        funFact: 'You are actually slightly taller in the morning before gravity squeezes the cushions between your spine bones!',
        focusPoint: { x: 210, y: 280 },
        spotlightBox: { x: 175, y: 125, w: 70, h: 245 },
    },
    pelvis: {
        id: 'pelvis',
        name: 'Pelvis',
        simpleName: 'Hip Bone',
        layer: 'bones',
        shape: 'Wide Butterfly / Bowl Basin',
        shapeDetail: 'Two wide curved wings flaring out like a butterfly or bowl, with deep round sockets on each side for your thigh bones.',
        role: 'Transfers your upper body weight into your legs and cradles organs in your lower tummy.',
        funFact: 'The word "pelvis" actually means "basin" or "bowl" in Latin!',
        focusPoint: { x: 210, y: 374 },
        spotlightBox: { x: 138, y: 332, w: 144, h: 86 },
    },
    humerus: {
        id: 'humerus',
        name: 'Humerus',
        simpleName: 'Upper Arm Bone',
        layer: 'bones',
        shape: 'Long Straight Shaft with Ball Top',
        shapeDetail: 'A smooth, long cylinder with a round ball head at the shoulder and a spool-shaped hinge at the elbow.',
        role: 'Forms the sturdy lever of your upper arm so you can lift, push, and swing.',
        funFact: 'Bumping your elbow hits a nerve near the humerus—people joke it’s your "funny bone" (humerus/humorous)!',
        focusPoint: { x: 124, y: 230 },
        spotlightBox: { x: 92, y: 166, w: 66, h: 130 },
    },
    'radius-ulna': {
        id: 'radius-ulna',
        name: 'Radius & Ulna',
        simpleName: 'Forearm Bones',
        layer: 'bones',
        shape: 'Twin Parallel Rods (Swivel + Wrench)',
        shapeDetail: 'Two slender side-by-side bones: the Ulna has a wrench-like hook at the elbow, and the Radius widens near the thumb wrist.',
        role: 'Lets your forearm twist palm-up and palm-down as the Radius rolls smoothly across the Ulna!',
        funFact: 'Remember "Radius" rotates on your thumb side—just like a radio knob you turn!',
        focusPoint: { x: 102, y: 332 },
        spotlightBox: { x: 76, y: 274, w: 54, h: 118 },
    },
    'hand-bones': {
        id: 'hand-bones',
        name: 'Hand Bones',
        simpleName: 'Carpals, Metacarpals & Phalanges',
        layer: 'bones',
        shape: 'Wrist Pebbles + Fan Rods + Jointed Finger Links',
        shapeDetail: '8 pebble-like wrist bones, 5 fanning palm rods, and 14 tiny jointed finger segments.',
        role: 'Gives your hands incredible precision for writing, playing instruments, and grasping.',
        funFact: 'Each hand alone contains 27 distinct bones working together!',
        focusPoint: { x: 84, y: 416 },
        spotlightBox: { x: 56, y: 372, w: 58, h: 82 },
    },
    femur: {
        id: 'femur',
        name: 'Femur',
        simpleName: 'Thigh Bone',
        layer: 'bones',
        shape: 'Longest Pillar with Angled Ball Neck',
        shapeDetail: 'The body’s longest, thickest cylindrical shaft, topped by an angled neck and smooth ball that plugs into the hip.',
        role: 'Supports your full standing and running weight and anchors powerful thigh muscles.',
        funFact: 'Your femur is the longest AND strongest bone in the entire human body!',
        focusPoint: { x: 171, y: 458 },
        spotlightBox: { x: 140, y: 374, w: 64, h: 168 },
    },
    patella: {
        id: 'patella',
        name: 'Patella',
        simpleName: 'Kneecap',
        layer: 'bones',
        shape: 'Small Triangular Shield / Pebble',
        shapeDetail: 'A smooth, rounded triangle-shaped shield tucked inside the front knee tendon.',
        role: 'Protects the front of your knee joint and gives thigh muscles extra leverage when you kick or stand.',
        funFact: 'It is the largest "sesamoid" bone—meaning a bone shaped like a sesame seed growing inside a tendon!',
        focusPoint: { x: 170, y: 536 },
        spotlightBox: { x: 144, y: 510, w: 52, h: 52 },
    },
    'tibia-fibula': {
        id: 'tibia-fibula',
        name: 'Tibia & Fibula',
        simpleName: 'Lower Leg Bones',
        layer: 'bones',
        shape: 'Thick Prism Shinbone + Thin Side Splint',
        shapeDetail: 'The Tibia is a thick triangular-prism pillar taking your weight; beside it, the Fibula is a pencil-thin outer splint.',
        role: 'Carries weight down to your ankle (Tibia) while the Fibula stabilizes the outer ankle and anchors calf muscles.',
        funFact: 'You can feel the sharp front ridge of your Tibia right under the skin on your shin!',
        focusPoint: { x: 169, y: 608 },
        spotlightBox: { x: 140, y: 538, w: 56, h: 148 },
    },
    'foot-bones': {
        id: 'foot-bones',
        name: 'Foot Bones',
        simpleName: 'Tarsals, Metatarsals & Phalanges',
        layer: 'bones',
        shape: 'Bridged Stone Arch + 5 Forward Rods',
        shapeDetail: 'Chunky interlocking heel & ankle blocks curve into a springy bridge arch leading to 5 long rods and short toe segments.',
        role: 'Forms a natural shock-absorbing spring arch so you can balance, walk, and push off the ground.',
        funFact: 'Just like your hands, your two feet together hold over 50 bones!',
        focusPoint: { x: 161, y: 696 },
        spotlightBox: { x: 126, y: 662, w: 72, h: 66 },
    },
};

export const COURSE_LEVELS: CourseLevel[] = [
    {
        id: 'level-1',
        badge: 'Level 1',
        title: 'Outer Body Parts',
        difficulty: 'Easy',
        description:
            'Start on the outside! Explore your eyes, ears, nose, mouth, arms, legs, and more—then pass a quick tap-and-find test after each lesson.',
        accentColor: 'amber',
        defaultLayer: 'skin',
        lessons: [
            {
                id: 'l1-face',
                levelId: 'level-1',
                number: '1.1',
                title: 'Face & Senses',
                subtitle: 'Eyes, Ears, Nose & Mouth',
                defaultLayer: 'skin',
                allowedLayers: ['skin'],
                partIds: ['eyes', 'ears', 'nose', 'mouth'],
                quiz: [
                    {
                        id: 'q-l1-1',
                        type: 'hotspot',
                        prompt: 'Tap the EYES on the body!',
                        hint: 'Look on the upper face where you see the world.',
                        targetPartId: 'eyes',
                        requiredLayer: 'skin',
                    },
                    {
                        id: 'q-l1-2',
                        type: 'hotspot',
                        prompt: 'Tap the NOSE on the body!',
                        hint: 'Right in the middle of the face, used for smelling and breathing.',
                        targetPartId: 'nose',
                        requiredLayer: 'skin',
                    },
                    {
                        id: 'q-l1-3',
                        type: 'choice',
                        prompt: 'Which part catches sound waves AND helps you keep your balance?',
                        options: ['Eyes', 'Ears', 'Nose', 'Mouth'],
                        correctIndex: 1,
                        explanation: 'Your ears catch sounds and also hold balance sensors inside!',
                        highlightPartId: 'ears',
                        requiredLayer: 'skin',
                    },
                    {
                        id: 'q-l1-4',
                        type: 'hotspot',
                        prompt: 'Tap the MOUTH on the body!',
                        hint: 'Below the nose—you use it to eat, talk, and smile.',
                        targetPartId: 'mouth',
                        requiredLayer: 'skin',
                    },
                ],
            },
            {
                id: 'l1-upper',
                levelId: 'level-1',
                number: '1.2',
                title: 'Head, Neck & Arms',
                subtitle: 'Head, Neck, Shoulders, Arms & Hands',
                defaultLayer: 'skin',
                allowedLayers: ['skin'],
                partIds: ['head', 'neck', 'shoulders', 'arms', 'hands'],
                quiz: [
                    {
                        id: 'q-l1-5',
                        type: 'hotspot',
                        prompt: 'Tap the NECK on the body!',
                        hint: 'It connects the head to the shoulders.',
                        targetPartId: 'neck',
                        requiredLayer: 'skin',
                    },
                    {
                        id: 'q-l1-6',
                        type: 'hotspot',
                        prompt: 'Tap a SHOULDER on the body!',
                        hint: 'The rounded top joint where each arm connects.',
                        targetPartId: 'shoulders',
                        requiredLayer: 'skin',
                    },
                    {
                        id: 'q-l1-7',
                        type: 'choice',
                        prompt: 'Which outer part holds over a quarter of all the bones in your body for gripping and writing?',
                        options: ['Neck', 'Shoulders', 'Hands', 'Head'],
                        correctIndex: 2,
                        explanation: 'Your hands and wrists contain 27 bones each so your fingers can do detailed tasks!',
                        highlightPartId: 'hands',
                        requiredLayer: 'skin',
                    },
                    {
                        id: 'q-l1-8',
                        type: 'hotspot',
                        prompt: 'Tap an ARM on the body!',
                        hint: 'Between the shoulder and the hand.',
                        targetPartId: 'arms',
                        requiredLayer: 'skin',
                    },
                ],
            },
            {
                id: 'l1-lower',
                levelId: 'level-1',
                number: '1.3',
                title: 'Chest, Tummy & Legs',
                subtitle: 'Chest, Tummy, Legs, Knees & Feet',
                defaultLayer: 'skin',
                allowedLayers: ['skin'],
                partIds: ['chest', 'tummy', 'legs', 'knees', 'feet'],
                quiz: [
                    {
                        id: 'q-l1-9',
                        type: 'hotspot',
                        prompt: 'Tap the CHEST on the body!',
                        hint: 'The upper front torso that rises when you breathe in.',
                        targetPartId: 'chest',
                        requiredLayer: 'skin',
                    },
                    {
                        id: 'q-l1-10',
                        type: 'hotspot',
                        prompt: 'Tap a KNEE on the body!',
                        hint: 'The middle hinge joint of the leg.',
                        targetPartId: 'knees',
                        requiredLayer: 'skin',
                    },
                    {
                        id: 'q-l1-11',
                        type: 'choice',
                        prompt: 'Which part turns your food into fuel inside the stomach and intestines?',
                        options: ['Chest', 'Tummy (Abdomen)', 'Knees', 'Feet'],
                        correctIndex: 1,
                        explanation: 'Your tummy (abdomen) houses your stomach and digestive organs.',
                        highlightPartId: 'tummy',
                        requiredLayer: 'skin',
                    },
                    {
                        id: 'q-l1-12',
                        type: 'hotspot',
                        prompt: 'Tap a FOOT on the body!',
                        hint: 'At the very bottom—used to stand and balance.',
                        targetPartId: 'feet',
                        requiredLayer: 'skin',
                    },
                ],
            },
        ],
    },
    {
        id: 'level-2',
        badge: 'Level 2',
        title: 'Layers of the Human Body',
        difficulty: 'Intermediate',
        description:
            'Peel back the exact same body image layer by layer: Skin, Muscle (Flesh), Nerves, Lymph, Blood, and Bones!',
        accentColor: 'rose',
        defaultLayer: 'muscle',
        lessons: [
            {
                id: 'l2-outer',
                levelId: 'level-2',
                number: '2.1',
                title: 'Skin & Muscle (Flesh)',
                subtitle: 'The Protective Coat & The Movers',
                defaultLayer: 'muscle',
                allowedLayers: ['skin', 'muscle'],
                partIds: ['layer-skin', 'muscle-pectorals', 'muscle-arms', 'muscle-abs', 'muscle-legs'],
                quiz: [
                    {
                        id: 'q-l2-1',
                        type: 'choice',
                        prompt: 'Which layer sits directly beneath your Skin and pulls on bones to move your body?',
                        options: ['Bones', 'Muscle (Flesh)', 'Lymph', 'Nerves'],
                        correctIndex: 1,
                        explanation: 'Muscle (flesh) lies right under the skin and pulls bones to create motion.',
                        requiredLayer: 'muscle',
                    },
                    {
                        id: 'q-l2-1b',
                        type: 'hotspot',
                        prompt: 'Tap the CORE / TUMMY MUSCLES (Abs) on the Muscle layer!',
                        hint: 'Look at the segmented muscle blocks in the center of the torso.',
                        targetPartId: 'muscle-abs',
                        requiredLayer: 'muscle',
                    },
                    {
                        id: 'q-l2-2',
                        type: 'layer-select',
                        prompt: 'Use the Layer Selector to show ONLY the SKIN layer, then press Check!',
                        targetLayer: 'skin',
                        explanation: 'Skin is layer #1—the outermost waterproof coat of your body.',
                    },
                    {
                        id: 'q-l2-3',
                        type: 'layer-select',
                        prompt: 'Now switch the body image to show ONLY the MUSCLE (Flesh) layer!',
                        targetLayer: 'muscle',
                        explanation: 'Muscle (flesh) forms the stretchy red bundles under your skin.',
                    },
                ],
            },
            {
                id: 'l2-messengers',
                levelId: 'level-2',
                number: '2.2',
                title: 'Nerves & Lymph',
                subtitle: 'Electrical Messengers & Germ Defenders',
                defaultLayer: 'nerves',
                allowedLayers: ['skin', 'muscle', 'nerves', 'lymph'],
                partIds: ['nerve-brain', 'nerve-spinal-cord', 'nerve-arms', 'nerve-legs', 'lymph-thymus', 'lymph-spleen', 'lymph-nodes'],
                quiz: [
                    {
                        id: 'q-l2-4',
                        type: 'hotspot',
                        prompt: 'Tap the SPINAL CORD (the main vertical nerve highway) on the Nerves layer!',
                        hint: 'Runs straight down the center from the brain.',
                        targetPartId: 'nerve-spinal-cord',
                        requiredLayer: 'nerves',
                    },
                    {
                        id: 'q-l2-5',
                        type: 'hotspot',
                        prompt: 'Tap the SPLEEN (the green oval blood filter on the right side of the torso) on the Lymph layer!',
                        hint: 'Look just below the ribs on the anatomical left (viewer right).',
                        targetPartId: 'lymph-spleen',
                        requiredLayer: 'lymph',
                    },
                    {
                        id: 'q-l2-5b',
                        type: 'choice',
                        prompt: 'What is the main job of the Lymph layer (shown in green)?',
                        options: [
                            'Pumping red blood cells',
                            'Filtering germs & fighting infections',
                            'Holding up your posture like pillars',
                            'Smiling and flexing',
                        ],
                        correctIndex: 1,
                        explanation: 'Lymph vessels and lymph nodes trap germs and help your immune system stay healthy!',
                        requiredLayer: 'lymph',
                    },
                    {
                        id: 'q-l2-6',
                        type: 'layer-select',
                        prompt: 'Select ONLY the LYMPH layer on the body viewer, then press Check!',
                        targetLayer: 'lymph',
                        explanation: 'The green Lymph layer shows nodes in your neck, armpits, chest, and groin!',
                    },
                ],
            },
            {
                id: 'l2-core',
                levelId: 'level-2',
                number: '2.3',
                title: 'Blood & Bones',
                subtitle: 'The Life River & The Deepest Frame',
                defaultLayer: 'blood',
                allowedLayers: ['skin', 'muscle', 'nerves', 'lymph', 'blood', 'bones'],
                partIds: ['blood-heart', 'blood-arteries', 'blood-veins', 'layer-bones'],
                quiz: [
                    {
                        id: 'q-l2-7a',
                        type: 'hotspot',
                        prompt: 'Tap the HEART on the Blood layer!',
                        hint: 'Center-left of the chest, pumping blood through red and blue vessels.',
                        targetPartId: 'blood-heart',
                        requiredLayer: 'blood',
                    },
                    {
                        id: 'q-l2-7',
                        type: 'choice',
                        prompt: 'In the Blood layer, what is the difference between red vessels and blue vessels?',
                        options: [
                            'Red arteries carry oxygen-rich blood away from the heart; blue veins return blood back',
                            'Red vessels are nerves and blue vessels are bones',
                            'Blue vessels only appear in the arms',
                            'Both are actually lymph tubes',
                        ],
                        correctIndex: 0,
                        explanation: 'Arteries (red) carry oxygen-rich blood out from the heart, and veins (blue) bring blood back.',
                        requiredLayer: 'blood',
                    },
                    {
                        id: 'q-l2-8',
                        type: 'layer-select',
                        prompt: 'Isolate ONLY the BLOOD layer on the body diagram!',
                        targetLayer: 'blood',
                        explanation: 'Great! Only the heart, arteries, and veins appear when Blood is isolated.',
                    },
                    {
                        id: 'q-l2-9',
                        type: 'choice',
                        prompt: 'From OUTSIDE to INSIDE, which order goes correctly from first to deepest?',
                        options: [
                            'Bones → Blood → Skin',
                            'Skin → Muscle → Nerves → Lymph → Blood → Bones',
                            'Nerves → Skin → Muscle → Bones',
                            'Blood → Lymph → Skin → Bones',
                        ],
                        correctIndex: 1,
                        explanation: 'From outside in: Skin, Muscle (Flesh), Nerves, Lymph, Blood, and finally Bones at the core!',
                        requiredLayer: 'bones',
                    },
                ],
            },
        ],
    },
    {
        id: 'level-3',
        badge: 'Level 3',
        title: 'Mastering the Skeleton',
        difficulty: 'Mastery',
        description:
            'Bones ONLY mode! Master every major bone’s name and distinctive shape on the isolated skeleton—and switch to Blood, Lymph, Nerves, Muscle, or Skin anytime on the exact same figure.',
        accentColor: 'slate',
        defaultLayer: 'bones',
        lessons: [
            {
                id: 'l3-axial',
                levelId: 'level-3',
                number: '3.1',
                title: 'Skull, Spine & Ribcage',
                subtitle: 'Names & Shapes of the Central Frame',
                defaultLayer: 'bones',
                allowedLayers: ['bones', 'blood', 'lymph', 'nerves', 'muscle', 'skin'],
                partIds: ['skull', 'clavicle', 'sternum', 'ribcage', 'spine'],
                quiz: [
                    {
                        id: 'q-l3-1',
                        type: 'hotspot',
                        prompt: 'Tap the SKULL on the skeleton!',
                        hint: 'The helmet-like dome protecting your brain.',
                        targetPartId: 'skull',
                        requiredLayer: 'bones',
                    },
                    {
                        id: 'q-l3-2',
                        type: 'choice',
                        prompt: 'Which bone has a slender "S-curved bar" shape connecting your chest to your shoulder?',
                        options: ['Sternum', 'Clavicle (Collarbone)', 'Spine', 'Skull'],
                        correctIndex: 1,
                        explanation: 'The Clavicle (collarbone) is a gentle horizontal S-curved strut at the top of the chest.',
                        highlightPartId: 'clavicle',
                        requiredLayer: 'bones',
                    },
                    {
                        id: 'q-l3-3',
                        type: 'hotspot',
                        prompt: 'Tap the STERNUM (flat necktie-shaped breastbone) on the skeleton!',
                        hint: 'Right down the center of the chest between the ribs.',
                        targetPartId: 'sternum',
                        requiredLayer: 'bones',
                    },
                    {
                        id: 'q-l3-4',
                        type: 'choice',
                        prompt: 'Which structure is built from 33 stacked ring-shaped blocks forming a gentle S-wave down your back?',
                        options: ['Ribcage', 'Clavicle', 'Spine (Vertebral Column)', 'Sternum'],
                        correctIndex: 2,
                        explanation: 'Your Spine is made of 33 stacked vertebrae that bend smoothly and guard the spinal cord.',
                        highlightPartId: 'spine',
                        requiredLayer: 'bones',
                    },
                    {
                        id: 'q-l3-5',
                        type: 'hotspot',
                        prompt: 'Tap the RIBCAGE (the curved C-arch protective basket)!',
                        hint: 'Curved arches wrapping around the chest.',
                        targetPartId: 'ribcage',
                        requiredLayer: 'bones',
                    },
                ],
            },
            {
                id: 'l3-arms',
                levelId: 'level-3',
                number: '3.2',
                title: 'Pelvis, Arms & Hands',
                subtitle: 'Butterfly Basin, Shafts & Twin Rods',
                defaultLayer: 'bones',
                allowedLayers: ['bones', 'blood', 'lymph', 'nerves', 'muscle', 'skin'],
                partIds: ['pelvis', 'humerus', 'radius-ulna', 'hand-bones'],
                quiz: [
                    {
                        id: 'q-l3-6',
                        type: 'choice',
                        prompt: 'Which bone is shaped like a wide "butterfly or bowl basin" supporting your spine?',
                        options: ['Humerus', 'Pelvis', 'Sternum', 'Radius & Ulna'],
                        correctIndex: 1,
                        explanation: 'The Pelvis flares out like butterfly wings forming a sturdy bowl (Latin for pelvis!).',
                        highlightPartId: 'pelvis',
                        requiredLayer: 'bones',
                    },
                    {
                        id: 'q-l3-7',
                        type: 'hotspot',
                        prompt: 'Tap the HUMERUS (upper arm bone) on the skeleton!',
                        hint: 'The single long bone between shoulder and elbow.',
                        targetPartId: 'humerus',
                        requiredLayer: 'bones',
                    },
                    {
                        id: 'q-l3-8',
                        type: 'hotspot',
                        prompt: 'Tap the RADIUS & ULNA (twin parallel forearm bones)!',
                        hint: 'Look between the elbow and the wrist.',
                        targetPartId: 'radius-ulna',
                        requiredLayer: 'bones',
                    },
                    {
                        id: 'q-l3-9',
                        type: 'choice',
                        prompt: 'What shape best describes the Hand Bones?',
                        options: [
                            'One solid flat shield',
                            'Clustered wrist pebbles + 5 fanning rods + jointed finger segments',
                            'A single long ball-and-socket shaft',
                            'Curved C-shaped arches',
                        ],
                        correctIndex: 1,
                        explanation: 'Hands combine 8 wrist pebbles (carpals), 5 palm rods (metacarpals), and 14 jointed phalanges.',
                        highlightPartId: 'hand-bones',
                        requiredLayer: 'bones',
                    },
                ],
            },
            {
                id: 'l3-legs',
                levelId: 'level-3',
                number: '3.3',
                title: 'Legs & Feet',
                subtitle: 'Longest Pillar, Shield Cap & Spring Arch',
                defaultLayer: 'bones',
                allowedLayers: ['bones', 'blood', 'lymph', 'nerves', 'muscle', 'skin'],
                partIds: ['femur', 'patella', 'tibia-fibula', 'foot-bones'],
                quiz: [
                    {
                        id: 'q-l3-10',
                        type: 'hotspot',
                        prompt: 'Tap the FEMUR (longest & strongest thigh bone) on the skeleton!',
                        hint: 'Between the hip socket and the knee.',
                        targetPartId: 'femur',
                        requiredLayer: 'bones',
                    },
                    {
                        id: 'q-l3-11',
                        type: 'choice',
                        prompt: 'Which bone has a "small triangular shield" shape floating at the front of the knee?',
                        options: ['Fibula', 'Patella (Kneecap)', 'Tibia', 'Pelvis'],
                        correctIndex: 1,
                        explanation: 'The Patella is a small rounded triangle that protects your knee hinge.',
                        highlightPartId: 'patella',
                        requiredLayer: 'bones',
                    },
                    {
                        id: 'q-l3-12',
                        type: 'hotspot',
                        prompt: 'Tap the PATELLA (kneecap) on the skeleton!',
                        hint: 'The small triangular cap right on the knee.',
                        targetPartId: 'patella',
                        requiredLayer: 'bones',
                    },
                    {
                        id: 'q-l3-13',
                        type: 'choice',
                        prompt: 'In your lower leg, how do the Tibia & Fibula differ in shape?',
                        options: [
                            'Tibia is a thick prism shinbone; Fibula is a pencil-thin side splint',
                            'Fibula is larger than the Femur',
                            'Both are round flat circles',
                            'They are shaped like a butterfly bowl',
                        ],
                        correctIndex: 0,
                        explanation: 'The thick Tibia carries weight while the thin Fibula runs alongside it to stabilize the ankle.',
                        highlightPartId: 'tibia-fibula',
                        requiredLayer: 'bones',
                    },
                    {
                        id: 'q-l3-14',
                        type: 'hotspot',
                        prompt: 'Tap the FOOT BONES (bridged arch & toes) on the skeleton!',
                        hint: 'At the very bottom of the skeleton.',
                        targetPartId: 'foot-bones',
                        requiredLayer: 'bones',
                    },
                ],
            },
        ],
    },
];
