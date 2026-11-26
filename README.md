# Fideliza Digital

Programa de fidelidade com publicidade. Front-end React + Vite (PWA mobile-first), banco e login no Supabase, hospedagem na Netlify.
Identidade visual: Renova Aí. Um produto Ideia Pura.

## Rodar localmente
```
cp .env.example .env
npm install
npm run dev
```

## Publicar (Netlify)
1. Netlify > Add new site > Import from Git > `FaMaWebx/fideliza-digital`.
2. Build command `npm run build`, publish directory `dist` (já em `netlify.toml`).
3. Em Site configuration > Environment variables, crie `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` (valores em `.env.example`).
4. Domain management: adicione `www.fidelizadigital.com.br` e aponte o DNS no registro.br conforme a Netlify indicar.

## Supabase (Authentication)
- URL Configuration: Site URL `https://www.fidelizadigital.com.br`; Redirect URLs com o mesmo endereço e com a URL `*.netlify.app` da prévia.
- SMTP: usar o Resend (Authentication > Emails > SMTP) para os e-mails de confirmação.
- Master: depois de criar sua conta no site, promova-a no SQL Editor:
  `update public.perfis set papel = 'master' where user_id = (select id from auth.users where email = 'SEU_EMAIL');`

## Regras de negócio (todas no banco, via funções RPC)
`registrar_visita`, `gerar_codigo_visita`, `resgatar_voucher`, `meu_progresso`, `listar_clientes`,
`anuncios_do_estabelecimento`, `cadastrar_estabelecimento`, `master_definir_status`.
Código de visita: 6 dígitos, uso único, válido por 10 minutos, 1 visita por usuário por dia por local, 5 erros = bloqueio de 15 minutos.
