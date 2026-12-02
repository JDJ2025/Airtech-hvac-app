/* =========================================================
   AIRTECH HVAC: camera barcode / QR scanner
   Loaded only when someone taps a Scan button.
   window.AirScan.open({ label, onResult(text) })
   ========================================================= */
import { BrowserMultiFormatReader } from "@zxing/browser";
import { DecodeHintType, BarcodeFormat } from "@zxing/library";

const hints = new Map();
hints.set(DecodeHintType.POSSIBLE_FORMATS, [
  BarcodeFormat.CODE_128, BarcodeFormat.CODE_39, BarcodeFormat.CODE_93, BarcodeFormat.ITF,
  BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E,
  BarcodeFormat.QR_CODE, BarcodeFormat.DATA_MATRIX, BarcodeFormat.PDF_417,
]);
hints.set(DecodeHintType.TRY_HARDER, true);

let overlay, controls, track, torchOn = false;

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = 1500; g.gain.value = 0.08; o.connect(g); g.connect(ctx.destination);
    o.start(); setTimeout(() => { o.stop(); ctx.close(); }, 120);
  } catch (e) {}
  if (navigator.vibrate) navigator.vibrate(80);
}

function build(label) {
  overlay = document.createElement("div");
  overlay.className = "scan-overlay";
  overlay.innerHTML =
    '<div class="scan-top"><button type="button" class="scan-close" aria-label="Close scanner">✕</button>' +
    '<div class="scan-title">Scan ' + label + '</div>' +
    '<button type="button" class="scan-torch" hidden aria-label="Flashlight">🔦</button></div>' +
    '<div class="scan-view"><video playsinline muted></video><div class="scan-frame"><span></span></div></div>' +
    '<div class="scan-bottom"><p class="scan-msg">Point the camera at the barcode or QR code on the rating plate.</p>' +
    '<button type="button" class="scan-help-btn">No barcode? Scan the printed text instead</button></div>' +
    '<div class="scan-help" hidden><h3>Scan printed text with your iPhone</h3><ol>' +
    "<li>Close this camera (tap <b>Close</b> below).</li>" +
    "<li>Tap the <b>" + label + "</b> box so the keyboard opens.</li>" +
    "<li>Tap the box <b>again</b> (or press and hold) to see the menu, then choose <b>Scan Text</b>. On the keyboard it can also appear as a small icon with brackets <b>[ ≡ ]</b>.</li>" +
    "<li>Point the camera at the number on the rating plate. When the number is highlighted in yellow, tap <b>Insert</b>.</li>" +
    "<li>Double-check the number. Letters like <b>O</b> and <b>0</b>, or <b>I</b> and <b>1</b>, can get mixed up.</li></ol>" +
    '<p class="scan-help-note">Needs an iPhone XS or newer with Live Text on (Settings → General → Language &amp; Region → Live Text). Many Android phones have a similar option by long-pressing the box, or through Google Lens.</p>' +
    '<button type="button" class="scan-help-close">Close</button></div>';
  document.body.appendChild(overlay);
  document.documentElement.classList.add("scan-open");
  overlay.querySelector(".scan-close").onclick = close;
  overlay.querySelector(".scan-help-close").onclick = close;
  overlay.querySelector(".scan-help-btn").onclick = () => { stop(); overlay.querySelector(".scan-help").hidden = false; };
  overlay.querySelector(".scan-torch").onclick = toggleTorch;
  return overlay.querySelector("video");
}

async function toggleTorch() {
  if (!track) return;
  torchOn = !torchOn;
  try { await track.applyConstraints({ advanced: [{ torch: torchOn }] }); } catch (e) {}
  overlay.querySelector(".scan-torch").classList.toggle("on", torchOn);
}

function stop() {
  try { controls && controls.stop(); } catch (e) {}
  controls = null; track = null; torchOn = false;
}
function close() {
  stop();
  if (overlay) overlay.remove();
  overlay = null;
  document.documentElement.classList.remove("scan-open");
}

async function open({ label = "barcode", onResult }) {
  close();
  const video = build(label);
  const msg = overlay.querySelector(".scan-msg");
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    msg.textContent = "This browser can't use the camera. Type the number instead, or use Scan Text (see below).";
    return;
  }
  const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 120 });
  try {
    controls = await reader.decodeFromConstraints(
      { audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } },
      video,
      (result) => {
        if (!result || !overlay) return;
        const text = result.getText().trim();
        if (!text) return;
        beep();
        overlay.classList.add("scan-ok");
        msg.textContent = "Got it: " + text;
        stop();
        setTimeout(() => { close(); onResult && onResult(text); }, 450);
      }
    );
    const stream = video.srcObject;
    track = stream && stream.getVideoTracks ? stream.getVideoTracks()[0] : null;
    const caps = track && track.getCapabilities ? track.getCapabilities() : {};
    if (caps.torch) overlay.querySelector(".scan-torch").hidden = false;
  } catch (err) {
    const denied = err && (err.name === "NotAllowedError" || err.name === "SecurityError");
    msg.innerHTML = denied
      ? "Camera access is blocked. Allow the camera for this site (iPhone: Settings → Safari → Camera), then try again, or type the number."
      : "Couldn't start the camera. Close other apps using it and try again, or type the number.";
  }
}

window.AirScan = { open, close };
