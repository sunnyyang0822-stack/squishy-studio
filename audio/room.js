import { createMixer } from '../src/product-audio/mixer.mjs';
import { loadBank } from '../src/product-audio/bank.mjs';

const $ = selector => document.querySelector(selector);
const canvas = $('#wave'), ctx = canvas.getContext('2d');
const mute = $('#mute'), volume = $('#volume'), status = $('#status');
const bins = new Uint8Array(512);
let analyser, frame, revision = 0;
const mixer = createMixer({
  load: loadBank,
  onOutput(node) {
    analyser = node.context.createAnalyser();
    analyser.fftSize = bins.length * 2;
    node.connect(analyser);
  },
});

// Time-domain scope. Flat line in silence, no decorative input simulation.
function draw() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = w * scale;
  canvas.height = h * scale;
  ctx.scale(scale, scale);
  bins.fill(128);
  analyser?.getByteTimeDomainData(bins);
  const gradient = ctx.createLinearGradient(0, 0, w, 0);
  gradient.addColorStop(0, '#efc7fc');
  gradient.addColorStop(.5, '#fff');
  gradient.addColorStop(1, '#adf3e6');
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const bars = Math.floor(w / 7);
  ctx.beginPath();
  for (let i = 0; i < bars; i++) {
    const x = (i + .5) * w / bars;
    let peak = 0;
    for (let j = Math.floor(i * bins.length / bars); j < (i + 1) * bins.length / bars; j++)
      peak = Math.max(peak, Math.abs(bins[j] - 128));
    const y = Math.min(h * .44, .65 + Math.sqrt(peak) * h * .048);
    ctx.moveTo(x, h / 2 - y);
    ctx.lineTo(x, h / 2 + y);
  }
  ctx.stroke();
}
new ResizeObserver(draw).observe(canvas);

function stop(label = '已停止') {
  revision++;
  mixer.stop();
  cancelAnimationFrame(frame);
  status.textContent = label;
  frame = requestAnimationFrame(draw);
}
function setMuted(value) {
  mixer.setMuted(value);
  mute.setAttribute('aria-pressed', String(!value));
  mute.setAttribute('aria-label', value ? '开启声音' : '静音');
}
async function enable() {
  const id = ++revision;
  status.textContent = '准备音频中…';
  try {
    if (await mixer.unlock() && id === revision) {
      setMuted(false);
      status.textContent = '声音已开启';
      return true;
    }
  } catch { /* Surface resource or Web Audio failure without blocking controls. */ }
  if (id === revision) {
    setMuted(true);
    status.textContent = '无法开启声音，请点按重试';
  }
  return false;
}

mute.onclick = () => {
  if (mute.getAttribute('aria-pressed') === 'true') { stop('已静音'); setMuted(true); }
  else enable();
};
volume.oninput = () => {
  $('#level').value = volume.value + '%';
  mixer.setVolume(volume.valueAsNumber / 100);
  if (!volume.valueAsNumber) stop('音量为零');
};
$('#stop').onclick = () => stop();
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
window.addEventListener('blur', () => stop());
window.addEventListener('pagehide', event => {
  stop();
  if (!event.persisted) mixer.dispose();
});

for (const button of document.querySelectorAll('.sample')) {
  button.onclick = async () => {
    stop();
    if (!volume.valueAsNumber) return stop('请先调高音量');
    if (!await enable()) return;
    const voice = mixer.play(button.dataset.key, { level: .82 });
    if (!voice) return stop('请稍后再试');
    $('#track').textContent = button.textContent;
    status.textContent = '试听中';
    function meter() {
      draw();
      if (mixer.time < voice.until + .07) frame = requestAnimationFrame(meter);
      else status.textContent = '试听结束';
    }
    meter();
  };
}
