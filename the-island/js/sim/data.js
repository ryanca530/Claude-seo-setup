// Names, trades, buildings and the written material the simulation draws on.
export const YEAR = 36, SEASON = 9, MONTH = 3, DAY = 1440;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

export const MALE = 'Thomas Samuel Elias Mateo Kofi Ibrahim Henrik Jun Ravi Anton Cormac Silas Tobias Luca Amadou Nikolai Desmond Jonah Arthur Wei Pascal Emeka Hassan Owen Gideon Rafael Stellan Yusuf Callum Dmitri Ezra Felix Joaquin Malik Oskar Percy Quentin Ruben Santiago Teodor Ulric Vikram Walter Xavier Zachary Bram Caspian Edmund Finn Hugo Isaac Jasper Kwame Leon Magnus Nils Otto Raj Sunil Viktor August Barnaby Cyrus Emil Farid Gabriel Idris Kenji Leander Milo'.split(' ');
export const FEMALE = 'Agnes Beatriz Clara Delphine Esi Fatima Greta Hana Imogen Josephine Keziah Lucia Mei Nadia Odette Priya Rosalind Saoirse Tamsin Una Violeta Wilhelmina Yara Zora Adaeze Brigid Cecily Dalia Elspeth Freya Gwen Harriet Ines Judith Kamala Leonor Marguerite Noor Ottilie Petra Renata Sunita Thea Ursula Vera Winifred Xiomara Yuki Zainab Amara Bronwen Constance Edith Francesca Helga Iris Juno Katya Lotte Mabel Nell Oona Pearl Ruth Sigrid Tilda Anneke Binta Cora Della'.split(' ');
export const SURNAMES = 'Ashworth Okafor Lindqvist Moreau Tanaka Delgado Brennan Haddad Novak Chaudhry Mensah Vance Petrov Alvarez Whitlock Sato Quill Mbeki Larsen Fontaine Gallagher Rao Castellan Drummond Eriksen Farrow Ibarra Jansen Kaminski Lowe Marchetti Nakamura Osei Pemberton Rasmussen Sorrel Teague Ueda Voss Winterbourne Achebe Bellweather Cardoso Dunmore Halloran Iyer Khoury Locke Maddox Nwosu Orlov Penrose Reyes Sinclair Thorne Varga Wren Zhao Abara Blackwood'.split(' ');

// trade on board → starting skills
export const TRADES = [
  ['ship\'s carpenter', { build: .75, craft: .55, wood: .5 }], ['ship\'s cook', { cook: .8, forage: .3 }], ['nurse', { heal: .75, teach: .3 }], ['schoolteacher', { teach: .8, lead: .35 }],
  ['farmer', { farm: .8, forage: .4, build: .3 }], ['deckhand', { fish: .5, build: .35, wood: .4 }], ['merchant', { trade: .8, lead: .4 }], ['preacher', { preach: .8, lead: .5, teach: .4 }],
  ['fisher', { fish: .85, craft: .3 }], ['blacksmith', { craft: .8, mine: .5 }], ['tailor', { craft: .75, trade: .3 }], ['gamekeeper', { hunt: .8, explore: .5, guard: .4 }],
  ['botanist', { forage: .75, heal: .4, explore: .4 }], ['clerk', { trade: .5, teach: .4, lead: .25 }], ['soldier', { guard: .8, hunt: .5, lead: .4 }], ['musician', { preach: .35, teach: .3, craft: .3 }],
  ['first mate', { lead: .7, explore: .5, fish: .4 }], ['stonemason', { mine: .75, build: .7 }], ['surveyor', { explore: .75, build: .4, teach: .3 }], ['physician', { heal: .9, lead: .3 }],
  ['stoker', { mine: .55, wood: .55 }], ['governess', { teach: .65, cook: .4 }], ['lumberjack', { wood: .85, build: .4 }], ['seamstress', { craft: .7, cook: .35 }], ['gardener', { farm: .7, forage: .5 }], ['stowaway', { explore: .5, forage: .35, trade: .3 }],
];
export const SKILLS = ['forage', 'fish', 'hunt', 'farm', 'wood', 'mine', 'build', 'craft', 'cook', 'heal', 'teach', 'lead', 'explore', 'guard', 'trade', 'preach'];
export const JOBS = {
  forager: 'forage', fisher: 'fish', hunter: 'hunt', farmer: 'farm', carrier: 'forage', woodcutter: 'wood', miner: 'mine', builder: 'build', crafter: 'craft', cook: 'cook', healer: 'heal', teacher: 'teach', explorer: 'explore', guard: 'guard', trader: 'trade', priest: 'preach', leader: 'lead',
};
export const JOBNAME = { forager: 'Forager', fisher: 'Fisher', hunter: 'Hunter', farmer: 'Farmer', carrier: 'Water carrier', woodcutter: 'Woodcutter', miner: 'Stone & clay digger', builder: 'Builder', crafter: 'Crafter', cook: 'Cook', healer: 'Healer', teacher: 'Teacher', explorer: 'Explorer', guard: 'Guard', trader: 'Trader', priest: 'Keeper of the faith', leader: 'Leader', child: 'Child', elder: 'Elder', none: 'No trade yet' };

