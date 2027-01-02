// Преступность: уровень розыска (0–5 звёзд), драки, угоны, ограбления, взлом машин.
import { G, rand, randi, pick, fmtMoney, clamp } from './state.js';
import { punchMul, repScore } from './gym.js';
import { dragOut } from './carentry.js';
import { $, notify } from './ui.js';
import { drawStars } from './hud.js';
import { chat } from './chat.js';
import { sfx } from './audio.js';
import { input } from './input.js';
import { isLaw } from './factions.js';
import { MELEE, swing, react, reaches } from './fight.js';

const STAR_FULL = '★', STAR_EMPTY = '☆';
// Каждая звезда розыска гаснет сама через 15 минут игры — даже если полиция вас так и не потеряла. Считается только
// время в игре: на паузе, в меню, пока вы погибли или арестованы, счётчик стоит.
export const STAR_DROP = 15 * 60;
export const C4_T = 60, BANK_LOOT = 200000; // C4 пикает минуту и взрывает замок; добыча хранилища — $200 000 на команду

export class Crime {
  constructor() {
    if (G.profile.inv?.petard > 0) { const n = G.profile.inv.petard; delete G.profile.inv.petard; G.profile.inv.c4 = (G.profile.inv.c4 || 0) + n; } // петарду из 4.87.x заменили на C4
    this.wanted = G.profile.wanted || 0;
    this.robbery = null;   // { poi, t, total }
    this.robCooldown = {}; // poi index -> время окончания
    this.lockpick = null;
    this.bankRob = null;   // своё ограбление банка: { x, z, pos, dir, zoneX, prog, alarm, stars, share, count }
    this.bankJob = null;   // доля сообщника: { x, z, share, t, total, at }
    this.c4 = null;    // активированная C4 у хранилища: { t, beep }
    this._bankWait = null; // резолвер ожидания ответа сервера по ограблению
    this.witnessT = 0;
    this.lastCrime = '';
    this.starT = Number(G.profile.starT) || 0; // сколько игрок уже ходит в розыске с текущей звездой
    this.renderStars();
  }

  get p() { return G.profile; }

  // ---------- Розыск ----------
  commit(reason, stars = 1, opts = {}) {
    if (isLaw(this.p.faction) && opts.policeOk) return;
    const before = this.wanted;
    this.wanted = clamp(opts.set ? Math.max(this.wanted, stars) : this.wanted + stars, 0, 5);
    if (this.wanted > before) this.starT = 0; // новая звезда — отсчёт пятнадцати минут заново
    this.p.starT = this.starT;
    this.lastCrime = reason;
    this.p.wanted = this.wanted;
    if (this.wanted > before) {
      chat.addLine(`[Розыск] Вы объявлены в розыск: ${reason}. Уровень розыска: ${STAR_FULL.repeat(this.wanted)}`, '#ff6b6b');
      notify(`Розыск ${STAR_FULL.repeat(this.wanted)} — ${reason}`, 'err', 3000);
      sfx.wanted?.();
      if (isLaw(G.profile.faction) && before === 0) chat.addLine('[R] Диспетчер: сотрудник полиции совершил преступление! Вас могут уволить.', '#8da2fb');
      G.factions?.onPlayerCrime?.(reason);
    }
    this.renderStars();
  }

  // Преступление с шансом свидетелей (если рядом нет полиции, кто-то может позвонить в 102)
  witnessed(reason, stars = 1, chance = 0.6) {
    if (G.police?.copNear(45)) { this.commit(reason, stars); return; }
    if (Math.random() < chance) {
      const delay = rand(2, 5) * 1000;
      setTimeout(() => {
        if (G.gp?.dead || G.gp?.arrested) return;
        chat.addLine('[102] Свидетель сообщил в полицию о преступлении: ' + reason, '#8da2fb');
        this.commit(reason, stars);
      }, delay);
    }
  }

