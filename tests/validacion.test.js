/**
 * Suite de validación del plan de pruebas G11 (Condominio Los Castaños 104).
 * Casos: UT-01, UT-02, UT-03, INT-02 (nivel función pura), VC-01, VC-02.
 *
 * Ejecución: node --test tests/validacion.test.js
 * Las funciones bajo prueba son puras: no requieren Supabase ni navegador.
 * INT-02 en su forma completa (bloqueo de emisión en UI) NO está cubierto aquí;
 * se verifica únicamente la función verificarCuadre que detecta el descuadre.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const { Calculator } = require('../js/calculator.js');

// calculos.js es un global de navegador sin module.exports: se carga en un
// contexto aislado con un DB vacío. Las funciones probadas no consultan DB.
const calculosSource = fs.readFileSync(
  path.join(__dirname, '..', 'js', 'calculos.js'), 'utf8'
);
const contexto = vm.createContext({ DB: {}, console });
vm.runInContext(calculosSource + '\n;globalThis.__Calculos = Calculos;', contexto);
const Calculos = contexto.__Calculos;

const DEPARTAMENTOS = [
  { id: '101', m2: 141.29 },
  { id: '201', m2: 202.72 },
  { id: '301', m2: 200.56 },
  { id: '401', m2: 150.51 },
  { id: '501', m2: 345.90 }
];

const CUOTAS_ESPERADAS = {
  '101': 1200.26,
  '201': 1722.10,
  '301': 1703.75,
  '401': 1278.58,
  '501': 2938.41
};

function indice(filas) {
  return Object.fromEntries(
    filas.map(f => [f.id, f.cuota !== undefined ? f.cuota : f.valor])
  );
}

test('UT-01 · Prorrateo del período 05/08–16/09 (S/ 8 843,10)', () => {
  const porCalculadora = indice(Calculator.prorratear(8843.10, DEPARTAMENTOS));
  const porCalculos = indice(Calculos.distribuirGastoExacto(8843.10, DEPARTAMENTOS));

  assert.deepEqual(porCalculadora, CUOTAS_ESPERADAS);
  assert.deepEqual(porCalculos, CUOTAS_ESPERADAS);

  for (const resultado of [porCalculadora, porCalculos]) {
    const suma = Calculator.round2(Object.values(resultado).reduce((a, b) => a + b, 0));
    assert.equal(suma, 8843.10);
  }
});

test('UT-02 · Ajuste de céntimos con fracciones y suma exacta', () => {
  const montos = [8843.11, 1000.01, 333.33, 0.01];
  for (const monto of montos) {
    for (const fn of [
      () => Calculator.prorratear(monto, DEPARTAMENTOS),
      () => Calculos.distribuirGastoExacto(monto, DEPARTAMENTOS)
    ]) {
      const filas = fn();
      const suma = Calculator.round2(
        filas.reduce((acc, f) => acc + (f.cuota ?? f.valor), 0)
      );
      assert.equal(suma, Calculator.round2(monto), `suma debe cuadrar para ${monto}`);
      for (const f of filas) {
        const valor = f.cuota ?? f.valor;
        assert.equal(Math.round(valor * 100) / 100, valor, 'dos decimales');
      }
    }
  }
});

test('UT-03 · Rechazo de superficie inválida (0, negativa, vacía)', () => {
  const casosInvalidos = [
    [{ id: 'X', m2: 0 }],
    [{ id: 'X', m2: -50 }],
    [{ id: 'X', m2: '' }]
  ];

  for (const departamentos of casosInvalidos) {
    const calculadora = Calculator.prorratear(1000, departamentos);
    const calculos = Calculos.distribuirGastoExacto(1000, departamentos);
    const asignadoCalculadora = calculadora.reduce((s, f) => s + f.cuota, 0);
    const asignadoCalculos = calculos.reduce((s, f) => s + f.valor, 0);

    assert.equal(
      asignadoCalculadora, 0,
      `Calculator no debe asignar cuotas con superficie inválida: ${JSON.stringify(departamentos)}`
    );
    assert.equal(
      asignadoCalculos, 0,
      `Calculos no debe asignar cuotas con superficie inválida: ${JSON.stringify(departamentos)}`
    );
  }
});

test('INT-02 · verificarCuadre detecta una diferencia de S/ 0,01', () => {
  const resultado = Calculator.verificarCuadre(8843.10, 8843.09, 8843.09);
  assert.equal(resultado.cuadra, false);
  assert.equal(resultado.semaforo, 'rojo');
  assert.equal(resultado.diferencias.gastosVsCuotas, 0.01);
});

test('VC-01 · Cuadre correcto con pagos completos', () => {
  const resultado = Calculator.verificarCuadre(8843.10, 8843.10, 8843.10);
  assert.equal(resultado.cuadra, true);
  assert.equal(resultado.semaforo, 'verde');
});

test('VC-02 · Detección de sobrepago (5 pagos en exceso del diagnóstico)', () => {
  const resultado = Calculator.verificarSobrepago(1278.58, 1151.16);
  assert.equal(resultado.sobrepago, true);
  assert.equal(resultado.excedente, 127.42);
});
