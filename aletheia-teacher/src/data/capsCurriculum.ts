import type { CapsWeekPlan, FoundationGrade, SubjectKey } from '../types/teacher';

export interface GradeWeeklyCell {
  title: string;
  detail: string;
  tag: string;
}

export interface GradeCapsBundle {
  grade: FoundationGrade;
  term: 1 | 2 | 3 | 4;
  plan: CapsWeekPlan;
  weeklySchedule: Record<SubjectKey, GradeWeeklyCell[]>;
  mathsDrillSamples: {
    id: string;
    label: string;
    items: string[];
  }[];
  handwritingSpacingMm: string;
}

const TERM_THEMES: Record<FoundationGrade, Record<1 | 2 | 3 | 4, string>> = {
  1: {
    1: 'Me, My Family & My School',
    2: 'My Home, Safety & Healthy Habits',
    3: 'Plants, Seeds & Weather Around Us',
    4: 'Homes, Picture Maps & Water',
  },
  2: {
    1: 'Everyone is Special & Healthy Habits',
    2: 'Seasons, Farm Animals & Soil',
    3: 'Transport, Road Safety & People Who Help Us',
    4: 'Our Country South Africa & Communication',
  },
  3: {
    1: 'About Me, Rights & Responsibilities',
    2: 'Healthy Eating, Insects & Life Cycles',
    3: 'Public Safety, Pollution & Recycling',
    4: 'Products, Disasters & Animals That Help Us',
  },
};

const GRADE_PHONICS: Record<
  FoundationGrade,
  Record<1 | 2 | 3 | 4, { focusLabel: string; words: string[]; sightWords: string[]; dbePages: string }>
> = {
  1: {
    1: {
      focusLabel: 'Single sounds (s, a, t, p, i, n) & CVC blending',
      words: ['sat', 'pat', 'tap', 'pin', 'tin', 'sit', 'nap', 'pan'],
      sightWords: ['I', 'am', 'the', 'and', 'my', 'we', 'see', 'is'],
      dbePages: 'pp. 10–15',
    },
    2: {
      focusLabel: 'Short vowels (-at, -an, -in, -op) word families',
      words: ['cat', 'hat', 'man', 'fan', 'bin', 'win', 'hop', 'top'],
      sightWords: ['he', 'she', 'can', 'play', 'like', 'look', 'for', 'you'],
      dbePages: 'pp. 34–39',
    },
    3: {
      focusLabel: 'Beginning blends & digraphs (sh-, ch-, th-)',
      words: ['shop', 'ship', 'chin', 'chop', 'thin', 'this', 'chat', 'shed'],
      sightWords: ['they', 'with', 'have', 'here', 'come', 'said', 'went', 'into'],
      dbePages: 'pp. 12–17 (Book 2)',
    },
    4: {
      focusLabel: 'Final digraphs (-ck, -ng, -ll) & simple sentences',
      words: ['duck', 'sock', 'ring', 'king', 'bell', 'hill', 'rock', 'sing'],
      sightWords: ['there', 'where', 'what', 'when', 'some', 'from', 'little', 'good'],
      dbePages: 'pp. 42–47 (Book 2)',
    },
  },
  2: {
    1: {
      focusLabel: 'Consonant digraphs sh- (initial) and -sh (final)',
      words: ['ship', 'shop', 'shell', 'shed', 'fish', 'dish', 'wish', 'brush'],
      sightWords: ['she', 'should', 'show', 'was', 'they', 'with', 'have', 'said'],
      dbePages: 'pp. 18–23',
    },
    2: {
      focusLabel: 'Long vowel digraphs (ee, oo, ea)',
      words: ['tree', 'seed', 'book', 'moon', 'leaf', 'read', 'feet', 'spoon'],
      sightWords: ['because', 'could', 'would', 'every', 'again', 'about', 'after', 'before'],
      dbePages: 'pp. 44–49',
    },
    3: {
      focusLabel: 'Vowel teams (ai, ay, oa, ow)',
      words: ['rain', 'train', 'play', 'stay', 'boat', 'road', 'snow', 'grow'],
      sightWords: ['around', 'always', 'friend', 'people', 'school', 'today', 'right', 'first'],
      dbePages: 'pp. 14–19 (Book 2)',
    },
    4: {
      focusLabel: 'Magic-e (a_e, i_e, o_e) & compound words',
      words: ['cake', 'name', 'kite', 'time', 'home', 'stone', 'sunshine', 'rainbow'],
      sightWords: ['through', 'together', 'different', 'another', 'thought', 'morning', 'country', 'write'],
      dbePages: 'pp. 48–53 (Book 2)',
    },
  },
  3: {
    1: {
      focusLabel: 'Three-letter blends (str-, spr-, scr-) & silent-e review',
      words: ['street', 'strong', 'spring', 'spray', 'scrape', 'screen', 'stream', 'stride'],
      sightWords: ['because', 'different', 'important', 'together', 'remember', 'through', 'between', 'enough'],
      dbePages: 'pp. 16–21',
    },
    2: {
      focusLabel: 'R-controlled vowels (ar, er, ir, or, ur) & prefixes',
      words: ['garden', 'letter', 'circle', 'morning', 'purple', 'unhappy', 'rewrite', 'farmer'],
      sightWords: ['although', 'beautiful', 'carefully', 'discover', 'everyone', 'favorite', 'probably', 'question'],
      dbePages: 'pp. 46–51',
    },
    3: {
      focusLabel: 'Soft c/g, homophones & suffixes (-ful, -less, -ly)',
      words: ['centre', 'gentle', 'helpful', 'careless', 'quietly', 'peaceful', 'recycle', 'protect'],
      sightWords: ['environment', 'community', 'dangerous', 'necessary', 'separate', 'tomorrow', 'usually', 'whether'],
      dbePages: 'pp. 18–23 (Book 2)',
    },
    4: {
      focusLabel: 'Multi-syllable spelling, contractions & comprehension',
      words: ['elephant', 'hospital', 'couldn’t', 'shouldn’t', 'adventure', 'celebrate', 'direction', 'knowledge'],
      sightWords: ['especially', 'experience', 'government', 'information', 'interesting', 'particular', 'understand', 'wonderful'],
      dbePages: 'pp. 50–55 (Book 2)',
    },
  },
};

