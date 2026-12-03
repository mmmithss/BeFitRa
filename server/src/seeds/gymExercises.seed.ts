import Exercise from "../models/Exercise.js";
import { devLog } from "../utils/devLogger.js";
import {
  YUHONAS_GYM_EXERCISES,
  type SeedExercise,
} from "./yuhonasGymExercises.data.js";

const YUHONAS_BASE =
  "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";

const yuhonasImages = (folder: string): string[] => [
  `${YUHONAS_BASE}${folder}/0.jpg`,
  `${YUHONAS_BASE}${folder}/1.jpg`,
];

const CANONICAL_GYM_EXERCISES: SeedExercise[] = [
  // ---- CHEST ----
  {
    sourceId: "Barbell_Bench_Press_-_Medium_Grip",
    name: "Barbell Bench Press",
    slug: "barbell-bench-press",
    description:
      "Classic flat bench compound press targeting the chest, front delts, and triceps.",
    instructions: [
      "Lie flat on the bench with eyes under the bar and feet planted.",
      "Grip slightly wider than shoulder-width, unrack, and lower to mid-chest.",
      "Press explosively back to lockout while keeping shoulder blades retracted.",
    ],
    imageUrl: yuhonasImages("Barbell_Bench_Press_-_Medium_Grip")[0]!,
    images: yuhonasImages("Barbell_Bench_Press_-_Medium_Grip"),
    primaryMuscle: "chest",
    secondaryMuscles: ["shoulders", "triceps"],
    equipment: ["barbell"],
    category: "compound",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Incline_Dumbbell_Press",
    name: "Incline Dumbbell Press",
    slug: "incline-dumbbell-press",
    description:
      "Upper-chest focused dumbbell press performed on a 30–45 degree incline bench.",
    instructions: [
      "Set bench to 30–45 degrees and kick dumbbells up to shoulder level.",
      "Lower dumbbells with elbows tucked ~45 degrees until a deep chest stretch.",
      "Press dumbbells up and slightly inward without clanking at the top.",
    ],
    imageUrl: yuhonasImages("Incline_Dumbbell_Press")[0]!,
    images: yuhonasImages("Incline_Dumbbell_Press"),
    primaryMuscle: "chest",
    secondaryMuscles: ["shoulders", "triceps"],
    equipment: ["dumbbell"],
    category: "compound",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Cable_Crossover",
    name: "Cable Chest Fly",
    slug: "cable-chest-fly",
    description:
      "Constant-tension isolation movement on a dual cable crossover station.",
    instructions: [
      "Set pulleys to chest height and step forward into a staggered stance.",
      "With a slight elbow bend, bring handles together in front of your chest.",
      "Control the return until feeling a full pectoral stretch.",
    ],
    imageUrl: yuhonasImages("Cable_Crossover")[0]!,
    images: yuhonasImages("Cable_Crossover"),
    primaryMuscle: "chest",
    secondaryMuscles: ["shoulders"],
    equipment: ["cable"],
    category: "isolation",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Machine_Bench_Press",
    name: "Chest Press Machine",
    slug: "chest-press-machine",
    description:
      "Guided horizontal press on a plate-loaded or pin-loaded chest press machine.",
    instructions: [
      "Adjust seat height so handles align with mid-chest.",
      "Press handles forward to near lockout without shrugging shoulders.",
      "Return under control to the start position.",
    ],
    imageUrl: yuhonasImages("Machine_Bench_Press")[0]!,
    images: yuhonasImages("Machine_Bench_Press"),
    primaryMuscle: "chest",
    secondaryMuscles: ["triceps", "shoulders"],
    equipment: ["machine", "plate_loaded"],
    category: "compound",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Butterfly",
    name: "Pec Deck Machine Fly",
    slug: "pec-deck-machine-fly",
    description: "Seated machine fly providing stable chest isolation.",
    instructions: [
      "Adjust seat so arms are parallel to the floor.",
      "Squeeze handles together in front of your sternum.",
      "Slowly open arms back to a comfortable stretch.",
    ],
    imageUrl: yuhonasImages("Butterfly")[0]!,
    images: yuhonasImages("Butterfly"),
    primaryMuscle: "chest",
    secondaryMuscles: [],
    equipment: ["machine"],
    category: "isolation",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },

  // ---- BACK / LATS ----
  {
    sourceId: "Close-Grip_Front_Lat_Pulldown",
    name: "Lat Pulldown",
    slug: "lat-pulldown",
    description:
      "Vertical pulling cable machine exercise for lat width and upper back.",
    instructions: [
      "Secure thighs under pads and grip the bar slightly wider than shoulders.",
      "Pull the bar down toward the upper chest by driving elbows down.",
      "Control the bar back up to full overhead extension.",
    ],
    imageUrl: yuhonasImages("Close-Grip_Front_Lat_Pulldown")[0]!,
    images: yuhonasImages("Close-Grip_Front_Lat_Pulldown"),
    primaryMuscle: "lats",
    secondaryMuscles: ["back", "biceps"],
    equipment: ["cable", "machine"],
    category: "compound",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Seated_Cable_Rows",
    name: "Seated Cable Row",
    slug: "seated-cable-row",
    description: "Horizontal cable row targeting mid-back thickness and lats.",
    instructions: [
      "Sit tall with feet braced and knees slightly bent.",
      "Pull the attachment to your lower ribcage while squeezing shoulder blades.",
      "Extend arms forward slowly without rounding the lower back.",
    ],
    imageUrl: yuhonasImages("Seated_Cable_Rows")[0]!,
    images: yuhonasImages("Seated_Cable_Rows"),
    primaryMuscle: "back",
    secondaryMuscles: ["lats", "biceps", "traps"],
    equipment: ["cable"],
    category: "compound",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Bent_Over_Barbell_Row",
    name: "Barbell Bent-Over Row",
    slug: "barbell-bent-over-row",
    description:
      "Free-weight compound row for overall back thickness and posterior chain stability.",
    instructions: [
      "Hinge at the hips with a flat back and grip the barbell outside knees.",
      "Row the bar toward the lower sternum/navel.",
      "Lower under control while maintaining torso angle.",
    ],
    imageUrl: yuhonasImages("Bent_Over_Barbell_Row")[0]!,
    images: yuhonasImages("Bent_Over_Barbell_Row"),
    primaryMuscle: "back",
    secondaryMuscles: ["lats", "biceps", "lumbar"],
    equipment: ["barbell"],
    category: "compound",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "One-Arm_Dumbbell_Row",
    name: "Single-Arm Dumbbell Row",
    slug: "single-arm-dumbbell-row",
    description: "Unilateral dumbbell row supported on a flat bench.",
    instructions: [
      "Brace one knee and hand on a bench with a neutral spine.",
      "Pull the dumbbell toward your hip pocket.",
      "Lower fully to stretch the lat before the next rep.",
    ],
    imageUrl: yuhonasImages("One-Arm_Dumbbell_Row")[0]!,
    images: yuhonasImages("One-Arm_Dumbbell_Row"),
    primaryMuscle: "lats",
    secondaryMuscles: ["back", "biceps"],
    equipment: ["dumbbell"],
    category: "compound",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Pullups",
    name: "Pull-Up",
    slug: "pull-up",
    description:
      "Bodyweight vertical pull performed on a gym pull-up rig or assisted machine.",
    instructions: [
      "Hang from the bar with an overhand grip wider than shoulder-width.",
      "Pull your chest toward the bar until chin clears it.",
      "Lower smoothly to a dead hang.",
    ],
    imageUrl: yuhonasImages("Pullups")[0]!,
    images: yuhonasImages("Pullups"),
    primaryMuscle: "lats",
    secondaryMuscles: ["back", "biceps", "forearms"],
    equipment: ["bodyweight", "machine"],
    category: "compound",
    trackingType: "bodyweight_reps",
    isGymAvailable: true,
  },

  // ---- SHOULDERS ----
  {
    sourceId: "Barbell_Shoulder_Press",
    name: "Overhead Barbell Press",
    slug: "overhead-barbell-press",
    description:
      "Standing or seated barbell press building anterior and lateral deltoid strength.",
    instructions: [
      "Unrack barbell at collarbone height with core and glutes braced.",
      "Press straight overhead, moving head slightly back then through.",
      "Lower under control back to the upper chest.",
    ],
    imageUrl: yuhonasImages("Barbell_Shoulder_Press")[0]!,
    images: yuhonasImages("Barbell_Shoulder_Press"),
    primaryMuscle: "shoulders",
    secondaryMuscles: ["triceps", "traps"],
    equipment: ["barbell"],
    category: "compound",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Dumbbell_Shoulder_Press",
    name: "Seated Dumbbell Shoulder Press",
    slug: "seated-dumbbell-shoulder-press",
    description: "Seated overhead dumbbell press for shoulder hypertrophy.",
    instructions: [
      "Sit upright on a high-back bench with dumbbells at ear level.",
      "Press overhead until arms are nearly extended.",
      "Lower smoothly to starting position.",
    ],
    imageUrl: yuhonasImages("Dumbbell_Shoulder_Press")[0]!,
    images: yuhonasImages("Dumbbell_Shoulder_Press"),
    primaryMuscle: "shoulders",
    secondaryMuscles: ["triceps"],
    equipment: ["dumbbell"],
    category: "compound",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Side_Lateral_Raise",
    name: "Dumbbell Lateral Raise",
    slug: "dumbbell-lateral-raise",
    description:
      "Isolation exercise targeting the medial deltoid for shoulder width.",
    instructions: [
      "Stand tall holding dumbbells at your sides with a soft elbow bend.",
      "Raise arms out to the sides up to shoulder height.",
      "Lower slowly without swinging your torso.",
    ],
    imageUrl: yuhonasImages("Side_Lateral_Raise")[0]!,
    images: yuhonasImages("Side_Lateral_Raise"),
    primaryMuscle: "shoulders",
    secondaryMuscles: ["traps"],
    equipment: ["dumbbell"],
    category: "isolation",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Face_Pull",
    name: "Cable Face Pull",
    slug: "cable-face-pull",
    description:
      "Rear-delt and upper-back cable movement supporting shoulder health.",
    instructions: [
      "Set a rope attachment at upper-chest to eye level.",
      "Pull the rope toward your face while externally rotating thumbs back.",
      "Control the return to full arm extension.",
    ],
    imageUrl: yuhonasImages("Face_Pull")[0]!,
    images: yuhonasImages("Face_Pull"),
    primaryMuscle: "shoulders",
    secondaryMuscles: ["traps", "back"],
    equipment: ["cable"],
    category: "isolation",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },

  // ---- ARMS ----
  {
    sourceId: "EZ-Bar_Curl",
    name: "EZ-Bar Bicep Curl",
    slug: "ez-bar-bicep-curl",
    description:
      "Ergonomic barbell curl targeting the biceps with reduced wrist strain.",
    instructions: [
      "Hold the EZ-bar on the angled grips with elbows pinned to your sides.",
      "Curl up toward the shoulders without swinging the torso.",
      "Lower under control to near full extension.",
    ],
    imageUrl: yuhonasImages("EZ-Bar_Curl")[0]!,
    images: yuhonasImages("EZ-Bar_Curl"),
    primaryMuscle: "biceps",
    secondaryMuscles: ["forearms"],
    equipment: ["ez_bar", "barbell"],
    category: "isolation",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Alternate_Hammer_Curl",
    name: "Dumbbell Hammer Curl",
    slug: "dumbbell-hammer-curl",
    description:
      "Neutral-grip dumbbell curl emphasizing the brachialis, biceps, and forearms.",
    instructions: [
      "Hold dumbbells with palms facing your torso.",
      "Curl weights up keeping wrists neutral and elbows stationary.",
      "Lower slowly back to your sides.",
    ],
    imageUrl: yuhonasImages("Alternate_Hammer_Curl")[0]!,
    images: yuhonasImages("Alternate_Hammer_Curl"),
    primaryMuscle: "biceps",
    secondaryMuscles: ["forearms"],
    equipment: ["dumbbell"],
    category: "isolation",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Triceps_Pushdown_-_Rope_Attachment",
    name: "Cable Tricep Rope Pushdown",
    slug: "cable-tricep-rope-pushdown",
    description:
      "High-pulley cable extension isolating all three heads of the triceps.",
    instructions: [
      "Attach a rope to a high pulley and tuck elbows close to your ribs.",
      "Extend forearms downward and spread the rope ends apart at the bottom.",
      "Control the weight back to 90 degrees or slightly above.",
    ],
    imageUrl: yuhonasImages("Triceps_Pushdown_-_Rope_Attachment")[0]!,
    images: yuhonasImages("Triceps_Pushdown_-_Rope_Attachment"),
    primaryMuscle: "triceps",
    secondaryMuscles: [],
    equipment: ["cable"],
    category: "isolation",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Cable_Rope_Overhead_Triceps_Extension",
    name: "Overhead Cable Tricep Extension",
    slug: "overhead-cable-tricep-extension",
    description:
      "Overhead cable stretch focusing on the long head of the triceps.",
    instructions: [
      "Face away from a low or mid cable pulley holding the rope overhead.",
      "Extend arms forward/upward keeping upper arms fixed.",
      "Lower behind your head for a full tricep stretch.",
    ],
    imageUrl: yuhonasImages("Cable_Rope_Overhead_Triceps_Extension")[0]!,
    images: yuhonasImages("Cable_Rope_Overhead_Triceps_Extension"),
    primaryMuscle: "triceps",
    secondaryMuscles: [],
    equipment: ["cable"],
    category: "isolation",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },

  // ---- LEGS ----
  {
    sourceId: "Barbell_Full_Squat",
    name: "Barbell Back Squat",
    slug: "barbell-back-squat",
    description: "Foundational lower-body barbell compound lift in a squat rack.",
    instructions: [
      "Position bar across upper traps, unrack, and brace your core.",
      "Squat down until thighs reach at least parallel while keeping knees tracking toes.",
      "Drive through mid-foot back to standing.",
    ],
    imageUrl: yuhonasImages("Barbell_Full_Squat")[0]!,
    images: yuhonasImages("Barbell_Full_Squat"),
    primaryMuscle: "quads",
    secondaryMuscles: ["glutes", "hamstrings", "lumbar"],
    equipment: ["barbell"],
    category: "compound",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Leg_Press",
    name: "45-Degree Leg Press",
    slug: "45-degree-leg-press",
    description:
      "Plate-loaded sled machine targeting quads and glutes with back support.",
    instructions: [
      "Place feet shoulder-width apart on the sled and release safety catches.",
      "Lower sled until knees bend ~90 degrees without lifting hips off the pad.",
      "Press back up without locking knees harshly.",
    ],
    imageUrl: yuhonasImages("Leg_Press")[0]!,
    images: yuhonasImages("Leg_Press"),
    primaryMuscle: "quads",
    secondaryMuscles: ["glutes", "hamstrings"],
    equipment: ["machine", "plate_loaded"],
    category: "compound",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Smith_Machine_Squat",
    name: "Smith Machine Squat",
    slug: "smith-machine-squat",
    description:
      "Guided barbell squat on a Smith machine for quad-biased stability.",
    instructions: [
      "Position feet slightly forward of the bar path and unhook latches.",
      "Descend smoothly to depth.",
      "Drive up to standing and re-latch at completion.",
    ],
    imageUrl: yuhonasImages("Smith_Machine_Squat")[0]!,
    images: yuhonasImages("Smith_Machine_Squat"),
    primaryMuscle: "quads",
    secondaryMuscles: ["glutes"],
    equipment: ["smith_machine"],
    category: "compound",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Leg_Extensions",
    name: "Leg Extension Machine",
    slug: "leg-extension-machine",
    description: "Seated knee-extension machine isolating the quadriceps.",
    instructions: [
      "Align knee joint with the machine pivot and rest shin pad above ankles.",
      "Extend knees smoothly to full contraction.",
      "Lower weight under control without letting plates slam.",
    ],
    imageUrl: yuhonasImages("Leg_Extensions")[0]!,
    images: yuhonasImages("Leg_Extensions"),
    primaryMuscle: "quads",
    secondaryMuscles: [],
    equipment: ["machine"],
    category: "isolation",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Romanian_Deadlift",
    name: "Barbell Romanian Deadlift",
    slug: "barbell-romanian-deadlift",
    description: "Hip-hinge barbell lift emphasizing hamstrings and glutes.",
    instructions: [
      "Hold barbell at hip height with soft knees and braced lats.",
      "Push hips back keeping the bar close to thighs until mid-shin stretch.",
      "Drive hips forward to stand tall.",
    ],
    imageUrl: yuhonasImages("Romanian_Deadlift")[0]!,
    images: yuhonasImages("Romanian_Deadlift"),
    primaryMuscle: "hamstrings",
    secondaryMuscles: ["glutes", "lumbar"],
    equipment: ["barbell"],
    category: "compound",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Seated_Leg_Curl",
    name: "Seated Leg Curl Machine",
    slug: "seated-leg-curl-machine",
    description:
      "Machine hamstring curl with hip flexion for deep hamstring stretch.",
    instructions: [
      "Secure lap pad and position ankle roller behind lower calves.",
      "Curl legs down/back forcefully and squeeze hamstrings.",
      "Return slowly to full extension.",
    ],
    imageUrl: yuhonasImages("Seated_Leg_Curl")[0]!,
    images: yuhonasImages("Seated_Leg_Curl"),
    primaryMuscle: "hamstrings",
    secondaryMuscles: ["calves"],
    equipment: ["machine"],
    category: "isolation",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Barbell_Deadlift",
    name: "Conventional Barbell Deadlift",
    slug: "conventional-barbell-deadlift",
    description: "Full posterior-chain compound pull from the gym floor.",
    instructions: [
      "Stand with mid-foot under the bar, grip just outside shins, and flatten back.",
      "Push the floor away and lock hips and knees together at the top.",
      "Hinge hips back to return bar cleanly to the floor.",
    ],
    imageUrl: yuhonasImages("Barbell_Deadlift")[0]!,
    images: yuhonasImages("Barbell_Deadlift"),
    primaryMuscle: "back",
    secondaryMuscles: ["hamstrings", "glutes", "lumbar", "traps"],
    equipment: ["barbell"],
    category: "compound",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Barbell_Hip_Thrust",
    name: "Hip Thrust Machine",
    slug: "hip-thrust-machine",
    description:
      "Guided glute bridge/hip thrust station targeting glute maximus.",
    instructions: [
      "Rest upper back against the pad and secure the belt across hips.",
      "Drive through heels until hips reach full extension.",
      "Lower under control without losing lumbar neutrality.",
    ],
    imageUrl: yuhonasImages("Barbell_Hip_Thrust")[0]!,
    images: yuhonasImages("Barbell_Hip_Thrust"),
    primaryMuscle: "glutes",
    secondaryMuscles: ["hamstrings"],
    equipment: ["machine", "barbell"],
    category: "compound",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Standing_Calf_Raises",
    name: "Standing Calf Raise Machine",
    slug: "standing-calf-raise-machine",
    description: "Loaded calf raise machine targeting the gastrocnemius.",
    instructions: [
      "Place balls of feet on the platform edge with shoulders under pads.",
      "Lower heels for a deep stretch, pause briefly, then press onto toes.",
      "Control the eccentric phase on every rep.",
    ],
    imageUrl: yuhonasImages("Standing_Calf_Raises")[0]!,
    images: yuhonasImages("Standing_Calf_Raises"),
    primaryMuscle: "calves",
    secondaryMuscles: [],
    equipment: ["machine"],
    category: "isolation",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },

  // ---- CORE ----
  {
    sourceId: "Cable_Crunch",
    name: "Kneeling Cable Crunch",
    slug: "kneeling-cable-crunch",
    description: "Weighted spinal-flexion crunch performed at a cable stack.",
    instructions: [
      "Kneel below a high pulley holding a rope beside your temples.",
      "Flex your spine to curl ribs toward your pelvis without hinging hips.",
      "Return smoothly to an upright torso stretch.",
    ],
    imageUrl: yuhonasImages("Cable_Crunch")[0]!,
    images: yuhonasImages("Cable_Crunch"),
    primaryMuscle: "abs",
    secondaryMuscles: ["obliques"],
    equipment: ["cable"],
    category: "core",
    trackingType: "weight_reps",
    isGymAvailable: true,
  },
  {
    sourceId: "Hanging_Leg_Raise",
    name: "Hanging Leg Raise",
    slug: "hanging-leg-raise",
    description: "Core movement performed on a pull-up bar or captain's chair.",
    instructions: [
      "Hang with shoulders engaged.",
      "Curl pelvis upward and raise legs toward horizontal or toes-to-bar.",
      "Lower slowly without swinging.",
    ],
    imageUrl: yuhonasImages("Hanging_Leg_Raise")[0]!,
    images: yuhonasImages("Hanging_Leg_Raise"),
    primaryMuscle: "abs",
    secondaryMuscles: ["obliques", "forearms"],
    equipment: ["bodyweight"],
    category: "core",
    trackingType: "bodyweight_reps",
    isGymAvailable: true,
  },
];