  clear(silent = false) {
    const had = this.wanted > 0;
    this.wanted = 0;
    this.p.wanted = 0;
    this.starT = 0;
    this.p.starT = 0;
    this.renderStars();
    if (had && !silent) { chat.addLine('[Розыск] Время розыска истекло: все звёзды сняты.', '#8ce99a'); notify('Розыск снят', 'ok'); }
  }

  renderStars() {
    drawStars(this.wanted);
  }

  // сервер задал уровень розыска напрямую (админ-команда /clearwanted)
  setWanted(n) {
    n = clamp(Number(n) || 0, 0, 5);
    if (n === 0) this.clear(true);
    else {
      if (n > this.wanted) this.starT = 0;
      this.wanted = n;
      this.p.wanted = n;
      this.p.starT = this.starT;
      this.renderStars();
    }
    G.gp?.save?.();
  }

  update(dt) {
    if (this.robbery) this.updateRobbery(dt);
    if (this.lockpick) this.updateLockpick(dt);
    if (this.bankRob) this.updateBankRob(dt);
    if (this.bankJob) this.updateBankJob(dt);
    if (this.c4) this.updateC4(dt);
    if (!this.wanted) return;
    // розыск снимается ТОЛЬКО со временем: одна звезда за 15 минут игры —
    // то, что полиция потеряла вас из виду, звезду не снимает
    const playing = !G.paused && !G.gp?.dead && !G.gp?.arrested;
    $('hud-wanted')?.classList.remove('blink');
    if (playing) {
      this.starT += dt;
      this.p.starT = this.starT;
      if (this.starT >= STAR_DROP) { this.starT = 0; this.p.starT = 0; this.dropStar('прошло 15 минут игры'); }
    }
  }

  // снять одну звезду розыска
  dropStar(why) {
    if (!this.wanted) return;
    this.wanted--;
    this.p.wanted = this.wanted;
    this.renderStars();
    if (!this.wanted) { this.clear(true); chat.addLine(`[Розыск] Розыск снят: ${why}.`, '#8ce99a'); notify('Розыск снят', 'ok'); sfx.checkpoint?.(); }
    else { chat.addLine(`[Розыск] Одна звезда снята: ${why}. Осталось: ${STAR_FULL.repeat(this.wanted)}`, '#8ce99a'); notify(`Уровень розыска снижен: ${STAR_FULL.repeat(this.wanted)} · ${why}`, 'info'); sfx.blip?.(); }
  }

  // сколько осталось до снятия следующей звезды, секунд
  get starLeft() { return Math.max(0, STAR_DROP - this.starT); }

  // ---------- Драка ----------
  punch() {
    const pl = G.player, gp = G.gp;
    if (G.duel?.active) { G.duel.fire(); return; }
    if (pl.vehicle || gp.dead || gp.arrested || pl.anim === 'cuffed' || pl.busy > 0 || pl.carry || pl.swim || pl.jumpY > 0 || pl.jump) return;
    const s = pl.sw;
    if (s?.react) return;
    // нажали во время удара — следующий удар серии начнётся на кадре продолжения
    if (s && !s.idle) { s.queued = (n) => this.strike(n); return; }
    this.strike(0);
  }

  // Один удар серии: урон наносится, когда кулак доходит до цели, а не в момент нажатия
  strike(step) {
    const pl = G.player, mw = G.weapons?.def?.type === 'melee' ? G.weapons.def : null; // дубинка / бита в руках
    const set = mw ? 'bat' : 'fist', S = MELEE[set], reach = mw ? mw.range : S.range;
    let best = null, bs = 1e9;
    const fx = Math.sin(pl.ry), fz = Math.cos(pl.ry);
    for (const q of [...G.peds, ...G.remotes.values()]) {
      if (q === pl || q.vehicle || q.down > 0 || (G.sameSpace && !G.sameSpace(q))) continue;
      const dx = q.x - pl.x, dz = q.z - pl.z, d = Math.hypot(dx, dz);
      if (d > reach + 0.6) continue; // шаг вперёд входит в удар
      const fwd = (dx * fx + dz * fz) / (d || 1);
      if (fwd < 0.2 && d > 0.8) continue;
      if (d - fwd < bs) { bs = d - fwd; best = q; }
    }
    const m = S.moves[step % 3];
    swing(pl, { set, step, run: pl.speed > 1, target: best, rate: mw ? clamp(m.chain / mw.cd, 1, 1.4) : 1, onHit: (hit) => this.land(best, hit, mw, reach) });
  }