const GRADE_MATHS: Record<
  FoundationGrade,
  Record<
    1 | 2 | 3 | 4,
    {
      range: string;
      skip: string;
      money: string;
      spaceMeasure: string;
      dbePages: string;
      drills: { id: string; label: string; items: string[] }[];
    }
  >
> = {
  1: {
    1: {
      range: 'Number Range 0–20: Counting objects, comparing more/less & ordering',
      skip: 'Counting forwards & backwards in 1s and 2s up to 20',
      money: 'Recognising South African 10c, 20c, 50c, R1 & R2 coins',
      spaceMeasure: '3D objects (balls & boxes) and comparing length (longer/shorter)',
      dbePages: 'pp. 12–17',
      drills: [
        {
          id: 'g1-bonds',
          label: 'Grade 1 Number Bonds to 10 (0–20)',
          items: [
            '4 + ___ = 10',
            '7 + ___ = 10',
            '10 − 3 = ___',
            'Count in 1s: 11, 12, ___, ___, 15',
            '1 more than 14 is ___',
            '1 less than 19 is ___',
          ],
        },
        {
          id: 'g1-coins',
          label: 'Grade 1 SA Coins (10c, 20c, R1, R2)',
          items: [
            'R1 + R1 = R ____',
            'R2 + R1 = R ____',
            '10c + 10c = ____c',
            '20c + 10c = ____c',
            'Draw R1 coins to make R4: ________',
            'Which coin is worth more: R2 or 50c? ____',
          ],
        },
      ],
    },
    2: {
      range: 'Number Range 0–50: Grouping in tens and ones, bonds to 10',
      skip: 'Skip counting in 2s, 5s, and 10s up to 50',
      money: 'Combining R1, R2, R5 coins up to R10',
      spaceMeasure: '2D shapes (circles, triangles, squares) & mass (heavy/light)',
      dbePages: 'pp. 36–41',
      drills: [
        {
          id: 'g1-skip',
          label: 'Skip Counting in 2s, 5s & 10s (0–50)',
          items: [
            '2, 4, 6, ___, ___, 12',
            '5, 10, 15, ___, ___, 30',
            '10, 20, ___, ___, 50',
            'R5 + R2 = R ____',
            '8 + 5 = ___',
            '15 − 4 = ___',
          ],
        },
      ],
    },
    3: {
      range: 'Number Range 0–80: Place value tens & units, addition/subtraction to 15',
      skip: 'Skip counting in 2s, 5s, and 10s up to 80',
      money: 'Tuck-shop change within R15 and 50c/20c totals',
      spaceMeasure: 'Capacity (full/empty) & days of the week',
      dbePages: 'pp. 16–21 (Book 2)',
      drills: [
        {
          id: 'g1-t3',
          label: 'Place Value & Sums to 15',
          items: [
            '24 = ___ tens + ___ units',
            '9 + 6 = ___',
            '15 − 7 = ___',
            'R10 − R4 = R ____',
            'Count in 5s: 25, 30, ___, ___, 45',
            'Double 7 = ___',
          ],
        },
      ],
    },
    4: {
      range: 'Number Range 0–100: Doubling, halving & word problems to 20',
      skip: 'Skip counting in 2s, 5s, and 10s up to 100',
      money: 'Solving Rands & cents shopping problems up to R20',
      spaceMeasure: 'Symmetry, position & informal measurement',
      dbePages: 'pp. 44–49 (Book 2)',
      drills: [
        {
          id: 'g1-t4',
          label: 'Numbers to 100 & Doubling',
          items: [
            'Double 8 = ___',
            'Half of 16 = ___',
            '60, 70, ___, ___, 100',
            'R10 + R5 + R2 = R ____',
            '18 − 9 = ___',
            '13 + 7 = ___',
          ],
        },
      ],
    },
  },
  2: {
    1: {
      range: 'Number Range 0–50: Counting forwards/backwards, ordering & place value',
      skip: 'Skip counting in 2s and 5s up to 50 using number charts & counters',
      money: 'South African Coins: 10c, 20c, 50c, R1, R2, R5 totals & tuck-shop sums',
      spaceMeasure: '3D objects (spheres, prisms, cylinders) & time (hours/half-hours)',
      dbePages: 'pp. 16–21',
      drills: [
        {
          id: 'g2-coins',
          label: 'South African Coins (10c–R5)',
          items: [
            'R2 + R1 + R1 = R ____',
            'R5 + R2 + R1 = R ____',
            '50c + 20c + 10c = ____c',
            '20c + 20c + 10c = ____c',
            'R5 + R5 = R ____',
            'Draw coins to make R7: ______________',
          ],
        },
        {
          id: 'g2-skip',
          label: 'Skip Counting in 2s & 5s (0–50)',
          items: [
            'Count in 2s: 12, 14, ___, ___, 20, ___',
            'Count in 2s: 34, 36, ___, ___, 42, ___',
            'Count in 5s: 5, 10, ___, ___, 25, ___',
            'Count in 5s: 30, 35, ___, ___, 50',
            'Backwards in 2s: 20, 18, ___, ___, 12',
            'Backwards in 5s: 45, 40, ___, ___, 25',
          ],
        },
      ],
    },
    2: {
      range: 'Number Range 0–100: Breaking down tens & units, addition/subtraction to 50',
      skip: 'Skip counting in 2s, 3s, 4s, 5s, and 10s up to 100',
      money: 'Rands & cents change up to R50 (R10, R20 notes & coins)',
      spaceMeasure: 'Length in metres/informal units & 2D shape properties',
      dbePages: 'pp. 40–45',
      drills: [
        {
          id: 'g2-t2',
          label: 'Grade 2 Place Value & Change to R50',
          items: [
            '46 + 13 = ___',
            '50 − 18 = ___',
            'Count in 3s: 3, 6, 9, ___, ___, 18',
            'R20 − R12 = R ____',
            '74 = ___ tens + ___ units',
            'Double 24 = ___',
          ],
        },
      ],
    },
    3: {
      range: 'Number Range 0–150: Repeated addition (×2, ×3, ×4, ×5) & halves/quarters',
      skip: 'Skip counting in 2s, 3s, 4s, 5s, 10s up to 150',
      money: 'Multi-item Rand totals & giving change from R50',
      spaceMeasure: 'Mass in kilograms & reading analogue/digital clocks',
      dbePages: 'pp. 18–23 (Book 2)',
      drills: [
        {
          id: 'g2-t3',
          label: 'Repeated Addition & Fractions',
          items: [
            '4 × 5 = ___',
            '3 × 4 = ___',
            'Half of 36 = ___',
            'R50 − R35 = R ____',
            '112 + 25 = ___',
            'Count in 4s: 8, 12, ___, ___, 24',
          ],
        },
      ],
    },
    4: {
      range: 'Number Range 0–200: Addition/subtraction to 99 & sharing/grouping',
      skip: 'Skip counting in 2s, 3s, 4s, 5s, 10s up to 200',
      money: 'Word problems with Rands & cents up to R99',
      spaceMeasure: 'Capacity in litres, symmetry & data pictographs',
      dbePages: 'pp. 48–53 (Book 2)',
      drills: [
        {
          id: 'g2-t4',
          label: 'Grade 2 Sums to 99 & Sharing',
          items: [
            '64 + 28 = ___',
            '95 − 37 = ___',
            'Share 24 sweets equally among 4 friends: ___',
            'R50 + R20 + R5 = R ____',
            '150, 160, ___, ___, 190',
            'Quarter of 20 = ___',
          ],
        },
      ],
    },
  },
  3: {
    1: {
      range: 'Number Range 0–200: 3-digit place value (H, T, U) & rounding to nearest 10',
      skip: 'Skip counting in 2s, 3s, 4s, 5s, 10s, 20s, 25s, 50s up to 200',
      money: 'Converting Rands & cents (e.g., R2.50 = 250c) & change from R50/R100',
      spaceMeasure: 'Time (quarter-past, quarter-to, elapsed minutes) & 2D/3D shapes',
      dbePages: 'pp. 16–22',
      drills: [
        {
          id: 'g3-place',
          label: 'Grade 3 Place Value (0–200) & Skip Counting',
          items: [
            '147 = ___ H + ___ T + ___ U',
            'Round 164 to the nearest 10: ___',
            'Count in 25s: 25, 50, ___, ___, 125, ___',
            '128 + 45 = ___',
            '190 − 64 = ___',
            '7 × 5 = ___',
          ],
        },
        {
          id: 'g3-money',
          label: 'Grade 3 Rands & Cents Conversions',
          items: [
            'R3.50 = ____ cents',
            'R100 − R64.50 = R ____',
            'R20 + R10 + R5 + 50c = R ____',
            '3 apples at R4.50 each = R ____',
            '250c = R ____',
            'Change from R50 when spending R32.50 = R ____',
          ],
        },
      ],
    },
    2: {
      range: 'Number Range 0–500: Addition/subtraction to 400 & multiplication (×2–×5, ×10)',
      skip: 'Skip counting in 20s, 25s, 50s, and 100s up to 500',
      money: 'Shopping budgets and change within R200',
      spaceMeasure: 'Length (cm & m), perimeter & fractions (halves, quarters, thirds, fifths)',
      dbePages: 'pp. 44–50',
      drills: [
        {
          id: 'g3-t2',
          label: 'Grade 3 Numbers to 500 & Fractions',
          items: [
            '245 + 138 = ___',
            '400 − 165 = ___',
            '8 × 4 = ___',
            '1/3 of 24 = ___',
            '250, 300, ___, ___, 450',
            'R200 − R145 = R ____',
          ],
        },
      ],
    },
    3: {
      range: 'Number Range 0–750: Division with remainders & 3-digit column/expanded sums',
      skip: 'Skip counting in 25s, 50s, and 100s up to 750',
      money: 'Multi-step Rand & cent word problems',
      spaceMeasure: 'Mass (g & kg), capacity (ml & l) & bar graphs',
      dbePages: 'pp. 20–26 (Book 2)',
      drills: [
        {
          id: 'g3-t3',
          label: 'Grade 3 Division & Measurement',
          items: [
            '36 ÷ 4 = ___',
            '29 ÷ 5 = ___ rem ___',
            '485 + 215 = ___',
            '1 kg = ____ grams',
            '500 ml + 500 ml = ____ litre',
            '6 × 8 = ___',
          ],
        },
      ],
    },
    4: {
      range: 'Number Range 0–1000: Full 3-digit operations, fractions & problem solving',
      skip: 'Skip counting in 20s, 25s, 50s, and 100s up to 1000',
      money: 'Financial literacy: calculating totals & change up to R500',
      spaceMeasure: 'Area tiling, 3D nets, calendars & data interpretation',
      dbePages: 'pp. 52–58 (Book 2)',
      drills: [
        {
          id: 'g3-t4',
          label: 'Grade 3 Mastery (0–1000)',
          items: [
            '648 + 275 = ___',
            '920 − 465 = ___',
            '72 ÷ 8 = ___',
            '3/4 of 20 = ___',
            '750, 800, ___, ___, 950, ___',
            'R500 − R328.50 = R ____',
          ],
        },
      ],
    },
  },
};

