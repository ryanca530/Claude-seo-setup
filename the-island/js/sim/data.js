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

// ---- history ------------------------------------------------------------------------------------
// Buildings that only later ages can raise
Object.assign(BUILD, {
  hut: { n: 'Hut', w: 3, h: 2, lab: 480, mat: { wood: 16, fiber: 5 }, hp: 80, cap: 5, q: 2 },
  cottage: { n: 'Timber cottage', w: 3, h: 2, lab: 700, mat: { wood: 22, stone: 3 }, hp: 130, cap: 6, q: 3 },
  row: { n: 'Brick row house', w: 3, h: 2, lab: 1100, mat: { clay: 26, stone: 6, wood: 8 }, hp: 260, cap: 9, q: 5 },
  house: { n: 'Timber house', w: 3, h: 3, lab: 900, mat: { wood: 24, stone: 6, clay: 4 }, hp: 160, cap: 7, q: 3 },
  stonehouse: { n: 'Stone house', w: 3, h: 3, lab: 1400, mat: { stone: 34, wood: 10 }, hp: 320, cap: 9, q: 4 },
  brick: { n: 'Brick house', w: 3, h: 3, lab: 1500, mat: { clay: 38, stone: 8, wood: 10 }, hp: 320, cap: 12, q: 5 },
  manor: { n: 'Great house', w: 4, h: 3, lab: 2400, mat: { stone: 50, clay: 24, wood: 24 }, hp: 420, cap: 12, q: 6 },
  hall: { n: 'Council hall', w: 5, h: 3, lab: 1700, mat: { wood: 46, stone: 20 }, hp: 260 },
  infirmary: { n: 'Clinic', w: 4, h: 2, lab: 900, mat: { wood: 24, stone: 8, fiber: 6 }, hp: 160 },
  smithy: { n: 'Forge', w: 3, h: 2, lab: 800, mat: { stone: 22, clay: 10, wood: 8 }, hp: 200 },
  kiln: { n: 'Pottery kiln', w: 2, h: 2, lab: 520, mat: { clay: 18, stone: 10 }, hp: 200 },
  sawmill: { n: 'Sawmill', w: 4, h: 2, lab: 1000, mat: { wood: 34, stone: 8 }, hp: 170 },
  mill: { n: 'Windmill', w: 3, h: 3, lab: 1300, mat: { stone: 24, wood: 30, cloth: 4 }, hp: 240 },
  warehouse: { n: 'Warehouse', w: 4, h: 3, lab: 1200, mat: { wood: 36, stone: 14 }, hp: 220, store: 1600 },
  harbor: { n: 'Harbour', w: 3, h: 2, lab: 2200, mat: { wood: 50, stone: 40 }, hp: 340, coast: 1 },
  shipyard: { n: 'Shipyard', w: 4, h: 2, lab: 1900, mat: { wood: 70, stone: 12 }, hp: 260, coast: 1 },
  lighthouse: { n: 'Lighthouse', w: 2, h: 2, lab: 2600, mat: { stone: 70, clay: 16, wood: 10 }, hp: 420 },
  archive: { n: 'Archive', w: 3, h: 3, lab: 1500, mat: { stone: 30, clay: 14, wood: 14 }, hp: 300 },
  counting: { n: 'Counting house', w: 3, h: 3, lab: 1300, mat: { stone: 22, clay: 18, wood: 12 }, hp: 300 },
  press: { n: 'Printing house', w: 3, h: 3, lab: 1500, mat: { clay: 26, wood: 18, iron: 6 }, hp: 260 },
  fountain: { n: 'Public fountain', w: 2, h: 2, lab: 900, mat: { stone: 26, clay: 12 }, hp: 300 },
  watch: { n: 'Watch house', w: 3, h: 2, lab: 900, mat: { wood: 14, stone: 18 }, hp: 220 },
  fort: { n: 'Stone fort', w: 4, h: 3, lab: 2600, mat: { stone: 80, wood: 20 }, hp: 600 },
  mission: { n: 'Mission chapel', w: 4, h: 3, lab: 1500, mat: { wood: 40, stone: 16 }, hp: 240 },
  tavern: { n: 'Tavern', w: 4, h: 2, lab: 900, mat: { wood: 26, stone: 6 }, hp: 170 },
  statue: { n: 'Statue', w: 2, h: 2, lab: 900, mat: { stone: 24 }, hp: 500 },
});
for (const k in BUILD) if (BUILD[k].cap) BUILD[k].q ??= 1;
export const HOMES = ['manor', 'brick', 'row', 'stonehouse', 'house', 'cottage', 'hut', 'lean'];
// what a home can be rebuilt into without moving it
export const UPGRADE = { hut: [['row', 'kiln', 'brickwork'], ['cottage', 'sawmill']], cottage: [['row', 'kiln', 'brickwork']], house: [['brick', 'kiln', 'brickwork'], ['stonehouse', 'masonry']], stonehouse: [] };

