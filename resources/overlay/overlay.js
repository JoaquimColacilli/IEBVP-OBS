;(function () {
  var ov = document.getElementById('ov')
  var frame = document.querySelector('.frame')
  var el = {
    verse: document.getElementById('verse'),
    ref: document.getElementById('ref'),
    ver: document.getElementById('ver'),
    credit: document.getElementById('credit')
  }
  var OUT_MS = 300
  var SAMPLE = 'AÁEÉIÍOÓUÚÜÑñ¿?«»—0123456789'
  var FACES = [
    '400 72px Spectral',
    '400 28px "IBM Plex Sans"',
    '500 28px "IBM Plex Sans"',
    '600 28px "IBM Plex Sans"'
  ]
  var debug = location.search.indexOf('debug=1') >= 0
  var phase = 'hidden'
  var pending = null
  var chosen = null
  var revealAfterLeave = false
  var leaveTimer = null
  var reveals = 0

  function log(text) {
    if (debug) console.info('[overlay] ' + text)
  }

  function fit() {
    var scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080)
    var x = Math.max(0, (window.innerWidth - 1920 * scale) / 2)
    var y = Math.max(0, (window.innerHeight - 1080 * scale) / 2)
    frame.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')'
  }

  function warm() {
    if (!document.fonts || !document.fonts.load) return
    for (var index = 0; index < FACES.length; index++) {
      document.fonts.load(FACES[index], SAMPLE)
    }
  }

  function key(passage) {
    return passage ? passage.version + '|' + passage.reference + '|' + passage.html.length : ''
  }

  function render(passage) {
    var started = performance.now()
    ov.setAttribute('data-fit', passage.fit)
    el.verse.innerHTML = passage.html
    el.ref.textContent = passage.reference
    el.ver.textContent = passage.version
    el.credit.textContent = passage.credit
    log('render ' + passage.reference + ' ' + (performance.now() - started).toFixed(1) + ' ms')
  }

  function flush() {
    if (!pending) return false
    var passage = pending
    pending = null
    render(passage)
    return true
  }

  function cancelLeave() {
    if (leaveTimer) clearTimeout(leaveTimer)
    leaveTimer = null
  }

  function reveal() {
    cancelLeave()
    revealAfterLeave = false
    ov.classList.remove('is-leaving')
    ov.classList.add('is-visible')
    phase = 'visible'
    if (!debug) return
    var started = performance.now()
    requestAnimationFrame(function () {
      log('mostrar a cuadro ' + (performance.now() - started).toFixed(1) + ' ms')
    })
  }

  function revealNextFrame() {
    phase = 'revealing'
    var mine = ++reveals
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (phase === 'revealing' && mine === reveals) reveal()
      })
    })
  }

  function finishLeave() {
    leaveTimer = null
    ov.classList.remove('is-leaving')
    phase = 'hidden'
    var next = chosen
    chosen = null
    if (!revealAfterLeave) {
      if (!pending) pending = next
      flush()
      return
    }
    revealAfterLeave = false
    if (!next) {
      reveal()
      return
    }
    render(next)
    revealNextFrame()
  }

  function leave() {
    ov.classList.add('is-leaving')
    ov.classList.remove('is-visible')
    phase = 'leaving'
    cancelLeave()
    leaveTimer = setTimeout(finishLeave, OUT_MS)
  }

  function stage(passage) {
    if (!passage) return
    pending = passage
    if (phase === 'hidden') flush()
  }

  function show() {
    if (phase === 'hidden') {
      if (flush()) revealNextFrame()
      else reveal()
      return
    }
    if (phase === 'revealing') {
      if (flush()) revealNextFrame()
      return
    }
    if (phase === 'leaving') {
      if (pending) {
        chosen = pending
        pending = null
      }
      if (chosen) revealAfterLeave = true
      else reveal()
      return
    }
    if (!pending) return
    chosen = pending
    pending = null
    revealAfterLeave = true
    leave()
  }

  function hide() {
    revealAfterLeave = false
    if (phase === 'revealing') {
      phase = 'hidden'
      flush()
      return
    }
    if (phase === 'visible') leave()
  }

  function sync(message) {
    cancelLeave()
    revealAfterLeave = false
    chosen = null
    pending = message.passage
    flush()
    if (message.visible) {
      reveal()
    } else if (phase === 'visible') {
      leave()
    } else {
      ov.classList.remove('is-leaving')
      ov.classList.remove('is-visible')
      phase = 'hidden'
    }
    if (key(message.staged) !== key(message.passage)) stage(message.staged)
  }

  function applyLook(look) {
    if (!look || typeof look !== 'object') return
    var animate = phase !== 'hidden' && !document.hidden
    if (!animate) ov.classList.add('is-instant')
    if (look.comp === 'pantalla' || look.comp === 'velo' || look.comp === 'franja') {
      ov.setAttribute('data-comp', look.comp)
    }
    var vars = look.vars || {}
    for (var name in vars) {
      if (Object.prototype.hasOwnProperty.call(vars, name) && name.indexOf('--ov-') === 0) {
        ov.style.setProperty(name, String(vars[name]))
      }
    }
    if (!animate) {
      void ov.offsetWidth
      ov.classList.remove('is-instant')
    }
    log('apariencia ' + look.comp + (animate ? ' con fundido' : ' al instante'))
  }

  function apply(message) {
    if (message.type === 'estado') {
      applyLook(message.look)
      sync(message)
    }
    if (message.type === 'apariencia') applyLook(message.look)
    if (message.type === 'contenido') stage(message.passage)
    if (message.type === 'mostrar') show()
    if (message.type === 'ocultar') hide()
  }

  function connect() {
    var socket = new WebSocket(
      (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'
    )
    socket.addEventListener('open', function () {
      socket.send(
        JSON.stringify({
          type: 'hola',
          build: document.documentElement.getAttribute('data-build') || ''
        })
      )
    })
    socket.addEventListener('message', function (event) {
      try {
        apply(JSON.parse(event.data))
      } catch (error) {
        void error
      }
    })
    socket.addEventListener('close', function () {
      setTimeout(connect, 1000)
    })
    socket.addEventListener('error', function () {
      socket.close()
    })
  }

  window.addEventListener('resize', fit)
  fit()
  warm()
  connect()
})()