export const TRAITS = ['kind', 'brave', 'greedy', 'social', 'diligent', 'hot', 'curious', 'ambitious', 'honest', 'loyal', 'romantic', 'stubborn'];
export const TRAITWORD = { kind: ['cold', 'warm-hearted'], brave: ['timid', 'brave'], greedy: ['generous', 'grasping'], social: ['solitary', 'gregarious'], diligent: ['idle', 'hard-working'], hot: ['even-tempered', 'hot-tempered'], curious: ['incurious', 'curious'], ambitious: ['unassuming', 'ambitious'], honest: ['deceitful', 'honest'], loyal: ['fickle', 'loyal'], romantic: ['unsentimental', 'romantic'], stubborn: ['pliant', 'stubborn'] };
// beliefs run from -1 to 1
export const AXES = ['faith', 'share', 'order', 'home'];
export const AXISWORD = { faith: ['trusts reason over spirits', 'believes the island is watching'], share: ['believes each should keep what they earn', 'believes everything should be shared'], order: ['distrusts anyone who gives orders', 'believes in firm rules'], home: ['longs to be rescued', 'sees the island as home'] };
export const FACTION_NAMES = {
  'faith1': ['Children of the Tide', 'The Tidekeepers', 'The Drowned Saints', 'The Listening'], 'faith-1': ['The Lantern Circle', 'The Plain Speakers', 'The Reckoners'],
  'share1': ['The Common Table', 'The Open Hand', 'The Levellers'], 'share-1': ['The Freeholders', 'The Stakeholders', 'The Hearth League'],
  'order1': ['The Watch', 'The Steady Hand', 'The Compact'], 'order-1': ['The Free Hands', 'The Unbound', 'The Driftwood Lot'],
  'home1': ['The Rooted', 'The New Shore', 'The Islanders'], 'home-1': ['The Homeward', 'The Horizon Company', 'The Returners'],
};
export const FACTION_COLORS = ['#d8433b', '#2f78c4', '#e0a11b', '#3d9a5b', '#b0479a', '#1d9aa0', '#e2703a', '#6b7f2a', '#8a5a3c', '#5563b8'];
export const CREEDS = [['the Tide', 'What the sea takes, it will return'], ['the Quiet Stone', 'Listen before you build'], ['the Kept Flame', 'No hearth goes out while one of us is awake'], ['the Deep Root', 'We belong to what feeds us'], ['the Two Horizons', 'The living walk one shore, the dead the other']];
export const AMBITIONS = { lead: 'To lead these people', family: 'To raise a family', wealth: 'To own more than anyone', explore: 'To see every corner of the island', craft: 'To be a master of a trade', home: 'To get back home', faith: 'To understand what the island wants', respect: 'To be respected', love: 'To be loved', peace: 'To live quietly' };
export const FEARS = { sea: 'the sea', beasts: 'whatever hunts in the trees', hunger: 'starving', lonely: 'dying alone', storm: 'storms', sick: 'sickness', forgotten: 'being forgotten', betrayal: 'being betrayed', dark: 'the dark', power: 'being ruled' };
export const HEIRLOOMS = ['a brass compass', 'a silver pocket watch', 'a water-stained Bible', 'a bone-handled knife', 'a wedding ring', 'a tin whistle', 'a small framed portrait', 'a fiddle with two strings', 'a captain\'s spyglass', 'a letter never opened', 'a string of glass beads', 'a good wool coat', 'a deck of cards', 'a carved chess queen', 'a pair of spectacles', 'a seed pouch', 'a flask of brandy', 'a book of poems', 'a lock of hair in a locket', 'a sailmaker\'s needle'];