Object.assign(LAWS, {
  firecode: { n: 'The Fire Code', d: 'No thatch within a lane of another roof. New walls are to be brick or stone.', ax: ['order', .3], perm: 1 },
  watch: { n: 'The Night Watch', d: 'Four people walk the lanes until dawn, and are paid for it.', ax: ['order', .4], perm: 1 },
  quarantine: { n: 'The Yellow Cloth', d: 'A house with sickness hangs a yellow cloth, and nobody crosses its step for nine days.', ax: ['order', .4], perm: 1 },
  forest: { n: 'The Standing Trees', d: 'For every tree taken, one is planted. The old grove is not to be touched.', ax: ['share', .3], perm: 1 },
  bloodprice: { n: 'The Blood Price', d: 'A death is paid for in goods and labour, not in another death.', ax: ['order', .3], perm: 1 },
  firstborn: { n: 'The Undivided House', d: 'House, field and trade pass whole to the eldest. The others must make their own way.', ax: ['share', -.6], perm: 1 },
  equalshare: { n: 'The Equal Portion', d: 'What the dead leave is divided among all their children alike.', ax: ['share', .5], perm: 1 },
  panther: { n: 'The Beasts\' Share', d: 'The panthers of the high den are not to be hunted, and nobody goes there.', ax: ['faith', .5], perm: 1 },
  wages: { n: 'The Diggers\' Charter', d: 'No one hauls stone after dusk, and a day\'s work is paid the day it is done.', ax: ['share', .6], perm: 1 },
  tithe: { n: 'The Tenth Basket', d: 'One basket in ten goes to the temple.', ax: ['faith', .8], perm: 1 },
  tolerance: { n: 'The Two Doors', d: 'Nobody is asked at the store which way they pray.', ax: ['faith', -.3], perm: 1 },
  schooling: { n: 'Letters for All', d: 'Every child sits in the school until twelve, whoever their parents are.', ax: ['share', .3], perm: 1 },
  openport: { n: 'The Open Port', d: 'Any ship that pays the harbour due may land.', ax: ['home', -.3], perm: 1 },
  hidden: { n: 'The Dark Shore', d: 'No fires on the seaward side, and no one answers a sail.', ax: ['home', .6], perm: 1 },
});

export const ERAS = [
  { n: 'Survival', d: 'Shelter, water, food, and the dark beyond the fire.', opens: 'Shelters, fires, wells and the first fields', jobs: 'Foragers, fishers, woodcutters, builders', inst: 'A leader chosen round the fire', trouble: 'Hunger, beasts and despair' },
  { n: 'Settlement', d: 'People stop sleeping in their clothes. They plan for a year they have not seen.', opens: 'Huts, granary, dock, workshop, kiln', jobs: 'Crafters, healers, a teacher, a trader', inst: 'Laws, customs and the first faith', trouble: 'Thieves, quarrels over what belongs to whom, and fire in the thatch' },
  { n: 'Town', d: 'There are lanes, and people on them who do not know each other.', opens: 'Timber and stone houses, forge, sawmill, council hall, roads', jobs: 'Sawyers, smiths, masons, the watch', inst: 'The council, the school, the great houses', trouble: 'Rich and poor, filth, and families that remember' },
  { n: 'Island Society', d: 'No single place can speak for the island any more.', opens: 'Brick quarters, mills, harbour, archive, counting house', jobs: 'Clerks, millers, carters, harbour hands', inst: 'Written law, trade tokens, treaties', trouble: 'Borders, tolls, debt and belief' },
  { n: 'Contact', d: 'The sea has started to answer. Nobody agrees what to say back.', opens: 'Lighthouse, shipyard, printing house, fort', jobs: 'Shipwrights, pilots, printers', inst: 'A policy toward the world', trouble: 'Foreign sickness, foreign gods, and the wish to leave' },
];

