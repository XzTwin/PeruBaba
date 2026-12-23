/**
 * Facebook, Instagram o TikTok abren los enlaces en su propio navegador. Google
 * no permite entrar desde ahí, así que se ofrece solo el código por correo.
 */
export function esNavegadorIntegrado(userAgent: string) {
  return /FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|Bytedance|Twitter|LinkedInApp|Snapchat|Pinterest|; wv\)/i.test(
    userAgent,
  );
}