// w,h are tiles; the door is at the middle of the south side
export const BUILD = {
  pile: { n: 'Supply pile', w: 2, h: 2, lab: 0, mat: {}, hp: 60, store: 420 },
  fire: { n: 'Campfire', w: 1, h: 1, lab: 60, mat: { wood: 3 }, hp: 40 },
  lean: { n: 'Shelter', w: 2, h: 2, lab: 150, mat: { wood: 5 }, hp: 35, cap: 4 },
  hut: { n: 'Hut', w: 3, h: 2, lab: 480, mat: { wood: 16, fiber: 5 }, hp: 80, cap: 5 },
  house: { n: 'House', w: 3, h: 3, lab: 900, mat: { wood: 20, stone: 12, clay: 6 }, hp: 160, cap: 7 },
  farm: { n: 'Field', w: 4, h: 3, lab: 260, mat: { wood: 4 }, hp: 60, soft: 1 },
  well: { n: 'Well', w: 2, h: 2, lab: 500, mat: { stone: 14, wood: 4 }, hp: 200 },
  cistern: { n: 'Cistern', w: 2, h: 2, lab: 420, mat: { clay: 14, stone: 6 }, hp: 160 },
  granary: { n: 'Granary', w: 3, h: 2, lab: 620, mat: { wood: 22, stone: 4 }, hp: 110, store: 700 },
  workshop: { n: 'Workshop', w: 3, h: 2, lab: 700, mat: { wood: 22, stone: 6 }, hp: 120 },
  smithy: { n: 'Smithy', w: 3, h: 2, lab: 800, mat: { stone: 22, clay: 10, wood: 8 }, hp: 170 },
  hall: { n: 'Communal hall', w: 5, h: 3, lab: 1700, mat: { wood: 46, stone: 20 }, hp: 220 },
  market: { n: 'Market', w: 4, h: 3, lab: 700, mat: { wood: 20, fiber: 10 }, hp: 90 },
  dock: { n: 'Dock', w: 3, h: 2, lab: 700, mat: { wood: 26 }, hp: 120, coast: 1 },
  tower: { n: 'Watchtower', w: 2, h: 2, lab: 700, mat: { wood: 24, stone: 4 }, hp: 120 },
  school: { n: 'School', w: 4, h: 2, lab: 900, mat: { wood: 26, stone: 8 }, hp: 130 },
  infirmary: { n: 'Infirmary', w: 4, h: 2, lab: 900, mat: { wood: 24, stone: 8, fiber: 6 }, hp: 130 },
  temple: { n: 'Temple', w: 4, h: 3, lab: 1600, mat: { stone: 44, wood: 16 }, hp: 260 },
  cemetery: { n: 'Cemetery', w: 5, h: 4, lab: 160, mat: { wood: 2 }, hp: 200, soft: 1 },
  bridge: { n: 'Bridge', w: 3, h: 3, lab: 900, mat: { wood: 30, stone: 6 }, hp: 160 },
  road: { n: 'Stone road', w: 1, h: 1, lab: 900, mat: { stone: 30 }, hp: 500 },
  wall: { n: 'Palisade', w: 1, h: 1, lab: 1100, mat: { wood: 44 }, hp: 200 },
  pyre: { n: 'Signal pyre', w: 2, h: 2, lab: 200, mat: { wood: 18 }, hp: 60 },
  ship: { n: 'Escape ship', w: 4, h: 2, lab: 3200, mat: { wood: 90, cloth: 10, iron: 8 }, hp: 200, coast: 1 },
};

export const LAWS = {
  common: { n: 'The Common Store', d: 'All food goes to one store and everyone eats from it.', ax: ['share', 1] },
  plots: { n: 'The Law of Plots', d: 'Families keep a part of what they gather, and may own and trade it.', ax: ['share', -1] },
  ration: { n: 'The Ration', d: 'Portions are cut until the stores recover.', ax: ['order', .6] },
  curfew: { n: 'The Night Bell', d: 'Everyone is home after the bell. Thieves find it harder; so do lovers.', ax: ['order', 1] },
  council: { n: 'The Open Council', d: 'Any adult may speak against the leader without fear.', ax: ['order', -1] },
  exile: { n: 'The Shore Law', d: 'Those who steal or spill blood may be sent away.', ax: ['order', .8] },
  holy: { n: 'The Day of Stillness', d: 'One day in nine is kept for the spirits of the island.', ax: ['faith', 1] },
  reason: { n: 'The Plain Rule', d: 'Omens have no place in decisions.', ax: ['faith', -1] },
  work: { n: 'Hands for Bread', d: 'Those who can work and do not, eat last.', ax: ['share', -.5] },
};
