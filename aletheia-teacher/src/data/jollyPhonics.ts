export interface JollyPhonicsGroup {
  group: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  label: string;
  sounds: string[];
  blendWords: string[];
  trickyWords: string[];
}

export interface AfrikaansKlankePreset {
  id: string;
  label: string;
  klanke: string[];
  woorde: string[];
  sigwoorde: string[];
}

export const JOLLY_PHONICS_GROUPS: JollyPhonicsGroup[] = [
  {
    group: 1,
    label: 'Group 1: s a t i p n',
    sounds: ['s', 'a', 't', 'i', 'p', 'n'],
    blendWords: ['sat', 'pin', 'tin', 'pan', 'tap', 'sip', 'nap', 'ant'],
    trickyWords: ['I', 'the', 'he', 'she', 'me', 'we'],
  },
  {
    group: 2,
    label: 'Group 2: ck e h r m d',
    sounds: ['c/k', 'e', 'h', 'r', 'm', 'd'],
    blendWords: ['cat', 'hen', 'red', 'man', 'dog', 'kick', 'neck', 'drum'],
    trickyWords: ['be', 'was', 'to', 'do', 'are', 'all'],
  },
  {
    group: 3,
    label: 'Group 3: g o u l f b',
    sounds: ['g', 'o', 'u', 'l', 'f', 'b'],
    blendWords: ['got', 'sun', 'leg', 'fan', 'bus', 'frog', 'plug', 'flag'],
    trickyWords: ['you', 'your', 'come', 'some', 'said', 'here'],
  },
  {
    group: 4,
    label: 'Group 4: ai j oa ie ee or',
    sounds: ['ai', 'j', 'oa', 'ie', 'ee', 'or'],
    blendWords: ['rain', 'jam', 'boat', 'tie', 'tree', 'fork', 'goat', 'seed'],
    trickyWords: ['there', 'they', 'go', 'no', 'so', 'my'],
  },
  {
    group: 5,
    label: 'Group 5: z w ng v oo OO',
    sounds: ['z', 'w', 'ng', 'v', 'oo', 'OO'],
    blendWords: ['zip', 'win', 'ring', 'van', 'book', 'moon', 'song', 'foot'],
    trickyWords: ['one', 'by', 'only', 'old', 'like', 'have'],
  },
  {
    group: 6,
    label: 'Group 6: y x ch sh th TH',
    sounds: ['y', 'x', 'ch', 'sh', 'th', 'TH'],
    blendWords: ['yes', 'box', 'chip', 'ship', 'fish', 'thin', 'this', 'moth'],
    trickyWords: ['live', 'give', 'little', 'down', 'what', 'when'],
  },
  {
    group: 7,
    label: 'Group 7: qu ou oi ue er ar',
    sounds: ['qu', 'ou', 'oi', 'ue', 'er', 'ar'],
    blendWords: ['quiz', 'cloud', 'coin', 'blue', 'fern', 'star', 'shout', 'park'],
    trickyWords: ['why', 'where', 'who', 'which', 'any', 'many'],
  },
];

export const AFRIKAANS_KLANKE_PRESETS: AfrikaansKlankePreset[] = [
  {
    id: 'afr-kort',
    label: 'Afrikaans Kort Klanke (a e i o u)',
    klanke: ['a', 'e', 'i', 'o', 'u'],
    woorde: ['kat', 'pen', 'vis', 'son', 'bus', 'mat', 'bed', 'kop'],
    sigwoorde: ['die', 'en', 'is', 'ek', 'hy', 'sy'],
  },
  {
    id: 'afr-dubbel',
    label: 'Afrikaans Dubbelklanke (aa ee oo uu)',
    klanke: ['aa', 'ee', 'oo', 'uu'],
    woorde: ['maan', 'been', 'boom', 'vuur', 'skaap', 'leer', 'roos', 'muur'],
    sigwoorde: ['maar', 'daar', 'waar', 'ook', 'geen', 'een'],
  },
  {
    id: 'afr-tweetekens',
    label: 'Afrikaans Tweetekens (oe eu ui ie ei ou)',
    klanke: ['oe', 'eu', 'ui', 'ie', 'ei', 'ou'],
    woorde: ['boek', 'neus', 'huis', 'dier', 'trein', 'hout', 'skoen', 'duif'],
    sigwoorde: ['hulle', 'ons', 'met', 'vir', 'uit', 'nou'],
  },
  {
    id: 'afr-konsonante',
    label: 'Afrikaans Beginklanke (sk st sp br gr)',
    klanke: ['sk', 'st', 'sp', 'br', 'gr'],
    woorde: ['skool', 'ster', 'speel', 'brood', 'groen', 'skip', 'stoel', 'brug'],
    sigwoorde: ['kan', 'sal', 'wil', 'het', 'was', 'nie'],
  },
];

export const FOUNDATION_PHASE_FONT_STACK =
  '"Teachers Pet", "ABC Junior Typing", "Century Gothic", sans-serif';

export const FOUNDATION_PHASE_DEFAULT_FONT = 'Teachers Pet';

export const FOUNDATION_PHASE_FONT_CHOICES = [
  'Teachers Pet',
  'ABC Junior Typing',
  'Century Gothic',
  'Comic Neue',
] as const;
