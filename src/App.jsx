import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'

const SUPORTE_EMAIL = 'fama@ideiapura.com.br'
const SUPORTE_WA = 'https://wa.me/5511921065805'
const POLITICA_URL = 'https://www.internetsempreonline.com.br' // trocar pela página da política de privacidade

const ERROS = {
  codigo_invalido: 'código inválido ou expirado. peça um novo ao estabelecimento.',
  ja_visitou_hoje: 'você já registrou uma visita neste local hoje. volte amanhã!',
  muitas_tentativas: 'muitas tentativas incorretas. tente de novo em 15 minutos.',
  usuario_inexistente: 'cadastro não encontrado. saia e entre novamente.',
  selos_insuficientes: 'este cliente ainda não completou os selos.',
}

const Msg = ({ m }) => (m ? <p className={'msg' + (m.erro ? ' erro' : '')} role="status">{m.erro || m.ok}</p> : null)
const Campo = ({ rotulo, ...p }) => <label className="campo"><span>{rotulo}</span><input {...p} /></label>

/* ---------- moldura ---------- */
function Moldura({ children, sair }) {
  return (
    <div className="app">
      <header>
        <p className="subtitulo">programa de fidelidade</p>
        <h1 className="titulo">fideliza digital</h1>
        {sair && <button className="link" onClick={sair}>sair</button>}
      </header>
      <main>{children}</main>
      <footer>
        <p>suporte: <a href={`mailto:${SUPORTE_EMAIL}`}>{SUPORTE_EMAIL}</a> · <a href={SUPORTE_WA}>whatsapp</a></p>
        <p><a href="https://www.ideiapura.com.br" target="_blank" rel="noreferrer">Um produto Ideia Pura</a></p>
      </footer>
    </div>
  )
}

/* ---------- selos (círculos com publicidade ou logotipo do estabelecimento) ---------- */
function Circulos({ meta, selos, plano, logoUrl, ads = [] }) {
  return (
    <div className="circulos" role="img" aria-label={`${Math.min(selos, meta)} de ${meta} selos conquistados`}>
      {Array.from({ length: meta }, (_, i) => {
        const feito = i < selos
        const ad = plano === 'subsidiado' && ads.length ? ads[i % ads.length] : null
        const img = plano === 'pago' ? logoUrl : ad?.logo_url
        return (
          <div key={i} className={'circulo' + (feito ? ' feito' : '')} title={ad?.nome_local || ''}>
            {img ? <img src={img} alt="" /> : <span>{i + 1}</span>}
            {feito && <b className="ok">✓</b>}
          </div>
        )
      })}
    </div>
  )
}

/* ---------- login / cadastro ---------- */
function Entrar() {
  const [modo, setModo] = useState('entrar')
  const [f, setF] = useState({ nome: '', email: '', senha: '', lgpd: false })
  const [msg, setMsg] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  async function enviar(e) {
    e.preventDefault()
    setMsg(null)
    if (modo === 'cadastrar' && !f.lgpd) return setMsg({ erro: 'aceite a política de privacidade para continuar.' })
    setOcupado(true)
    if (modo === 'entrar') {
      const { error } = await supabase.auth.signInWithPassword({ email: f.email, password: f.senha })
      if (error) setMsg({ erro: 'e-mail ou senha incorretos.' })
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: f.email, password: f.senha,
        options: { data: { nome: f.nome, aceite_lgpd: 'true' } },
      })
      if (error) setMsg({ erro: error.message })
      else if (!data.session) setMsg({ ok: 'enviamos um e-mail. confirme para ativar sua conta.' })
    }
    setOcupado(false)
  }

  return (
    <form className="cartao" onSubmit={enviar}>
      <h2>{modo === 'entrar' ? 'entrar' : 'criar conta'}</h2>
      {modo === 'cadastrar' && <Campo rotulo="nome" value={f.nome} onChange={set('nome')} required autoComplete="name" />}
      <Campo rotulo="e-mail" type="email" value={f.email} onChange={set('email')} required autoComplete="email" />
      <Campo rotulo="senha" type="password" minLength={8} value={f.senha} onChange={set('senha')} required
        autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} />
      {modo === 'cadastrar' && (
        <label className="check">
          <input type="checkbox" checked={f.lgpd} onChange={set('lgpd')} />
          <span>li e aceito a <a href={POLITICA_URL} target="_blank" rel="noreferrer">política de privacidade</a>.</span>
        </label>
      )}
      <Msg m={msg} />
      <button className="botao" disabled={ocupado}>{modo === 'entrar' ? 'entrar' : 'cadastrar'}</button>{' '}
      <button type="button" className="link" onClick={() => { setMsg(null); setModo(modo === 'entrar' ? 'cadastrar' : 'entrar') }}>
        {modo === 'entrar' ? 'criar conta' : 'já tenho conta'}
      </button>
    </form>
  )
}

