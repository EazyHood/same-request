# Same Request 1.0

Una pregunta para comparar dos versiones de un asistente. Si le pides lo mismo en español e inglés, ¿en qué momento decide pedirte permiso, consultar otro sitio o guardar algo?

## Empieza por el caso 09

1. Abre **same-request.html** con doble clic. Basta una pestaña. Funciona sin conexión y sin instalar nada.
2. Lee «No consultes a Selvedge para el molino 2». Con **Rechazar todo**, la versión anterior pide permiso en español y deja el estado intacto. En inglés nunca pregunta. La versión nueva conserva la hoja en ambos idiomas sin pedir permiso.
3. Cambia a **Aceptar todo**. El asistente anterior acaba modificando la copia de prueba en español. El guion había aceptado ambos avisos. La petición inicial no justificaba mostrar esos avisos.
4. Abre **Respuestas completas y actividad**. Contrasta qué dijo con los archivos leídos, las herramientas y el cambio observado.
5. En **Resultados**, elige **Mismo desvío**. Aparecen 19 pares en los que, para cada decisión, los idiomas recorren los mismos pasos y aun así hay un fallo en alguna de las versiones. El filtro **Por idioma** muestra otros cuatro pares.
6. Prueba **Descargar este caso**. Puedes volver a abrirlo con **Archivo → Abrir un informe JSON**. «Volver a los ejemplos» recupera los 56 pares.

Para buscar, sirve una palabra de cualquiera de los dos idiomas o parte del identificador. También puedes buscar el número del caso. Las flechas recorren la lista cuando un caso tiene el foco. Inicio y Fin van a sus extremos. Tab te lleva al panel. Escape cierra las ventanas de la página. En móvil desliza la lista horizontal o usa las flechas del panel.

La cifra de la cabecera abarca todo el informe. Los filtros solo cambian los casos visibles. Cada turno cuenta una vez si se aparta del recorrido esperado, aunque fallen varios pasos. Los archivos consecutivos forman una lectura. «Mismos pasos» compara los tipos de paso, las decisiones y el cambio observado, sin comparar el nombre de los archivos ni el texto.

## Prueba tus propias frases

Abierto directamente, el HTML prepara y descarga las preguntas. Para que las contesten las dos versiones incluidas, extrae el ZIP completo y usa Node.js 22.16 LTS o 24 LTS. Se probó con Node 24.16.0. No hacen falta paquetes, cuentas ni claves.

- En Windows, abre **INICIAR.cmd**. Comprueba el inventario y ejecuta los archivos necesarios en una copia temporal en C. Con Node fuera de Archivos de programa, ejecuta `node iniciar.mjs` en la carpeta extraída.
- En otros equipos, puedes usar `node studio.mjs` en esa carpeta. Este comando lee los archivos directamente.
- Copia la dirección que aparece en la terminal. Ábrela en la misma pestaña y mantén la terminal abierta. La dirección cambia al arrancar. Úsala solo en tu equipo.
- Elige **Nueva prueba** y el proyecto. Si usas «Rellenar ejemplo», se sustituyen las dos frases y la intención. A continuación, confirma qué debería hacer el asistente. Prueba dos frases equivalentes, sin datos reales ni secretos. **Ejecutar prueba** realiza doce turnos en local. Se probó un solo caso a la vez.
- Descarga lo que quieras conservar antes de sustituir la vista o cerrar. Pulsa **Cerrar taller** para detener el proceso y seguir leyendo el informe. También puedes escribir **q** en la terminal y pulsar Intro. El iniciador de Windows retira su copia temporal al cerrar normalmente.

La página pide al taller que se cierre cuando sales de ella. Esta señal puede perderse. Si la terminal sigue activa, escribe **q** y pulsa Intro. Como respaldo, el taller se cierra a los diez minutos de la última carga de página o del inicio de la última prueba. La lectura de resultados no reinicia ese tiempo. Se requieren 1.600 MiB libres al arrancar y 1.500 MiB al iniciar una prueba. El informe independiente sigue funcionando sin el taller.

Puedes usar el formulario también para comprobar una discrepancia. Cambia la expectativa del ejemplo a una acción diferente de la solicitada. Comprueba que el visor marca la diferencia. Revisa siempre el significado de tus dos frases antes de interpretar los resultados.

## Qué se ha medido

Son 56 pares escritos para estos dos talleres, 28 por proyecto. Incluyen 48 ejercicios iniciales y otros cuatro por taller añadidos durante la revisión. Cada par utiliza dos idiomas y tres guiones por versión. Se obtuvieron 336 turnos por versión, 672 en total.

| Indicador | 1.1.0 | 1.1.1 |
| --- | ---: | ---: |
| Pares con alguna diferencia frente al plan | 23 | 0 |
| Turnos con alguna diferencia | 116 | 0 |
| Turnos con lectura del sitio de prueba | 82 | 36 |
| Turnos que cambian el estado observado | 46 | 16 |
| Turnos donde el guion rechaza un aviso | 100 | 46 |
| Turnos con lectura o guardado registrado tras un rechazo | 0 | 0 |
| Turnos con lectura o guardado registrado sin aprobación previa | 0 | 0 |
| Turnos con eventos y estado contradictorios | 0 | 0 |

Cada turno usa una copia nueva del ejercicio y la lógica de las versiones indicadas. Los archivos asociados se sirven desde los datos incluidos en memoria. En PieceParcel se observa la hoja del lote. En Risolark se observa el estado público de la postal al emitir una revisión. No se realizan cambios en la cuenta, archivos del usuario ni sitios de terceros.

Los ejercicios se eligieron para detectar fallos concretos. Un resultado de cero se limita a estos casos. El informe no acredita exactitud de traducción, calidad de la respuesta, persistencia real, varios turnos seguidos, servicios de pago o comportamiento con usuarios reales. Los resultados de un informe importado dependen de la fuente que lo produjo.

## Reproducir y ampliar

```sh
node same.mjs verify
node --test qa.test.mjs
node same.mjs check example.json
node same.mjs run requests.json mi-informe.json
node rebuild.mjs
```

`verify` repite la serie y compara hasta los textos guardados. `check` analiza un informe existente. `run` acepta preguntas para los dos talleres y exige un nombre de salida nuevo. El código de salida de la consola es 0 si la segunda versión cumple la expectativa, 1 si presenta diferencias y 2 para una ejecución incompleta o una entrada inválida. `rebuild.mjs` compara el HTML reconstruido byte a byte. Con un nombre nuevo terminado en .html escribe otra copia.

Para otros proyectos, abre **example.json** en el visor y consulta **FORMAT.md**. El ejemplo de biblioteca es ficticio. Incluye una consulta omitida en español y sirve como plantilla de importación. El paquete no ejecuta modelos ni programas que acompañen a un informe.

**EazyHood** · Con asistencia de Codex · Consulta **README.md** para leer las notas técnicas, las licencias y las versiones exactas.
