window.__ModuleLoader__.load({
  id: '@ainlee/dsh-webui-restart',
  factory: (require) => {
    const module = { exports: {} }
    const exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const { createElement: h, Fragment, useEffect, useRef, useState } = React

    const SLOT = 'sidebar.footer.action'
    const STYLE_ID = 'dsh-webui-restart-style'
    const STATUS_URL = '/dsh-webui-restart/api/status'
    const RESTART_URL = '/dsh-webui-restart/api/restart'
    const CANCEL_URL = '/dsh-webui-restart/api/cancel'
    const POLL_MS = 1500

    const MESSAGES = {
      en: {
        action: 'Restart Web UI',
        title: 'Restart Web UI service',
        description: 'This restarts the DSH Web UI process. Active agent runs and background jobs may be interrupted. Unsaved work should be saved first.',
        confirm: 'Restart now',
        cancel: 'Cancel',
        scheduled: 'Restarting...',
        scheduledHint: 'The Web UI is restarting. This page may disconnect briefly and recover after reload.',
        cancelRestart: 'Keep running',
        failed: 'Failed to restart Web UI: {message}',
        cancelled: 'Restart cancelled.',
        remoteLabel: 'Restart',
      },
      zh: {
        action: '重啟 Web UI',
        title: '重啟 Web UI 服務',
        description: '這會重啟 DSH Web UI 程序。進行中的 agent 回合與背景工作可能會中斷，請先保存未保存的內容。',
        confirm: '立即重啟',
        cancel: '取消',
        scheduled: '重啟中...',
        scheduledHint: 'Web UI 正在重啟。此頁面可能會短暫斷線，重載後恢復。',
        cancelRestart: '保持運行',
        failed: '重啟 Web UI 失敗：{message}',
        cancelled: '已取消重啟。',
        remoteLabel: '重啟',
      },
    }

    function detectLang() {
      const lang = String(globalThis.document?.documentElement?.lang || globalThis.navigator?.language || '').toLowerCase()
      return lang.startsWith('zh') ? 'zh' : 'en'
    }

    function t(key, vars) {
      const lang = detectLang()
      let text = (MESSAGES[lang] && MESSAGES[lang][key]) || MESSAGES.en[key] || key
      if (vars) for (const [k, v] of Object.entries(vars)) text = text.replaceAll('{' + k + '}', String(v))
      return text
    }

    function installStyle() {
      if (globalThis.document?.getElementById(STYLE_ID)) return
      const style = globalThis.document.createElement('style')
      style.id = STYLE_ID
      style.textContent = [
        '.dshWebuiRestartEntry{box-sizing:border-box;flex:none;width:36px;min-width:36px;display:block;margin:4px 2px}',
        '.dshWebuiRestartEntry .dshWebuiRestartButton{box-sizing:border-box;width:36px;height:36px;min-height:36px;justify-content:center;gap:0;padding:0;border:0;background:transparent;color:var(--dsw-alias-label-primary);border-radius:var(--dsw-radius-md,12px);display:inline-flex;align-items:center;cursor:pointer;transition:background-color .15s ease,color .15s ease,opacity .15s ease}',
        '.dshWebuiRestartEntry .dshWebuiRestartButton:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}',
        '.dshWebuiRestartEntry .dshWebuiRestartButton:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
        '.dshWebuiRestartEntry .dshWebuiRestartButton:disabled{opacity:.45;cursor:default}',
        '.dshWebuiRestartEntry.isWide{flex:0 1 auto;width:fit-content;min-width:36px;max-width:100%;height:42px}',
        '.dshWebuiRestartEntry.isWide .dshWebuiRestartButton{width:auto;max-width:100%;min-width:0;height:42px;justify-content:flex-start;gap:var(--dsh-sidebar-label-gap,6px);padding:0 calc(var(--dsh-sidebar-row-padding,12px) - var(--dsh-sidebar-paint-inset,3px));border-inline:var(--dsh-sidebar-paint-inset,3px) solid transparent;background-clip:padding-box;border-radius:var(--dsw-radius-md,12px);font:inherit;font-size:14px;line-height:22px;text-align:start}',
        '.dshWebuiRestartLabel{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.dshWebuiRestartIcon{width:18px;height:18px;flex:none;color:var(--dsw-alias-label-secondary)}',
        '.dshWebuiRestartEntry.isWide .dshWebuiRestartIcon{width:16px;height:16px}',
        '.dshWebuiRestartEntry.isScheduled .dshWebuiRestartIcon,.dshWebuiRestartEntry.isScheduled .dshWebuiRestartLabel{color:var(--dsw-alias-brand-primary)}',
        '.dshWebuiRestartOverlay{position:fixed;inset:0;z-index:10050;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.28)}',
        '.dshWebuiRestartDialog{width:min(440px,100%);background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-primary,#111);border:1px solid var(--dsw-alias-border-primary,rgba(0,0,0,.08));border-radius:16px;box-shadow:0 20px 48px rgba(0,0,0,.18);padding:20px}',
        '.dshWebuiRestartDialogTitle{margin:0 0 8px;font-size:16px;line-height:24px;font-weight:600}',
        '.dshWebuiRestartDialogDesc{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary,#555);white-space:pre-wrap}',
        '.dshWebuiRestartDialogHint{margin:12px 0 0;font-size:12px;line-height:18px;color:var(--dsw-alias-brand-primary,#2563eb)}',
        '.dshWebuiRestartDialogActions{display:flex;justify-content:flex-end;gap:8px;margin-top:18px}',
        '.dshWebuiRestartBtn{appearance:none;border:1px solid var(--dsw-alias-border-primary,rgba(0,0,0,.12));background:transparent;color:var(--dsw-alias-label-primary,#111);border-radius:10px;padding:7px 12px;font:inherit;font-size:13px;line-height:18px;cursor:pointer}',
        '.dshWebuiRestartBtn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.04))}',
        '.dshWebuiRestartBtn:disabled{opacity:.45;cursor:default}',
        '.dshWebuiRestartBtnPrimary{border-color:transparent;background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary,#2563eb));color:var(--dsw-alias-label-primary-foreground,#fff)}',
        '.dshWebuiRestartBtnPrimary:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover,var(--dsw-alias-brand-primary,#2563eb));color:var(--dsw-alias-label-primary-foreground,#fff)}',
        '@keyframes dshWebuiRestartSpin{to{transform:rotate(360deg)}}',
        '.dshWebuiRestartSpin{animation:dshWebuiRestartSpin .9s linear infinite}',
      ].join('\n')
      globalThis.document.head.appendChild(style)
    }

    function RestartIcon({ spinning }) {
      return h('svg', {
        className: 'dshWebuiRestartIcon' + (spinning ? ' dshWebuiRestartSpin' : ''),
        viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: '1.8',
        strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true',
      },
        h('path', { d: 'M21 12a9 9 0 1 1-2.64-6.36' }),
        h('path', { d: 'M21 3v6h-6' })
      )
    }

    function watchFooterLane(node, onChange) {
      const slot = node?.closest?.('[data-slot="sidebar.footer.action"]') || node?.parentElement
      const resolve = () => {
        const rect = node?.getBoundingClientRect?.()
        const slotRect = slot?.getBoundingClientRect?.()
        const width = Math.max(rect?.width || 0, slotRect?.width || 0)
        onChange(width > 72 ? 'wide' : 'rail')
      }
      resolve()
      if (typeof ResizeObserver === 'function') {
        const ro = new ResizeObserver(resolve)
        if (node) ro.observe(node)
        if (slot && slot !== node) ro.observe(slot)
        return () => ro.disconnect()
      }
      globalThis.addEventListener('resize', resolve)
      return () => globalThis.removeEventListener('resize', resolve)
    }

    function useFooterLane(ref) {
      const [lane, setLane] = useState('rail')
      useEffect(() => {
        const node = ref.current
        if (!node) return
        return watchFooterLane(node, setLane)
      }, [ref])
      return lane
    }

    async function api(url, options) {
      const res = await fetch(url, {
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json', ...((options && options.headers) || {}) },
        ...options,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data?.ok === false) throw new Error(data?.error || data?.message || ('HTTP ' + res.status))
      return data
    }

    function Overlay({ open, busy, scheduled, onConfirm, onCancel, onKeep }) {
      if (!open) return null
      return h('div', { className: 'dshWebuiRestartOverlay', role: 'dialog', 'aria-modal': 'true' },
        h('div', { className: 'dshWebuiRestartDialog' },
          h('h3', { className: 'dshWebuiRestartDialogTitle' }, t(scheduled ? 'scheduled' : 'title')),
          h('p', { className: 'dshWebuiRestartDialogDesc' }, t('description')),
          scheduled ? h('p', { className: 'dshWebuiRestartDialogHint' }, t('scheduledHint')) : null,
          h('div', { className: 'dshWebuiRestartDialogActions' },
            h('button', { type: 'button', className: 'dshWebuiRestartBtn', onClick: onCancel, disabled: busy }, t('cancel')),
            scheduled
              ? h('button', { type: 'button', className: 'dshWebuiRestartBtn dshWebuiRestartBtnPrimary', onClick: onKeep, disabled: busy }, t('cancelRestart'))
              : h('button', { type: 'button', className: 'dshWebuiRestartBtn dshWebuiRestartBtnPrimary', onClick: onConfirm, disabled: busy }, t('confirm'))
          )
        )
      )
    }

    function RestartSidebarAction({ ctx, wide: wideProp }) {
      const hostRef = useRef(null)
      const lane = useFooterLane(hostRef)
      const [status, setStatus] = useState({ available: true, scheduled: false })
      const [open, setOpen] = useState(false)
      const [busy, setBusy] = useState(false)
      const mounted = useRef(true)

      useEffect(() => () => { mounted.current = false }, [])

      async function refresh() {
        try {
          const data = await api(STATUS_URL, { method: 'GET' })
          if (mounted.current) setStatus({ available: !!data.available, scheduled: !!data.scheduled })
        } catch {
          if (mounted.current) setStatus(s => ({ ...s, available: false }))
        }
      }

      useEffect(() => {
        refresh()
        const id = globalThis.setInterval(refresh, POLL_MS)
        return () => globalThis.clearInterval(id)
      }, [])

      async function onConfirm() {
        setBusy(true)
        try {
          await api(RESTART_URL, { method: 'POST', body: JSON.stringify({ reason: 'User requested from sidebar button' }) })
          if (mounted.current) { setStatus(s => ({ ...s, scheduled: true })); setOpen(false) }
        } catch (err) {
          ctx?.snackbar?.error?.(t('failed', { message: err?.message || String(err) }))
        } finally {
          if (mounted.current) setBusy(false)
        }
      }

      async function onKeep() {
        setBusy(true)
        try {
          await api(CANCEL_URL, { method: 'POST' })
          if (mounted.current) { setStatus(s => ({ ...s, scheduled: false })); setOpen(false) }
          ctx?.snackbar?.info?.(t('cancelled'))
        } catch (err) {
          ctx?.snackbar?.error?.(t('failed', { message: err?.message || String(err) }))
        } finally {
          if (mounted.current) setBusy(false)
        }
      }

      const scheduled = !!status.scheduled
      const disabled = busy || !status.available
      const label = scheduled ? t('scheduled') : t('remoteLabel')
      const wide = typeof wideProp === 'boolean' ? wideProp : lane === 'wide'

      return h(Fragment, null,
        h('div', {
          ref: hostRef,
          className: 'dshWebuiRestartEntry' + (wide ? ' isWide' : ' isRail') + (scheduled ? ' isScheduled' : ''),
          'data-dsh-webui-restart': 'true',
        },
          h('button', {
            type: 'button',
            className: 'dshWebuiRestartButton',
            title: t('action'),
            'aria-label': t('action'),
            disabled,
            onClick: () => { if (!disabled) setOpen(true) },
          },
            h(RestartIcon, { spinning: scheduled }),
            wide ? h('span', { className: 'dshWebuiRestartLabel' }, label) : null
          )
        ),
        h(Overlay, {
          open, busy, scheduled, onConfirm,
          onCancel: () => { if (!busy) setOpen(false) },
          onKeep,
        })
      )
    }

    function apply(ctx) {
      installStyle()
      if (typeof ctx?.slots?.inject === 'function') {
        ctx.slots.inject(SLOT, () => ctx.slots.register({
          name: SLOT,
          id: 'ainlee-webui-restart',
          order: 35,
        }, (props) => h(RestartSidebarAction, { ctx, ...(props || {}) })))
        return
      }

      const mount = () => {
        const host = globalThis.document?.querySelector('[data-slot="sidebar.footer.action"]')
        if (!host) return
        let container = host.querySelector('[data-dsh-webui-restart-root="true"]')
        if (!container) {
          container = globalThis.document.createElement('div')
          container.style.display = 'contents'
          container.dataset.dshWebuiRestartRoot = 'true'
          host.appendChild(container)
        }
        const { createRoot } = require('react-dom/client')
        createRoot(container).render(h(RestartSidebarAction, { ctx }))
      }
      if (globalThis.document?.readyState === 'loading') globalThis.document.addEventListener('DOMContentLoaded', mount, { once: true })
      else mount()
    }

    exports.inject = ['slots']
    exports.apply = apply
    return exports
  },
})