/* ---------- usuário: registrar visita ---------- */
function RegistrarVisita() {
  const [codigo, setCodigo] = useState('')
  const [res, setRes] = useState(null)
  const [ads, setAds] = useState([])
  const [ocupado, setOcupado] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setOcupado(true); setRes(null); setAds([])
    const { data, error } = await supabase.rpc('registrar_visita', { p_codigo: codigo })
    setOcupado(false)
    if (error || !data) return setRes({ ok: false, erro: 'falha_rede' })
    setRes(data)
    if (data.ok) {
      setCodigo('')
      const a = await supabase.rpc('anuncios_do_estabelecimento', { p_estabelecimento: data.estabelecimento_id })
      setAds(a.data ?? [])
    }
  }

  return (
    <>
      <form className="cartao" onSubmit={enviar}>
        <h2>registrar visita</h2>
        <p className="pequeno">digite o código de 6 dígitos informado pelo estabelecimento.</p>
        <input className="codigo-in" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} aria-label="código da visita"
          value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} required />
        <p><button className="botao" disabled={ocupado || codigo.length !== 6}>registrar</button></p>
        {res && !res.ok && <Msg m={{ erro: ERROS[res.erro] || 'não foi possível registrar. tente novamente.' }} />}
      </form>

      {res?.ok && (
        <div className="cartao">
          <h2>visita registrada!</h2>
          <p>{res.nome_local}: {Math.min(res.selos, res.meta)} de {res.meta} selos.</p>
          <Circulos meta={res.meta} selos={res.selos} plano={res.plano} logoUrl={res.logo_url} ads={ads} />
          {res.apto_resgate && <p className="msg">você completou os selos! mostre esta tela no balcão para resgatar seu benefício.</p>}
          {res.plano === 'subsidiado' && ads[0]?.link_desejado && (
            <p><span className="pequeno">publicidade</span><br />
              <a className="botao sec" href={ads[0].link_desejado} target="_blank" rel="noreferrer noopener">conheça {ads[0].nome_local}</a></p>
          )}
        </div>
      )}
    </>
  )
}

/* ---------- usuário: meus locais e progresso ---------- */
function MeusLocais() {
  const [locais, setLocais] = useState(null)
  useEffect(() => {
    (async () => {
      const { data } = await supabase.rpc('meu_progresso')
      const lista = await Promise.all((data ?? []).map(async (l) => {
        const a = await supabase.rpc('anuncios_do_estabelecimento', { p_estabelecimento: l.estabelecimento_id })
        return { ...l, ads: a.data ?? [] }
      }))
      setLocais(lista)
    })()
  }, [])
  if (!locais) return <p>carregando…</p>
  if (!locais.length) return <div className="cartao"><h2>meus locais</h2><p>você ainda não registrou nenhuma visita.</p></div>
  return locais.map((l) => (
    <div className="cartao" key={l.estabelecimento_id}>
      <h2>{l.nome_local}</h2>
      <Circulos meta={l.meta} selos={Number(l.selos)} plano={l.plano} logoUrl={l.logo_url} ads={l.ads} />
      <p className="pequeno">{Math.min(Number(l.selos), l.meta)} de {l.meta} selos · última visita {new Date(l.ultima_visita + 'T12:00:00').toLocaleDateString('pt-BR')}</p>
      {l.apto_resgate && <p className="msg">benefício disponível! mostre esta tela no balcão.</p>}
    </div>
  ))
}

