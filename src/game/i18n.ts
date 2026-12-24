export type LanguageId = 'uz' | 'ru' | 'en';

export interface Translations {
  play: string;
  garage: string;
  tuning: string;
  maps: string;
  multiplayer: string;
  leaderboards: string;
  profile: string;
  settings: string;
  back: string;
  resume: string;
  restart: string;
  exitToMenu: string;
  pause: string;
  freeDrive: string;
  driftMode: string;
  driftBattle: string;
  onlineMode: string;
  dragRacing: string;
  careerMode: string;
  parkingMode: string;
  timeAttack: string;
  selectVehicle: string;
  selectMap: string;
  selectMode: string;
  startDrive: string;
  customize: string;
  resetStock: string;
  compareBeforeAfter: string;
  savePreset: string;
  loadPreset: string;
  headlights: string;
  doors: string;
  startEngine: string;
  stopEngine: string;
  revEngine: string;
  camera: string;
  paint: string;
  exterior: string;
  wheels: string;
  suspension: string;
  engine: string;
  interior: string;
  horsepower: string;
  torque: string;
  weight: string;
  topSpeed: string;
  zeroHundred: string;
  drivetrain: string;
  handling: string;
  braking: string;
  driftRating: string;
  weather: string;
  clear: string;
  rain: string;
  timeOfDay: string;
  day: string;
  sunrise: string;
  sunset: string;
  night: string;
  graphics: string;
  language: string;
  sound: string;
  gyroscope: string;
  showControls: string;
  hideControls: string;
  createRoom: string;
  joinByCode: string;
  publicRooms: string;
  roomName: string;
  privateRoom: string;
  inviteCode: string;
  playersOnline: string;
  noRoomsYet: string;
  sendMessage: string;
  connected: string;
  disconnected: string;
  connecting: string;
  leaveRoom: string;
  driftScore: string;
  bestScore: string;
  combo: string;
  speed: string;
  gear: string;
  level: string;
  coins: string;
  achievements: string;
  dailyChallenges: string;
  modelNoteTitle: string;
  dragReady: string;
  dragGo: string;
  parkingHint: string;
  checkpoint: string;
  lap: string;
  victory: string;
  mobileHint: string;
}

const UZ: Translations = {
  play: "O'ynash",
  garage: 'Garaj',
  tuning: 'Tyuning',
  maps: 'Xaritalar',
  multiplayer: 'Onlayn',
  leaderboards: 'Reyting',
  profile: 'Profil',
  settings: 'Sozlamalar',
  back: 'Orqaga',
  resume: 'Davom etish',
  restart: 'Qayta boshlash',
  exitToMenu: 'Bosh menyu',
  pause: 'Pauza',
  freeDrive: 'Erkin haydash',
  driftMode: 'Drift rejimi',
  driftBattle: 'Drift jangi',
  onlineMode: 'Onlayn multiplayer',
  dragRacing: 'Drag poyga',
  careerMode: 'Karyera',
  parkingMode: 'Parkovka',
  timeAttack: 'Vaqtga qarshi',
  selectVehicle: 'Avtomobil tanlash',
  selectMap: 'Xarita tanlash',
  selectMode: "O'yin rejimi",
  startDrive: 'Haydashni boshlash',
  customize: 'Tyuning qilish',
  resetStock: 'Zavod holati',
  compareBeforeAfter: 'Oldin / Keyin',
  savePreset: 'Saqlash',
  loadPreset: 'Yuklash',
  headlights: 'Faralar',
  doors: 'Eshiklar',
  startEngine: "Dvigatelni yoqish",
  stopEngine: "O'chirish",
  revEngine: 'Gaz berish',
  camera: 'Kamera',
  paint: 'Rang',
  exterior: 'Tashqi',
  wheels: 'Disk / Shina',
  suspension: 'Podveska',
  engine: 'Dvigatel',
  interior: 'Salon',
  horsepower: 'Quvvat',
  torque: 'Moment',
  weight: "Og'irlik",
  topSpeed: 'Maks. tezlik',
  zeroHundred: '0–100 km/s',
  drivetrain: 'Privod',
  handling: 'Boshqaruv',
  braking: 'Tormoz',
  driftRating: 'Drift reyting',
  weather: 'Ob-havo',
  clear: 'Ochiq',
  rain: "Yomg'ir",
  timeOfDay: 'Kun vaqti',
  day: 'Kunduz',
  sunrise: 'Tong',
  sunset: 'Shom',
  night: 'Tun',
  graphics: 'Grafika',
  language: 'Til',
  sound: 'Ovoz',
  gyroscope: 'Giroskop',
  showControls: "Boshqaruvni ko'rsatish",
  hideControls: 'Yashirish',
  createRoom: 'Xona yaratish',
  joinByCode: 'Kod bilan kirish',
  publicRooms: 'Ochiq xonalar',
  roomName: 'Xona nomi',
  privateRoom: 'Yopiq xona',
  inviteCode: 'Taklif kodi',
  playersOnline: "O'yinchilar",
  noRoomsYet: "Hozircha ochiq xona yo'q. Yangi xona yarating!",
  sendMessage: 'Yozish...',
  connected: 'Ulangan',
  disconnected: 'Uzilgan',
  connecting: 'Ulanmoqda...',
  leaveRoom: 'Chiqish',
  driftScore: 'Drift ball',
  bestScore: 'Eng yaxshi',
  combo: 'Kombo',
  speed: 'Tezlik',
  gear: 'Uzatma',
  level: 'Daraja',
  coins: 'So\'m',
  achievements: 'Yutuqlar',
  dailyChallenges: 'Kunlik topshiriqlar',
  modelNoteTitle: 'Model haqida',
  dragReady: 'Tayyor...',
  dragGo: 'KETDI!',
  parkingHint: "Belgilangan katakka sekin va aniq to'xtang",
  checkpoint: 'Nazorat nuqtasi',
  lap: 'Aylana',
  victory: 'Bajarildi!',
  mobileHint: "Telefon/planshetda ekran tugmalari ishlaydi",
};

