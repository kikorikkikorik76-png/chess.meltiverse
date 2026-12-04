// Персонажи, расцветки, квесты, награды и сохранение прогресса
const SMILE = 'M23 43q9 8 18 0', FLAT = 'M24 45h16', SAD = 'M24 47q8-7 16 0';
const BOTS = [
 {name:'Пиксель', elo:300, depth:1, noise:420, jump:null, bg:'#143d36', col:'#6ee7b7', eyes:0, top:0, mouth:SMILE, say:['Ой, а это кто ходил?','Бип! Мне нравится!','Я только учусь']},
 {name:'Жужа', elo:500, depth:1, noise:220, jump:null, bg:'#4a2c0a', col:'#fbbf24', eyes:3, top:0, mouth:SMILE, say:['Жжж, атакую!','Вкусная фигурка','Не прихлопни меня']},
 {name:'Кометка', elo:700, depth:1, noise:110, jump:500, bg:'#102a56', col:'#60a5fa', eyes:0, top:3, mouth:SMILE, say:['Пролетаю мимо!','Видела это в другой вселенной','Вжух!']},
 {name:'Глитч', elo:900, depth:2, noise:150, jump:300, bg:'#3b0a45', col:'#f472b6', eyes:2, top:1, mouth:FLAT, say:['Ошибка: ты ошибся','Перезагружаю реальность','01100010']},
 {name:'Барон Парадокс', elo:1100, depth:2, noise:60, jump:300, bg:'#3d0d16', col:'#fb7185', eyes:1, top:2, mouth:FLAT, say:['Прошлое принадлежит мне','Какая наивность','Я уже видел твой проигрыш']},
 {name:'Нокс', elo:1300, depth:2, noise:25, jump:250, bg:'#14102e', col:'#a78bfa', eyes:2, top:3, mouth:FLAT, say:['Тишина.','Звёзды против тебя','Хм.']},
 {name:'Хрона', elo:1500, depth:3, noise:35, jump:180, bg:'#06343d', col:'#40e0d0', eyes:3, top:2, mouth:SMILE, say:['Время на моей стороне','Тик-так','Красиво сыграно']},
 {name:'Сингулярность', elo:1800, depth:3, noise:2, jump:130, bg:'#000', col:'#e5e7eb', eyes:1, top:3, mouth:SAD, say:['Всё стремится ко мне','Сопротивление конечно','Исход вычислен']}];
const BOARDS = {nebula:{name:'Туманность',price:0,l:'#e6dcfb',d:'#7f5fc0'}, ocean:{name:'Океан',price:80,l:'#d5f0f2',d:'#2f7f93'}, wood:{name:'Старый клуб',price:120,l:'#f0dcb8',d:'#a8754a'}, lime:{name:'Кислота',price:180,l:'#eefbd0',d:'#4d8b3a'}, mars:{name:'Марс',price:250,l:'#ffd9c2',d:'#b2503a'}, void:{name:'Пустота',price:400,l:'#8d89a6',d:'#3a3654'}};
const SETS = {classic:{name:'Классика',price:0,w:['#fff','#241a3d'],b:['#241a3d','#e9e0ff']}, neon:{name:'Неон',price:200,w:['#b7fff6','#075e58'],b:['#6d28d9','#f0abfc']}, gold:{name:'Золото',price:350,w:['#ffe08a','#6b4300'],b:['#4a1d1d','#ffc94d']}, candy:{name:'Конфеты',price:300,w:['#ffd1e8','#8a1c56'],b:['#1e3a8a','#a5d8ff']}};
const QUESTS = [['games','Сыграй партий',3,40],['wins','Победи ботов',1,60],['jumps','Прыгни во времени',3,40],['eats','Съешь фигуру прыжком',1,50],['captures','Возьми фигур',10,35],['puzzles','Реши задач',2,60],['checks','Поставь шахов',3,35]];
const AWARDS = [['first','🏁','Первая победа',s=>s.wins>=1],['jump','⏳','Первый прыжок',s=>s.jumps>=1],['jumper','🌀','50 прыжков',s=>s.jumps>=50],['eater','🕳','10 фигур съедено временем',s=>s.eats>=10],['streak3','🔥','3 победы подряд',s=>s.best>=3],['streak7','☄️','7 побед подряд',s=>s.best>=7],['puz','🧩','10 задач',s=>s.puzzles>=10],['vet','🎖','25 партий',s=>s.games>=25],['all','👑','Победить всех ботов',s=>P.beaten.length>=8],['rich','💎','Накопить 500',s=>P.coins>=500],['week','📅','7 дней захода подряд',s=>P.days>=7],['king','⚔️','Съесть короля прыжком',s=>s.kings>=1]];
const dayKey = (d = new Date()) => d.getFullYear() + '-' + (d.getMonth()+1) + '-' + d.getDate();
const fresh = () => ({coins:50, xp:0, days:0, lastGift:'', own:['nebula','classic'], board:'nebula', set:'classic', beaten:[], solved:[], awards:[], sound:true, quests:null, saved:null,
  stats:{games:0,wins:0,losses:0,draws:0,jumps:0,eats:0,captures:0,puzzles:0,checks:0,kings:0,streak:0,best:0}});
let P = fresh();
try { const x = JSON.parse(localStorage.getItem('cm')); if (x) P = Object.assign(fresh(), x); } catch (e) {}
const save = () => { try { localStorage.setItem('cm', JSON.stringify(P)); } catch (e) {} };
const level = () => Math.floor(Math.sqrt(P.xp / 60)) + 1;
const levelPart = () => { const l = level(), a = 60*(l-1)**2, b = 60*l**2; return (P.xp - a) / (b - a); };
const RANKS = ['Новичок','Искатель','Путник времени','Хранитель веток','Магистр парадоксов','Повелитель мультивселенной'];
const rank = () => RANKS[Math.min(RANKS.length - 1, Math.floor((level()-1) / 3))];
function quests() {
  const k = dayKey();
  if (!P.quests || P.quests.day !== k) {
    let h = [...k].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7); const pool = QUESTS.slice(), list = [];
    while (list.length < 3) { h = (h * 1103515245 + 12345) >>> 0; const q = pool.splice((h >>> 8) % pool.length, 1)[0]; list.push({id:q[0], n:0, got:false}); }
    P.quests = {day:k, list}; save();
  }
  return P.quests.list;
}
function track(id, n = 1) {
  P.stats[id] = (P.stats[id] || 0) + n;
  for (const q of quests()) if (q.id === id) q.n += n;
  checkAwards(); save();
}
function checkAwards() {
  for (const [id, ic, name, ok] of AWARDS) if (!P.awards.includes(id) && ok(P.stats)) { P.awards.push(id); P.coins += 30; if (typeof toast === 'function') toast(`${ic} Награда: ${name} · +30 💎`); }
}
function giftState() {
  const today = dayKey(), y = new Date(); y.setDate(y.getDate() - 1);
  const ready = P.lastGift !== today, cont = P.lastGift === dayKey(y);
  const day = ready ? (cont ? P.days + 1 : 1) : P.days;
  return {ready, day, amount: [20,25,30,40,50,60,100][(day - 1) % 7]};
}
