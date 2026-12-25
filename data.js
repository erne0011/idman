import { REGIONS } from './core.js';
// Tipler: db dumbbell, st seçmeli makine, pl plakalı, as destekli, bw ağırlıksız
export const TYPES = { db:'Dumbbell', st:'Seçmeli makine', pl:'Plakalı', as:'Destekli', bw:'Ağırlıksız' };
export const DUMBBELLS = Array.from({ length: 14 }, (_, i) => 2.5+i*2.5);
export const STACK = Array.from({ length: 17 }, (_, i) => 5+i*5);

export const slug = n => n.toLocaleLowerCase('tr').normalize('NFD').replace(/[^a-z0-9ı]+/g, '-').replace(/ı/g, 'i').replace(/^-|-$/g, '');
export function make(n, region, type, w = null, r = 10, extra = {}) {
  const list = type === 'db' ? [...DUMBBELLS] : type === 'st' || type === 'as' ? [...new Set([...STACK, ...(w ? [w] : [])])].sort((a, b) => a-b) : [];
  const base = type === 'pl' ? (extra.base ?? 0) : 0;
  const one = type === 'pl' ? { w: base, r, p: [] } : { w: type === 'bw' ? 0 : w, r };
  return { id: slug(n), n, g: REGIONS[region], region, type, list, base, hidden: false, def: [1,2,3].map(() => structuredClone(one)), ...extra };
}
const mat = () => ({ ...make('Mat Turu', 'Karın', 'bw'), mat: ['Crunch','Bicycle','Heel Taps','Leg Raise'], tur: 3, def: [25,25,30,8].map(r => ({ w: 0, r })) });

export const seed = () => ({ v: 1, workouts: [], weights: {}, goal: null, draft: null, tab: 'home', nav: [], exercises: [
  make('Chest Press Machine','Göğüs','st',64,12), make('Bench Press','Göğüs','pl',null,8,{ base: 20 }), make('Incline Dumbbell Press','Göğüs','db',22.5,10),
  make('Pec Deck Fly','Göğüs','st',54,12), make('Shoulder Press Machine','Omuz','st',32,12), make('Dumbbell Lateral Raise','Omuz','db',7.5,12),
  make('Triceps Pushdown','Arka kol','st',35,12), make('Single Arm Cable Triceps Extension','Arka kol','st',10,10),
  make('Assisted Pull-Up','Sırt','as',30,8), make('Lat Pulldown','Sırt','st',45,10), make('Seated Cable Row','Sırt','st',45,10),
  make('Reverse Pec Deck Fly','Arka omuz','st',41,12), make('Dumbbell Shrug','Trapez','db',20,12), make('Seated Dumbbell Curl','Ön kol','db',10,10), make('Hammer Curl','Ön kol','db',15,10),
  make('Leg Press','Ön bacak','st',70,12), make('Leg Extension','Ön bacak','st',36,12), make('Leg Curl','Arka bacak','st',41,12), make('Calf Raise','Kalf','st',41,12),
  make('Mekik Sehpası','Karın','bw',null,30), mat() ] });

export const LIBRARY = [
  ['Dumbbell Bench Press','Göğüs','db'],['Incline Bench Press','Göğüs','pl',20],['Cable Crossover','Göğüs','st'],['Dumbbell Fly','Göğüs','db'],['Incline Press Machine','Göğüs','st'],['Decline Press Machine','Göğüs','st'],['Dips','Göğüs','bw'],['Assisted Dips','Göğüs','as'],['Push-Up','Göğüs','bw'],
  ['Dumbbell Shoulder Press','Omuz','db'],['Overhead Press','Omuz','pl',20],['Arnold Press','Omuz','db'],['Cable Lateral Raise','Omuz','st'],['Lateral Raise Machine','Omuz','st'],['Dumbbell Front Raise','Omuz','db'],
  ['Overhead Cable Extension','Arka kol','st'],['Rope Pushdown','Arka kol','st'],['Skull Crusher','Arka kol','pl',0],['Dumbbell Overhead Extension','Arka kol','db'],['Dumbbell Kickback','Arka kol','db'],['Close Grip Bench Press','Arka kol','pl',20],
  ['Pull-Up','Sırt','bw'],['Chin-Up','Sırt','bw'],['Barbell Row','Sırt','pl',20],['Dumbbell Row','Sırt','db'],['T-Bar Row','Sırt','pl',0],['Row Machine','Sırt','st'],['Close Grip Lat Pulldown','Sırt','st'],['Straight Arm Pulldown','Sırt','st'],['Deadlift','Sırt','pl',20],['Back Extension','Sırt','bw'],
  ['Face Pull','Arka omuz','st'],['Dumbbell Rear Delt Fly','Arka omuz','db'],['Barbell Shrug','Trapez','pl',20],
  ['Barbell Curl','Ön kol','pl',20],['EZ Bar Curl','Ön kol','pl',0],['Preacher Curl Machine','Ön kol','st'],['Cable Curl','Ön kol','st'],['Incline Dumbbell Curl','Ön kol','db'],['Concentration Curl','Ön kol','db'],
  ['Squat','Ön bacak','pl',20],['Hack Squat','Ön bacak','pl',0],['Smith Machine Squat','Ön bacak','pl',0],['Goblet Squat','Ön bacak','db'],['Bulgarian Split Squat','Ön bacak','db'],['Dumbbell Lunge','Ön bacak','db'],
  ['Romanian Deadlift','Arka bacak','pl',20],['Dumbbell Romanian Deadlift','Arka bacak','db'],['Seated Leg Curl','Arka bacak','st'],
  ['Hip Thrust','Kalça','pl',20],['Hip Abduction Machine','Kalça','st'],['Hip Adduction Machine','Kalça','st'],['Glute Kickback','Kalça','st'],['Seated Calf Raise','Kalf','pl',0],
  ['Crunch','Karın','bw'],['Bicycle Crunch','Karın','bw'],['Heel Taps','Karın','bw'],['Leg Raise','Karın','bw'],['Hanging Leg Raise','Karın','bw'],['Russian Twist','Karın','bw'],['Cable Crunch','Karın','st'],['Ab Crunch Machine','Karın','st'],
].map(([n, region, type, base]) => ({ id: slug(n), n, region, type, base }));
