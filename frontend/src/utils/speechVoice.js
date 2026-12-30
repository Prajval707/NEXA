const DEFAULT_VOICES_TIMEOUT_MS = 1500;
const DEFAULT_MAX_CHUNK_LENGTH = 180;

const SCRIPT_LANGUAGE_PATTERNS = [
  { regex: /[\u0900-\u097F]/g, lang: "hi-IN" }, // Devanagari
  { regex: /[\u0980-\u09FF]/g, lang: "bn-IN" }, // Bengali
  { regex: /[\u0A00-\u0A7F]/g, lang: "pa-IN" }, // Gurmukhi
  { regex: /[\u0A80-\u0AFF]/g, lang: "gu-IN" }, // Gujarati
  { regex: /[\u0B80-\u0BFF]/g, lang: "ta-IN" }, // Tamil
  { regex: /[\u0C00-\u0C7F]/g, lang: "te-IN" }, // Telugu
  { regex: /[\u0C80-\u0CFF]/g, lang: "kn-IN" }, // Kannada
  { regex: /[\u0D00-\u0D7F]/g, lang: "ml-IN" }, // Malayalam
  { regex: /[\u0E00-\u0E7F]/g, lang: "th-TH" }, // Thai
  { regex: /[\u0600-\u06FF]/g, lang: "ar-SA" }, // Arabic
  { regex: /[\u0590-\u05FF]/g, lang: "he-IL" }, // Hebrew
  { regex: /[\u0400-\u04FF]/g, lang: "ru-RU" }, // Cyrillic
  { regex: /[\u0370-\u03FF]/g, lang: "el-GR" }, // Greek
  { regex: /[\u3040-\u309F\u30A0-\u30FF]/g, lang: "ja-JP" }, // Japanese Kana
  { regex: /[\uAC00-\uD7AF\u1100-\u11FF]/g, lang: "ko-KR" }, // Korean Hangul
  { regex: /[\u4E00-\u9FFF]/g, lang: "zh-CN" }, // CJK Han
];

export function devLog(event, details) {
  const isDev =
    typeof import.meta !== "undefined" && Boolean(import.meta.env?.DEV);
  if (!isDev) return;

  if (details !== undefined) {
    console.debug(`[NEXA Voice] ${event}`, details);
  } else {
    console.debug(`[NEXA Voice] ${event}`);
  }
}

export function isSpeechSynthesisSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function getPreferredBrowserLang() {
  if (typeof navigator !== "undefined" && navigator.language) {
    return navigator.language;
  }
  return "en-US";
}

export function normalizeVoiceRate(rate) {
  const parsed = Number(rate);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 1;
  }
  return Math.min(2, Math.max(0.5, parsed));
}

export function waitForVoices(timeoutMs = DEFAULT_VOICES_TIMEOUT_MS) {
  if (!isSpeechSynthesisSupported()) {
    return Promise.resolve([]);
  }

  const synth = window.speechSynthesis;
  const initialVoices = synth.getVoices?.() || [];
  if (initialVoices.length > 0) {
    return Promise.resolve(initialVoices);
  }

  return new Promise((resolve) => {
    let settled = false;
    let timerId = null;

    const cleanup = () => {
      if (typeof synth.removeEventListener === "function") {
        synth.removeEventListener("voiceschanged", handleVoicesChanged);
      } else if (synth.onvoiceschanged === handleVoicesChanged) {
        synth.onvoiceschanged = null;
      }
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
    };

    const finish = (voices) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(Array.isArray(voices) ? voices : []);
    };

    function handleVoicesChanged() {
      const nextVoices = synth.getVoices?.() || [];
      if (nextVoices.length > 0) {
        finish(nextVoices);
      }
    }

    if (typeof synth.addEventListener === "function") {
      synth.addEventListener("voiceschanged", handleVoicesChanged);
    } else {
      synth.onvoiceschanged = handleVoicesChanged;
    }

    timerId = setTimeout(() => {
      const currentVoices = synth.getVoices?.() || [];
      if (currentVoices.length === 0) {
        devLog("voices-load-timeout", { timeoutMs });
      }
      finish(currentVoices);
    }, Math.max(0, timeoutMs));
  });
}

export function detectReplyLanguage(text) {
  if (typeof text !== "string" || !text.trim()) {
    return null;
  }

  const latinMatches = text.match(/[A-Za-z]/g);
  const latinCount = latinMatches ? latinMatches.length : 0;

  let bestLang = null;
  let bestCount = 0;

  for (const { regex, lang } of SCRIPT_LANGUAGE_PATTERNS) {
    const matches = text.match(regex);
    const count = matches ? matches.length : 0;
    if (count > bestCount) {
      bestCount = count;
      bestLang = lang;
    }
  }

  if (!bestLang || bestCount === 0) {
    return null;
  }

  const totalLetters = latinCount + bestCount;
  if (latinCount === 0 || bestCount / totalLetters >= 0.3) {
    return bestLang;
  }

  return null;
}

