const $ = (id) => document.getElementById(id);
const status = (msg) => {
  $("status").textContent = msg;
};
const DEFAULT_MODEL = "gemini-3.5-flash-lite";

// Runs inside the iPilot page. It reads Monaco's own text models, because the
// editor only puts the lines you can currently see into the HTML.
function readEditors() {
  let monaco = window.monaco;
  if (!monaco) {
    try {
      monaco = window.require("vs/editor/editor.main");
    } catch (e) {}
  }
  const api = monaco && (monaco.editor || (monaco.m && monaco.m.editor));
  if (!api)
    return { error: "No code editor found. Open the Code Editor tab first." };

  const models = api.getModels();
  const blocks = [];
  // querySelectorAll returns the editors top to bottom, matching the sections.
  for (const el of document.querySelectorAll(".monaco-editor[data-uri]")) {
    if (!el.getClientRects().length) continue; // hidden tab
    const model = models.find((m) => m.uri.toString() === el.dataset.uri);
    if (model) blocks.push(model.getValue());
  }
  if (!blocks.length)
    return { error: "No visible editors. Open the Code Editor tab first." };
  return {
    code: blocks.map((b) => b.replace(/\s+$/, "")).join("\n\n") + "\n",
    count: blocks.length,
  };
}

async function getCode() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) throw new Error("No active tab found.");

  const injectionResults = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    world: "MAIN",
    func: readEditors,
  });
  const result = injectionResults?.[0]?.result;
  if (!result) throw new Error("Could not read the page editors.");
  if (result.error) throw new Error(result.error);
  return result;
}

const EXAMPLE_1 = `START
    PROCEDURE splitRoyalty(total, artistA_ref, artistB_ref)
        SET artistA_ref TO 0.6 * total (truncated to integer)
        SET artistB_ref TO 0.4 * total (truncated to integer)
    END PROCEDURE

    FUNCTION digitSum(n) RETURNS INTEGER
        IF n <= 0 THEN
            RETURN 0
        END IF
        RETURN (n MOD 10) + digitSum(n / 10) (integer division)
    END FUNCTION

    DECLARE totalRoyalty, trackID, artistA, artistB, checksum AS INTEGER

    READ totalRoyalty
    READ trackID

    CALL splitRoyalty(totalRoyalty, artistA, artistB)
    SET checksum TO digitSum(trackID)

    PRINT artistA, artistB
    PRINT checksum
END`;

const EXAMPLE_2 = `START
    DECLARE N AS INTEGER
    READ N

    FOR r FROM 0 TO N - 1 DO
        DECLARE code AS STRING (array of 16 characters)
        DECLARE marker AS STRING (array of 4 characters)
        READ code, marker

        DECLARE match AS ARRAY OF 13 INTEGERS

        FOR j FROM 0 TO 12 DO
            IF code[j] EQUALS marker[0] AND code[j + 1] EQUALS marker[1] AND code[j + 2] EQUALS marker[2] THEN
                SET match[j] TO 1
            ELSE
                SET match[j] TO 0
            END IF
        END FOR

        SET count TO 0
        SET i TO 0

        WHILE i <= 12 DO
            DECLARE found, step AS INTEGER

            IF match[i] EQUALS 1 THEN
                SET found TO 1
            ELSE
                SET found TO 0
            END IF

            IF found EQUALS 1 THEN
                SET step TO 3
            ELSE
                SET step TO 1
            END IF

            ADD step TO i

            IF found IS NOT 0 THEN
                INCREMENT count BY 1
            END IF
        END WHILE

        DECLARE grade AS STRING (array of 7 characters)

        IF count >= 4 THEN
            SET grade TO "REJECT"
        ELSE IF count >= 2 THEN
            SET grade TO "REWORK"
        ELSE
            SET grade TO "PASS"
        END IF

        PRINT count, grade
    END FOR
END`;

async function askGemini(code) {
  const key = $("key").value.trim();
  const model = $("model").value.trim() || DEFAULT_MODEL;
  if (!key) {
    $("settings").open = true;
    throw new Error("Enter your Gemini API key in Settings.");
  }

  const prompt = [
    "Write pseudocode for the program below. Follow its logic exactly, including any mistakes; " +
      "do not fix or improve it. Cover every function and main. Use short plain-English steps " +
      "with indentation for conditions and loops. Return plain text only, no markdown and no code.",
    "Here is an example:",
    EXAMPLE_1,
    "Here is another example:",
    EXAMPLE_2,
    "Program:",
    code,
  ].join("\n\n");

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    },
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(data.error?.message || `Gemini error ${res.status}`);

  const text = (data.candidates?.[0]?.content?.parts || [])
    .filter((p) => !p.thought)
    .map((p) => p.text || "")
    .join("")
    .replace(/^```.*$/gm, "")
    .trim();
  if (!text) throw new Error("Gemini returned no text. Try again.");
  return text;
}

async function run(button, task) {
  button.disabled = true;
  try {
    await task();
  } catch (e) {
    status(e.message);
  } finally {
    button.disabled = false;
  }
}

$("copyCode").onclick = (e) =>
  run(e.currentTarget, async () => {
    const { code, count } = await getCode();
    await navigator.clipboard.writeText(code);
    status(`Copied ${count} code block(s).`);
  });

$("generate").onclick = (e) =>
  run(e.currentTarget, async () => {
    $("output").value = "";
    status("Reading code...");
    const { code, count } = await getCode();
    status(`Asking Gemini (${count} block(s)). Keep this popup open.`);
    $("output").value = await askGemini(code);
    status("Done. Check it against your code, then copy.");
  });

$("copyPseudo").onclick = (e) =>
  run(e.currentTarget, async () => {
    if (!$("output").value) throw new Error("Generate pseudocode first.");
    await navigator.clipboard.writeText($("output").value);
    status("Pseudocode copied.");
  });

chrome.storage.local.get(["key", "model"]).then((saved) => {
  $("key").value = saved.key || "";
  $("model").value = saved.model || DEFAULT_MODEL;
  $("settings").open = !saved.key;
});

for (const id of ["key", "model"]) {
  $(id).oninput = () => chrome.storage.local.set({ [id]: $(id).value.trim() });
}

$("apiHelpBtn").onclick = () => {
  const panel = $("apiHelpPanel");
  const isOpen = panel.classList.toggle("open");
  $("apiHelpBtn").setAttribute("aria-expanded", String(isOpen));
};