  land(best, hit, mw, reach) {
    const pl = G.player;
    if (!reaches(pl, best, reach + 0.15) || G.gp.dead) return;
    const dmg = Math.round((mw ? rand(mw.dmg[0], mw.dmg[1]) : rand(24, 28)) * hit.dmg / (mw ? 0.95 : 1) * (mw ? 1 : punchMul(this.p)));
    if (best.kind === 'remote') {
      const why = G.nb?.cant(best); if (why) { notify(why, 'info', 2500); return; }
      G.net?.act(best.id, 'hit', Math.min(35, dmg));
      sfx.punch?.();
      react(best, hit.react, pl);
      return;
    }
    const wasDown = best.down > 0;
    G.ai.hitPed(best, dmg, pl, hit.react);
    if (!wasDown && best.down > 0 && best.name) chat.addLine(`${best.name} без сознания`, '#c2a2da');
    // преступление
    const police = isLaw(this.p.faction);
    if (best.kind === 'cop') {
      this.commit('Нападение на сотрудника полиции', 2);
    } else if (police && (best.wanted || best.fight > 0)) {
      // задержание преступника силой — законно
    } else if (best.kind === 'gang' && best.fight > 0) {
      // разборки банд — полиция не вмешивается сразу
      this.witnessed('Драка', 1, 0.2);
    } else {
      if (police) this.commit('Превышение полномочий', 1);
      else this.witnessed(best.down > 0 ? 'Избиение гражданина' : 'Нападение на гражданина', 1, 0.5);
    }
  }

  // Наезд на пешехода
  onCarHit(ped, v) {
    G.traffic?.accident(ped.x, ped.z); // наезд на человека на перекрёстке переводит светофор в мигающий режим
    if (ped.kind === 'cop') { this.commit('Наезд на полицейского', 2); return; }
    if (isLaw(this.p.faction) && v.model === 'police' && ped.wanted) return;
    this.witnessed('Наезд на пешехода', 1, 0.7);
  }

  // ---------- Угон ----------
  // Машина трафика с водителем: водителя выкидывают
  // delayed: водителя вытащат анимацией, возвращается функция, которая это делает
  carjack(v, delayed = false) {
    const pl = G.player;
    v.ai = null;
    v.stolen = true;
    v.kind = 'stolen';
    v.engine = true;
    v.speed = 0;
    const eject = () => {
    const [x, z] = v.exitPoint();
    const civ = G.ai?.civilian?.(x, z);
    if (civ) {
      G.ai.knockDown(civ, delayed ? 6 : 2.5);
      if (delayed) dragOut(civ, v);
      civ.flee = 10; civ.fleeFrom = pl;
      chat.addLine(pick(['Водитель: «Эй! Это моя машина!»', 'Водитель: «Помогите, угоняют!»', 'Водитель: «Ты что творишь?!»']), '#ffffff');
    }
    chat.me(this.p.name, 'открыл дверь и выкинул водителя из машины');
    sfx.punch?.();
    };
    if (!delayed) eject();
    const isPolice = v.model === 'police';
    if (isPolice) this.commit('Угон полицейского автомобиля', 3);
    else this.witnessed('Угон транспорта', 2, 0.9);
    return eject;
  }

