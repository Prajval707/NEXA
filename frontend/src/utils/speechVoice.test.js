import test from "node:test";
import assert from "node:assert/strict";
import {
  detectReplyLanguage,
  filterEnglishVoices,
  formatMissingVoiceMessage,
  formatVoiceDisplay,
  normalizeVoiceRate,
  selectSpeechVoice,
  splitSpeechChunks,
  waitForVoices,
} from "./speechVoice.js";

function installMockSpeechSynthesis({ initialVoices = [] } = {}) {
  const originalWindow = globalThis.window;
  let voices = initialVoices;
  const listeners = new Map();

  const synth = {
    getVoices() {
      return voices;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
  };

  globalThis.window = { speechSynthesis: synth };

  return {
    emitVoices(nextVoices) {
      voices = nextVoices;
      for (const fn of listeners.get("voiceschanged") || []) {
        fn();
      }
    },
    getListenerCount(type = "voiceschanged") {
      return listeners.get(type)?.size || 0;
    },
    restore() {
      if (originalWindow === undefined) {
        delete globalThis.window;
      } else {
        globalThis.window = originalWindow;
      }
    },
  };
}

test("waitForVoices waits for voiceschanged before resolving and cleans up listener", async () => {
  const mock = installMockSpeechSynthesis({ initialVoices: [] });
  try {
    const promise = waitForVoices(500);
    assert.equal(mock.getListenerCount("voiceschanged"), 1);

    setTimeout(() => {
      mock.emitVoices([{ name: "Google US English", lang: "en-US", default: true }]);
    }, 20);

    const voices = await promise;
    assert.equal(voices.length, 1);
    assert.equal(voices[0].name, "Google US English");
    assert.equal(mock.getListenerCount("voiceschanged"), 0);
  } finally {
    mock.restore();
  }
});

test("waitForVoices resolves with empty array when voiceschanged never fires before timeout", async () => {
  const mock = installMockSpeechSynthesis({ initialVoices: [] });
  try {
    const voices = await waitForVoices(40);
    assert.deepEqual(voices, []);
    assert.equal(mock.getListenerCount("voiceschanged"), 0);
  } finally {
    mock.restore();
  }
});

test("selectSpeechVoice picks one consistent fallback for missing saved voice and reports notice", () => {
  const voicesA = [
    { name: "Voice B", lang: "en-GB", default: false, localService: true },
    { name: "Voice A", lang: "en-US", default: true, localService: true },
  ];
  const voicesB = [voicesA[1], voicesA[0]];

  const homeSelection = selectSpeechVoice({
    voices: voicesA,
    voiceName: "Removed Voice",
    text: "Hello world.",
  });
  const testVoiceSelection = selectSpeechVoice({
    voices: voicesB,
    voiceName: "Removed Voice",
    text: "Hi, I am Nexa. This is how I sound.",
  });

  assert.equal(homeSelection.isMissingSavedVoice, true);
  assert.equal(testVoiceSelection.isMissingSavedVoice, true);
  assert.equal(homeSelection.voice?.name, "Voice A");
  assert.equal(testVoiceSelection.voice?.name, "Voice A");
  assert.match(
    formatMissingVoiceMessage(
      homeSelection.missingVoiceName,
      homeSelection.fallbackVoice
    ),
    /Saved voice "Removed Voice" isn't available on this device\. Using "Voice A" instead\./
  );
});

test("selectSpeechVoice handles empty voiceName consistently across Home and Test Voice", () => {
  const voices = [
    { name: "Remote UK", lang: "en-GB", default: false, localService: false },
    { name: "Local US", lang: "en-US", default: false, localService: true },
  ];

  const homeEmpty = selectSpeechVoice({
    voices,
    voiceName: "",
    text: "Checking empty voice name.",
    preferredLang: "en-US",
  });
  const testEmpty = selectSpeechVoice({
    voices: [...voices].reverse(),
    voiceName: "",
    text: "Hi, I am Nexa. This is how I sound.",
    preferredLang: "en-US",
  });

  assert.equal(homeEmpty.source, "default");
  assert.equal(homeEmpty.isMissingSavedVoice, false);
  assert.equal(homeEmpty.voice?.name, "Local US");
  assert.equal(testEmpty.voice?.name, "Local US");
  assert.equal(homeEmpty.lang, "en-US");
});

test("selectSpeechVoice adapts voice and lang for non-English replies instead of forcing en-US", () => {
  const voices = [
    { name: "English Default", lang: "en-US", default: true, localService: true },
    { name: "Hindi Voice", lang: "hi-IN", default: false, localService: false },
    { name: "Japanese Voice", lang: "ja-JP", default: false, localService: true },
  ];

  const hindiSelection = selectSpeechVoice({
    voices,
    voiceName: "English Default",
    text: "नमस्ते! मैं आपकी क्या मदद कर सकती हूँ?",
  });
  assert.equal(hindiSelection.detectedLang, "hi-IN");
  assert.equal(hindiSelection.voice?.name, "Hindi Voice");
  assert.equal(hindiSelection.lang, "hi-IN");
  assert.equal(hindiSelection.isMissingSavedVoice, false);

  const arabicNoVoice = selectSpeechVoice({
    voices,
    voiceName: "English Default",
    text: "مرحبا بك في المساعد",
  });
  assert.equal(arabicNoVoice.detectedLang, "ar-SA");
  assert.equal(arabicNoVoice.voice, null);
  assert.equal(arabicNoVoice.lang, "ar-SA");
  assert.equal(detectReplyLanguage("The result is 42."), null);
});

test("splitSpeechChunks splits long replies into short sentence chunks without breaking decimals", () => {
  const longText =
    "The temperature is 23.5 degrees today. " +
    "Expect clear skies throughout the afternoon, with a light breeze from the west, and mild humidity in the evening. " +
    "Remember to carry water if you are heading out for a long walk in the park today because it might feel warm!";

  const chunks = splitSpeechChunks(longText, 90);
  assert.ok(chunks.length >= 3);
  assert.ok(chunks.every((chunk) => chunk.length <= 90));
  assert.equal(chunks[0], "The temperature is 23.5 degrees today.");
});

test("normalizeVoiceRate clamps invalid or out-of-range values safely", () => {
  assert.equal(normalizeVoiceRate(undefined), 1);
  assert.equal(normalizeVoiceRate("invalid"), 1);
  assert.equal(normalizeVoiceRate(0.1), 0.5);
  assert.equal(normalizeVoiceRate(5), 2);
  assert.equal(normalizeVoiceRate("1.5"), 1.5);
});

test("filterEnglishVoices keeps only English voices and prefers English fallback over non-English default", () => {
  const voices = [
    { name: "Google italiano", lang: "it-IT", default: true, localService: false },
    { name: "Google Deutsch", lang: "de-DE", default: false, localService: false },
    { name: "Google US English", lang: "en-US", default: false, localService: false },
    { name: "Microsoft Hazel", lang: "en-GB", default: false, localService: true },
  ];

  const englishOnly = filterEnglishVoices(voices);
  assert.deepEqual(
    englishOnly.map((v) => v.name),
    ["Google US English", "Microsoft Hazel"]
  );

  const selection = selectSpeechVoice({
    voices,
    voiceName: "Google italiano",
    text: "Hello!",
    preferredLang: "en-US",
  });
  assert.equal(selection.isMissingSavedVoice, true);
  assert.equal(selection.voice?.name, "Google US English");
  assert.equal(selection.lang, "en-US");
});

test("formatVoiceDisplay cleans redundant English suffixes and formats region labels", () => {
  const formattedWin = formatVoiceDisplay({
    name: "Microsoft Hazel - English (United Kingdom)",
    lang: "en-GB",
    localService: true,
  });
  assert.equal(formattedWin.displayName, "Microsoft Hazel");
  assert.equal(formattedWin.regionCode, "GB");
  assert.equal(formattedWin.regionLabel, "UK");
  assert.equal(formattedWin.sourceTag, "Local");

  const formattedNatural = formatVoiceDisplay({
    name: "Microsoft Aria Online (Natural) - English (United States)",
    lang: "en-US",
    localService: false,
  });
  assert.equal(formattedNatural.displayName, "Microsoft Aria (Natural)");
  assert.equal(formattedNatural.regionLabel, "US");
  assert.equal(formattedNatural.sourceTag, "Natural");
});