const RU: Translations = {
  play: 'Играть',
  garage: 'Гараж',
  tuning: 'Тюнинг',
  maps: 'Карты',
  multiplayer: 'Онлайн',
  leaderboards: 'Рейтинг',
  profile: 'Профиль',
  settings: 'Настройки',
  back: 'Назад',
  resume: 'Продолжить',
  restart: 'Заново',
  exitToMenu: 'Главное меню',
  pause: 'Пауза',
  freeDrive: 'Свободная езда',
  driftMode: 'Дрифт',
  driftBattle: 'Дрифт-баттл',
  onlineMode: 'Онлайн мультиплеер',
  dragRacing: 'Дрэг-рейсинг',
  careerMode: 'Карьера',
  parkingMode: 'Парковка',
  timeAttack: 'На время',
  selectVehicle: 'Выбор авто',
  selectMap: 'Выбор карты',
  selectMode: 'Режим игры',
  startDrive: 'Поехали',
  customize: 'Тюнинг',
  resetStock: 'Сток',
  compareBeforeAfter: 'До / После',
  savePreset: 'Сохранить',
  loadPreset: 'Загрузить',
  headlights: 'Фары',
  doors: 'Двери',
  startEngine: 'Завести двигатель',
  stopEngine: 'Заглушить',
  revEngine: 'Газ',
  camera: 'Камера',
  paint: 'Цвет',
  exterior: 'Экстерьер',
  wheels: 'Диски / Шины',
  suspension: 'Подвеска',
  engine: 'Двигатель',
  interior: 'Салон',
  horsepower: 'Мощность',
  torque: 'Момент',
  weight: 'Масса',
  topSpeed: 'Макс. скорость',
  zeroHundred: '0–100 км/ч',
  drivetrain: 'Привод',
  handling: 'Управление',
  braking: 'Тормоза',
  driftRating: 'Дрифт',
  weather: 'Погода',
  clear: 'Ясно',
  rain: 'Дождь',
  timeOfDay: 'Время суток',
  day: 'День',
  sunrise: 'Рассвет',
  sunset: 'Закат',
  night: 'Ночь',
  graphics: 'Графика',
  language: 'Язык',
  sound: 'Звук',
  gyroscope: 'Гироскоп',
  showControls: 'Показать управление',
  hideControls: 'Скрыть',
  createRoom: 'Создать комнату',
  joinByCode: 'Войти по коду',
  publicRooms: 'Публичные комнаты',
  roomName: 'Название комнаты',
  privateRoom: 'Приватная',
  inviteCode: 'Код приглашения',
  playersOnline: 'Игроков',
  noRoomsYet: 'Пока нет открытых комнат. Создайте первую!',
  sendMessage: 'Сообщение...',
  connected: 'В сети',
  disconnected: 'Отключено',
  connecting: 'Подключение...',
  leaveRoom: 'Выйти',
  driftScore: 'Очки дрифта',
  bestScore: 'Рекорд',
  combo: 'Комбо',
  speed: 'Скорость',
  gear: 'Передача',
  level: 'Уровень',
  coins: 'Баланс',
  achievements: 'Достижения',
  dailyChallenges: 'Ежедневные задания',
  modelNoteTitle: 'О модели',
  dragReady: 'Приготовьтесь...',
  dragGo: 'СТАРТ!',
  parkingHint: 'Остановитесь точно внутри выделенной зоны',
  checkpoint: 'Чекпоинт',
  lap: 'Круг',
  victory: 'Выполнено!',
  mobileHint: 'На смартфоне используйте сенсорные педали и руль',
};

