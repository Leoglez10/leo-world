/** Finanzas' quick capture in miniature: "super 450.50 tarjeta" becomes a movement. */
export type Movement = { payee: string; cents: number; note: string };

export const CAPTURE_EXAMPLE = 'super 450.50 tarjeta';
const AMOUNT = /^\$?(\d{1,3}(,\d{3})+|\d{1,9})(\.\d{1,2})?$/;

export function capture(line: string): Movement | { error: string } {
  const words = line.trim().split(/\s+/).filter(Boolean);
  const at = words.findIndex((word) => AMOUNT.test(word));
  if (at < 0) return { error: `Falta el monto. Prueba con: ${CAPTURE_EXAMPLE}` };
  if (at === 0) return { error: `Falta en qué se gastó. Prueba con: ${CAPTURE_EXAMPLE}` };
  const cents = Math.round(Number(words[at]!.replace(/[$,]/g, '')) * 100);
  if (!cents) return { error: 'El monto debe ser mayor que cero.' };
  const payee = words.slice(0, at).join(' ');
  return { payee: payee[0]!.toUpperCase() + payee.slice(1), cents, note: words.slice(at + 1).join(' ') };
}

const pesos = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
export const money = (cents: number) => pesos.format(cents / 100);
