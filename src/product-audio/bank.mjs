const samples = ['medium-1'];

export async function loadBank(context, signal) {
  const entries = await Promise.all(samples.map(async key => {
    const url = new URL(`../../assets/product-audio/${key}.wav`, import.meta.url);
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`音频加载失败 · ${key}`);
    return [key, await context.decodeAudioData(await response.arrayBuffer())];
  }));
  return Object.fromEntries(entries);
}
