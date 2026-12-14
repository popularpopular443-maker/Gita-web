const form = document.getElementById("question-form");
const questionInput = document.getElementById("question");
const languageInput = document.getElementById("language");
const button = document.getElementById("submit-button");
const result = document.getElementById("result");

document.querySelectorAll("[data-question]").forEach((chip) => {
  chip.addEventListener("click", () => {
    questionInput.value = chip.dataset.question;
    questionInput.focus();
  });
});

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const question = questionInput.value.trim();
  if (!question) return;

  button.disabled = true;
  button.textContent = "Finding relevant teachings…";
  result.classList.remove("hidden");
  result.innerHTML = "<p>Looking for relevant Bhagavad Gita references…</p>";

  try {
    const response = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, language: languageInput.value })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed.");

    if (!data.found) {
      result.innerHTML = `<h2>Let's try another way</h2><p>${escapeHtml(data.message)}</p>`;
      return;
    }

    const answer = data.answer
      ? `<h3>Guidance for reflection</h3><p class="answer-text">${escapeHtml(data.answer)}</p>`
      : "";
    const cards = (data.verses || []).map(v => `
      <div class="verse-card">
        <div class="verse-ref">BHAGAVAD GITA · ${v.chapter}.${v.verse}</div>
        <p class="sanskrit">${escapeHtml(v.sanskrit)}</p>
        <h3>Meaning</h3><p>${escapeHtml(v.meaning)}</p>
        ${!data.answer ? `<h3>Practical reflection</h3><p>${escapeHtml(v.explanation)}</p>` : ""}
      </div>`).join("");

    result.innerHTML = `
      <h2>Gita guidance</h2>
      <p>These references may help you reflect on your question.</p>
      ${answer}${cards}
      ${data.note ? `<p class="note">${escapeHtml(data.note)}</p>` : ""}
      <p class="note">The explanations are interpretations for reflection, not direct quotations. Check a trusted edition for the full verse and translation.</p>`;
    result.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    result.innerHTML = `<h2>Unable to get guidance</h2><p>${escapeHtml(error.message)} Please try again.</p>`;
  } finally {
    button.disabled = false;
    button.innerHTML = 'Find Gita guidance <span>→</span>';
  }
});
