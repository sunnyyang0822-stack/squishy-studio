const samples = Object.freeze({
  'medium-1': 'wax-crack-generated-candidate.wav',
  'polish-1': 'polish-crack-generated-candidate.wav',
  'clay-1': 'clay-deform-generated-candidate.wav',
  'marshmallow': 'marshmallow-deform-generated-candidate.wav',
  slow: 'slow-rebound-generated-candidate.wav',
  return: 'slow-rebound-generated-candidate.wav',
});

export async function loadBank(context, signal) {
  const entries = await Promise.all(Object.entries(samples).map(async ([key, file]) => {
    const url = new URL(`../../assets/product-audio/${file}`, import.meta.url);
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`音频加载失败 · ${key}`);
    return [key, await context.decodeAudioData(await response.arrayBuffer())];
  }));
  return Object.fromEntries(entries);
}
