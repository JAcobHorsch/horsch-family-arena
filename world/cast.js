// Shared facts about the family.
export const COLORS = { todd: '#e8524a', sonya: '#e84a92', jordan: '#e8784a', jerod: '#e8c84a', jacob: '#4ae86a', samantha: '#4ae8b2', cassandra: '#4adbe8', erika: '#4a86e8', levi: '#8a4ae8', ronathon: '#c24ae8', tim: '#c9a86a', myah: '#e84ad0', isla: '#f2a3c2', hayes: '#5c4ae8', addi: '#9fdcff', brooks: '#37b34a', dayne: '#b0b6c4' };
export const FAMILY = Object.keys(COLORS);
export const nameOf = id => (id === 'todd' ? 'Super Todd' : id[0].toUpperCase() + id.slice(1));
// names, upgrade tiers and final forms come from the arena's own data
export const arena = id => CHARACTERS.find(c => c.id === id);
