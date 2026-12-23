export const categories = [
  { id: 'all', label: 'Усі ігри', icon: '▦', color: '#d9ff63' },
  { id: 'board', label: 'Настільні', icon: '⚄', color: '#bf9afa' },
  { id: 'arcade', label: 'Аркади', icon: 'ϟ', color: '#ffae75' },
  { id: 'puzzle', label: 'Головоломки', icon: '◇', color: '#7de5cf' },
  { id: 'racing', label: 'Перегони', icon: '»', color: '#ff9288' },
]

export const games = [
  { slug: 'chess', title: 'Шахи', category: 'board', art: 'chess', description: 'Класична настільна гра, де кожен хід змінює позицію. Плануй наперед і постав мат королю суперника.' },
  { slug: 'drift-circuit', title: 'Drift Circuit', category: 'racing', art: 'drift', description: 'Гонки на технічній трасі з крутими поворотами. Вибирай траєкторію та тримай авто під контролем.' },
  { slug: 'block-shift', title: 'Block Shift', category: 'puzzle', art: 'blocks', description: 'Пересувай блоки й шукай спосіб звільнити шлях. Кожне рішення відкриває нові можливості на полі.' },
  { slug: 'four-in-a-row', roomType: 'connect-four', title: 'Чотири в ряд', category: 'board', art: 'connect', description: 'Склади ряд із чотирьох фішок по вертикалі, горизонталі або діагоналі.' },
  { slug: 'orbit-dash', title: 'Orbit Dash', category: 'arcade', art: 'orbit', description: 'Рухайся орбітою, змінюй напрям і оминай перешкоди.' },
  { slug: 'tic-tac-toe', roomType: 'tictactoe', title: 'Хрестики-нулики', category: 'board', art: 'tac', description: 'Збери три однакові знаки в ряд на полі три на три.' },
]

export function friendGameUrl(slug) {
  return games.some(game => game.roomType && game.slug === slug) ? `/games/${slug}?mode=friend` : null
}

export function getGameCategory(id) {
  return categories.find(category => category.id === id)
}