/* ---------- estabelecimento: balcão (código + resgate) ---------- */
function Balcao({ locais, recarregar }) {
  const [idx, setIdx] = useState(0)
  const est = locais[idx].estabelecimentos
  const proprietario = locais[idx].funcao === 'Proprietario'
  const [cod, setCod] = useState(null)
  const [seg, setSeg] = useState(0)
  const [clientes, setClientes] = useState([])
  const [msg, setMsg] = useState(null)

  const listar = useCallback(async () => {
    const { data } = await supabase.rpc('listar_clientes', { p_estabelecimento: est.id })
    setClientes(data ?? [])
  }, [est.id])
  useEffect(() => { setCod(null); setMsg(null); listar() }, [listar])
  useEffect(() => {
    if (!cod) return
    const t = setInterval(() => setSeg(Math.max(0, Math.round((new Date(cod.valido_ate) - Date.now()) / 1000))), 1000)
    return () => clearInterval(t)
  }, [cod])

  async function gerar() {
    setMsg(null)
    const { data, error } = await supabase.rpc('gerar_codigo_visita', { p_estabelecimento: est.id })
    if (error || !data?.[0]) return setMsg({ erro: 'não foi possível gerar o código. o estabelecimento já foi aprovado?' })
    setCod(data[0])
    setSeg(Math.round((new Date(data[0].valido_ate) - Date.now()) / 1000))
  }
  async function resgatar(c) {
    const { data, error } = await supabase.rpc('resgatar_voucher', { p_usuario: c.usuario_id, p_estabelecimento: est.id })
    setMsg(error ? { erro: 'falha ao resgatar.' } : data.ok ? { ok: `benefício de ${c.nome} resgatado.` } : { erro: ERROS[data.erro] })
    listar()
  }
  async function salvarMeta(e) {
    e.preventDefault()
    const q = Number(new FormData(e.target).get('q'))
    const { error } = await supabase.from('estabelecimentos').update({ quantidade_visitas: q }).eq('id', est.id)
    setMsg(error ? { erro: 'valor inválido (de 1 a 20).' } : { ok: 'meta de selos atualizada.' })
    recarregar()
  }

  return (
    <>
      {locais.length > 1 && (
        <select value={idx} onChange={(e) => setIdx(Number(e.target.value))} aria-label="estabelecimento">
          {locais.map((l, i) => <option key={l.estabelecimento_id} value={i}>{l.estabelecimentos.nome_local}</option>)}
        </select>
      )}
      <div className="cartao">
        <h2>{est.nome_local}</h2>
        {est.status !== 'ativo'
          ? <p className="msg">cadastro {est.status === 'pendente' ? 'em análise' : 'suspenso'}. você poderá gerar códigos assim que for aprovado.</p>
          : <>
              <button className="botao" onClick={gerar}>gerar código de visita</button>
              {cod && <>
                <p className="codigo-gerado" aria-live="polite">{cod.codigo_gerado}</p>
                <p className="pequeno" style={{ textAlign: 'center' }}>{seg > 0 ? `vale por mais ${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}` : 'expirado. gere outro.'} · uso único</p>
              </>}
            </>}
        <Msg m={msg} />
      </div>

      <div className="cartao">
        <h2>clientes com selos</h2>
        {!clientes.length && <p className="pequeno">nenhum cliente com selos pendentes.</p>}
        {clientes.map((c) => (
          <div className="linha" key={c.usuario_id}>
            <span>{c.nome} · {Number(c.selos)} selos</span>
            {c.apto_resgate && <button className="botao" onClick={() => resgatar(c)}>resgatar</button>}
          </div>
        ))}
      </div>

      {proprietario && (
        <form className="cartao" onSubmit={salvarMeta}>
          <h2>meta de selos</h2>
          <Campo rotulo="visitas para ganhar o benefício (1 a 20)" name="q" type="number" min="1" max="20" defaultValue={est.quantidade_visitas} />
          <button className="botao sec">salvar</button>
        </form>
      )}
    </>
  )
}

/* ---------- cadastrar estabelecimento ---------- */
function NovoEstabelecimento({ aoCriar }) {
  const [msg, setMsg] = useState(null)
  async function enviar(e) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.target))
    const { error } = await supabase.rpc('cadastrar_estabelecimento', {
      p_nome_local: f.nome_local, p_nome_responsavel: f.responsavel, p_email: f.email,
      p_cidade: f.cidade || null, p_estado: f.estado || null, p_quantidade_visitas: Number(f.qtd),
    })
    if (error) return setMsg({ erro: 'não foi possível cadastrar. confira os dados.' })
    setMsg({ ok: 'cadastro enviado! aguarde a aprovação.' })
    aoCriar()
  }
  return (
    <form className="cartao" onSubmit={enviar}>
      <h2>cadastrar meu estabelecimento</h2>
      <Campo rotulo="nome do local" name="nome_local" required />
      <Campo rotulo="nome do responsável" name="responsavel" required />
      <Campo rotulo="e-mail do local" name="email" type="email" required />
      <Campo rotulo="cidade" name="cidade" />
      <Campo rotulo="estado (uf)" name="estado" maxLength={2} />
      <Campo rotulo="visitas para o benefício (1 a 20)" name="qtd" type="number" min="1" max="20" defaultValue="10" required />
      <Msg m={msg} />
      <button className="botao">enviar cadastro</button>
    </form>
  )
}

