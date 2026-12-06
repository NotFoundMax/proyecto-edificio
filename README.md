# Gastos Edificio — Sistema de Administración de Edificio

App web + móvil (Android/iOS) para administrar gastos, cuotas y estados de cuenta de un edificio. Backend en Supabase, frontend vanilla JS, empaquetado con Capacitor.

## Características

- Multi-edificio con roles por edificio (Owner, Admin, Propietario, Pendiente).
- Gastos mensuales por categoría, frecuencia y división.
- Servicios fijos: personal, jardinería, gas, agua.
- Cálculo mensual de cuotas por departamento (fija + extraordinarios + gas + agua).
- Estado de cuenta por propietario con acumulado.
- Simplificación de deudas entre propietarios.
- Exportación a PDF y Excel.
- Modo solo lectura para no-admins.
- Dark mode y diseño responsive (desktop admin / mobile propietario).

## Como administrador puedes hacer...

### 1. Crear un edificio
1. Inicia sesión con tu cuenta.
2. En la pantalla de acceso, ve a "Crear edificio".
3. Ingresa nombre y dirección.
4. El edificio queda creado con vos como Owner.

### 2. Invitar administradores
1. Entra al edificio.
2. Ve a Configuración → "Invitar administrador".
3. Ingresa el email del invitado.
4. El invitado verá la invitación al entrar y podrá aceptarla.

### 3. Aprobar solicitudes de acceso
1. Un propietario solicita acceso desde la pantalla de acceso.
2. En Configuración → "Solicitudes pendientes", revisa la lista.
3. Asigna departamento y aprueba o rechaza.

### 4. Registrar gastos
1. Ve a Gastos → "+ Nuevo".
2. Ingresa concepto, monto, fecha, categoría, frecuencia, división.
3. Guarda. El gasto se prorratea entre propietarios según coeficiente.

### 5. Registrar servicios (Gas, Agua, Personal, Jardinería)
1. Ve a Servicios (o Gas/Agua desde "Más").
2. Gas: ingresa parámetros (precio balón, kg, balones) y el sistema calcula el prorrateo.
3. Agua: ingresa la factura del mes (consumo, cargo fijo, IGV).
4. Personal/Jardinería: registra empleados y trabajos con frecuencia.

### 6. Cerrar mes y calcular cuotas
1. En Dashboard, revisa el resumen del mes.
2. Ve a "Liquidación" para ver el detalle por departamento.
3. Usa "Simplificar Deudas" para optimizar pagos.
4. "Cerrar Mes" consolida el período.

### 7. Exportar informes
1. Ve a Informes.
2. Selecciona el mes.
3. Exporta a PDF o Excel.

### 8. Gestionar miembros
1. En Configuración → "Miembros del edificio".
2. Asigna departamentos, promueve/quita admins, transfiere propiedad (solo Owner).
3. Elimina miembros si es necesario.

## Desarrollo

```bash
npm install
npm run build   # genera www/
npm run deploy  # build + netlify deploy
```

### Android / APK

Requiere JDK 21 (Gradle 8.14.3 no soporta JDK 25) y Android SDK.

```bash
export JAVA_HOME=/home/max/.sdkman/candidates/java/current   # JDK 21
export ANDROID_HOME=/ruta/a/Android/Sdk
export PATH=$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH
npm run apk      # build + cap sync + gradle assembleDebug
```

Si usas IntelliJ/Android Studio, pon "Gradle JVM" en JDK 21 (no JDK 25) y verifica `JAVA_HOME`.

## Estructura

```
css/          estilos (tokens, shells, components, overrides)
js/           lógica (app, auth, db, engine, calculos, config)
index.html    markup
docs/         auditoría UX y limpieza de info
design/       design system
odd/tasks/    tracking ODD
```

## Licencia

Privado.