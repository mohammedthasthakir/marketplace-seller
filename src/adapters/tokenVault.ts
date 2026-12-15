// Expo resolves tokenVault.native.ts on Android and iOS.
export type TokenVault = {
  read(): Promise<string | null>;
  write(value: string): Promise<void>;
  clear(): Promise<void>;
};

let value: string | null = null;
export const tokenVault: TokenVault = {
  async read() { return value; },
  async write(next) { value = next; },
  async clear() { value = null; },
};