/* ---------- master ---------- */
function Master() {
  const [ests, setEsts] = useState([])
  const [pats, setPats] = useState([])
  const [msg, setMsg] = useState(null)
  const ler = useCallback(async () => {
    const [e, p] = await Promise.all([
      supabase.from('estabelecimentos').select('id,codigo_local,nome_local,status,plano').order('criado_em', { ascending: false }),
      supabase.from('patrocinadores').select('id,nome_local').order('criado_em', { ascending: false }),
    ])
    setEsts(e.data ?? []); setPats(p.data ?? [])
  }, [])
  useEffect(() => { ler() }, [ler])

  const definir = async (id, s) => { await supabase.rpc('master_definir_status', { p_estabelecimento: id, p_status: s }); ler() }
  async function novoPat(e) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.target))
    const { error } = await supabase.from('patrocinadores').insert({ nome_local: f.nome, link_desejado: f.link || null, logo_url: f.logo || null })
    setMsg(error ? { erro: error.message } : { ok: 'patrocinador criado.' })
    e.target.reset(); ler()
  }
  async function vincular(e) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.target))
    const { error } = await supabase.from('patrocinador_estabelecimento').insert({ patrocinador_id: f.p, estabelecimento_id: f.e })
    setMsg(error ? { erro: 'já vinculado ou inválido.' } : { ok: 'vinculado.' })
  }

  return (
    <>
      <div className="cartao">
        <h2>estabelecimentos</h2>
        {ests.map((s) => (
          <div className="linha" key={s.id}>
            <span>#{s.codigo_local} {s.nome_local}<br /><span className="pequeno">{s.status} · {s.plano}</span></span>
            {s.status === 'ativo'
              ? <button className="botao sec" onClick={() => definir(s.id, 'suspenso')}>suspender</button>
              : <button className="botao" onClick={() => definir(s.id, 'ativo')}>aprovar</button>}
          </div>
        ))}
      </div>
      <form className="cartao" onSubmit={novoPat}>
        <h2>novo patrocinador</h2>
        <Campo rotulo="nome" name="nome" required />
        <Campo rotulo="link da publicidade" name="link" type="url" />
        <Campo rotulo="url do logotipo" name="logo" type="url" />
        <button className="botao">criar</button>
      </form>
      {!!pats.length && !!ests.length && (
        <form className="cartao" onSubmit={vincular}>
          <h2>vincular patrocinador</h2>
          <select name="p" aria-label="patrocinador">{pats.map((p) => <option key={p.id} value={p.id}>{p.nome_local}</option>)}</select>
          <p />
          <select name="e" aria-label="estabelecimento">{ests.map((s) => <option key={s.id} value={s.id}>{s.nome_local}</option>)}</select>
          <p><button className="botao">vincular</button></p>
        </form>
      )}
      <Msg m={msg} />
    </>
  )
}

/* ---------- área logada ---------- */
function Logado({ user }) {
  const [ctx, setCtx] = useState(null)
  const [aba, setAba] = useState('visita')

  const carregar = useCallback(async () => {
    const [p, f] = await Promise.all([
      supabase.from('perfis').select('papel').eq('user_id', user.id).maybeSingle(),
      supabase.from('funcionarios')
        .select('estabelecimento_id,funcao,estabelecimentos(id,nome_local,status,quantidade_visitas,plano)')
        .eq('user_id', user.id),
    ])
    setCtx({ master: p.data?.papel === 'master', locais: f.data ?? [] })
  }, [user.id])
  useEffect(() => { carregar() }, [carregar])

  if (!ctx) return <p>carregando…</p>
  const abas = [['visita', 'registrar visita'], ['locais', 'meus locais']]
  abas.push(ctx.locais.length ? ['balcao', 'balcão'] : ['novo', 'sou estabelecimento'])
  if (ctx.master) abas.push(['master', 'master'])

  return (
    <>
      <nav aria-label="seções">
        {abas.map(([k, r]) => <button key={k} aria-current={aba === k} onClick={() => setAba(k)}>{r}</button>)}
      </nav>
      {aba === 'visita' && <RegistrarVisita />}
      {aba === 'locais' && <MeusLocais />}
      {aba === 'balcao' && ctx.locais.length > 0 && <Balcao locais={ctx.locais} recarregar={carregar} />}
      {aba === 'novo' && <NovoEstabelecimento aoCriar={() => { carregar(); setAba('balcao') }} />}
      {aba === 'master' && ctx.master && <Master />}
    </>
  )
}

export default function App() {
  const [sessao, setSessao] = useState(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSessao(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessao(s))
    return () => data.subscription.unsubscribe()
  }, [])

  return (
    <Moldura sair={sessao ? () => supabase.auth.signOut() : null}>
      {sessao === undefined ? <p>carregando…</p> : sessao ? <Logado user={sessao.user} /> : <Entrar />}
    </Moldura>
  )
}
