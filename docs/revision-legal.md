# Para la revisión legal

Los textos de `/terminos` y `/privacidad` son borradores. Los escribió un asistente de IA, no un
abogado. **No abras la app al público sin que un abogado peruano los revise.** Lleva esta lista.

## Datos que faltan completar

Están en `src/lib/legal.ts` y aparecen entre corchetes en los textos.

- [ ] Razón social o nombre de la persona responsable
- [ ] RUC
- [ ] Domicilio
- [ ] Correo de contacto, para reclamos y pedidos sobre datos personales

## Preguntas para el abogado

**Datos personales (Ley 29733 y su reglamento, DS 016-2024-JUS)**

- [ ] ¿Basta con aceptar los textos al crear la cuenta, o hace falta una casilla aparte?
- [ ] Los datos se guardan en Brasil y pasan por servidores de otros países. ¿Qué hay que declarar?
- [ ] Las publicaciones se ven sin cuenta y pueden salir en Google, con el nombre, la foto y el distrito
      de quien vende. ¿Basta con avisarlo en la Política de privacidad?
- [ ] ¿Hay que inscribir la base de datos de usuarios antes de abrir?
- [ ] ¿Se puede pedir foto del DNI para el sello «Verificado», borrarla al terminar la revisión y
      guardar solo el resultado, la fecha y una marca irreversible del número?
- [ ] ¿Qué plazos se aplican para responder pedidos y para conservar datos de cuentas cerradas?
- [ ] Al borrar una cuenta se borra todo en ese momento, menos tres cosas: sus reclamos, la copia de un
      reporte hasta 30 días después de resolverlo y, si estaba suspendida, la marca de su DNI. ¿Hay que
      guardar más, o menos?
- [ ] Una foto borrada puede seguir un tiempo en el navegador de quien ya la había visto. ¿Hay que decirlo?

**Chats y avisos**

- [ ] Los chats se guardan mientras las dos personas tengan cuenta. Si una la cierra, el chat se borra para
      ambas. ¿Está bien, o hay que conservarlo un tiempo por si hay una denuncia?
- [ ] Un programa busca teléfonos y enlaces en los mensajes para mostrar un aviso. Nadie los lee. ¿Basta con
      decirlo en la Política de privacidad?
- [ ] El correo de «mensajes sin leer» viene activado, se apaga con un toque y muestra el último mensaje.
      ¿Hay que pedir permiso antes?

**Reportes y cuentas suspendidas**

- [ ] De un chat reportado, un administrador ve una copia de los últimos 30 mensajes. ¿Basta con decirlo en
      la Política de privacidad?
- [ ] A quien se le retira algo o se le suspende la cuenta se le dice el motivo, y puede pedir que lo
      revisemos en el Libro de Reclamaciones. ¿Es suficiente?

**Consumidor (Ley 29571)**

- [ ] ¿Qué responsabilidad tiene la plataforma en ventas entre personas, sin cobros ni comisiones?
- [ ] ¿Es válida la sección «Nuestra responsabilidad» como está escrita?
- [ ] ¿Qué se le debe exigir a quien vende de forma habitual?

**Libro de Reclamaciones ([Ley 32495](https://busquedas.elperuano.pe/dispositivo/NL/2457203-1/),
[DS 006-2014-PCM](https://busquedas.elperuano.pe/dispositivo/NL/1041477-1) y
[DS 101-2022-PCM](https://busquedas.elperuano.pe/dispositivo/NL/2095978-1))**

- [ ] Revisar el formulario y la copia que llega por correo. Está en `/libro-de-reclamaciones`, sin cuenta y
      con un enlace al pie de cada página.
- [ ] El plazo para responder se cuenta en 15 días hábiles, sin descontar feriados. ¿Está bien contado?
- [ ] ¿Hace falta un libro físico de respaldo, aunque no haya local?
- [ ] La copia por correo trae la hoja completa, con el número de documento. ¿Está bien, o conviene taparlo?
- [ ] Un mismo correo puede presentar hasta 5 hojas por día, para frenar a los robots. ¿Es válido?
- [ ] Se guarda cada hoja sin fecha de borrado. La ley pide dos años como mínimo: ¿cuál sería el máximo?
- [ ] Hay [un proyecto de reglamento nuevo](https://busquedas.elperuano.pe/dispositivo/NL/2536260-1), la RM
      244-2026-PCM. Hay que confirmar si ya se aprobó.

**Ropa usada**

- [ ] ¿Puede una persona vender por aquí la ropa y el calzado que ella misma usó? La
      [Ley 28514](https://peru.justia.com/federales/leyes/28514-may-20-2005/gdoc), de 2005, prohíbe
      importarlos usados para venderlos. Sobre venderlos dentro del país, la SUNAT ha dicho dos cosas:
      en [2007](https://www.sunat.gob.pe/legislacion/oficiosAd/2007/informes/i0382007.htm), que «no está
      prohibida»; en [2024](https://www.sunat.gob.pe/salaprensa/2024/julio/NotaPrensaN0502024.doc), que
      «está prohibida».
- [ ] ¿Hay que ponerle un límite a quien vende mucha ropa usada?
- [ ] En octubre de 2025 llegó al Congreso
      [un proyecto](https://api.congreso.gob.pe/spley-portal-service/archivo/MzM0NTMz/pdf) que prohibiría
      vender ropa y calzado usados con fines comerciales. Al 27 de diciembre de 2026 no encontramos que
      esté aprobado. Hay que confirmarlo.

**Productos**

- [ ] Revisar la lista de «Qué no se puede publicar».
- [ ] ¿Qué hacer con fotos copiadas de internet, o donde salen otras personas o menores de edad?
- [ ] ¿Qué hacer si la policía o la fiscalía pide datos de una cuenta?

## Cuando cambie el texto

Actualiza `VERSION_LEGAL` y `FECHA_LEGAL` en `src/lib/legal.ts`. Cada cuenta guarda qué versión
aceptó y cuándo.

Los textos prometen avisar en la app antes de un cambio importante. Ese aviso todavía no existe: hay que
construirlo antes del primer cambio.