export function getGradeCapsBundle(
  grade: FoundationGrade,
  term: 1 | 2 | 3 | 4 = 1,
  className = '',
  week = 4,
): GradeCapsBundle {
  const theme = TERM_THEMES[grade][term];
  const phonics = GRADE_PHONICS[grade][term];
  const maths = GRADE_MATHS[grade][term];
  const handwritingSpacingMm = grade === 1 ? '25mm' : grade === 2 ? '17mm' : '8.5mm';

  const plan: CapsWeekPlan = {
    id: `caps-g${grade}-t${term}-w${week}`,
    grade,
    className: className || `${grade}A`,
    term,
    week,
    dateRange: `Term ${term} • Week ${week}`,
    lifeSkillsTheme: theme,
    lifeSkillsSubtopics: [
      `Beginning Knowledge: ${theme}`,
      `Personal & Social Well-being (Grade ${grade} CAPS)`,
      'Creative Arts & Physical Education rotation',
    ],
    subjects: {
      homeLanguage: {
        subject: 'homeLanguage',
        label: `Home Language (Grade ${grade})`,
        hoursPerWeek: grade === 3 ? 8 : 8,
        focusAreas: [
          `Phonics: ${phonics.focusLabel}`,
          'Shared Reading: Big Book comprehension & prediction',
          'Group Guided Reading: Levelled ability-group mat rotations',
          `Handwriting: Neat formation in ${handwritingSpacingMm} Foundation Phase lines`,
        ],
        keyConcepts: [
          `Decoding and spelling weekly focus words (${phonics.words.slice(0, 4).join(', ')})`,
          `Writing ${grade === 1 ? '1–2' : grade === 2 ? '3–4' : '5–6'} coherent sentences with punctuation`,
        ],
        phonicsFocus: phonics.words,
        sightWords: phonics.sightWords,
        dbeWorkbookRefs: [
          {
            bookTitle: `DBE Rainbow Workbook — Grade ${grade} Home Language`,
            term,
            pages: phonics.dbePages,
            topic: phonics.focusLabel,
          },
        ],
        completedOutcomes: 5,
        totalOutcomes: 6,
      },
      fal: {
        subject: 'fal',
        label: `First Additional Language (Grade ${grade})`,
        hoursPerWeek: grade === 3 ? 4 : 3,
        focusAreas: [
          'Listening & Speaking: Action rhymes, greetings & theme vocabulary',
          'Shared Reading: Picture-led story discussion & key nouns/verbs',
          grade === 3
            ? 'Guided Writing: Short 3-sentence caption frames'
            : 'Oral Phonics: Responding to 2-step classroom instructions',
        ],
        keyConcepts: [
          `Building oral fluency around "${theme}"`,
          'Identifying everyday classroom and family words',
        ],
        dbeWorkbookRefs: [
          {
            bookTitle: `DBE Rainbow Workbook — Grade ${grade} FAL`,
            term,
            pages: term <= 2 ? 'pp. 12–16' : 'pp. 14–18 (Book 2)',
            topic: `Oral vocabulary & picture talk (${theme})`,
          },
        ],
        completedOutcomes: 3,
        totalOutcomes: 4,
      },
      mathematics: {
        subject: 'mathematics',
        label: `Mathematics (Grade ${grade})`,
        hoursPerWeek: 7,
        focusAreas: [maths.range, maths.skip, maths.money, maths.spaceMeasure],
        keyConcepts: [
          `Mental maths fluency and concrete-to-abstract representation (Grade ${grade})`,
          'Solving practical South African Rands and cents word problems',
        ],
        dbeWorkbookRefs: [
          {
            bookTitle: `DBE Rainbow Workbook — Grade ${grade} Mathematics`,
            term,
            pages: maths.dbePages,
            topic: `${maths.range.split(':')[0]} & SA Money`,
          },
        ],
        completedOutcomes: 5,
        totalOutcomes: 6,
      },
      lifeSkills: {
        subject: 'lifeSkills',
        label: `Life Skills (Grade ${grade})`,
        hoursPerWeek: grade === 3 ? 7 : 6,
        focusAreas: [
          `Beginning Knowledge: ${theme}`,
          'Personal & Social Well-being: Empathy, safety & healthy routines',
          'Creative Arts: 2D/3D visual art & rhythmic movement',
          'Physical Education: Locomotor balance, coordination & team games',
        ],
        keyConcepts: [
          `Connecting "${theme}" to learners’ daily South African home & school life`,
          'Collaborative classroom participation and motor skill development',
        ],
        dbeWorkbookRefs: [
          {
            bookTitle: `DBE Rainbow Workbook — Grade ${grade} Life Skills`,
            term,
            pages: term <= 2 ? 'pp. 14–18' : 'pp. 16–20 (Book 2)',
            topic: theme,
          },
        ],
        completedOutcomes: 4,
        totalOutcomes: 4,
      },
    },
    dailyRoutine: [
      {
        id: `rt-g${grade}-1`,
        timeRange: '07:45 – 08:15',
        title: 'Morning Ring, Register & Weather Chart',
        subject: 'lifeSkills',
        summary: `Attendance, calendar talk, and Grade ${grade} theme circle: ${theme}.`,
        completed: true,
      },
      {
        id: `rt-g${grade}-2`,
        timeRange: '08:15 – 09:45',
        title: `Home Language: ${phonics.focusLabel.split(':')[0]}`,
        subject: 'homeLanguage',
        summary: `Phonics (${phonics.words.slice(0, 4).join(', ')}), sight words & Group Guided Reading.`,
        completed: false,
      },
      {
        id: `rt-g${grade}-3`,
        timeRange: '10:15 – 11:30',
        title: `Mathematics: ${maths.range.split(':')[0]}`,
        subject: 'mathematics',
        summary: `${maths.skip} & ${maths.money}. DBE ${maths.dbePages}.`,
        completed: false,
      },
      {
        id: `rt-g${grade}-4`,
        timeRange: '11:30 – 12:15',
        title: 'FAL Oral Song & Vocabulary Practice',
        subject: 'fal',
        summary: 'Action rhyme warm-up and picture-led vocabulary talk.',
        completed: false,
      },
      {
        id: `rt-g${grade}-5`,
        timeRange: '12:15 – 13:15',
        title: `Life Skills: ${theme}`,
        subject: 'lifeSkills',
        summary: 'Beginning Knowledge, Creative Arts / PE rotation, and pack-up.',
        completed: false,
      },
    ],
  };

  const weeklySchedule: Record<SubjectKey, GradeWeeklyCell[]> = {
    homeLanguage: [
      {
        title: 'Introduce Weekly Phonics',
        detail: `${phonics.focusLabel}. Shared Reading Big Book & ${handwritingSpacingMm} handwriting.`,
        tag: `DBE ${phonics.dbePages.split('–')[0]}`,
      },
      {
        title: 'Word Building & Sight Words',
        detail: `Blend ${phonics.words.slice(0, 4).join(', ')} + drill sight words (${phonics.sightWords.slice(0, 3).join(', ')}).`,
        tag: 'Phonics Drill',
      },
      {
        title: 'Group Guided Reading',
        detail: 'Levelled mat rotations with comprehension questions and word matching.',
        tag: 'Mat Rotation',
      },
      {
        title: 'Shared & Independent Writing',
        detail: `Write ${grade === 1 ? '1–2' : grade === 2 ? '3–4' : '5–6'} sentences linked to "${theme}".`,
        tag: 'Writing Frame',
      },
      {
        title: 'Informal Phonics Check',
        detail: 'Weekly dictation, oral story retell, and library reading swap.',
        tag: `DBE ${phonics.dbePages}`,
      },
    ],
    fal: [
      {
        title: 'Greetings & Action Rhyme',
        detail: 'Listening & speaking circle using classroom flashcards.',
        tag: 'Oral 30m',
      },
      {
        title: 'Theme Picture Talk',
        detail: `Point-and-name vocabulary linked to "${theme}".`,
        tag: 'DBE FAL',
      },
      {
        title: 'Instruction Game',
        detail: 'Total Physical Response (listen & act) classroom verbs.',
        tag: 'Listening',
      },
      {
        title: 'Paired Dialogue',
        detail: 'Short partner Q&A using familiar sentence starters.',
        tag: 'Speaking',
      },
      {
        title: 'Song & Recap',
        detail: 'Repeat weekly rhyme with gestures and quick oral check.',
        tag: 'Oral Check',
      },
    ],
    mathematics: [
      {
        title: maths.range.split(':')[0],
        detail: maths.range,
        tag: `DBE ${maths.dbePages.split('–')[0]}`,
      },
      {
        title: 'Skip Counting & Mental Maths',
        detail: maths.skip,
        tag: 'Number Chart',
      },
      {
        title: 'South African Money',
        detail: maths.money,
        tag: 'Rands & Cents',
      },
      {
        title: 'Space, Shape & Measurement',
        detail: maths.spaceMeasure,
        tag: 'Practical',
      },
      {
        title: 'Problem Solving & Check',
        detail: `Mixed Grade ${grade} word problems and informal 1–7 observation.`,
        tag: `DBE ${maths.dbePages}`,
      },
    ],
    lifeSkills: [
      {
        title: theme,
        detail: `Morning Ring launch and Beginning Knowledge discussion for Grade ${grade}.`,
        tag: 'BK Theme',
      },
      {
        title: 'Personal & Social Well-being',
        detail: 'Healthy habits, empathy, and classroom safety routines.',
        tag: 'DBE LS',
      },
      {
        title: 'Creative Arts',
        detail: 'Visual arts collage / drawing and rhythmic song percussion.',
        tag: 'Visual Arts',
      },
      {
        title: 'Physical Education',
        detail: 'Outdoor locomotor balance, relays, and ball skills.',
        tag: 'PE Outdoor',
      },
      {
        title: 'Reflection & Showcase',
        detail: 'Display learner work and complete DBE Life Skills checklist.',
        tag: 'Checklist',
      },
    ],
  };

  return {
    grade,
    term,
    plan,
    weeklySchedule,
    mathsDrillSamples: maths.drills,
    handwritingSpacingMm,
  };
}
