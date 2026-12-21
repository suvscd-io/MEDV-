// Real voice search: the phone's own speech service (Web Speech API) turns the voice into text.
// MEDV never receives the voice. On Android, Chrome's service may send it to Google's servers: the app says so before the first use.
const Rec = () => (typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)) || null;

export const canListen = () => !!Rec();
export const VOICE_LANG = { fr: 'fr-FR', en: 'en-US', ar: 'ar-MA' };

// Listen once. onText(text, final) gets the words so far; onError(code) gets the service's error code
// ('not-allowed', 'no-speech', 'network', ...); onEnd() comes last, always. Returns a function that stops listening.
export function listen({ lang, onText, onEnd, onError }) {
  const R = Rec();
  let ended = false;
  const end = () => { if (ended) return; ended = true; onEnd?.(); };
  if (!R) { onError?.('unsupported'); end(); return () => {}; }
  const r = new R();
  r.lang = lang; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
  r.onresult = e => {
    let text = '';
    for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
    onText?.(text.trim(), !!e.results[e.results.length - 1]?.isFinal);
  };
  r.onerror = e => onError?.(e.error || 'unknown');
  r.onend = end;
  try { r.start(); } catch { onError?.('start'); end(); }
  return () => { try { r.stop(); } catch { end(); } };
}
