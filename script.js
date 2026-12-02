// Referencias a elementos del DOM
const inputCapital = document.getElementById('capital');
const inputTasa = document.getElementById('tasa');
const inputPlazo = document.getElementById('plazo');
const btnReset = document.getElementById('btnReset');

let chartRegimenesInstance = null;
let chartCuotasInstance = null;

// Formateador de moneda Argentina
const formatoARS = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

function calcularYRenderizar() {
    const C0 = Math.max(0, parseFloat(inputCapital.value) || 0);
    const tasaPct = Math.max(0, parseFloat(inputTasa.value) || 0);
    const n = Math.max(0, parseInt(inputPlazo.value) || 0);
    const i = tasaPct / 100;

    // Si los valores iniciales están en 0, mostrar estado vacío/en cero
    if (C0 === 0 || n === 0) {
        document.getElementById('kpiSimpleTotal').textContent = formatoARS.format(0);
        document.getElementById('kpiSimpleInt').textContent = formatoARS.format(0);
        document.getElementById('kpiCompTotal').textContent = formatoARS.format(0);
        document.getElementById('kpiCompInt').textContent = formatoARS.format(0);
        document.getElementById('kpiFranTotal').textContent = formatoARS.format(0);
        document.getElementById('kpiFranInt').textContent = formatoARS.format(0);
        document.getElementById('kpiFranCuota').textContent = formatoARS.format(0);
        document.getElementById('kpiAlemTotal').textContent = formatoARS.format(0);
        document.getElementById('kpiAlemInt').textContent = formatoARS.format(0);
        document.getElementById('kpiAlemCuota1').textContent = formatoARS.format(0);

        const filaVacia = `<tr><td colspan="6" style="text-align:center; color:#6b7280; padding:18px;">Ingresá un Capital Inicial y un Plazo mayor a 0 para calcular los cuadros.</td></tr>`;
        document.getElementById('bodyRegimenes').innerHTML = filaVacia;
        document.getElementById('bodyFrances').innerHTML = filaVacia;
        document.getElementById('bodyAleman').innerHTML = filaVacia;

        document.getElementById('conclusionText').innerHTML = `
            <p>Ingresá los parámetros de <strong>Capital Inicial</strong>, <strong>Tasa Mensual</strong> y <strong>Plazo</strong> en el panel superior para generar la evaluación comparativa y la recomendación financiera.</p>
        `;

        actualizarGraficos([], [], [], [], []);
        return;
    }

    // Arrays para tablas y gráficos
    const etiquetasMeses = [];
    const datosSimple = [];
    const datosCompuesto = [];
    const datosCuotaFrances = [];
    const datosCuotaAleman = [];

    let htmlRegimenes = '';
    let htmlFrances = '';
    let htmlAleman = '';

    // 1. Cálculo Escenarios A y B (Simple vs Compuesto)
    const intSimpleMensual = C0 * i;
    let montoSimple = C0;
    let montoCompuesto = C0;

    for (let k = 1; k <= n; k++) {
        etiquetasMeses.push(`Mes ${k}`);

        // Interés Simple
        montoSimple = C0 * (1 + i * k);

        // Interés Compuesto
        const intCompMes = montoCompuesto * i;
        montoCompuesto = montoCompuesto + intCompMes;

        const brecha = montoCompuesto - montoSimple;

        datosSimple.push(montoSimple);
        datosCompuesto.push(montoCompuesto);

        htmlRegimenes += `
            <tr>
                <td><strong>${k}</strong></td>
                <td>${formatoARS.format(intSimpleMensual)}</td>
                <td>${formatoARS.format(montoSimple)}</td>
                <td>${formatoARS.format(intCompMes)}</td>
                <td>${formatoARS.format(montoCompuesto)}</td>
                <td><strong>${formatoARS.format(brecha)}</strong></td>
            </tr>
        `;
    }

    const intTotalSimple = montoSimple - C0;
    const intTotalCompuesto = montoCompuesto - C0;

    // 2. Cálculo Escenario C - Sistema Francés
    const factor = Math.pow(1 + i, n);
    const cuotaFrances = i === 0 ? (C0 / n) : C0 * ((i * factor) / (factor - 1));
    let saldoFrances = C0;
    let totalPagadoFrances = 0;
    let totalIntFrances = 0;

    for (let k = 1; k <= n; k++) {
        const interesK = saldoFrances * i;
        const amortizacionK = cuotaFrances - interesK;
        const saldoFinalK = Math.max(0, saldoFrances - amortizacionK);

        totalPagadoFrances += cuotaFrances;
        totalIntFrances += interesK;
        datosCuotaFrances.push(cuotaFrances);

        htmlFrances += `
            <tr>
                <td><strong>${k}</strong></td>
                <td>${formatoARS.format(saldoFrances)}</td>
                <td><strong>${formatoARS.format(cuotaFrances)}</strong></td>
                <td>${formatoARS.format(interesK)}</td>
                <td>${formatoARS.format(amortizacionK)}</td>
                <td>${formatoARS.format(saldoFinalK)}</td>
            </tr>
        `;

        saldoFrances = saldoFinalK;
    }

    // 3. Cálculo Escenario C - Sistema Alemán
    const amortizacionAleman = C0 / n;
    let saldoAleman = C0;
    let totalPagadoAleman = 0;
    let totalIntAleman = 0;
    let primeraCuotaAleman = 0;

    for (let k = 1; k <= n; k++) {
        const interesK = saldoAleman * i;
        const cuotaK = amortizacionAleman + interesK;
        const saldoFinalK = Math.max(0, saldoAleman - amortizacionAleman);

        if (k === 1) primeraCuotaAleman = cuotaK;

        totalPagadoAleman += cuotaK;
        totalIntAleman += interesK;
        datosCuotaAleman.push(cuotaK);

        htmlAleman += `
            <tr>
                <td><strong>${k}</strong></td>
                <td>${formatoARS.format(saldoAleman)}</td>
                <td><strong>${formatoARS.format(cuotaK)}</strong></td>
                <td>${formatoARS.format(interesK)}</td>
                <td>${formatoARS.format(amortizacionAleman)}</td>
                <td>${formatoARS.format(saldoFinalK)}</td>
            </tr>
        `;

        saldoAleman = saldoFinalK;
    }

    // Actualizar KPIs en el DOM
    document.getElementById('kpiSimpleTotal').textContent = formatoARS.format(montoSimple);
    document.getElementById('kpiSimpleInt').textContent = formatoARS.format(intTotalSimple);

    document.getElementById('kpiCompTotal').textContent = formatoARS.format(montoCompuesto);
    document.getElementById('kpiCompInt').textContent = formatoARS.format(intTotalCompuesto);

    document.getElementById('kpiFranTotal').textContent = formatoARS.format(totalPagadoFrances);
    document.getElementById('kpiFranInt').textContent = formatoARS.format(totalIntFrances);
    document.getElementById('kpiFranCuota').textContent = formatoARS.format(cuotaFrances);

    document.getElementById('kpiAlemTotal').textContent = formatoARS.format(totalPagadoAleman);
    document.getElementById('kpiAlemInt').textContent = formatoARS.format(totalIntAleman);
    document.getElementById('kpiAlemCuota1').textContent = formatoARS.format(primeraCuotaAleman);

    // Actualizar Tablas
    document.getElementById('bodyRegimenes').innerHTML = htmlRegimenes;
    document.getElementById('bodyFrances').innerHTML = htmlFrances;
    document.getElementById('bodyAleman').innerHTML = htmlAleman;

    // Actualizar Conclusión Dinámica
    const ahorroVsSimple = intTotalSimple - totalIntAleman;
    const ahorroVsCompuesto = intTotalCompuesto - totalIntAleman;
    const diferenciaSistemas = totalIntFrances - totalIntAleman;

    document.getElementById('conclusionText').innerHTML = `
        <p><strong>Mejor opción recomendada:</strong> La alternativa más conveniente para la empresa es el <strong>Escenario C – Sistema Alemán</strong>, ya que representa el menor costo financiero total con un desembolso de <strong>${formatoARS.format(totalPagadoAleman)}</strong> (<strong>${formatoARS.format(totalIntAleman)}</strong> en intereses).</p>
        <p><strong>1. Comparación frente a pagos únicos (Escenarios A y B):</strong> 
        Al amortizar capital todos los meses, los intereses se calculan sobre un saldo decreciente y no sobre los ${formatoARS.format(C0)} completos durante todo el plazo. Esto genera un ahorro de <strong>${formatoARS.format(ahorroVsSimple)}</strong> respecto al Interés Simple y de <strong>${formatoARS.format(ahorroVsCompuesto)}</strong> respecto al Interés Compuesto.</p>
        <p><strong>2. Comparación entre Sistema Alemán y Sistema Francés:</strong> 
        El Sistema Alemán ahorra <strong>${formatoARS.format(diferenciaSistemas)}</strong> adicionales frente al Sistema Francés porque amortiza más capital desde el inicio. Como criterio de gestión, se sugiere elegir el <strong>Sistema Alemán</strong> si la empresa puede afrontar la cuota inicial más alta (<strong>${formatoARS.format(primeraCuotaAleman)}</strong>), o optar por el <strong>Sistema Francés</strong> si prefiere previsibilidad con una cuota fija mensual de <strong>${formatoARS.format(cuotaFrances)}</strong>.</p>
    `;

    // Actualizar Gráficos
    actualizarGraficos(etiquetasMeses, datosSimple, datosCompuesto, datosCuotaFrances, datosCuotaAleman);
}