  // Взлом запертой машины (мини-игра)
  startLockpick(v) {
    const pl = G.player;
    if (this.lockpick) return;
    if (!v) {
      v = G.vehicles.find((x) => x.locked && x.kind === 'parked' && Math.hypot(x.x - pl.x, x.z - pl.z) < 4.5);
      if (!v) { notify('Рядом нет закрытой машины', 'err'); return; }
    }
    if (!(this.p.inv.lockpick > 0)) { notify('Нужна отмычка. Купите в магазине 24/7 (из-под прилавка)', 'err'); return; }
    this.lockpick = { v, pos: 0, dir: 1, zone: rand(0.15, 0.7), zw: 0.2, hits: 0, need: 3, fails: 0 };
    chat.me(this.p.name, 'достал отмычку и начал ковырять замок');
    $('lockpick').classList.remove('hidden');
    input.enabled = false;
    $('lp-btn').onclick = () => this.lockpickTry();
    $('lp-cancel').onclick = () => this.endLockpick(false);
    this.lpKey = (e) => { if (e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); this.lockpickTry(); } if (e.code === 'Escape') this.endLockpick(false); };
    window.addEventListener('keydown', this.lpKey);
    this.renderLockpick();
  }

  renderLockpick() {
    const l = this.lockpick;
    $('lp-zone').style.left = l.zone * 100 + '%';
    $('lp-zone').style.width = l.zw * 100 + '%';
    $('lp-needle').style.left = l.pos * 100 + '%';
    $('lp-info').textContent = `Штифты: ${l.hits}/${l.need} · Ошибок: ${l.fails}/3`;
  }

  updateLockpick(dt) {
    const l = this.lockpick;
    l.pos += l.dir * dt * (0.8 + l.hits * 0.35);
    if (l.pos > 1) { l.pos = 1; l.dir = -1; }
    if (l.pos < 0) { l.pos = 0; l.dir = 1; }
    this.renderLockpick();
  }

  lockpickTry() {
    const l = this.lockpick;
    if (!l) return;
    if (l.pos >= l.zone && l.pos <= l.zone + l.zw) {
      l.hits++;
      sfx.lock();
      if (l.hits >= l.need) { this.endLockpick(true); return; }
      l.zone = rand(0.05, 0.75); l.zw = Math.max(0.1, l.zw - 0.03);
    } else {
      l.fails++;
      sfx.error();
      if (l.fails >= 3) {
        this.p.inv.lockpick--;
        notify('Отмычка сломалась', 'err');
        if (Math.random() < 0.6) { chat.addLine('Сработала автосигнализация!', '#ff6b6b'); this.witnessed('Попытка угона', 1, 0.8); }
        this.endLockpick(false);
        return;
      }
    }
    this.renderLockpick();
  }

  endLockpick(ok) {
    const l = this.lockpick;
    this.lockpick = null;
    $('lockpick').classList.add('hidden');
    input.enabled = true;
    input.keys.clear();
    window.removeEventListener('keydown', this.lpKey);
    if (!l || !ok) return;
    const v = l.v;
    v.locked = false;
    v.stolen = true;
    v.kind = 'stolen';
    v.hotwire = true;
    if (Math.random() < 0.3) this.p.inv.lockpick--;
    chat.me(this.p.name, 'вскрыл замок машины');
    notify('Замок вскрыт! Садитесь (F / 🚗) и заводите напрямую (кнопка с мотором)', 'ok');
    if (Math.random() < 0.35) { chat.addLine('Сработала автосигнализация!', '#ff6b6b'); this.witnessed('Угон транспорта', 2, 0.9); }
  }

  // ---------- Ограбление магазина 24/7 ----------
  rob() {
    const pl = G.player;
    if (this.robbery) { notify('Ограбление уже идёт', 'err'); return; }
    if (pl.vehicle) { notify('Выйдите из транспорта', 'err'); return; }
    const shops = G.world.pois.filter((x) => x.type === 'shop');
    const i = shops.findIndex((s) => Math.hypot(s.x - pl.x, s.z - pl.z) < 8);
    if (i < 0) { notify('Грабить можно только магазин 24/7 (подойдите к кассе)', 'err'); return; }
    if (isLaw(this.p.faction)) { notify('Вы сотрудник полиции!', 'err'); return; }
    const now = Date.now();
    if (this.robCooldown[i] > now) { notify(`Касса пуста. Приходите через ${Math.ceil((this.robCooldown[i] - now) / 60000)} мин.`, 'err'); return; }
    this.robbery = { poi: shops[i], idx: i, t: 0, total: 15 };
    chat.me(this.p.name, 'натянул маску и потребовал у кассира деньги');
    chat.addLine('Кассир: «Не стреляйте! Забирайте всё!»', '#ffffff');
    this.commit('Вооружённое ограбление магазина', 3, { set: true });
    $('crime-bar').classList.remove('hidden');
  }

  updateRobbery(dt) {
    const r = this.robbery, pl = G.player;
    if (G.gp.dead || G.gp.arrested) { this.endRobbery(false); return; }
    if (Math.hypot(r.poi.x - pl.x, r.poi.z - pl.z) > 12) { notify('Вы покинули магазин — ограбление сорвано', 'err'); this.endRobbery(false); return; }
    r.t += dt;
    $('crime-text').textContent = `Ограбление: кассир собирает деньги... ${Math.ceil(r.total - r.t)} с`;
    $('crime-prog').style.width = (r.t / r.total) * 100 + '%';
    if (r.t >= r.total) this.endRobbery(true);
  }

  endRobbery(ok) {
    const r = this.robbery;
    this.robbery = null;
    $('crime-bar').classList.add('hidden');
    if (!r) return;
    this.robCooldown[r.idx] = Date.now() + 5 * 60000;
    if (!ok) return;
    const sum = randi(400, 1500);
    G.gp.addMoney(sum, 'из кассы');
    chat.addLine(`Вы забрали из кассы ${fmtMoney(sum)}. Уходите от полиции!`, '#51cf66');
    this.commit('Ограбление магазина', 1);
  }

  // ---------- C4 и ограбление хранилища банка ----------
  // C4 покупают у барыги в лагере бездомных. В банке у двери хранилища её активируют:
  // она минуту пищит (всё чаще к концу), потом взрывается и выбивает замок. Дальше сейф
  // сверлят дрелью. Как только хранилище вскрыто — добыча $200 000 (сервер подтверждает
  // состав и выдачу: bankstart/bankloot) и все пять звёзд розыска. После ограбления этот
  // банк закрыт на час — для всех игроков; другие банки можно грабить сразу.
  bankAsk(payload) {
    return new Promise((res) => {
      this._bankWait = res;
      G.net?.send(payload);
      setTimeout(() => { if (this._bankWait === res) { this._bankWait = null; res(null); } }, 8000);
    });
  }

  bankRes(m) { const r = this._bankWait; if (r) { this._bankWait = null; r(m); } }

  // сейф можно сверлить, если C4 уже взорвала замок (окно — 10 минут после взрыва)
  canDrill() { return (this.p.drillTill || 0) > Date.now(); }

  // ключ этого банка: координаты его точки входа в мире (у всех игроков одинаковые)
  bankKey() { const i = G.interior; return i && Number.isFinite(i.x) ? `${Math.round(i.x)},${Math.round(i.z)}` : 'bank'; }

  // сколько осталось кулдауна этого банка по локальному кэшу профиля (офлайн); онлайн точнее знает сервер
  bankCdLeft(key) { return Math.max(0, (this.p.bankCd?.[key || this.bankKey()] || 0) - Date.now()); }

  bankCdBlock(key) {
    const left = this.bankCdLeft(key);
    if (left > 0) notify(`Этот банк недавно ограбили. Следующее ограбление через ${Math.ceil(left / 60000)} мин`, 'err', 4500);
    return left > 0;
  }

  async activateC4() {
    const pl = G.player, p = this.p;
    if (this.bankRob || this.bankJob) { notify('Ограбление уже идёт', 'err'); return; }
    if (G.gp?.dead || G.gp?.arrested || pl.vehicle) return;
    if ((p.level || 1) < 3) { notify('Ограбление хранилища доступно с 3 уровня', 'err'); return; }
    if (isLaw(p.faction)) { notify('Сотрудник полиции не грабит банк', 'err'); return; }
    if (this.bankCdBlock()) return; // банк недавно ограбили — час на восстановление, для всех игроков
    if (this.c4) { notify(`C4 уже активирована! Взрыв через ${Math.ceil(this.c4.t)} с`, 'info'); return; }
    if (this.canDrill()) { notify('C4 уже взорвала замок — сверлите хранилище!', 'info'); return; }
    if (!(p.inv?.c4 > 0)) { notify('Нужна взрывчатка C4. Её продаёт барыга у лагеря бездомных', 'err', 4500); return; }
    if (G.online) { const r = await this.bankAsk({ t: 'bankinfo', bank: this.bankKey() }); if ((r?.left || 0) > 0) { notify(`Этот банк недавно ограбили. Следующее ограбление через ${Math.ceil(r.left / 60000)} мин`, 'err', 4500); return; } } // серверный кулдаун банка — C4 не тратим впустую
    p.inv.c4 = Math.max(0, p.inv.c4 - 1);
    this.c4 = { t: C4_T, beep: 0 };
    chat.me(p.name, 'прикрепил C4 к двери хранилища');
    notify('C4 активирована! Через минуту — взрыв, замок будет выбит. Потом быстро сверлите сейф!', 'info', 5000);
    sfx.click?.();
    G.gp?.save?.();
  }

  // C4 пикает всё быстрее — и взрывается
  updateC4(dt) {
    const r = this.c4;
    if (!r) return;
    r.t -= dt;
    r.beep -= dt;
    if (r.beep <= 0) { r.beep = 0.12 + Math.max(0, r.t) / C4_T * 0.7; sfx.click?.(); }
    const box = $('c4-count');
    if (box) { box.classList.remove('hidden'); const b = box.querySelector('b'); if (b) b.textContent = Math.max(0, Math.ceil(r.t)); }
    if (r.t <= 0) this.explodeC4();
  }

  explodeC4() {
    this.c4 = null;
    $('c4-count')?.classList.add('hidden');
    this.p.drillTill = Date.now() + 10 * 60000;
    sfx.explode?.();
    chat.addLine('💥 C4 взорвала замок хранилища! Сверлите сейф, пока есть время!', '#ff922b');
    notify('Замок выбит C4! Сверлите хранилище (точка у сейфа)', 'ok', 6000);
    G.gp?.save?.();
  }

  async startBankRob() {
    const pl = G.player, p = this.p;
    if (this.bankRob || this.bankJob) { notify('Ограбление уже идёт', 'err'); return; }
    if (G.gp?.dead || G.gp?.arrested) return;
    if (pl.vehicle) { notify('Выйдите из транспорта', 'err'); return; }
    if ((p.level || 1) < 3) { notify('Ограбление хранилища доступно с 3 уровня', 'err'); return; }
    if (isLaw(p.faction)) { notify('Сотрудник полиции не грабит банк', 'err'); return; }
    if (this.bankCdBlock()) return; // банк недавно ограбили — час на восстановление, для всех игроков
    if (this.c4) { notify(`C4 ещё не взорвалась. Взрыв через ${Math.ceil(this.c4.t)} с`, 'info'); return; }
    if (!this.canDrill()) { notify(p.inv?.c4 > 0 ? 'Сначала активируйте C4 у хранилища' : 'Сначала нужна взрывчатка C4: купите её у барыги в лагере бездомных', 'err', 5000); return; }
    if (G.online) {
      const mates = [];
      for (const q of G.remotes.values()) {
        if (!q || q.vehicle || q.down > 0 || isLaw(q.f)) continue;
        if (G.sameSpace && !G.sameSpace(q)) continue;
        if (Math.hypot(q.x - pl.x, q.z - pl.z) <= 40) mates.push(q.id);
      }
      if (mates.length < 2) { notify(`Нужна команда: рядом ${mates.length + 1} из 3. Позовите сообщников в банк и встаньте у хранилища`, 'err', 5500); return; }
      notify('Замок выбит. Сообщники на месте. Договариваемся...', 'info', 2500);
      const r = await this.bankAsk({ t: 'bankstart', ids: mates, bank: this.bankKey() });
      if (!r?.ok) { notify(r?.error || 'Сервер не подтвердил ограбление', 'err', 5000); return; }
      this.beginBankDrill(r.share, r.members || mates.length + 1);
    } else {
      this.beginBankDrill(BANK_LOOT, 1);
    }
  }

  beginBankDrill(share, count) {
    const pl = G.player;
    this.bankRob = { x: pl.x, z: pl.z, pos: 0, dir: 1, zoneX: rand(0.1, 0.65), prog: 0, alarm: 0, stars: 0, share, count, last: '' };
    pl.anim = 'mine';
    chat.me(this.p.name, 'приставил дрель к сейфу хранилища');
    $('bankrob').classList.remove('hidden');
    input.enabled = false;
    input.keys?.clear?.();
    $('bankrob-rep').onclick = () => this.bankDrillTry();
    $('bankrob-cancel').onclick = () => this.endBankDrill('Дрель убрана. Ограбление отменено');
    this.bankKey = (e) => { if (e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); this.bankDrillTry(); } if (e.code === 'Escape') this.endBankDrill('Дрель убрана. Ограбление отменено'); };
    window.addEventListener('keydown', this.bankKey);
    this.renderBankRob();
  }

  renderBankRob() {
    const r = this.bankRob;
    if (!r) return;
    $('bankrob-prog').style.width = Math.min(100, r.prog) + '%';
    $('bankrob-alarm').style.width = r.alarm + '%';
    $('bankrob-zone').style.left = r.zoneX * 100 + '%';
    $('bankrob-zone').style.width = '18%';
    $('bankrob-needle').style.left = r.pos * 100 + '%';
    $('bankrob-info').textContent = `Дрель: ${Math.floor(Math.min(100, r.prog))}% · Сигнализация: ${Math.floor(r.alarm)}%${r.last ? ' · ' + r.last : ''}`;
  }

  updateBankRob(dt) {
    const r = this.bankRob, pl = G.player;
    if (G.gp.dead || G.gp.arrested || pl.vehicle) { this.endBankDrill('Ограбление сорвано'); return; }
    if (Math.hypot(pl.x - r.x, pl.z - r.z) > 7) { this.endBankDrill('Вы отошли от хранилища — дрель отключена'); return; }
    r.pos += r.dir * dt * (0.62 + r.prog * 0.0022);
    if (r.pos > 1) { r.pos = 1; r.dir = -1; }
    if (r.pos < 0) { r.pos = 0; r.dir = 1; }
    r.alarm = Math.min(100, r.alarm + dt * 0.55);
    if (r.alarm >= 50 && r.stars < 2) { r.stars = 2; this.commit('Срабатывает сигнализация банка', 2, { set: true }); }
    if (r.alarm >= 100) {
      this.p.drillTill = 0; // замок снова цел — нужна новая взрывчатка C4
      this.endBankDrill('Сигнализация сработала! Хранилище не вскрылось', true);
      return;
    }
    this.renderBankRob();
  }

  bankDrillTry() {
    const r = this.bankRob;
    if (!r) return;
    const sc = repScore(r.pos, r.zoneX, 0.18);
    if (sc === 2) { r.prog += 16; r.last = 'Идеально! Дрель идёт ровно'; sfx.lock(); }
    else if (sc === 1) { r.prog += 10; r.last = 'Хорошо'; sfx.lock(); }
    else { r.prog = Math.max(0, r.prog - 3); r.alarm = Math.min(100, r.alarm + 13); r.last = 'Мимо! Сигнализация шумит'; sfx.error(); }
    r.zoneX = rand(0.05, 0.77);
    if (r.prog >= 100) { this.openVault(); return; }
    this.renderBankRob();
  }

  endBankDrill(msg, loud = false) {
    const r = this.bankRob;
    this.bankRob = null;
    $('bankrob').classList.add('hidden');
    input.enabled = true;
    input.keys?.clear?.();
    window.removeEventListener('keydown', this.bankKey);
    const pl = G.player;
    if (r && pl.anim === 'mine') pl.anim = 'walk';
    if (!r) return;
    if (msg) notify(msg, 'err', 4500);
    if (loud) this.commit('Попытка ограбления банка', 3, { set: true });
    G.gp?.save?.();
  }

  async openVault() {
    const r = this.bankRob;
    if (!r) return;
    const share = r.share;
    this.p.drillTill = 0;
    this.endBankDrill('');
    this.commit('Ограбление банка', 5, { set: true });
    chat.addLine('Хранилище открыто! Забирайте деньги и уходите от полиции!', '#51cf66');
    sfx.levelup?.();
    if (G.online) {
      const m = await this.bankAsk({ t: 'bankloot' });
      if (!m?.ok) { notify(m?.error || 'Сервер не подтверждает добычу', 'err', 5000); return; }
      this.grantBankLoot(m.loot || share, false);
    } else {
      this.grantBankLoot(share, false);
    }
  }

  grantBankLoot(sum, member) {
    const p = this.p;
    p.bankCd = { ...(p.bankCd || {}), [this.bankKey()]: Date.now() + 3600000 }; // этот банк закрыт на час — для всех игроков
    G.gp.addMoney(sum, member ? 'доля из хранилища банка' : 'из хранилища банка');
    notify(`Добыча: +${fmtMoney(sum)}. Уходите от полиции!`, 'ok', 6000);
    chat.addLine(`Вы ${member ? 'получили долю' : 'забрали из хранилища'} ${fmtMoney(sum)}. Уходите!`, '#51cf66');
    G.gp?.save?.();
  }

  bankGo(m) {
    if (this.bankJob || this.bankRob) return;
    this.bankJob = { x: m.x, z: m.z, share: m.share, t: 0, total: 6, at: Date.now() };
    notify('Хранилище открыто! Бегите к двери хранилища в банке и стойте рядом, чтобы забрать долю', 'ok', 7000);
    chat.addLine('[Банк] Хранилище вскрыто. Ваша доля ждёт у двери хранилища!', '#ffd43b');
    $('crime-bar').classList.remove('hidden');
  }

  updateBankJob(dt) {
    const j = this.bankJob, pl = G.player;
    if (G.gp.dead || G.gp.arrested || pl.vehicle || Date.now() - j.at > 5 * 60000) {
      this.bankJob = null;
      $('crime-bar').classList.add('hidden');
      return;
    }
    const near = Math.hypot(pl.x - j.x, pl.z - j.z) <= 8;
    if (near) j.t += dt;
    $('crime-text').textContent = near ? `Забираем долю из хранилища... ${Math.ceil(j.total - j.t)} с` : 'Идите к двери хранилища в банке, чтобы забрать долю';
    $('crime-prog').style.width = (j.t / j.total) * 100 + '%';
    if (j.t >= j.total) this.claimBankJob();
  }

  async claimBankJob() {
    const j = this.bankJob;
    if (!j) return;
    this.bankJob = null;
    $('crime-bar').classList.add('hidden');
    const m = G.online ? await this.bankAsk({ t: 'bankloot' }) : { ok: true, loot: j.share };
    if (!m?.ok) { notify(m?.error || 'Долю не отдали', 'err', 5000); return; }
    this.commit('Ограбление банка', 5, { set: true });
    this.grantBankLoot(m.loot || j.share, true);
  }

  commands() {
    return {
      rob: () => this.rob(),
      lockpick: () => this.startLockpick(),
      wanted: () => {
        if (isLaw(this.p.faction)) { G.factions?.wantedList(); return; }
        chat.info(this.wanted ? `Ваш уровень розыска: ${STAR_FULL.repeat(this.wanted)} (${this.lastCrime || 'преступление'})` : 'Вы не в розыске');
      },
      punch: () => this.punch(),
    };
  }
}
