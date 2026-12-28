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

**Chats y avisos**

- [ ] Los chats se guardan mientras las dos personas tengan cuenta. Si una la cierra, el chat se borra para
      ambas. ¿Está bien, o hay que conservarlo un tiempo por si hay una denuncia?
- [ ] Un programa busca teléfonos y enlaces en los mensajes para mostrar un aviso. Nadie los lee. ¿Basta con
      decirlo en la Política de privacidad?
- [ ] El correo de «mensajes sin leer» viene activado, se apaga con un toque y muestra el último mensaje.
      ¿Hay que pedir permiso antes?

**Consumidor (Ley 29571 y Libro de Reclamaciones)**

- [ ] ¿Qué responsabilidad tiene la plataforma en ventas entre personas, sin cobros ni comisiones?
- [ ] ¿Es válida la sección «Nuestra responsabilidad» como está escrita?
- [ ] ¿Qué se le debe exigir a quien vende de forma habitual?
- [ ] Libro de Reclamaciones virtual (Ley 32495, DS 006-2014-PCM): se construye en la fase E.
      Revisar el formulario antes de abrir.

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
