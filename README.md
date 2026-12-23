# PeruBaba

Marketplace peruano para comprar y vender cosas entre personas. El nombre es provisional.

**Estado:** fase A lista (base visual, registro y perfiles). Todavía no se puede publicar ni chatear.

## Probarla en tu laptop

Necesitas Node 22.12 o más nuevo. No hace falta crear cuentas ni configurar nada.

```powershell
npm install
```

```powershell
npm run demo
```

1. Abre <http://localhost:3000>.
2. Toca **Entrar** y escribe `rosa@demo.test`, que ya tiene perfil, o inventa un correo para empezar de cero.
3. El código llega al buzón de prueba: <http://127.0.0.1:54321/buzon>.

Los datos son de mentira y se borran al cerrar con `Ctrl + C`. Hay 10 personas de ejemplo en
`supabase/seed.sql`.

## Usarla con Supabase de verdad

Sigue [docs/guia-supabase.md](docs/guia-supabase.md) y luego corre `npm run dev`.

## Comandos

| Comando | Para qué |
| --- | --- |
| `npm run demo` | Abre la app con datos de prueba |
| `npm run dev` | Abre la app con tu proyecto de Supabase |
| `npm run revisar` | Revisa el código y corre las pruebas rápidas |
| `npm run test:e2e` | Recorre la app en Edge, en tamaño celular y escritorio |
| `npm run imagenes` | Redibuja íconos y la imagen de WhatsApp |

## Documentos

- [CLAUDE.md](CLAUDE.md): decisiones y convenciones
- [docs/encargo.md](docs/encargo.md): el pedido original
- [docs/revision-legal.md](docs/revision-legal.md): lo que debe ver un abogado antes de abrir
