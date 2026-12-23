import "./analytics.js";

// The page is readable before, and without, the 3D simulator. Clicks made while
// it loads are remembered and replayed once it is ready.
let wanted;
const remember = (e) => {
  const button = e.target.closest("[data-id]");
  if (!button) return;
  wanted = button.dataset.id;
  button.setAttribute("aria-busy", "true");
};
function unavailable(message) {
  document.removeEventListener("click", remember);
  for (const button of document.querySelectorAll("button[data-id]"))
    button.disabled = true;
  const note = document.querySelector("#status");
  note.textContent = message;
  note.hidden = false;
}
function webgl() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}
document.addEventListener("click", remember);
if (!webgl())
  unavailable(
    "The simulator needs WebGL 2, which is off or missing in this browser. Update it or turn on hardware acceleration. You can still read the guide below.",
  );
else
  import("./main.js").then(
    () => {
      document.removeEventListener("click", remember);
      if (wanted) document.querySelector('[data-id="' + wanted + '"]')?.click();
    },
    (error) => {
      console.error(error);
      unavailable(
        "The simulator could not load. Check your connection and reload the page.",
      );
    },
  );
