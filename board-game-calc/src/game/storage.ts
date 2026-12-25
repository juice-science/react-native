import Storage from 'expo-sqlite/kv-store';
export const disk = {
  keys: () => Storage.getAllKeysSync(),
  get: (key: string) => Storage.getItemSync(key),
  put: (key: string, value: string) => Storage.setItemSync(key, value),
  remove: (key: string) => Storage.removeItemSync(key),
};
