import { expect, test } from 'bun:test';
import { capture } from './capture';

test('reads payee, amount and account, like the quick capture in Finanzas', () => {
  expect(capture('super 450.50 tarjeta')).toEqual({ payee: 'Super', cents: 45050, note: 'tarjeta' });
  expect(capture('  uber   120 ayer ')).toEqual({ payee: 'Uber', cents: 12000, note: 'ayer' });
  expect(capture('café con ana $1,250')).toEqual({ payee: 'Café con ana', cents: 125000, note: '' });
});

test('says what is missing', () => {
  expect(capture('super')).toEqual({ error: 'Falta el monto. Prueba con: super 450.50 tarjeta' });
  expect(capture('120')).toEqual({ error: 'Falta en qué se gastó. Prueba con: super 450.50 tarjeta' });
  expect(capture('super 0')).toEqual({ error: 'El monto debe ser mayor que cero.' });
});
