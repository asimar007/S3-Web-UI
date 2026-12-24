import { expect, test } from "bun:test";
import { decryptVault, encryptVault } from "../lib/crypto-client";

globalThis.window ??= globalThis;
const keys = { awsAccessKeyId: "AKIAEXAMPLE", awsSecretAccessKey: "example" };

// Real saved vaults, frozen. The server holds no plaintext copy, so if one of
// these stops opening, existing users are locked out for good.
const saved = {
  "version 1 (hex)": [
    '{"iv":"43c9e892dd91c85498f2f162","data":"8001b1c25741a6f2b64f255c795ac85e41f185d730f912a03637a16062cda8036000e76ebfdba0c71d168ae8d098a574c189c82bba4b5cacb602b1a660abe9bad55b052e847eb62fcd7885ff855ba7"}',
    "legacy-salt",
  ],
  "version 2 (base64)": [
    '{"v":2,"iv":"bjdv2vs/vungeSRc","data":"rOxrCDkj7Cp617KCd1DqOre1Y8Ydo+zdytz9X5srmx+DILHaRKnXJ33DZcAjH144iKcP66Mrg/WHX6732ou3iTXntTgshZlW+NR4NbmwQw=="}',
    "c2FsdC1zYWx0LXNhbHQ=",
  ],
};

for (const [version, [blob, salt]] of Object.entries(saved)) {
  test(`a saved ${version} vault still opens`, async () => {
    expect(await decryptVault(blob, "1234", salt)).toEqual(keys);
  });
}

test("a new vault opens with its PIN only", async () => {
  const { blob, salt } = await encryptVault(keys, "0123");
  expect(blob).not.toContain(keys.awsAccessKeyId);
  expect(await decryptVault(blob, "0123", salt)).toEqual(keys);
  await expect(decryptVault(blob, "0124", salt)).rejects.toThrow(
    "Incorrect Password",
  );
});
