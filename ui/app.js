;(() => {
  'use strict'
  const $ = (s) => document.querySelector(s)
  const all = (s) => document.querySelectorAll(s)
  const panel = $('#panel'),
    modal = $('#modal'),
    article = $('article')
  const online =
    (location.protocol === 'https:' || location.hostname === 'localhost') && !$('meta[name=offline]')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const disabledMotion = () => reduced.matches || document.body.classList.contains('paused')
  const paths = {
    hist: 'M3 4v6h6 M3.5 10a9 9 0 1 1 1.2 7 M12 7v5l3 2',
    help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9.4 9a2.65 2.65 0 1 1 4 2.3c-1 .6-1.4 1-1.4 2 M12 17h.01',
    server:
      'M5 3h14q2 0 2 2v4q0 1-2 1H5q-2 0-2-1V5q0-2 2-2ZM5 14h14q2 0 2 1v4q0 2-2 2H5q-2 0-2-2v-4q0-1 2-1Z M7 6.5h.6 M7 17.5h.6',
    folder: 'M3 7V5a1 1 0 0 1 1-1h5l3 3h8a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
    arrow: 'M4 12h16m-6-6 6 6-6 6',
    down: 'm6 9 6 6 6-6',
    right: 'm9 6 6 6-6 6',
    close: 'M6 6l12 12M6 18 18 6',
    eye: 'M2 12Q12-3 22 12Q12 27 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    compare: 'M4 4h6v16H4z M14 4h6v16h-6z',
    key: 'M14.2 14.1a6 6 0 1 0-4.3-4.3L2 17.7V22h4.3v-3h3v-3h3z M17 7h.01',
    dial: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M12 3v2m0 14v2M3 12h2m14 0h2',
    sub: 'M3 7h17l-4-4m5 14H4l4 4',
    fixed: 'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
    shield: 'M12 2 3.5 5.5V11q0 7.5 8.5 11 8.5-3.5 8.5-11V5.5L12 2Z M8.5 12l2.5 2.5 4.8-5',
    pause: 'M8 5v14M16 5v14',
    play: 'M6 4v16l13-8z',
    check: 'm5 12 4 4L19 6',
    spinner: 'M21 12a9 9 0 1 1-9-9',
    clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
    copy: 'M9 9h12v12H9z M6 15H3V3h12v3',
    reset: 'M4 4v6h6M4 10a8.5 8.5 0 1 1 1 7',
    car: 'M4 11l2-6h12l2 6m-16 0h16l2 3v5H2v-5z M5 19v2m14-2v2M6 15h2m8 0h2',
    mask: 'M3 10q0-8 9-8t9 8v4q0 8-9 8t-9-8Zm0 0h18m-18 5h18M8 12.5h1m6 0h1',
    Telegram:
      'M21.9 3.6C21 3 20 3.5 19 3.9L2.1 10.6c-1.7.7-1.6 1.6-.2 2l4.7 1.5 11.2-7c.5-.3.9-.1.5.3L9.2 15.7l-.4 4.8c.6 0 .9-.3 1.2-.6l2.6-2.5 5.2 3.8c.9.5 1.6.2 1.9-1.1L22.5 5c.1-.6-.1-1.1-.6-1.4Z',
    Discord:
      'M19.8 5.4a17 17 0 0 0-4.4-1.3L14.8 5.4a17 17 0 0 0-5.6 0l-.6-1.3a18 18 0 0 0-4.5 1.3C1.3 9.6.5 13.7.9 17.7a17.2 17.2 0 0 0 5.5 2.8L7.6 18.6l-1.8-.9.4-.4a13 13 0 0 0 11.6 0l.4.4-1.8.9 1.2 1.9a18.5 18.5 0 0 0 5.5-2.8c.5-4.9-.9-9-3.3-12.3ZM8.4 15.1a1.95 2.2 0 1 1 0-4.4 1.95 2.2 0 0 1 0 4.4Zm7.2 0a1.95 2.2 0 1 1 0-4.4 1.95 2.2 0 0 1 0 4.4Z',
    Nostr:
      'M21 5.4c-.1-1.6-1.6-2.8-3.1-2.4-2 .4-2.1 2.6-2.3 4.4-.3 3.4-1.1 4.1-2.6 3.7C8.7 7.8 6.4 8.8 1 11.8l2.3.7-1.8 1.2 2.8.4c.8 1.7 2 2.4 3.6 2.9l-1.4 4H10v-1.2H8.6l1.3-2.6 1-.1 1.5 3.9H16v-1.2h-2.1l-1.1-3.1c4-1.3 4.7-4.5 5-9.3L19 7l4 .4z'
  }
  function icon(name) {
    const fill = channels.includes(name) ? ' fill="currentColor" fill-rule="evenodd" stroke="none"' : ''
    return '<svg aria-hidden="true" viewBox="0 0 24 24"><path' + fill + ' d="' + paths[name] + '"/></svg>'
  }
  const modes = { key: 'GhostKey', dial: 'Ghost Dial', sub: 'Substituição', fixed: 'Senha fixa' }
  const channels = ['Telegram', 'Discord', 'Nostr']
  const services = ['NAS doméstico', 'Projetos']
  const version = (m) => (m === 'sub' ? '0.3' : m === 'fixed' ? '0.2' : '0.4')
  const ghost = () => mode === 'dial' || mode === 'key'
  const signedBy = () => (pass ? 'Passkey de teste' : 'Chave temporária')
  const verifier = () => (online && ghost() ? 'Servidor' : 'Nesta aba')
  const row = (name, value) =>
    '<div class="row"><span>' + name + '</span><strong>' + value + '</strong></div>'
  const btn = (text, action) =>
    '<button class="cta" data-act="' + action + '">' + text + icon('arrow') + '</button>'
  const link = (text, action, symbol) =>
    '<button type="button" class="link" data-act="' +
    action +
    '">' +
    (symbol ? icon(symbol) : '') +
    text +
    '</button>'
  const actions = (...items) => '<div class="actions">' + items.join('') + '</div>'
  const cancel = () => link('Cancelar pedido', 'cancel')
  const detail = (...items) => '<div class="detail">' + items.join('') + '</div>'
  const events = []
  let mode = 'key',
    service = services[0],
    channel = channels[0],
    pass = false,
    registered = null
  let ticket = '',
    draft = '',
    sequence = '',
    target = '',
    end = 0,
    timer,
    used = false
  let challenge = null,
    last = null,
    epoch = 0,
    busy = false,
    stage = 0,
    abort
  all('[data-i]').forEach((i) => (i.outerHTML = icon(i.dataset.i)))
  $('#host').textContent = online
    ? location.hostname === 'localhost'
      ? 'Servidor local'
      : 'Servidor'
    : 'Offline'
  $('#host').classList.toggle('offline', !online)
  for (let i = 0; i < 180; i++) {
    const long = i % 15 === 0,
      y = long ? 12 : i % 5 === 0 ? 8 : 4
    $('#ticks').insertAdjacentHTML(
      'beforeend',
      '<path class="' +
        (long ? 'long' : '') +
        '" transform="rotate(' +
        i * 2 +
        ' 250 250)" d="M250 36v' +
        y +
        '"/>'
    )
  }
  for (let i = 0; i < 4; i++) {
    $('#markers').insertAdjacentHTML(
      'beforeend',
      '<g transform="rotate(' +
        i * 90 +
        ' 250 250)"><circle cx="250" cy="28" r="3.1" class="spark"/><path d="M250 11v7"/><path d="M239 28.27q11-.54 22 0"/></g>'
    )
  }
  function log(label) {
    events.unshift([
      new Date().toLocaleTimeString('pt-BR'),
      label,
      channel + ' · ' + modes[mode] + ' · ' + service
    ])
    if (events.length > 40) events.pop()
  }
  function setBusy(value, label) {
    busy = value
    article.setAttribute('aria-busy', String(value))
    document.querySelectorAll('#panel button,#panel select,#digits button').forEach((b) => {
      if (value && !b.disabled) {
        b.disabled = true
        b.dataset.busy = '1'
      }
      if (!value && b.dataset.busy) {
        b.disabled = false
        delete b.dataset.busy
      }
    })
    if (label && $('.cta')) $('.cta').innerHTML = icon('spinner') + label
  }
  function tick() {
    const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000))
    if (!seconds) {
      used = true
      release()
      if (modal.open) modal.close()
      return fail('O prazo terminou. Solicite um novo código para continuar.', 'Código expirado')
    }
    const clock =
      String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')
    if ($('#time').textContent === clock) return
    $('#time').innerHTML = icon('clock') + clock
    $('#time').classList.toggle('urgent', seconds <= 10)
    $('#time').setAttribute('aria-label', seconds + ' segundos restantes')
    if (seconds === 10) $('#notice').textContent = 'Restam dez segundos.'
    $('#arc').setAttribute('stroke-dasharray', (ghost() ? seconds * 2 : seconds) + ' 120')
  }
  function view(n, title, desc, body, pic = 0, status = 'Aguardando solicitação') {
    const before = article.offsetHeight,
      first = !stage
    clearInterval(timer)
    stage = n
    setBusy(false)
    $('#digits').replaceChildren()
    $('#digits').hidden = true
    $('#dial').classList.remove('playing')
    document.body.dataset.tone = pic === 2 ? 'error' : pic ? 'success' : 'idle'
    $('#caption').textContent = modes[mode]
    $('#version').textContent = 'v' + version(mode)
    $('#state span').textContent = status
    all('#screen img').forEach((el, i) => {
      el.classList.toggle('on', i === pic)
      el.setAttribute('aria-hidden', String(i !== pic))
    })
    $('#arc').setAttribute('stroke-dasharray', (pic ? 120 : 0) + ' 120')
    all('.steps i').forEach((el, i) => el.classList.toggle('lit', i < n))
    $('#step').textContent = pic ? 'RESULTADO' : 'ETAPA 0' + n + ' / 03'
    $('#time').replaceChildren()
    $('#time').removeAttribute('aria-label')
    $('#time').classList.remove('urgent')
    panel.innerHTML = '<h1 id="title" tabindex="-1">' + title + '</h1><p>' + desc + '</p>' + body
    if (!first) {
      $('#title').focus({ preventScroll: true })
      if (!disabledMotion()) {
        article.getAnimations().forEach((a) => a.cancel())
        const after = article.offsetHeight
        if (before !== after)
          article.animate([{ height: before + 'px' }, { height: after + 'px' }], {
            duration: 330,
            easing: 'cubic-bezier(.2,.75,.25,1)'
          })
        panel.animate(
          [
            { opacity: 0.05, transform: 'translateY(8px)' },
            { opacity: 1, transform: 'none' }
          ],
          { duration: 320, easing: 'cubic-bezier(.22,.64,.28,1)' }
        )
      }
      if (innerWidth <= 860 && window.scrollY > 90)
        window.scrollTo({ top: 0, behavior: disabledMotion() ? 'instant' : 'smooth' })
    }
    if (n > 1 && !pic && !used) {
      timer = setInterval(tick, 250)
      tick()
    }
  }
  function choice(id, selected, options, act) {
    return (
      '<div role="group" aria-labelledby="' +
      id +
      '" class="grid ' +
      act +
      '">' +
      options
        .map(
          ([key, name]) =>
            '<button type="button" data-act="' +
            act +
            '" data-val="' +
            key +
            '" aria-pressed="' +
            (selected === key) +
            '">' +
            icon(key) +
            name +
            '</button>'
        )
        .join('') +
      '</div>'
    )
  }
  function signatureChoice() {
    $('#signature').innerHTML = ghost()
      ? '<button type="button" class="link" id="signoption" data-act="options">' +
        icon('fixed') +
        signedBy() +
        '<span>Alterar</span></button>'
      : link(mode === 'sub' ? 'Ver regras de substituição' : 'Ver senhas de teste', 'guide', 'help')
  }
  function chooseMode(m) {
    if (!Object.hasOwn(modes, m)) return
    mode = m
    all('.methods button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.val === mode)))
    $('#caption').textContent = modes[mode]
    $('#version').textContent = 'v' + version(mode)
    signatureChoice()
    if (!disabledMotion())
      $('.identity').animate(
        [
          { opacity: 0.3, transform: 'translateY(4px)' },
          { opacity: 1, transform: 'none' }
        ],
        { duration: 230 }
      )
  }
  function start() {
    release()
    ticket = draft = sequence = target = ''
    used = false
    end = 0
    view(
      1,
      'Solicitar acesso',
      'Selecione o método, o serviço e o canal de envio.',
      '<div class="label" id="method-label">Método de acesso</div>' +
        choice('method-label', mode, Object.entries(modes), 'methods') +
        '<label class="field-label" for="svc">Serviço</label><div class="field">' +
        icon(service === services[0] ? 'server' : 'folder') +
        '<select id="svc">' +
        services.map((s) => '<option' + (s === service ? ' selected' : '') + '>' + s + '</option>').join('') +
        '</select>' +
        icon('down') +
        '</div>' +
        '<div class="label" id="channel-label">Canal de envio</div>' +
        choice(
          'channel-label',
          channel,
          channels.map((c) => [c, c]),
          'channels'
        ) +
        btn('Solicitar código', 'issue') +
        '<div class="actions" id="signature"></div>'
    )
    $('#svc').onchange = (e) => {
      if (!services.includes(e.target.value)) return
      service = e.target.value
      $('.field svg').outerHTML = icon(service === services[0] ? 'server' : 'folder')
    }
    signatureChoice()
  }
  function show(title, body) {
    modal.innerHTML =
      '<div class="row dialog-head"><h2 id="dialog-title">' +
      title +
      '</h2><button class="close" data-act="close" aria-label="Fechar">' +
      icon('close') +
      '</button></div>' +
      body
    if (!modal.open) modal.showModal()
    modal.scrollTop = 0
    $('.close').focus({ preventScroll: true })
  }
  function historyView() {
    const list = events
      .map(
        ([time, label, context]) =>
          '<div class="line"><time>' +
          time +
          '</time><span><strong>' +
          label +
          '</strong><small>' +
          context +
          '</small></span></div>'
      )
      .join('')
    show(
      'Histórico',
      !list
        ? '<p>Nenhuma solicitação nesta aba.</p>'
        : '<p>Últimos eventos desta aba. Os códigos não ficam no histórico.</p>' +
            list +
            actions(link('Limpar histórico', 'clear'))
    )
  }
  function compare() {
    const options = {
      key: 'Escolha a rota e assine o pedido.',
      dial: 'Selecione três números antes de assinar.',
      sub: 'Substitua cinco símbolos no código.',
      fixed: 'Informe o código e uma senha de teste.'
    }
    const interactive = stage === 1 && !busy
    const tag = interactive ? 'button' : 'div'
    show(
      'Comparar métodos',
      '<p>' +
        (interactive
          ? 'Escolha um método para usar na simulação.'
          : 'Finalize o pedido para trocar de método.') +
        '</p>' +
        Object.entries(modes)
          .map(
            ([m, name]) =>
              '<' +
              tag +
              ' class="line" ' +
              (interactive ? 'data-act="select" data-val="' + m + '"' : '') +
              '>' +
              icon(m) +
              '<span><strong class="' +
              (m === mode ? 'chosen' : '') +
              '">' +
              name +
              '</strong> · v' +
              version(m) +
              ' · ' +
              (version(m) === '0.4' ? 60 : 120) +
              ' s<small>' +
              options[m] +
              '</small></span>' +
              (m === mode ? icon('check') : interactive ? icon('right') : '') +
              '</' +
              tag +
              '>'
          )
          .join('') +
        '<p class="hint">GhostKey e Ghost Dial usam assinatura digital. Os outros métodos são validados apenas nesta aba.</p>'
    )
  }
  function guide() {
    const help = {
      key: 'Abra o GhostKey, escolha a rota e confirme a assinatura. Para simular uma recusa, use “Testar prova inválida”.',
      dial: 'Toque nos três números do mostrador ou use as teclas de 1 a 8. A sequência só seleciona a rota. Depois, assine o pedido.',
      sub: 'Edite apenas os cinco símbolos destacados. Nas duas rotas, troque # por J, * por A, % por D e $ por S. Use os atalhos ou edite à mão.',
      fixed:
        'Mantenha o código recebido e digite uma das senhas fictícias abaixo. Nunca informe uma senha real.'
    }
    const examples = {
      key: ['Principal', 'Alternativa'],
      dial: ['Ordem direta', 'Ordem inversa'],
      sub: ['Apagar !', 'Trocar ! por ?'],
      fixed: ['garagem', 'ninja']
    }
    show(
      'Como testar ' + modes[mode],
      '<p>Solicite um código e confira a mensagem simulada. ' +
        help[mode] +
        '</p>' +
        '<div class="sample">' +
        row('Carro · principal', examples[mode][0]) +
        row('Ninja · alternativa', examples[mode][1]) +
        '</div>' +
        (mode === 'sub'
          ? '<code>L1.a!b#c*d%e$</code><p class="hint">Principal · L1.abJcAdDeS<br>Alternativa · L1.a?bJcAdDeS</p>'
          : '') +
        '<p>O pedido vale por ' +
        (ghost() ? 60 : 120) +
        ' segundos. O primeiro acerto encerra as duas rotas. Para experimentar a outra, faça um novo pedido.</p>' +
        '<p class="hint">Este laboratório usa dados fictícios. Nenhuma mensagem é enviada e nenhum arquivo real é acessado.</p>'
    )
  }
  function technical() {
    if (!challenge) return
    show(
      'Detalhes do pedido',
      '<p>Identificador completo</p><code>' +
        challenge.id +
        '</code>' +
        detail(
          row('Serviço', service),
          row('Operação', 'Listar arquivos'),
          row('Canal simulado', channel),
          row('Assinatura', pass ? 'WebAuthn ES256' : 'ECDSA P-256'),
          row('Validação', verifier()),
          row('Validade', '60 segundos')
        ) +
        '<p class="hint">Cada rota tem um desafio vinculado a este pedido. O código curto é apenas uma referência visual.</p>'
    )
  }
  function options() {
    show(
      'Assinatura de teste',
      '<p>A chave temporária é criada a cada pedido e descartada ao final. Cada rota tem uma chave diferente.</p>' +
        (online
          ? '<p>A passkey de teste cria uma credencial no dispositivo que pode ser sincronizada e continuar salva depois de fechar a aba. As duas rotas usam a mesma credencial.</p>'
          : '<p class="hint">Para usar uma passkey, inicie o servidor local e abra o Limiar em localhost.</p>') +
        btn('Usar chave temporária', 'temporary') +
        (online
          ? actions(link(registered ? 'Usar passkey cadastrada' : 'Criar passkey de teste', 'enroll'))
          : '')
    )
  }
  const b64 = (a) =>
    btoa(String.fromCharCode(...new Uint8Array(a)))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replaceAll('=', '')
  const dec = (s) =>
    Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
  const fresh = () => crypto.getRandomValues(new Uint8Array(32))
  const alg = { name: 'ECDSA', hash: 'SHA-256' }
  async function enroll() {
    if (!online || !window.PublicKeyCredential || !navigator.credentials) {
      return show('Passkey indisponível', '<p>Use um navegador compatível ou a chave temporária.</p>')
    }
    modal.close()
    if (registered) {
      pass = true
      signatureChoice()
      return $('#signoption').focus()
    }
    const label = 'Teste LIMIAR ' + b64(fresh()).slice(0, 5)
    setBusy(true, 'Aguardando dispositivo')
    try {
      const c = await navigator.credentials.create({
        publicKey: {
          rp: { name: 'LIMIAR • Laboratório' },
          user: { id: fresh(), name: label, displayName: label },
          challenge: fresh(),
          pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
          authenticatorSelection: { userVerification: 'required', residentKey: 'discouraged' },
          timeout: 60000,
          attestation: 'none'
        }
      })
      const pk = c.response.getPublicKey()
      if (!pk || c.response.getPublicKeyAlgorithm() !== -7) throw Error()
      registered = { id: c.rawId, key: b64(pk) }
      pass = true
    } catch {
      show(
        'Cadastro não concluído',
        '<p>O dispositivo não confirmou a passkey. Tente novamente ou use a chave temporária.</p>'
      )
    } finally {
      start()
      if (!modal.open) $('#signoption').focus()
    }
  }
  async function api(obj, signal) {
    const r = await fetch('/ghost', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(obj),
      signal,
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      keepalive: obj.action === 'cancel'
    })
    const result = await r.json()
    if (!r.ok && !['invalid', 'expired', 'limit'].includes(result.error)) throw Error()
    return result
  }
  function release() {
    epoch++
    abort?.abort()
    clearInterval(timer)
    challenge = last = null
    busy = false
  }
  async function cancelRequest() {
    if (busy) return
    const ctx = challenge
    release()
    let confirmed = true
    if (online && ctx && !used) {
      setBusy(true, 'Cancelando')
      try {
        const result = await api(
          { action: 'cancel', id: ctx.id, challenge: ctx.challenges[0] },
          AbortSignal.timeout(5000)
        )
        confirmed = result.cancelled === true || result.error === 'expired'
      } catch {
        confirmed = false
      }
    }
    log(confirmed ? 'Pedido cancelado' : 'Cancelamento local')
    start()
    if (!confirmed)
      show(
        'Cancelamento local',
        '<p>A aba descartou o pedido, mas o servidor não confirmou o cancelamento. O prazo original continua valendo no servidor.</p>'
      )
  }
  function fail(reason, title = 'Acesso recusado') {
    log(title)
    const retry = !used && Date.now() < end
    view(
      3,
      title,
      reason,
      retry ? btn('Tentar novamente', 'auth') + actions(cancel()) : btn('Nova solicitação', 'start'),
      2,
      'Acesso bloqueado'
    )
    if (retry) {
      timer = setInterval(tick, 250)
      tick()
    }
  }
  function success(route) {
    used = true
    log('Acesso autorizado')
    view(
      3,
      'Acesso autorizado',
      service + ' · Listagem simulada. O código foi consumido para as duas rotas.',
      detail(
        row('Rota', route ? 'Alternativa · Ninja' : 'Principal · Carro'),
        row('Método', modes[mode]),
        row('Verificação', verifier())
      ) +
        btn('Nova solicitação', 'start') +
        actions(link('Testar reutilização', 'replay', 'reset')),
      route ? 3 : 1,
      'Sessão simulada'
    )
  }
  async function issue() {
    if (busy) return
    if (!ghost()) return issueLegacy()
    release()
    const stamp = epoch
    setBusy(true, 'Gerando pedido')
    try {
      const pairs = pass
        ? []
        : await Promise.all(
            [0, 1].map(() =>
              crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify'])
            )
          )
      const keys = pass
        ? [registered.key, registered.key]
        : await Promise.all(pairs.map(async (p) => b64(await crypto.subtle.exportKey('spki', p.publicKey))))
      const req = { action: 'issue', mode, channel, service, keys, auth: pass }
      let res
      const t = Date.now()
      if (online) res = await api(req, AbortSignal.timeout(8000))
      else {
        const id = b64(fresh()),
          expires = t + 60000
        const challenges = await Promise.all(
          [0, 1].map(async (i) =>
            b64(
              await crypto.subtle.digest(
                'SHA-256',
                new TextEncoder().encode(JSON.stringify([req, id, expires, 'listar', i]))
              )
            )
          )
        )
        res = { id, challenges, expires }
      }
      if (stamp !== epoch) return
      if (res.error === 'limit') {
        start()
        return show('Muitos pedidos', '<p>Aguarde um minuto e solicite outro código.</p>')
      }
      const token = (s) => typeof s === 'string' && /^[a-zA-Z0-9_-]{43}$/.test(s)
      if (
        !token(res.id) ||
        !Array.isArray(res.challenges) ||
        res.challenges.length !== 2 ||
        !res.challenges.every(token)
      )
        throw Error()
      challenge = { ...res, pairs }
      end = t + 60000
      used = false
      ticket = 'G4.' + res.id.slice(0, 16).match(/.{4}/g).join('·')
      target = ''
      while (target.length < 3) {
        const n = String(1 + (fresh()[0] % 8))
        if (!target.includes(n)) target += n
      }
      log('Pedido emitido')
      view(
        2,
        'Confirmar pedido',
        channel + ' · Mensagem simulada',
        '<code class="ticket">' +
          ticket +
          '</code>' +
          detail(
            row('Serviço', service),
            row('Operação', 'Listar arquivos'),
            row('Validação', verifier()),
            row('Assinatura', signedBy())
          ) +
          btn('Abrir ' + modes[mode], 'auth') +
          actions(link('Detalhes técnicos', 'technical'), cancel()),
        0,
        'Pedido emitido'
      )
    } catch {
      if (stamp !== epoch) return
      start()
      show(
        'Pedido indisponível',
        '<p>Confira a conexão e o suporte do navegador à assinatura digital. Nenhum acesso foi liberado.</p>'
      )
    }
  }
  function authorize() {
    if (!challenge || used) return
    const dial = mode === 'dial'
    sequence = dial ? '' : '0'
    view(
      3,
      modes[mode],
      service + ' · Listar arquivos',
      (dial
        ? '<div class="sequence" id="target">' +
          target.split('').join(' · ') +
          '</div>' +
          '<p>Use o mostrador ou o teclado. A ordem direta abre o carro e a inversa abre o ninja.</p>' +
          '<div class="row typed"><span id="typed" aria-live="polite"></span>' +
          link('Limpar', 'resetDial', 'reset') +
          '</div>'
        : '<div class="label" id="route-label">Rota de acesso</div><div class="grid" id="routes" role="group" aria-labelledby="route-label">' +
          '<button aria-pressed="true" data-act="route" data-val="0">' +
          icon('car') +
          'Principal</button>' +
          '<button aria-pressed="false" data-act="route" data-val="1">' +
          icon('mask') +
          'Alternativa</button></div>' +
          '<p class="hint">A rota principal abre o carro. A alternativa abre o ninja.</p>') +
        btn(pass ? 'Confirmar com passkey' : 'Assinar e confirmar', 'sign') +
        actions(link('Testar prova inválida', 'invalid'), cancel()),
      0,
      'Aguardando assinatura'
    )
    if (!dial || !challenge || used) return
    $('#dial').classList.add('playing')
    $('#digits').hidden = false
    for (let i = 0; i < 8; i++) {
      const b = document.createElement('button')
      b.textContent = b.dataset.val = String(i + 1)
      b.dataset.act = 'digit'
      b.style.left = 50 + 37 * Math.sin((i * Math.PI) / 4) + '%'
      b.style.top = 50 - 37 * Math.cos((i * Math.PI) / 4) + '%'
      $('#digits').append(b)
    }
    paint()
    if ($('#title').matches(':focus-visible')) $('#digits button').focus({ preventScroll: true })
  }
  function paint() {
    $('#typed').textContent = sequence.padEnd(3, '–').split('').join(' ')
    all('#digits button').forEach((b) => b.classList.toggle('active', sequence.includes(b.textContent)))
    $('#panel .cta').disabled = sequence.length !== 3
  }
  function hit(n) {
    if (sequence.length < 3 && !busy) {
      sequence += n
      paint()
    }
  }
  document.addEventListener('keydown', (e) => {
    if ($('#digits').hidden || modal.open || busy || e.ctrlKey || e.altKey || e.metaKey) return
    if (e.key === 'Backspace') {
      e.preventDefault()
      sequence = sequence.slice(0, -1)
      paint()
    } else if (/^[1-8]$/.test(e.key) && !e.repeat) hit(e.key)
  })
  async function redeem(item, ctx, signal) {
    if (online) return api(item, signal)
    if (used || Date.now() >= end) return { error: 'expired' }
    const ok = await crypto.subtle.verify(
      alg,
      ctx.pairs[item.route].publicKey,
      dec(item.proof.sig),
      dec(ctx.challenges[item.route])
    )
    return ok ? { route: item.route, service } : { error: 'invalid' }
  }
  async function sign(invalid = false, replay = false) {
    if (busy || !challenge) return
    const stamp = epoch,
      ctx = challenge
    const r =
      mode === 'dial'
        ? sequence === target
          ? 0
          : sequence === target.split('').reverse().join('')
            ? 1
            : -1
        : +sequence
    if (!replay && !invalid && r < 0) return fail('Sequência incorreta. Confira a ordem no mostrador.')
    const route = Math.max(0, r)
    abort = new AbortController()
    setBusy(true, 'Verificando')
    try {
      let item = last
      if (!replay) {
        const data = dec(ctx.challenges[route])
        let proof
        if (invalid) proof = { sig: b64(new Uint8Array(64)) }
        else if (pass) {
          const a = await navigator.credentials.get({
            signal: abort.signal,
            publicKey: {
              challenge: data,
              userVerification: 'required',
              allowCredentials: [{ type: 'public-key', id: registered.id }],
              timeout: Math.max(1, end - Date.now())
            }
          })
          if (b64(a.rawId) !== b64(registered.id)) throw Error()
          proof = {
            sig: b64(a.response.signature),
            client: b64(a.response.clientDataJSON),
            auth: b64(a.response.authenticatorData)
          }
        } else proof = { sig: b64(await crypto.subtle.sign(alg, ctx.pairs[route].privateKey, data)) }
        item = { action: 'verify', proof, id: ctx.id, route }
      }
      if (stamp !== epoch || !item) return
      if (!replay && Date.now() >= end) return tick()
      const result = await redeem(item, ctx, AbortSignal.any([abort.signal, AbortSignal.timeout(8000)]))
      if (stamp !== epoch) return
      if (result.error === 'expired' || Date.now() >= end) {
        used = true
        release()
        return fail('Código já utilizado ou expirado. Solicite um novo pedido.')
      }
      if (result.error || result.route !== item.route || result.service !== service || replay || invalid) {
        return fail('Assinatura recusada. Nenhum acesso foi liberado.')
      }
      last = item
      ctx.pairs = []
      success(result.route)
    } catch {
      if (stamp === epoch) fail('A operação não foi confirmada. Confira o autenticador e a conexão.')
    } finally {
      if (stamp === epoch) setBusy(false)
    }
  }
  const rules = { '#': 'J', '*': 'A', '%': 'D', $: 'S' }
  function decorate(raw) {
    const positions = new Set()
    while (positions.size < 5) positions.add(4 + (fresh()[0] % (raw.length - 4)))
    let result = raw
    Array.from(positions)
      .map((pos, i) => [pos, '!#*%$'[i]])
      .sort((a, b) => b[0] - a[0])
      .forEach(([pos, sym]) => {
        result = result.slice(0, pos) + sym + result.slice(pos)
      })
    return result
  }
  const transform = (code, alt) => code.replace(/[!#*%$]/g, (s) => (s === '!' ? (alt ? '?' : '') : rules[s]))
  const highlight = (code) => code.replace(/[!#*%$]/g, (s) => '<mark>' + s + '</mark>')
  function issueLegacy() {
    if (ticket && !used && end > Date.now()) log('Código revogado')
    ticket = 'L1.' + b64(fresh())
    if (mode === 'sub') ticket = decorate(ticket)
    draft = ticket
    used = false
    end = Date.now() + 120000
    log('Código emitido')
    view(
      2,
      'Código recebido',
      'Mensagem simulada do ' + channel + ' para ' + service + '.',
      '<div class="row label"><span>' +
        channel +
        '</span>' +
        link('Copiar código', 'copy', 'copy') +
        '</div><code>' +
        highlight(ticket) +
        '</code>' +
        btn(mode === 'sub' ? 'Editar resposta' : 'Usar este código', 'auth') +
        actions(link('Gerar outro código', 'issue'), cancel()),
      0,
      'Código disponível'
    )
  }
  function updateDraft() {
    draft = $('#answer').value
    all('.rules button').forEach((b) => (b.disabled = !draft.includes(b.dataset.symbol)))
  }
  function editor() {
    const keys = [['!', ''], ['!', '?'], ...Object.entries(rules)]
    view(
      3,
      used ? 'Testar reutilização' : 'Editar resposta',
      used
        ? 'Tente a outra resposta com o mesmo código.'
        : 'Edite o código ou use os atalhos de substituição.',
      '<div class="label">Original · ' +
        channel +
        link('Ver regras', 'guide') +
        '</div><code>' +
        highlight(ticket) +
        '</code>' +
        '<div class="label"><label for="answer">Sua resposta</label>' +
        link('Restaurar original', 'restore') +
        '</div>' +
        '<textarea id="answer" rows="2" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="120"></textarea>' +
        '<div class="grid rules">' +
        keys
          .map(
            ([sym, v]) =>
              '<button data-act="swap" data-symbol="' +
              sym +
              '" data-val="' +
              v +
              '"><b>' +
              sym +
              '</b> → ' +
              (v || 'apagar') +
              '</button>'
          )
          .join('') +
        '</div>' +
        btn('Validar resposta', 'verify') +
        actions(used ? link('Nova solicitação', 'start') : cancel()),
      0,
      used ? 'Teste de reutilização' : 'Aguardando validação'
    )
    if (!$('#answer')) return
    $('#answer').value = draft
    $('#answer').oninput = updateDraft
    updateDraft()
  }
  function auth() {
    if (!used && Date.now() >= end) return tick()
    if (ghost()) return authorize()
    if (mode === 'sub') return editor()
    view(
      3,
      'Validar acesso',
      service + ' · ' + channel,
      '<form><label for="token" class="field-label">Código recebido</label><div class="field"><input id="token" autocomplete="off" spellcheck="false" maxlength="120"></div>' +
        '<div class="label"><label for="pwd">Senha de teste</label>' +
        link('Ver exemplos', 'guide') +
        '</div>' +
        '<div class="field">' +
        icon('fixed') +
        '<input id="pwd" type="password" required placeholder="Use uma senha fictícia" autocomplete="off" maxlength="64">' +
        '<button aria-label="Mostrar senha" class="link" type="button" data-act="eye">' +
        icon('eye') +
        '</button></div>' +
        '<button class="cta">Validar acesso ' +
        icon('arrow') +
        '</button></form>' +
        actions(cancel()),
      0,
      'Aguardando validação'
    )
    if (!$('#token')) return
    $('#token').value = ticket
    $('form').onsubmit = (e) => {
      e.preventDefault()
      verify()
    }
  }
  function verify() {
    if (used) return fail('Este código já foi utilizado. As duas respostas estão invalidadas.')
    if (Date.now() >= end) return tick()
    const sub = mode === 'sub'
    if (!sub && $('#token').value.trim() !== ticket)
      return fail('O código informado não corresponde ao pedido.')
    const input = sub ? $('#answer').value : $('#pwd').value
    const normal = sub ? transform(ticket, false) : 'garagem',
      alternative = sub ? transform(ticket, true) : 'ninja'
    if (input !== normal && input !== alternative)
      return fail(
        sub
          ? 'Confira as cinco substituições. Mantenha o restante do código intacto.'
          : 'Senha de teste incorreta. Tente novamente enquanto o código estiver válido.'
      )
    success(input === normal ? 0 : 1)
  }
  async function copyCode(b) {
    const code = $('code')
    try {
      await navigator.clipboard.writeText(ticket)
      b.textContent = 'Copiado'
    } catch {
      if (!code.isConnected) return
      getSelection().selectAllChildren(code)
      b.textContent = 'Seleção pronta'
    }
    $('#notice').textContent = b.textContent
  }
  function motion() {
    const paused = document.body.classList.toggle('paused')
    const label = paused ? 'Retomar animação' : 'Pausar animação'
    $('#motion').title = label
    $('#motion').setAttribute('aria-label', label)
    $('#motion').innerHTML = icon(paused ? 'play' : 'pause')
    document.dispatchEvent(new Event('motionchange'))
  }
  function motionControl() {
    $('#motion').hidden = reduced.matches
  }
  motionControl()
  reduced.addEventListener('change', motionControl)
  const handlers = {
    motion,
    compare,
    guide,
    technical,
    options,
    enroll,
    issue,
    auth,
    verify,
    start,
    history: historyView,
    clear: () => {
      events.length = 0
      historyView()
    },
    close: () => modal.close(),
    temporary: () => {
      pass = false
      modal.close()
      signatureChoice()
      $('#signoption').focus()
    },
    select: (_, v) => {
      if (!busy && stage === 1) chooseMode(v)
      modal.close()
    },
    methods: (_, v) => chooseMode(v),
    channels: (b, v) => {
      if (!channels.includes(v)) return
      channel = v
      all('.channels button').forEach((el) => el.setAttribute('aria-pressed', String(el === b)))
    },
    route: (b, v) => {
      sequence = v
      all('#routes button').forEach((el) => el.setAttribute('aria-pressed', String(el === b)))
    },
    sign: () => sign(),
    invalid: () => sign(true),
    digit: (_, v) => hit(v),
    resetDial: () => {
      sequence = ''
      paint()
    },
    cancel: cancelRequest,
    replay: () => {
      if (ghost()) return sign(false, true)
      if (mode === 'sub') {
        draft = ticket
        return editor()
      }
      verify()
    },
    copy: copyCode,
    restore: () => {
      $('#answer').value = ticket
      updateDraft()
    },
    swap: (b, v) => {
      const a = $('#answer')
      a.value = a.value.replace(b.dataset.symbol, () => v)
      updateDraft()
    },
    eye: (b) => {
      const p = $('#pwd')
      p.type = p.type === 'password' ? 'text' : 'password'
      b.setAttribute('aria-label', p.type === 'password' ? 'Mostrar senha' : 'Ocultar senha')
    }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]')
    if (!b || b.disabled) return
    handlers[b.dataset.act](b, b.dataset.val)
  })
  modal.addEventListener('click', (e) => {
    if (e.target !== modal) return
    const r = modal.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close()
  })
  window.addEventListener('pagehide', () => {
    if (online && challenge && !used)
      api({ action: 'cancel', id: challenge.id, challenge: challenge.challenges[0] }).catch(() => {})
    release()
  })
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      modal.close()
      start()
    }
  })
  start()
})()
