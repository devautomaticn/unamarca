// Pruebas de las dos variantes de la carta poder (src/lib/checkout/cartaPoder.ts).
//
//   node scripts/test-poder-acotado.mjs
//
// Se bundlea con el esbuild que trae Astro: cartaPoder.ts importa sin extensión
// y Node solo no lo resuelve.
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const { outputFiles } = await build({
  entryPoints: [new URL('../src/lib/checkout/cartaPoder.ts', import.meta.url).pathname],
  bundle: true, write: false, format: 'esm',
});
const { cartaPoderTexto, variantePoder } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));

const titular = {
  nombreApellido: 'Ana Pérez', docTipo: 'DNI', docNumero: '11222333', cuit: '27-11222333-4',
  calle: 'Calle', numero: '1', codigoPostal: '1000', localidad: 'CABA',
  provincia: 'Ciudad Autónoma de Buenos Aires', porcentaje: 100,
};
const mixta = { nombre: 'Prueba', tipo: 'mixta', clases: [35] };
const texto = (extra = {}) => cartaPoderTexto({
  titulares: [titular], marcas: [mixta], fecha: { dia: 1, mes: 0, anio: 2026 }, ...extra,
});
const todo = t => [t.intro, ...t.bullets, t.cierre].join('\n');

let n = 0;
function caso(nombre, fn) { fn(); n++; console.log('ok -', nombre); }

caso('sin variante es el genérico de siempre', () => {
  const t = texto();
  assert.equal(t.bullets.length, 7);
  assert.match(todo(t), /transferencias/);
  assert.doesNotMatch(todo(t), /Prueba/);
  assert.equal(t.cierre, 'La presente autorización se otorga a los efectos de que '
    + 'las marcas sean registradas a mi nombre.');
});

caso('acotado: nombra marca y clase, sin transferencias, y nada más cambia', () => {
  const g = texto(), a = texto({ variante: 'acotado' });
  assert.equal(a.intro, g.intro);
  assert.deepEqual(a.firmas, g.firmas);
  assert.deepEqual(a.bullets.slice(1), g.bullets.slice(1).filter(b => !/transferencias/.test(b)));
  assert.equal(a.bullets.length, 6);
  assert.doesNotMatch(todo(a), /transferencia|cesion|titularidad/i);
  const frase = 'la marca mixta "Prueba", en la clase 35 de la Clasificación Internacional de Niza';
  assert.ok(a.bullets[0].includes(`registro de ${frase}, y peticione`));
  assert.equal(a.cierre, `La presente autorización se limita exclusivamente a ${frase}, `
    + 'y se otorga a los efectos de que dicha marca sea registrada a mi nombre.');
});

caso('acotado con varias marcas y clases; la figurativa no imprime su referencia', () => {
  const a = texto({ variante: 'acotado', marcas: [
    { nombre: 'Uno', tipo: 'denominativa', clases: [9, 25, 35] },
    { nombre: 'Logo interno', tipo: 'figurativa', clases: [41] },
  ] });
  assert.match(a.cierre, /"Uno", en las clases 9, 25 y 35 de/);
  assert.match(a.cierre, /; y la marca figurativa \(sin denominación\), en la clase 41/);
  assert.match(a.cierre, /dichas marcas sean registradas/);
  assert.doesNotMatch(todo(a), /Logo interno/);
});

caso('acotado con cotitulares conserva los porcentajes', () => {
  const a = texto({ variante: 'acotado', titulares: [
    { ...titular, porcentaje: 50 }, { ...titular, nombreApellido: 'Luz Gómez', porcentaje: 50 },
  ] });
  assert.match(a.cierre, /se limita exclusivamente a .* Ana Pérez, 50%; Luz Gómez, 50%\.$/);
});

caso('cualquier otro valor es el genérico', () => {
  assert.equal(variantePoder('acotado'), 'acotado');
  for (const x of ['', 'ACOTADO', 'otro', null, undefined, {}, 1]) assert.equal(variantePoder(x), undefined);
});

console.log(`${n} casos ok`);
