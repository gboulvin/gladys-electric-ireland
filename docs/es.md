# Electric Ireland

Tarifas Smart TOU (noche / boost / día) y consumo eléctrico diario de su cuenta de Electric Ireland. Servicio en la nube, solo Irlanda.

## Instalación

1. En Gladys, abra **Integraciones** y después la tienda de integraciones externas.
2. Busque **Electric Ireland** y pulse **Instalar**.
3. Espere a que arranque el contenedor.

## Configuración

Abra la pestaña **Configuración** e introduzca el correo, la contraseña y el número de cuenta de su cuenta en línea de Electric Ireland (el número impreso en su factura). Ajuste las horas Smart TOU (hora irlandesa) si su plan difiere: noche 23-8 y boost 2-4 por defecto. Use **Probar la conexión** y guarde.

## Uso

En la pestaña de descubrimiento, añada el dispositivo **Electric Ireland**. Expone el último día completo: el consumo total (con historial, utilizable en el panel de energía de Gladys) y los kWh de las tarifas noche, boost y día. Electric Ireland publica los datos con retraso, normalmente al día siguiente. La tarifa actual se calcula localmente con el reloj.

## Escenas y paneles

- **Disparador «Cambio de tarifa»**: se activa cuando cambia la tarifa (noche, boost, día); filtrable por la nueva tarifa.
- **Disparador «Nuevo consumo»**: se publicó un nuevo día; da la fecha y los kWh de cada tarifa.
- **Acción «Actualizar el consumo»**: lee la cuenta ahora y devuelve los kWh del último día y la tarifa actual.
- **Widget «Electric Ireland»**: tarifa actual, próximo cambio, consumo del último día y un botón de actualización.

## Límites

Electric Ireland no tiene API pública: la integración lee el portal del cliente, que puede cambiar sin aviso. Su contraseña la guarda Gladys y nunca se registra.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-electric-ireland/issues).
