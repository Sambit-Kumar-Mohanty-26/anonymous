import type { SupportedStorage } from '@supabase/supabase-js';
import {
  AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync,
  CryptoDigestAlgorithm, digest, getRandomValues,
} from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import storage from 'expo-sqlite/kv-store';

const keyOptions = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

// Supabase needs secure entropy and SHA-256 to generate its PKCE challenge on native.
export function prepareAuthCrypto() {
  const crypto = globalThis.crypto ?? ({} as Crypto);
  if (!globalThis.crypto) Object.defineProperty(globalThis, 'crypto', { value: crypto });
  if (!crypto.getRandomValues) Object.defineProperty(crypto, 'getRandomValues', { value: getRandomValues });
  if (!crypto.subtle?.digest) {
    const subtle = crypto.subtle ?? ({} as SubtleCrypto);
    Object.defineProperty(subtle, 'digest', {
      value: (algorithm: AlgorithmIdentifier, bytes: BufferSource) => {
        const name = typeof algorithm === 'string' ? algorithm : algorithm.name;
        if (name !== 'SHA-256') throw new Error('Unsupported PKCE digest algorithm.');
        return digest(CryptoDigestAlgorithm.SHA256, bytes);
      },
    });
    if (!crypto.subtle) Object.defineProperty(crypto, 'subtle', { value: subtle });
  }
}

// Keep the small AES key in SecureStore and store only authenticated ciphertext in SQLite.
export const authStorage: SupportedStorage = {
  async getItem(key) {
    const encrypted = await storage.getItemAsync(key);
    if (encrypted === null) return null;

    const encodedKey = await SecureStore.getItemAsync(key, keyOptions);
    if (encodedKey === null) {
      await storage.removeItemAsync(key);
      return null;
    }

    const encryptionKey = await AESEncryptionKey.import(encodedKey, 'hex');
    const sealedData = AESSealedData.fromCombined(encrypted);
    return new TextDecoder().decode(await aesDecryptAsync(sealedData, encryptionKey));
  },

  async setItem(key, value) {
    const encodedKey = await SecureStore.getItemAsync(key, keyOptions);
    const encryptionKey = encodedKey === null
      ? await AESEncryptionKey.generate()
      : await AESEncryptionKey.import(encodedKey, 'hex');
    if (encodedKey === null) {
      await SecureStore.setItemAsync(key, await encryptionKey.encoded('hex'), keyOptions);
    }

    const sealedData = await aesEncryptAsync(new TextEncoder().encode(value), encryptionKey);
    await storage.setItemAsync(key, await sealedData.combined('base64'));
  },

  async removeItem(key) {
    await SecureStore.deleteItemAsync(key, keyOptions);
    await storage.removeItemAsync(key);
  },
};