function sortVoicesDeterministically(voices) {
  return [...voices].sort((a, b) => {
    const defaultDiff = Number(Boolean(b?.default)) - Number(Boolean(a?.default));
    if (defaultDiff !== 0) return defaultDiff;

    const localDiff =
      Number(Boolean(b?.localService)) - Number(Boolean(a?.localService));
    if (localDiff !== 0) return localDiff;

    return String(a?.name || "").localeCompare(String(b?.name || ""));
  });
}

function findVoiceForLang(voices, targetLang) {
  if (!Array.isArray(voices) || voices.length === 0 || !targetLang) {
    return null;
  }

  const normalizedTarget = targetLang.toLowerCase();
  const baseLang = normalizedTarget.split("-")[0];

  const exactMatches = voices.filter(
    (v) => String(v?.lang || "").toLowerCase() === normalizedTarget
  );
  if (exactMatches.length > 0) {
    return sortVoicesDeterministically(exactMatches)[0];
  }

  const baseMatches = voices.filter((v) => {
    const lang = String(v?.lang || "").toLowerCase();
    return lang === baseLang || lang.startsWith(`${baseLang}-`);
  });
  if (baseMatches.length > 0) {
    return sortVoicesDeterministically(baseMatches)[0];
  }

  return null;
}

export function isEnglishVoice(voice) {
  const lang = String(voice?.lang || "").trim().toLowerCase();
  return lang === "en" || lang.startsWith("en-") || lang.startsWith("en_");
}

export function filterEnglishVoices(voices) {
  if (!Array.isArray(voices)) return [];
  return voices.filter(isEnglishVoice);
}

const REGION_LABELS = {
  US: "US",
  GB: "UK",
  UK: "UK",
  IN: "India",
  AU: "Australia",
  CA: "Canada",
  IE: "Ireland",
  NZ: "New Zealand",
  SG: "Singapore",
  ZA: "South Africa",
  PH: "Philippines",
  HK: "Hong Kong",
};

export function formatVoiceDisplay(voice) {
  const rawName = String(voice?.name || "").trim();
  const lang = String(voice?.lang || "en-US").trim();
  const normalizedLang = lang.replace("_", "-");
  const regionCode = (normalizedLang.split("-")[1] || "").toUpperCase();
  const regionLabel = REGION_LABELS[regionCode] || regionCode || "English";

  // Strip redundant trailing "- English (Country)" suffix added by Windows/Edge voices
  let displayName = rawName
    .replace(/\s*-\s*English\s*\([^)]+\)\s*$/i, "")
    .replace(/\s+Online\s+\(Natural\)/i, " (Natural)")
    .trim();

  if (!displayName) {
    displayName = rawName || "English Voice";
  }

  const isNatural = /\(Natural\)/i.test(rawName);
  const sourceTag = isNatural
    ? "Natural"
    : voice?.localService
      ? "Local"
      : "Cloud";

  return {
    name: rawName,
    displayName,
    lang: normalizedLang,
    regionCode: regionCode || "EN",
    regionLabel,
    sourceTag,
  };
}

export function pickConsistentFallbackVoice(
  voices,
  preferredLang = getPreferredBrowserLang()
) {
  if (!Array.isArray(voices) || voices.length === 0) {
    return null;
  }

  const englishVoices = filterEnglishVoices(voices);
  const candidatePool = englishVoices.length > 0 ? englishVoices : voices;

  const defaultVoices = candidatePool.filter((v) => Boolean(v?.default));
  if (defaultVoices.length > 0) {
    return sortVoicesDeterministically(defaultVoices)[0];
  }

  const preferredMatch = findVoiceForLang(candidatePool, preferredLang);
  if (preferredMatch) {
    return preferredMatch;
  }

  const englishMatch = findVoiceForLang(candidatePool, "en-US");
  if (englishMatch) {
    return englishMatch;
  }

  return sortVoicesDeterministically(candidatePool)[0] || null;
}