// Every discovery needs hands that do the work, things to do it with, and a reason. cost is in days of thought.
export const TECH = {
  granary: { n: 'Raised granary', era: 0, cost: 9, jobs: ['forager', 'farmer', 'builder'], d: 'Grain kept dry on stilts lasts the winter.' },
  boats: { n: 'Fishing boats', era: 0, cost: 16, jobs: ['fisher', 'woodcutter'], d: 'Hulls light enough to launch through surf.' },
  kiln: { n: 'Pottery kiln', era: 1, cost: 90, jobs: ['crafter', 'miner', 'cook'], pre: [], d: 'Jars that keep out rats. Later, bricks.' },
  council: { n: 'The council', era: 1, cost: 130, jobs: ['leader', 'trader', 'priest', 'guard'], d: 'More than one voice, and a room to keep them in.' },
  forge: { n: 'The forge', era: 1, cost: 120, jobs: ['crafter', 'miner'], pre: ['kiln'], iron: 1, d: 'Red ore becomes axes, hinges, ploughs and knives.' },
  sawmill: { n: 'Sawmill', era: 1, cost: 210, jobs: ['woodcutter', 'builder', 'crafter'], d: 'Straight boards. Houses stop leaning.' },
  school: { n: 'The school', era: 1, cost: 130, jobs: ['teacher', 'healer', 'priest'], d: 'What one person knows stops dying with them.' },
  roads: { n: 'Paved roads', era: 1, cost: 260, jobs: ['builder', 'miner', 'trader'], d: 'Carts, in any weather.' },
  clinic: { n: 'The clinic', era: 2, cost: 330, jobs: ['healer'], d: 'Beds, clean hands, and a book of what worked.' },
  masonry: { n: 'Cut stone', era: 2, cost: 380, jobs: ['miner', 'builder'], pre: ['roads'], d: 'Walls that outlive whoever raised them.' },
  irrigation: { n: 'Irrigation', era: 2, cost: 430, jobs: ['farmer', 'carrier'], d: 'The river is led to the fields.' },
  brickwork: { n: 'Brickwork', era: 2, cost: 520, jobs: ['crafter', 'builder'], pre: ['kiln', 'masonry'], d: 'Streets that do not burn.' },
  writing: { n: 'The archive', era: 2, cost: 620, jobs: ['teacher', 'leader', 'priest'], pre: ['school', 'council'], d: 'Laws, debts and grudges, all written down.' },
  tokens: { n: 'Trade tokens', era: 2, cost: 640, jobs: ['trader', 'crafter', 'leader'], pre: ['kiln'], sett: 2, d: 'Stamped clay, good for a basket of grain in any settlement.' },
  mill: { n: 'Windmill', era: 2, cost: 760, jobs: ['farmer', 'cook', 'crafter'], pre: ['sawmill'], d: 'The wind does the work of thirty arms.' },
  harbor: { n: 'The harbour', era: 3, cost: 900, jobs: ['fisher', 'builder', 'trader'], pre: ['boats', 'masonry'], d: 'A stone arm against the swell.' },
  sanitation: { n: 'Drains and fountains', era: 3, cost: 1000, jobs: ['healer', 'builder', 'carrier'], pre: ['brickwork', 'clinic'], d: 'Clean water in, foul water out.' },
  lighthouse: { n: 'The lighthouse', era: 3, cost: 1100, jobs: ['fisher', 'builder', 'explorer'], pre: ['harbor'], d: 'The island can be seen. Not everyone wanted that.' },
  shipbuilding: { n: 'Shipbuilding', era: 3, cost: 1350, jobs: ['woodcutter', 'builder', 'fisher'], pre: ['harbor', 'sawmill', 'forge'], d: 'Hulls that could cross an ocean.' },
  press: { n: 'The printing press', era: 4, cost: 1300, jobs: ['teacher', 'crafter', 'leader'], pre: ['writing', 'forge'], d: 'Anyone can be wrong in front of everyone.' },
};

export const GOV = {
  circle: { n: 'The circle', d: 'Leaders are picked round the fire, and sent back to work.', term: 3 },
  chief: { n: 'A chief for life', d: 'One person decides until they die.', term: 0 },
  council: { n: 'The council', d: 'A leader answers to a room of elected heads.', term: 5 },
  house: { n: 'A ruling house', d: 'Leadership passes by blood.', term: 0 },
  temple: { n: 'Rule by the faithful', d: 'The keeper of the faith also keeps the store.', term: 0 },
  charter: { n: 'The written charter', d: 'The leader is bound by words on paper, and leaves when they say so.', term: 4 },
};
export const SPEC = {
  fishing: { n: 'fishing town', g: 'fish', names: ['Netherhaven', 'Gullrest', 'Saltmarsh', 'Merrow'] }, farming: { n: 'farming country', g: 'grain', names: ['Long Acre', 'Highmeadow', 'Fairhope', 'Goldenrod'] },
  timber: { n: 'timber town', g: 'wood', names: ['Thornfield', 'Axeholm', 'Broadpine', 'Underwood'] }, mining: { n: 'mining town', g: 'iron', names: ['Redhollow', 'Ironstrand', 'Cold Seam', 'Stonegate'] },
  pottery: { n: 'pottery town', g: 'clay', names: ['Claybank', 'Kilnford', 'Redbrook', 'Ashpit'] }, port: { n: 'trading port', g: 'cloth', names: ['Cold Harbour', 'Second Landing', 'Farewell Point', 'Anchorage'] },
  faith: { n: 'holy town', g: 'herbs', names: ['Stillwater', 'Eastering', 'Quietstone', 'Vesper'] },
};
export const MORENAMES = ['Newhaven', 'Greywater', 'Lantern Hill', 'Driftmoor', 'Hollowbrook', 'Windreach', 'Firstlight', 'Marrowfen'];
export const EPITHET = { wall: 'the Wall-Builder', road: 'the Road-Maker', school: 'the Teacher', temple: 'the Devout', harbor: 'the Harbour-Builder', colony: 'the Founder', peace: 'the Peacemaker', war: 'the Hard-Handed', law: 'the Lawgiver', brick: 'the Rebuilder', fed: 'the Provider', hunger: 'the Hungry', short: 'the Brief', long: 'the Old', hall: 'the Just', market: 'the Merchant', lighthouse: 'the Lamplighter', hero: 'Pantherbane' };