const EN: Translations = {
  play: 'Play',
  garage: 'Garage',
  tuning: 'Tuning',
  maps: 'Maps',
  multiplayer: 'Online',
  leaderboards: 'Rankings',
  profile: 'Profile',
  settings: 'Settings',
  back: 'Back',
  resume: 'Resume',
  restart: 'Restart',
  exitToMenu: 'Main Menu',
  pause: 'Pause',
  freeDrive: 'Free Drive',
  driftMode: 'Drift Mode',
  driftBattle: 'Drift Battle',
  onlineMode: 'Online Multiplayer',
  dragRacing: 'Drag Racing',
  careerMode: 'Career Mode',
  parkingMode: 'Parking Mode',
  timeAttack: 'Time Attack',
  selectVehicle: 'Select Vehicle',
  selectMap: 'Select Map',
  selectMode: 'Game Mode',
  startDrive: 'Start Driving',
  customize: 'Customize',
  resetStock: 'Reset Stock',
  compareBeforeAfter: 'Before / After',
  savePreset: 'Save Preset',
  loadPreset: 'Load Preset',
  headlights: 'Headlights',
  doors: 'Doors',
  startEngine: 'Start Engine',
  stopEngine: 'Stop Engine',
  revEngine: 'Rev Engine',
  camera: 'Camera',
  paint: 'Paint',
  exterior: 'Exterior',
  wheels: 'Wheels',
  suspension: 'Suspension',
  engine: 'Engine',
  interior: 'Interior',
  horsepower: 'Power',
  torque: 'Torque',
  weight: 'Weight',
  topSpeed: 'Top Speed',
  zeroHundred: '0–100 km/h',
  drivetrain: 'Drivetrain',
  handling: 'Handling',
  braking: 'Braking',
  driftRating: 'Drift Rating',
  weather: 'Weather',
  clear: 'Clear',
  rain: 'Rain',
  timeOfDay: 'Time of Day',
  day: 'Day',
  sunrise: 'Sunrise',
  sunset: 'Sunset',
  night: 'Night',
  graphics: 'Graphics',
  language: 'Language',
  sound: 'Audio',
  gyroscope: 'Gyroscope',
  showControls: 'Show Controls',
  hideControls: 'Hide',
  createRoom: 'Create Room',
  joinByCode: 'Join by Code',
  publicRooms: 'Public Rooms',
  roomName: 'Room Name',
  privateRoom: 'Private Room',
  inviteCode: 'Invite Code',
  playersOnline: 'Players',
  noRoomsYet: 'No public rooms yet. Create one to host!',
  sendMessage: 'Message...',
  connected: 'Connected',
  disconnected: 'Disconnected',
  connecting: 'Connecting...',
  leaveRoom: 'Leave',
  driftScore: 'Drift Score',
  bestScore: 'Best Score',
  combo: 'Combo',
  speed: 'Speed',
  gear: 'Gear',
  level: 'Level',
  coins: 'Coins',
  achievements: 'Achievements',
  dailyChallenges: 'Daily Challenges',
  modelNoteTitle: 'Model Disclosure',
  dragReady: 'Get Ready...',
  dragGo: 'GO!',
  parkingHint: 'Stop cleanly inside the highlighted bay',
  checkpoint: 'Checkpoint',
  lap: 'Lap',
  victory: 'Completed!',
  mobileHint: 'Use on-screen pedals and steering buttons on mobile',
};

const DICTS: Record<LanguageId, Translations> = { uz: UZ, ru: RU, en: EN };

export function useTranslations(lang: LanguageId): Translations {
  return DICTS[lang] ?? UZ;
}