export function selectSpeechVoice({
  voices = [],
  voiceName = "",
  text = "",
  preferredLang = getPreferredBrowserLang(),
} = {}) {
  const voiceList = Array.isArray(voices) ? voices : [];
  const englishVoices = filterEnglishVoices(voiceList);
  const selectableVoices = englishVoices.length > 0 ? englishVoices : voiceList;
  const trimmedVoiceName =
    typeof voiceName === "string" ? voiceName.trim() : "";
  const detectedLang = detectReplyLanguage(text);

  const savedMatch = trimmedVoiceName
    ? selectableVoices.find((v) => v?.name === trimmedVoiceName) || null
    : null;
  const isMissingSavedVoice = Boolean(trimmedVoiceName && !savedMatch);
  const fallbackVoice = pickConsistentFallbackVoice(
    selectableVoices,
    preferredLang
  );

  if (detectedLang) {
    const detectedBase = detectedLang.split("-")[0].toLowerCase();
    const savedBase = String(savedMatch?.lang || "")
      .split("-")[0]
      .toLowerCase();

    if (savedMatch && savedBase === detectedBase) {
      return {
        voice: savedMatch,
        lang: savedMatch.lang || detectedLang,
        source: "saved",
        isMissingSavedVoice: false,
        missingVoiceName: "",
        fallbackVoice,
        detectedLang,
      };
    }

    const langMatch = findVoiceForLang(voiceList, detectedLang);
    return {
      voice: langMatch,
      lang: langMatch?.lang || detectedLang,
      source: langMatch ? "language-match" : "language-fallback",
      isMissingSavedVoice,
      missingVoiceName: isMissingSavedVoice ? trimmedVoiceName : "",
      fallbackVoice,
      detectedLang,
    };
  }

  if (savedMatch) {
    return {
      voice: savedMatch,
      lang: savedMatch.lang || preferredLang || "en-US",
      source: "saved",
      isMissingSavedVoice: false,
      missingVoiceName: "",
      fallbackVoice,
      detectedLang: null,
    };
  }

  if (isMissingSavedVoice) {
    return {
      voice: fallbackVoice,
      lang: fallbackVoice?.lang || preferredLang || "en-US",
      source: "missing-fallback",
      isMissingSavedVoice: true,
      missingVoiceName: trimmedVoiceName,
      fallbackVoice,
      detectedLang: null,
    };
  }

  return {
    voice: fallbackVoice,
    lang: fallbackVoice?.lang || preferredLang || "en-US",
    source: "default",
    isMissingSavedVoice: false,
    missingVoiceName: "",
    fallbackVoice,
    detectedLang: null,
  };
}

export function formatMissingVoiceMessage(missingVoiceName, fallbackVoice) {
  if (!missingVoiceName) return "";
  if (fallbackVoice?.name) {
    return `Saved voice "${missingVoiceName}" isn't available on this device. Using "${fallbackVoice.name}" instead.`;
  }
  return `Saved voice "${missingVoiceName}" isn't available on this device. Using the device default voice instead.`;
}

function splitOversizedSegment(segment, maxChunkLength) {
  const trimmed = segment.trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxChunkLength) return [trimmed];

  const chunks = [];
  const clauses = trimmed.split(/(?<=[,;:\u2014\u2013])\s+/);

  let current = "";
  for (const clause of clauses) {
    if (!clause) continue;

    if (clause.length > maxChunkLength) {
      if (current) {
        chunks.push(current);
        current = "";
      }

      const words = clause.split(/\s+/);
      let wordLine = "";
      for (const word of words) {
        if (!word) continue;
        if (word.length > maxChunkLength) {
          if (wordLine) {
            chunks.push(wordLine);
            wordLine = "";
          }
          for (let i = 0; i < word.length; i += maxChunkLength) {
            chunks.push(word.slice(i, i + maxChunkLength));
          }
          continue;
        }

        const candidate = wordLine ? `${wordLine} ${word}` : word;
        if (candidate.length <= maxChunkLength) {
          wordLine = candidate;
        } else {
          if (wordLine) chunks.push(wordLine);
          wordLine = word;
        }
      }
      if (wordLine) {
        current = wordLine;
      }
      continue;
    }

    const candidate = current ? `${current} ${clause}` : clause;
    if (candidate.length <= maxChunkLength) {
      current = candidate;
    } else {
      if (current) chunks.push(current);
      current = clause;
    }
  }

  if (current) {
    chunks.push(current);
  }

  return chunks;
}

export function splitSpeechChunks(
  text,
  maxChunkLength = DEFAULT_MAX_CHUNK_LENGTH
) {
  if (typeof text !== "string") return [];
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const limit = Math.max(40, Number(maxChunkLength) || DEFAULT_MAX_CHUNK_LENGTH);
  const paragraphs = normalized.split(/\n+/);
  const result = [];

  for (const paragraph of paragraphs) {
    const cleanParagraph = paragraph.replace(/\s+/g, " ").trim();
    if (!cleanParagraph) continue;

    const sentences = cleanParagraph.split(/(?<=[.!?।。！？])\s+/);
    for (const sentence of sentences) {
      const cleanSentence = sentence.trim();
      if (!cleanSentence) continue;
      result.push(...splitOversizedSegment(cleanSentence, limit));
    }
  }

  return result;
}