const canonicalSlugs = new Set(CANONICAL_GYM_EXERCISES.map((e) => e.slug));
const canonicalNames = new Set(
  CANONICAL_GYM_EXERCISES.map((e) => e.name.toLowerCase())
);
const canonicalSourceIds = new Set(
  CANONICAL_GYM_EXERCISES.map((e) => e.sourceId).filter(Boolean)
);

export const GYM_EXERCISES_SEED: SeedExercise[] = [
  ...CANONICAL_GYM_EXERCISES,
  ...YUHONAS_GYM_EXERCISES.filter(
    (ex) =>
      !canonicalSlugs.has(ex.slug) &&
      !canonicalNames.has(ex.name.toLowerCase()) &&
      !(ex.sourceId && canonicalSourceIds.has(ex.sourceId))
  ),
];

export async function seedGymExercises(): Promise<{
  total: number;
  upserted: number;
}> {
  devLog.enter("seedGymExercises", { count: GYM_EXERCISES_SEED.length });

  const ops = GYM_EXERCISES_SEED.map((exercise) => ({
    updateOne: {
      filter: { slug: exercise.slug },
      update: { $set: exercise },
      upsert: true,
    },
  }));

  const result = await Exercise.bulkWrite(ops, { ordered: false });
  const upserted = result.upsertedCount + result.modifiedCount;
  devLog.exit("seedGymExercises", {
    total: GYM_EXERCISES_SEED.length,
    upserted,
  });

  return {
    total: GYM_EXERCISES_SEED.length,
    upserted,
  };
}
