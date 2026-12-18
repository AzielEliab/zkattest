import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { callerSaltWeakness, commit } from "../src/engine.ts";

const WITNESS = "stored offline";

describe("AUD-064 caller-supplied salt minimum", () => {
  it("refuses short, weak caller-supplied salts with a clear error", async () => {
    for (const salt of ["x", "abc", "00112233445566778899aabbccddee", "short-salt", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "00000000000000000000000000000000"]) {
      const result = await commit({ witness: WITNESS, salt });
      assert.equal(result.ok, false, "salt " + JSON.stringify(salt) + " must be refused");
      if (!result.ok) {
        assert.equal(result.status, 400);
        assert.equal((result as { code?: string }).code, "SALT-TOO-WEAK");
        assert.match(result.error, /salt too weak/);
      }
    }
  });

  it("accepts a 32-hex-char salt and a >=16-byte passphrase salt", async () => {
    const hex = await commit({ witness: WITNESS, salt: "00112233445566778899aabbccddeeff" });
    assert.equal(hex.ok, true);
    const phrase = await commit({ witness: WITNESS, salt: "correct horse battery staple" });
    assert.equal(phrase.ok, true);
    assert.equal(callerSaltWeakness("00112233445566778899AABBCCDDEEFF"), null);
  });

  it("keeps the generated default salt at 16 CSPRNG bytes (32 hex chars)", async () => {
    for (const payload of [{ witness: WITNESS }, { witness: WITNESS, salt: "" }]) {
      const result = await commit(payload);
      assert.equal(result.ok, true);
      if (result.ok) assert.match(result.salt, /^[0-9a-f]{32}$/);
    }
  });
});