function actualizarGraficos(labels, simple, compuesto, frances, aleman) {
    const ctxReg = document.getElementById('chartRegimenes').getContext('2d');
    const ctxCuo = document.getElementById('chartCuotas').getContext('2d');

    if (chartRegimenesInstance) chartRegimenesInstance.destroy();
    if (chartCuotasInstance) chartCuotasInstance.destroy();

    chartRegimenesInstance = new Chart(ctxReg, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Interés Simple (Esc. A)',
                    data: simple,
                    borderColor: '#0284c7',
                    backgroundColor: 'rgba(2, 132, 199, 0.1)',
                    borderWidth: 2.5,
                    tension: 0.1
                },
                {
                    label: 'Interés Compuesto (Esc. B)',
                    data: compuesto,
                    borderColor: '#e11d48',
                    backgroundColor: 'rgba(225, 29, 72, 0.1)',
                    borderWidth: 2.5,
                    tension: 0.2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                tooltip: {
                    callbacks: {
                        label: (ctx) => `${ctx.dataset.label}: ${formatoARS.format(ctx.parsed.y)}`
                    }
                }
            }
        }
    });

    chartCuotasInstance = new Chart(ctxCuo, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Cuota Sistema Francés',
                    data: frances,
                    borderColor: '#d97706',
                    backgroundColor: 'rgba(217, 119, 6, 0.1)',
                    borderWidth: 2.5,
                    tension: 0.1
                },
                {
                    label: 'Cuota Sistema Alemán',
                    data: aleman,
                    borderColor: '#059669',
                    backgroundColor: 'rgba(5, 150, 105, 0.1)',
                    borderWidth: 2.5,
                    tension: 0.1
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                tooltip: {
                    callbacks: {
                        label: (ctx) => `${ctx.dataset.label}: ${formatoARS.format(ctx.parsed.y)}`
                    }
                }
            }
        }
    });
}

// Eventos para recálculo automático en vivo
[inputCapital, inputTasa, inputPlazo].forEach(input => {
    input.addEventListener('input', calcularYRenderizar);
});

// Botón limpiar a 0
btnReset.addEventListener('click', () => {
    inputCapital.value = 0;
    inputTasa.value = 0;
    inputPlazo.value = 0;
    calcularYRenderizar();
});

// Navegación por pestañas de tablas
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.target).classList.add('active');
    });
});

// Inicialización al cargar la página
calcularYRenderizar();