const DB = {
    _default() {
        return {
            edificio: {
                nombre: 'Edificio Residencial',
                direccion: '',
                moneda: 'S/.',
                mesInicio: 1,
                aguaModalidad: 'medidor', // medidor | coeficiente | ocupantes
                luzModalidad: 'medidor', // medidor | coeficiente | ocupantes
                repartoTipo: 'superficie', // superficie | igualitario
                moraGraciaDias: 15,
                moraTipo: 'fijo', // fijo | porcentaje
                moraValor: 0,
                moraTope: 0
            },
            propietarios: [
                { id: 1, nombre: '101', apellido: '', departamento: '101', coeficiente: 13.57, m2: 141.29, cuotaMensual: 0, email: '', ocupacion: 'propietario', residentes: 1 },
                { id: 2, nombre: '201', apellido: '', departamento: '201', coeficiente: 19.47, m2: 202.72, cuotaMensual: 0, email: '', ocupacion: 'propietario', residentes: 1 },
                { id: 3, nombre: '301', apellido: '', departamento: '301', coeficiente: 19.27, m2: 200.56, cuotaMensual: 0, email: '', ocupacion: 'propietario', residentes: 1 },
                { id: 4, nombre: '401', apellido: '', departamento: '401', coeficiente: 14.46, m2: 150.51, cuotaMensual: 0, email: '', ocupacion: 'propietario', residentes: 1 },
                { id: 5, nombre: '501', apellido: '', departamento: '501', coeficiente: 33.23, m2: 345.90, cuotaMensual: 0, email: '', ocupacion: 'propietario', residentes: 1 }
            ],
            gastos: [],
            pagos: [],
            personal: [],
            jardineria: [],
            aguaFacturas: {},
            luzFacturas: {},
            cajaChica: {},
            cajaMes: {},
            boletas: [],
            bitacora: [],
            nextId: { propietario: 6, gasto: 1, pago: 1, personal: 1, jardineria: 1, boleta: 1, bitacora: 1 }
        };
    },

    _load() {
        try {
            const raw = StorageEngine.getLocal();
            if (!raw) return this._default();
            const data = JSON.parse(raw);
            if (!data.nextId) data.nextId = { propietario: 1, gasto: 1, pago: 1 };
            ['personal', 'jardineria'].forEach(k => {
                if (!data.nextId[k]) data.nextId[k] = 1;
            });
            if (!data.edificio) data.edificio = this._default().edificio;
            if (!data.edificio.moneda) data.edificio.moneda = 'S/.';
            if (!data.edificio.aguaModalidad) data.edificio.aguaModalidad = 'medidor';
            if (!data.edificio.luzModalidad) data.edificio.luzModalidad = data.edificio.aguaModalidad || 'medidor';
            if (!data.edificio.repartoTipo) data.edificio.repartoTipo = 'superficie'; // superficie | igualitario
            if (data.edificio.moraGraciaDias == null) data.edificio.moraGraciaDias = 15;
            if (!data.edificio.moraTipo) data.edificio.moraTipo = 'fijo';
            if (data.edificio.moraValor == null) data.edificio.moraValor = 0;
            if (data.edificio.moraTope == null) data.edificio.moraTope = 0;
            if (!data.cajaChica) data.cajaChica = {};
            if (!data.cajaMes) data.cajaMes = {};
            if (!data.propietarios) data.propietarios = [];
            if (!data.gastos) data.gastos = [];
            if (!data.pagos) data.pagos = [];
            if (!data.personal) data.personal = [];
            if (!data.jardineria) data.jardineria = [];
            if (!data.aguaFacturas) data.aguaFacturas = {};
            if (!data.luzFacturas) data.luzFacturas = {};
            if (!data.gasFecha) data.gasFecha = {};
            if (!data.boletas) data.boletas = [];
            if (!data.nextId.boleta) data.nextId.boleta = 1;
            if (!data.bitacora) data.bitacora = [];
            if (!data.nextId.bitacora) data.nextId.bitacora = 1;

            data.gastos.forEach(g => {
                if (!g.mes) {
                    const m = (g.fecha || '').match(/^(\d{4})-(\d{2})/);
                    if (m) {
                        g.mes = `${m[1]}-${m[2]}`;
                    } else {
                        const now = new Date();
                        g.mes = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                    }
                }
                if (!g.origenPago) g.origenPago = 'cuenta_general';
            });

            // Un edificio creado desde la app arranca vacio: no se le
            // inyectan los departamentos de ejemplo de Los Castanos.
            if (!data.sinDefaults) {
                const defaults = this._default().propietarios;
                defaults.forEach(dp => {
                    if (!data.propietarios.find(p => p.departamento === dp.departamento)) {
                        data.propietarios.push({ ...dp, id: data.nextId.propietario++ });
                    }
                });
            }

            data.propietarios.forEach(p => {
                if (p.cuotaMensual === undefined) p.cuotaMensual = 0;
                if (p.apellido === undefined) p.apellido = '';
                if (p.ocupacion === undefined) p.ocupacion = 'propietario';
                if (p.residentes === undefined || p.residentes === null || p.residentes === '') p.residentes = 1;
                p.residentes = Math.max(0, parseInt(p.residentes, 10) || 0);
            });

            data.personal.forEach(p => {
                if (!p.tipo) p.tipo = 'personal';
            });

            return data;
        } catch {
            return this._default();
        }
    },

    onWriteBlocked: null,

    _save(data) {
        if (typeof Auth !== 'undefined' && Auth.edificioActivo && !Auth.canWrite()) {
            if (this.onWriteBlocked) this.onWriteBlocked();
            return;
        }
        StorageEngine.setLocal(JSON.stringify(data));
        StorageEngine.push(data);
    },

    async syncFromServer() {
        try {
            const data = await StorageEngine.pull();
            if (data && data.propietarios) {
                StorageEngine.setLocal(JSON.stringify(data));
                return true;
            }
        } catch {
            // Backend unavailable, keep localStorage data
        }
        return false;
    },

    _nextId(data, type) {
        const id = data.nextId[type];
        data.nextId[type] = id + 1;
        return id;
    },

    getMoneda() {
        return this._load().edificio.moneda || 'S/.';
    },

    // === Edificio ===
    getConfig() {
        return this._load().edificio;
    },

    saveConfig(config) {
        const data = this._load();
        data.edificio = { ...data.edificio, ...config };
        this._save(data);
    },

    // === Propietarios ===
    _repartoTipo(data) {
        return (data && data.edificio && data.edificio.repartoTipo) || 'superficie';
    },

    getPropietarios() {
        const data = this._load();
        const props = data.propietarios || [];
        const tipo = this._repartoTipo(data);
        if (tipo === 'igualitario') {
            const n = props.length;
            const base = n > 0 ? 100 / n : 0;
            props.forEach(p => {
                p.coeficiente = Math.round(base * 100) / 100;
                if (p.residentes == null) p.residentes = 1;
                if (!p.ocupacion) p.ocupacion = 'propietario';
            });
            const suma = props.reduce((s, p) => s + p.coeficiente, 0);
            const residual = Math.round((100 - suma) * 100) / 100;
            if (residual !== 0 && props.length > 0) {
                props[props.length - 1].coeficiente = Math.round((props[props.length - 1].coeficiente + residual) * 100) / 100;
            }
        } else {
            const totalM2 = props.reduce((s, p) => s + (Number(p.m2) || 0), 0);
            props.forEach(p => {
                p.coeficiente = totalM2 > 0 ? (Number(p.m2) || 0) / totalM2 * 100 : 0;
                p.coeficiente = Math.round(p.coeficiente * 100) / 100;
                if (p.residentes == null) p.residentes = 1;
                if (!p.ocupacion) p.ocupacion = 'propietario';
            });
            const suma = props.reduce((s, p) => s + p.coeficiente, 0);
            const residual = Math.round((100 - suma) * 100) / 100;
            if (residual !== 0 && props.length > 0) {
                props[props.length - 1].coeficiente = Math.round((props[props.length - 1].coeficiente + residual) * 100) / 100;
            }
        }
        return props;
    },

    getPropietario(id) {
        return this._load().propietarios.find(p => p.id === id);
    },

    savePropietario(propietario) {
        const data = this._load();
        const norm = (s) => String(s == null ? '' : s).trim().toLowerCase();
        const depto = norm(propietario.departamento);
        if (depto) {
            const duplicado = (data.propietarios || []).some(p =>
                String(p.id) !== String(propietario.id || '') && norm(p.departamento) === depto
            );
            if (duplicado) {
                throw new Error('DEPARTAMENTO_DUPLICADO');
            }
        }
        if (propietario.id) {
            const idx = data.propietarios.findIndex(p => p.id === propietario.id);
            if (idx !== -1) data.propietarios[idx] = { ...data.propietarios[idx], ...propietario };
        } else {
            propietario.id = this._nextId(data, 'propietario');
            data.propietarios.push(propietario);
        }
        const tipo = this._repartoTipo(data);
        if (tipo === 'igualitario') {
            const n = data.propietarios.length;
            const base = n > 0 ? 100 / n : 0;
            data.propietarios.forEach(p => {
                p.coeficiente = Math.round(base * 100) / 100;
            });
        } else {
            const totalM2 = data.propietarios.reduce((s, p) => s + (Number(p.m2) || 0), 0);
            data.propietarios.forEach(p => {
                p.coeficiente = totalM2 > 0 ? (Number(p.m2) || 0) / totalM2 * 100 : 0;
                p.coeficiente = Math.round(p.coeficiente * 100) / 100;
            });
        }
        const sumaCoef = data.propietarios.reduce((s, p) => s + p.coeficiente, 0);
        const residual = Math.round((100 - sumaCoef) * 100) / 100;
        if (residual !== 0 && data.propietarios.length > 0) {
            const ultimo = data.propietarios[data.propietarios.length - 1];
            ultimo.coeficiente = Math.round((ultimo.coeficiente + residual) * 100) / 100;
        }
        this._save(data);
        // Devolver el propietario actualizado con su nuevo coeficiente
        return data.propietarios.find(p => p.id === propietario.id) || propietario;
    },

    deletePropietario(id) {
        const data = this._load();
        const prop = (data.propietarios || []).find(p => p.id === id);
        const depto = prop ? prop.departamento : null;
        data.propietarios = (data.propietarios || []).filter(p => p.id !== id);
        // Limpiar pagos del departamento
        if (Array.isArray(data.pagos)) {
            data.pagos = data.pagos.filter(pg => pg.propietarioId !== id);
        }
        // Limpiar consumos (agua/gas/luz) por departamento
        if (depto) {
            ['agua', 'gas', 'luz'].forEach(tipo => {
                if (data[tipo] && typeof data[tipo] === 'object') {
                    Object.keys(data[tipo]).forEach(mes => {
                        if (data[tipo][mes] && data[tipo][mes][depto]) {
                            delete data[tipo][mes][depto];
                        }
                    });
                }
            });
        }
        // Recalcular coeficientes de los restantes según la regla vigente
        const tipoDel = this._repartoTipo(data);
        if (tipoDel === 'igualitario') {
            const n = data.propietarios.length;
            const base = n > 0 ? 100 / n : 0;
            data.propietarios.forEach(p => {
                p.coeficiente = Math.round(base * 100) / 100;
            });
        } else {
            const totalM2 = data.propietarios.reduce((s, p) => s + (Number(p.m2) || 0), 0);
            data.propietarios.forEach(p => {
                p.coeficiente = totalM2 > 0 ? (Number(p.m2) || 0) / totalM2 * 100 : 0;
                p.coeficiente = Math.round(p.coeficiente * 100) / 100;
            });
        }
        const sumaCoef = data.propietarios.reduce((s, p) => s + p.coeficiente, 0);
        const residual = Math.round((100 - sumaCoef) * 100) / 100;
        if (residual !== 0 && data.propietarios.length > 0) {
            const ultimo = data.propietarios[data.propietarios.length - 1];
            ultimo.coeficiente = Math.round((ultimo.coeficiente + residual) * 100) / 100;
        }
        this._save(data);
    },

    // === Gastos ===
    getGastos(filtros = {}) {
        let gastos = this._load().gastos;
        if (filtros.mes) {
            gastos = gastos.filter(g => {
                if (g.frecuencia === 'extraordinario') {
                    return g.mes === filtros.mes;
                }
                return this._gastoAplicaEnMes(g, filtros.mes);
            });
        }
        if (filtros.categoria) {
            gastos = gastos.filter(g => g.categoria === filtros.categoria);
        }
        return gastos.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    },

    getData() {
        return this._load();
    },

    getGastosRaw() {
        return this._load().gastos.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    },

    getGasto(id) {
        return this._load().gastos.find(g => g.id === id);
    },

    saveGasto(gasto) {
        const data = this._load();
        let fecha = gasto.fecha ? new Date(gasto.fecha) : null;
        if (!fecha || isNaN(fecha.getTime())) fecha = new Date();
        gasto.mes = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
        if (!gasto.fecha) gasto.fecha = fecha.toISOString().split('T')[0];

        if (gasto.id) {
            const idx = data.gastos.findIndex(g => g.id === gasto.id);
            if (idx !== -1) data.gastos[idx] = { ...data.gastos[idx], ...gasto };
        } else {
            gasto.id = this._nextId(data, 'gasto');
            data.gastos.push(gasto);
        }
        this._save(data);
        return gasto;
    },

    deleteGasto(id) {
        const data = this._load();
        data.gastos = data.gastos.filter(g => g.id !== id);
        this._save(data);
    },

    _gastoAplicaEnMes(gasto, mesKey) {
        if (!gasto.mes) return true;
        const [gYear, gMonth] = gasto.mes.split('-').map(Number);
        const [tYear, tMonth] = mesKey.split('-').map(Number);

        const gDate = new Date(gYear, gMonth - 1);
        const tDate = new Date(tYear, tMonth - 1);
        const diffMonths = (tDate.getFullYear() - gDate.getFullYear()) * 12 + (tDate.getMonth() - gDate.getMonth());

        if (diffMonths < 0) return false;

        switch (gasto.frecuencia) {
            case 'mensual': return true;
            case 'trimestral': return diffMonths % 3 === 0;
            case 'semestral': return diffMonths % 6 === 0;
            case 'anual': return diffMonths % 12 === 0;
            case 'unico': return diffMonths === 0;
            case 'extraordinario': return gasto.mes === mesKey;
            default: return diffMonths === 0;
        }
    },

    // === Pagos ===
    getPagos(mes) {
        return this._load().pagos.filter(p => p.mes === mes);
    },

    savePago(pago) {
        const data = this._load();
        if (!pago.tipo) pago.tipo = 'fija';
        if (pago.id) {
            const idx = data.pagos.findIndex(p => p.id === pago.id);
            if (idx !== -1) data.pagos[idx] = { ...data.pagos[idx], ...pago };
        } else {
            pago.id = this._nextId(data, 'pago');
            data.pagos.push(pago);
        }
        this._save(data);
        return pago;
    },

    deletePago(id) {
        const data = this._load();
        data.pagos = data.pagos.filter(p => p.id !== id);
        this._save(data);
    },

    registrarBitacora(entrada) {
        const data = this._load();
        if (!data.bitacora) data.bitacora = [];
        const reg = {
            id: this._nextId(data, 'bitacora'),
            fecha: new Date().toISOString(),
            usuario: (Auth && Auth.getUser) ? (Auth.getUser()?.email || Auth.getUser()?.id || 'sistema') : 'sistema',
            mes: entrada.mes || this._getCurrentMes ? this._getCurrentMes() : null,
            ...entrada
        };
        data.bitacora.push(reg);
        this._save(data);
        return reg;
    },

    getBitacora(filtros = {}) {
        const data = this._load();
        let regs = data.bitacora || [];
        if (filtros.mes) regs = regs.filter(r => r.mes === filtros.mes);
        if (filtros.accion) regs = regs.filter(r => r.accion === filtros.accion);
        return regs.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    },

    // === Caja Chica ===
    getCajaChica(mes) {
        const data = this._load();
        if (!data.cajaChica) data.cajaChica = {};
        if (data.cajaChica[mes] !== undefined) return data.cajaChica[mes];
        return 0;
    },

    saveCajaChica(mes, monto) {
        const data = this._load();
        if (!data.cajaChica) data.cajaChica = {};
        data.cajaChica[mes] = monto;
        this._save(data);
    },

    // === Caja del Mes ===
    getCajaMes(mes) {
        const data = this._load();
        if (!data.cajaMes) data.cajaMes = {};
        return data.cajaMes[mes] || 0;
    },

    saveCajaMes(mes, monto) {
        const data = this._load();
        if (!data.cajaMes) data.cajaMes = {};
        data.cajaMes[mes] = monto;
        this._save(data);
    },

    // === Cierre de Mes ===
    _shiftMes(mes, delta) {
        const [y, m] = (mes || '').split('-').map(Number);
        if (!y || !m) return mes;
        const d = new Date(y, m - 1 + (delta || 0), 1);
        const ny = d.getFullYear();
        const nm = String(d.getMonth() + 1).padStart(2, '0');
        return `${ny}-${nm}`;
    },

    cerrarMes(mes) {
        const data = this._load();
        if (!data.cajaChica) data.cajaChica = {};
        if (!data.cajaMes) data.cajaMes = {};

        const cajaMes = data.cajaMes[mes] || 0;
        const cajaChicaActual = data.cajaChica[mes] || 0;
        const nuevoSaldo = cajaChicaActual + cajaMes;

        // saldo del periodo cerrado
        data.cajaChica[mes] = nuevoSaldo;
        data.cajaMes[mes] = 0;

        // arrastrar saldo/excedente a caja chica del periodo siguiente
        const mesSiguiente = this._shiftMes(mes, 1);
        if (mesSiguiente) {
            const baseSiguiente = Number(data.cajaChica[mesSiguiente] || 0);
            // si el siguiente no tenía saldo inicial, hereda el saldo cerrado; si ya tenía, se mantiene coherente con el arrastre
            data.cajaChica[mesSiguiente] = baseSiguiente === 0 ? nuevoSaldo : (baseSiguiente);
            // asegurar arrastre explícito cuando se cierra: el saldo resultante pasa al siguiente periodo
            data.cajaChica[mesSiguiente] = nuevoSaldo;
        }

        this._save(data);
        this.registrarCierreMes(mes, { saldoCajaChica: nuevoSaldo });
        return nuevoSaldo;
    },


    getCierreMes(mes) {
        const data = this._load();
        const boletas = (data.boletas || []).filter(b => b.mes === mes);
        if (boletas.length) return { mes, boletas: boletas.length };
        const cierres = data.cierres || {};
        return cierres[mes] || null;
    },

    isMesCerrado(mes) {
        return !!this.getCierreMes(mes);
    },

    registrarCierreMes(mes, info = {}) {
        const data = this._load();
        if (!data.cierres) data.cierres = {};
        data.cierres[mes] = { ...(data.cierres[mes] || {}), mes, cerradoAt: new Date().toISOString(), ...info };
        this._save(data);
        return data.cierres[mes];
    },

    // === Boletas (emitidas al cerrar periodo) ===
    getBoletas(mes) {
        const data = this._load();
        const all = data.boletas || [];
        if (!mes) return all;
        return all.filter(b => b.mes === mes);
    },

    saveBoletasMes(mes, boletas) {
        const data = this._load();
        if (!data.boletas) data.boletas = [];
        // reemplazar boletas del periodo (idempotente)
        data.boletas = data.boletas.filter(b => b.mes !== mes);
        boletas.forEach(b => {
            if (!b.id) b.id = this._nextId(data, 'boleta');
            b.mes = mes;
            data.boletas.push(b);
        });
        this._save(data);
        return data.boletas.filter(b => b.mes === mes);
    },

    emitirBoletasPeriodo(mes, calc) {
        if (!calc || !calc.rows) return [];
        const emitidaAt = new Date().toISOString();
        const boletas = calc.rows.map(r => ({
            mes,
            propietarioId: r.id,
            departamento: r.depto || r.departamento || '',
            nombre: [r.nombre, r.apellido].filter(Boolean).join(' ').trim(),
            coeficiente: Number(r.coef || r.coeficiente || 0),
            m2: Number(r.m2 || 0),
            comunes: Number(r.comunes || 0),
            comunesNormales: Number(r.comunesNormales || 0),
            extraordinarias: Number(r.extraordinarias || 0),
            agua: Number(r.agua || 0),
            gas: Number(r.gas || 0),
            consumos: Number(r.consumos || 0),
            cargo: Number(r.cargo || r.total || 0),
            pagado: Number(r.pagado || 0),
            saldo: Number(r.saldo || 0),
            estado: r.estado || (Number(r.saldo||0) <= 0.01 ? 'Pagado' : 'Pendiente'),
            emitidaAt
        }));
        return this.saveBoletasMes(mes, boletas);
    },

    // === Mes Actual (persistido para no saltar de mes sin cerrar) ===
    getMesActual() {
        return this._load().mesActual || null;
    },

    saveMesActual(mes) {
        const data = this._load();
        data.mesActual = mes;
        this._save(data);
    },

    // === Migración única: datos cargados en el mes actual que correspondían al anterior ===
    migrateMesActual() {
        const data = this._load();
        const from = Calculos.getCurrentMes();
        const to = Calculos.shiftMes(from, -1);
        if (!data.migrations) data.migrations = {};
        if (data.migrations.mesActual2026) return false;

        const [ty, tm] = to.split('-').map(Number);
        const ultimoDia = new Date(ty, tm, 0).getDate();
        const shiftFecha = (fecha) => {
            if (!fecha || typeof fecha !== 'string') return fecha;
            const [y, m, d] = fecha.split('-').map(Number);
            if (!y || !m || !d) return fecha;
            return `${ty}-${String(tm).padStart(2, '0')}-${String(Math.min(d, ultimoDia)).padStart(2, '0')}`;
        };

        let moved = false;

        data.gastos.forEach(g => {
            if (g.mes === from) {
                g.mes = to;
                g.fecha = shiftFecha(g.fecha);
                moved = true;
            }
        });
        data.pagos.forEach(p => {
            if (p.mes === from) {
                p.mes = to;
                p.fecha = shiftFecha(p.fecha);
                moved = true;
            }
        });

        if (data.gas && data.gas[from]) {
            if (!data.gas[to]) data.gas[to] = {};
            Object.assign(data.gas[to], data.gas[from]);
            delete data.gas[from];
            moved = true;
        }
        if (data.gasFecha && data.gasFecha[from]) {
            data.gasFecha[to] = data.gasFecha[from];
            delete data.gasFecha[from];
            moved = true;
        }
        if (data.agua && data.agua[from]) {
            if (!data.agua[to]) data.agua[to] = {};
            Object.assign(data.agua[to], data.agua[from]);
            delete data.agua[from];
            moved = true;
        }
        if (data.aguaFacturas && data.aguaFacturas[from]) {
            data.aguaFacturas[to] = data.aguaFacturas[from];
            delete data.aguaFacturas[from];
            moved = true;
        }
        if (data.luz && data.luz[from]) {
            if (!data.luz[to]) data.luz[to] = {};
            Object.assign(data.luz[to], data.luz[from]);
            delete data.luz[from];
            moved = true;
        }
        if (data.luzFecha && data.luzFecha[from]) {
            data.luzFecha[to] = data.luzFecha[from];
            delete data.luzFecha[from];
            moved = true;
        }
        if (data.luzFacturas && data.luzFacturas[from]) {
            data.luzFacturas[to] = data.luzFacturas[from];
            delete data.luzFacturas[from];
            moved = true;
        }
        if (data.cajaChica && data.cajaChica[from]) {
            data.cajaChica[to] = (data.cajaChica[to] || 0) + data.cajaChica[from];
            delete data.cajaChica[from];
            moved = true;
        }
        if (data.cajaMes && data.cajaMes[from]) {
            data.cajaMes[to] = (data.cajaMes[to] || 0) + data.cajaMes[from];
            delete data.cajaMes[from];
            moved = true;
        }

        data.migrations.mesActual2026 = true;
        if (moved || !data.mesActual) data.mesActual = to;
        this._save(data);
        return moved;
    },

    // === Backup ===
    exportAll() {
        return JSON.stringify(this._load(), null, 2);
    },

    importAll(jsonStr) {
        const data = JSON.parse(jsonStr);
        this._save(data);
    },

    resetAll() {
        StorageEngine.removeLocal();
    },

    isFirstRun() {
        return !StorageEngine.getLocal();
    },

    initFirstRun() {
        const hadCache = !!StorageEngine.getLocal();
        const data = this._load();
        let needsSave = false;

        if (!data.cajaChica) {
            data.cajaChica = {};
            needsSave = true;
        }
        if (!data.edificio.moneda) {
            data.edificio.moneda = 'S/.';
            needsSave = true;
        }
        if (!data.sinDefaults && (!data.propietarios || data.propietarios.length === 0)) {
            data.propietarios = this._default().propietarios;
            data.nextId = { ...this._default().nextId, ...data.nextId };
            needsSave = true;
        }

        // Sin cache local significa que tampoco hubo descarga: en ese caso
        // no se sube nada, o se mandarian los datos por defecto de otro
        // edificio.
        if (needsSave && hadCache) this._save(data);
    },

    // === Gas ===
    getGas(mes) {
        const data = this._load();
        if (!data.gas) data.gas = {};
        return data.gas[mes] || {};
    },

    saveGas(mes, depto, lecturaIni, lecturaFin, fechaIni, fechaFin) {
        const data = this._load();
        if (!data.gas) data.gas = {};
        if (!data.gas[mes]) data.gas[mes] = {};
        data.gas[mes][depto] = {
            lecturaIni,
            lecturaFin,
            fechaIni: fechaIni || '',
            fechaFin: fechaFin || ''
        };
        this._save(data);
    },

    getGasFechas(mes) {
        const data = this._load();
        if (data.gasFecha && data.gasFecha[mes]) return data.gasFecha[mes];
        const gas = data.gas && data.gas[mes];
        if (gas) {
            for (const depto of Object.keys(gas)) {
                const d = gas[depto];
                if (d && (d.fechaIni || d.fechaFin)) return { inicio: d.fechaIni || '', fin: d.fechaFin || '' };
            }
        }
        return { inicio: '', fin: '' };
    },

    saveGasFechas(mes, inicio, fin) {
        const data = this._load();
        if (!data.gasFecha) data.gasFecha = {};
        data.gasFecha[mes] = { inicio: inicio || '', fin: fin || '' };
        this._save(data);
    },

    getGasParams() {
        const data = this._load();
        const p = data.gasParams || {};
        return {
            precioBalon: p.precioBalon || 245,
            kgBalon: p.kgBalon || 45,
            kgM3: p.kgM3 || 2.464,
            nBalones: p.nBalones || 3
        };
    },

    saveGasParams(params) {
        const data = this._load();
        data.gasParams = params;
        this._save(data);
    },

    // === Agua ===
    getAgua(mes) {
        const data = this._load();
        if (!data.agua) data.agua = {};
        return data.agua[mes] || {};
    },

    saveAgua(mes, depto, lecturaIni, lecturaFin) {
        const data = this._load();
        if (!data.agua) data.agua = {};
        if (!data.agua[mes]) data.agua[mes] = {};
        data.agua[mes][depto] = { lecturaIni, lecturaFin };
        this._save(data);
    },

    getAguaFechas(mes) {
        const data = this._load();
        if (data.aguaFecha && data.aguaFecha[mes]) return data.aguaFecha[mes];
        return { inicio: '', fin: '' };
    },

    saveAguaFechas(mes, inicio, fin) {
        const data = this._load();
        if (!data.aguaFecha) data.aguaFecha = {};
        data.aguaFecha[mes] = { inicio: inicio || '', fin: fin || '' };
        this._save(data);
    },

    // === Personal (porteros, descansero, mantenimiento) ===
    ROLES_PERSONAL: {
        portero: { label: 'Portero', categoria: 'porteria' },
        descansero: { label: 'Descansero', categoria: 'descansero' },
        mantenimiento: { label: 'Mantenimiento', categoria: 'mantenimiento' },
        jardinero: { label: 'Jardinería', categoria: 'jardineria' },
        administracion: { label: 'Administración', categoria: 'administracion' },
        otros: { label: 'Otros', categoria: 'otros' }
    },

    getPersonal(mes) {
        const list = this._load().personal || [];
        if (!mes) return list;
        return list.filter(p => {
            const tipo = p.tipo || 'personal';
            if (tipo === 'personal') {
                const start = p.mesDesde || p.mes || null;
                if (!start) return true; // legacy: visible
                // aplica desde mesDesde en adelante (mensual)
                return this._gastoAplicaEnMes({ mes: start, frecuencia: 'mensual' }, mes);
            }
            const start = p.mesDesde || p.mes || null;
            if (!start) return true;
            return this._gastoAplicaEnMes({ mes: start, frecuencia: p.frecuencia || 'mensual' }, mes);
        });
    },

    getPersonalId(id) {
        return this._load().personal.find(p => p.id === id);
    },

    _syncGastoFijo(data, item) {
        const idx = data.gastos.findIndex(g => g.personalId === item.id && (g.origen === 'sueldo' || g.origen === 'fijo'));
        const tipo = item.tipo || 'personal';
        const isPersonal = tipo === 'personal';
        const monto = parseFloat(isPersonal ? item.sueldoMensual : item.monto) || 0;

        if (monto <= 0) {
            if (idx !== -1) data.gastos.splice(idx, 1);
            return;
        }

        const now = new Date();
        const currentMes = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const mes = item.mesDesde || item.mes || currentMes;
        const rol = this.ROLES_PERSONAL[item.rol] || this.ROLES_PERSONAL.otros;

        const base = isPersonal
            ? { concepto: `Sueldo ${item.nombre} (${rol.label})`, categoria: rol.categoria }
            : { concepto: item.nombre, categoria: item.categoria || 'otros' };

        if (idx !== -1) {
            const existing = data.gastos[idx];
            if (isPersonal) {
                data.gastos[idx] = {
                    ...existing,
                    ...base,
                    monto,
                    mes,
                    fecha: `${mes}-01`,
                    frecuencia: 'mensual',
                    division: 'proporcional',
                    pagado: true,
                    notas: item.notas || '',
                    origen: 'sueldo',
                    personalId: item.id,
                    esPrueba: !!item.esPrueba
                };
            } else {
                data.gastos[idx] = {
                    ...existing,
                    ...base,
                    monto,
                    mes,
                    fecha: `${mes}-01`,
                    frecuencia: item.frecuencia || 'mensual',
                    division: 'proporcional',
                    pagado: true,
                    notas: item.notas || '',
                    origen: 'fijo',
                    personalId: item.id,
                    esPrueba: !!item.esPrueba
                };
            }
            return;
        }

        data.gastos.push({
            ...base,
            monto,
            id: this._nextId(data, 'gasto'),
            mes,
            fecha: `${mes}-01`,
            frecuencia: isPersonal ? 'mensual' : (item.frecuencia || 'mensual'),
            division: 'proporcional',
            pagado: true,
            notas: item.notas || '',
            origen: isPersonal ? 'sueldo' : 'fijo',
            personalId: item.id,
            esPrueba: !!item.esPrueba
        });
    },

    savePersonal(personal) {
        const data = this._load();
        if (!personal.mesDesde && !personal.id) {
            // nomina/servicios: por defecto inician en el mes actual del sistema
            const now = new Date();
            personal.mesDesde = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        }
        if (personal.id) {
            const idx = data.personal.findIndex(p => p.id === personal.id);
            if (idx !== -1) data.personal[idx] = { ...data.personal[idx], ...personal };
        } else {
            personal.id = this._nextId(data, 'personal');
            data.personal.push(personal);
        }
        this._syncGastoFijo(data, personal);
        this._save(data);
        return personal;
    },

    deletePersonal(id) {
        const data = this._load();
        data.personal = data.personal.filter(p => p.id !== id);
        data.gastos = data.gastos.filter(g => !((g.origen === 'sueldo' || g.origen === 'fijo') && g.personalId === id));
        this._save(data);
    },

    // === Jardinería ===
    getJardineria(mes) {
        const list = this._load().jardineria || [];
        if (!mes) return list;
        return list.filter(j => {
            const f = j.fecha || '';
            if (!f) return true;
            return f.slice(0,7) === mes;
        });
    },

    getJardineriaId(id) {
        return this._load().jardineria.find(j => j.id === id);
    },

    saveJardineria(item) {
        const data = this._load();
        if (item.id) {
            const idx = data.jardineria.findIndex(j => j.id === item.id);
            if (idx !== -1) data.jardineria[idx] = { ...data.jardineria[idx], ...item };
        } else {
            item.id = this._nextId(data, 'jardineria');
            data.jardineria.push(item);
        }
        this._save(data);
        return item;
    },

    deleteJardineria(id) {
        const data = this._load();
        data.jardineria = data.jardineria.filter(j => j.id !== id);
        this._save(data);
    },

    // === Tarifa del agua (Doméstico 1) ===
    _aguaParamsDefault() {
        return {
            tramosAgua: [
                { hasta: 20, precio: 1.499 },
                { hasta: 50, precio: 2.128 },
                { hasta: null, precio: 5.438 }
            ],
            tramosAlcant: [
                { hasta: 20, precio: 0.935 },
                { hasta: 50, precio: 1.309 },
                { hasta: null, precio: 2.592 }
            ]
        };
    },

    getAguaParams() {
        const data = this._load();
        const def = this._aguaParamsDefault();
        return {
            tramosAgua: (data.aguaParams && data.aguaParams.tramosAgua) || def.tramosAgua,
            tramosAlcant: (data.aguaParams && data.aguaParams.tramosAlcant) || def.tramosAlcant
        };
    },

    saveAguaParams(params) {
        const data = this._load();
        data.aguaParams = {
            tramosAgua: params.tramosAgua,
            tramosAlcant: params.tramosAlcant
        };
        this._save(data);
    },

    // === Factura de agua (recibo del mes) ===
    getFacturaAgua(mes) {
        const data = this._load();
        return (data.aguaFacturas && data.aguaFacturas[mes]) || null;
    },

    saveFacturaAgua(mes, factura) {
        const data = this._load();
        if (!data.aguaFacturas) data.aguaFacturas = {};
        data.aguaFacturas[mes] = {
            consumo: factura.consumo,
            aguaPotable: factura.aguaPotable,
            alcantarillado: factura.alcantarillado,
            cargoFijo: factura.cargoFijo,
            igv: factura.igv,
            igvPct: factura.igvPct
        };
        this._save(data);
    },

    // === Factura de luz (recibo del mes) ===
    getFacturaLuz(mes) {
        const data = this._load();
        return (data.luzFacturas && data.luzFacturas[mes]) || null;
    },

    saveFacturaLuz(mes, factura) {
        const data = this._load();
        if (!data.luzFacturas) data.luzFacturas = {};
        data.luzFacturas[mes] = {
            consumo: factura.consumo,
            energia: factura.energia,
            alumbradoPublico: factura.alumbradoPublico,
            cargoFijo: factura.cargoFijo,
            igv: factura.igv,
            igvPct: factura.igvPct
        };
        this._save(data);
    },

    // === Luz (consumo por departamento, similar a agua) ===
    getLuz(mes) {
        const data = this._load();
        if (!data.luz) data.luz = {};
        return data.luz[mes] || {};
    },

    saveLuz(mes, depto, lecturaIni, lecturaFin) {
        const data = this._load();
        if (!data.luz) data.luz = {};
        if (!data.luz[mes]) data.luz[mes] = {};
        data.luz[mes][depto] = { lecturaIni, lecturaFin };
        this._save(data);
    },

    getLuzFechas(mes) {
        const data = this._load();
        if (data.luzFecha && data.luzFecha[mes]) return data.luzFecha[mes];
        return { inicio: '', fin: '' };
    },

    saveLuzFechas(mes, inicio, fin) {
        const data = this._load();
        if (!data.luzFecha) data.luzFecha = {};
        data.luzFecha[mes] = { inicio: inicio || '', fin: fin || '' };
        this._save(data);
    },

    getGastoLuz(mes) {
        return this._load().gastos.find(g => g.origen === 'luz' && g.mes === mes) || null;
    },

    saveGastoLuz(mes, monto, pagado) {
        const data = this._load();
        const [year, month] = mes.split('-').map(Number);
        const ultimoDia = String(new Date(year, month, 0).getDate()).padStart(2, '0');
        const idx = data.gastos.findIndex(g => g.origen === 'luz' && g.mes === mes);

        if (monto <= 0) {
            if (idx !== -1) {
                data.gastos.splice(idx, 1);
                this._save(data);
            }
            return null;
        }

        if (idx !== -1) {
            data.gastos[idx] = { ...data.gastos[idx], monto, pagado };
        } else {
            data.gastos.push({
                id: this._nextId(data, 'gasto'),
                concepto: 'Recibo de luz',
                monto,
                mes,
                fecha: `${mes}-${ultimoDia}`,
                categoria: 'luz',
                frecuencia: 'mensual',
                division: 'proporcional',
                pagado,
                notas: '',
                origen: 'luz'
            });
        }
        this._save(data);
        return data.gastos[idx >= 0 ? idx : data.gastos.length - 1];
    }
};
