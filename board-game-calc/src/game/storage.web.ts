export const disk = {
  keys: () => Object.keys(localStorage),
  get: (key: string) => localStorage.getItem(key),
  put: (key: string, value: string) => localStorage.setItem(key, value),
  remove: (key: string) => localStorage.removeItem(key),
};
