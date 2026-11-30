interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      theme?: 'light' | 'dark' | 'auto';
      callback?: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
    },
  ) => string;
  reset: (widgetId?: string) => void;
}

interface IvaWindow extends Window {
  __ivaBooted?: boolean;
  __ivaTurnstilePromise?: Promise<void>;
  turnstile?: TurnstileApi;
}

const ivaWindow = window as IvaWindow;

let controller: AbortController | null = null;
let revealObserver: IntersectionObserver | null = null;

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function init(): void {
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller;

  initHeader(signal);
  initPupil(signal);
  initMobileMenu(signal);
  initMessengerWidget(signal);
  initScrollTop(signal);
  initHummingbird(signal);
  initReveal();
  initAccordions(signal);
  initForms(signal);
}

function initHeader(signal: AbortSignal): void {
  const header = document.querySelector<HTMLElement>('[data-header]');
  if (!header) return;

  const update = (): void => {
    header.dataset.scrolled = window.scrollY > 8 ? 'true' : 'false';
  };

  update();
  window.addEventListener('scroll', update, { passive: true, signal });
}

function initPupil(signal: AbortSignal): void {
  const pupils = document.querySelectorAll<SVGCircleElement>('.brand-pupil');
  if (pupils.length === 0) return;
  window.addEventListener(
    'pointermove',
    (event) => {
      if (prefersReducedMotion()) return;
      const x = ((event.clientX / window.innerWidth) * 2 - 1) * 20;
      const y = ((event.clientY / window.innerHeight) * 2 - 1) * 16;
      pupils.forEach((pupil) => {
        pupil.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      });
    },
    { passive: true, signal },
  );
}

function initMobileMenu(signal: AbortSignal): void {
  const header = document.querySelector<HTMLElement>('[data-header]');
  const menu = document.querySelector<HTMLElement>('[data-mobile-menu]');
  const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  if (!header || !menu || !toggle) return;

  const setOpen = (open: boolean): void => {
    menu.dataset.open = String(open);
    menu.setAttribute('aria-hidden', String(!open));
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    header.dataset.open = String(open);
    document.documentElement.classList.toggle('menu-open', open);

    if (open) {
      menu.removeAttribute('inert');
    } else {
      menu.setAttribute('inert', '');
    }
  };

  setOpen(false);

  toggle.addEventListener(
    'click',
    () => {
      setOpen(menu.dataset.open !== 'true');
    },
    { signal },
  );

  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false), { signal });
  });

  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && menu.dataset.open === 'true') {
        setOpen(false);
        toggle.focus();
      }
    },
    { signal },
  );

  window.addEventListener(
    'resize',
    () => {
      if (window.innerWidth > 960 && menu.dataset.open === 'true') {
        setOpen(false);
      }
    },
    { signal },
  );
}

function initMessengerWidget(signal: AbortSignal): void {
  const widget = document.querySelector<HTMLElement>('[data-widget]');
  const panel = widget?.querySelector<HTMLElement>('[data-widget-panel]');
  const toggle = widget?.querySelector<HTMLButtonElement>('[data-widget-toggle]');
  if (!widget || !panel || !toggle) return;

  const setOpen = (open: boolean): void => {
    panel.dataset.open = String(open);
    panel.setAttribute('aria-hidden', String(!open));
    toggle.setAttribute('aria-expanded', String(open));

    if (open) {
      panel.removeAttribute('inert');
    } else {
      panel.setAttribute('inert', '');
    }
  };

  setOpen(false);

  toggle.addEventListener('click', () => setOpen(panel.dataset.open !== 'true'), { signal });

  document.addEventListener(
    'click',
    (event) => {
      if (panel.dataset.open !== 'true') return;
      const target = event.target;
      if (target instanceof Node && !widget.contains(target)) {
        setOpen(false);
      }
    },
    { signal },
  );

  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && panel.dataset.open === 'true') {
        setOpen(false);
        toggle.focus();
      }
    },
    { signal },
  );
}

function initScrollTop(signal: AbortSignal): void {
  const button = document.querySelector<HTMLButtonElement>('[data-scroll-top]');
  if (!button) return;

  const update = (): void => {
    button.dataset.visible = window.scrollY > 300 ? 'true' : 'false';
  };

  update();
  window.addEventListener('scroll', update, { passive: true, signal });
  button.addEventListener(
    'click',
    () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    },
    { signal },
  );

  const footer = document.querySelector<HTMLElement>('footer.site-footer');
  if (footer && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        button.dataset.inFooter = String(entry.isIntersecting);
      },
      { threshold: 0 },
    );
    observer.observe(footer);
    signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  }
}

/* --------------------------- Hummingbird Easter egg --------------------------- */

const HUMMINGBIRD_PROMO = 'КАЛИБРИ';
const HUMMINGBIRD_PROMO_FLAG = 'iva-hummingbird-promo';
const HUMMINGBIRD_TOAST_FLAG = 'iva-hummingbird-toast';
const HUMMINGBIRD_CAUGHT_FLAG = 'iva-hummingbird-caught';

function applyHummingbirdPromo(): void {
  document.querySelectorAll<HTMLTextAreaElement>('[data-lead-form] textarea[name="message"]').forEach((field) => {
    if (field.value.includes(HUMMINGBIRD_PROMO)) return;
    const current = field.value.trim();
    field.value = current ? `${current}\nПромокод: ${HUMMINGBIRD_PROMO}` : `Промокод: ${HUMMINGBIRD_PROMO}`;
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

async function copyHummingbirdPromo(): Promise<void> {
  try {
    await navigator.clipboard.writeText(HUMMINGBIRD_PROMO);
    return;
  } catch {
    const helper = document.createElement('textarea');
    helper.value = HUMMINGBIRD_PROMO;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.opacity = '0';
    document.body.appendChild(helper);
    helper.select();
    document.execCommand('copy');
    helper.remove();
  }
}

function initHummingbird(signal: AbortSignal): void {
  const bird = document.querySelector<HTMLButtonElement>('[data-hummingbird]');
  const modal = document.querySelector<HTMLElement>('[data-hummingbird-modal]');
  const toast = document.querySelector<HTMLElement>('[data-hummingbird-toast]');
  const claim = modal?.querySelector<HTMLAnchorElement>('[data-hummingbird-claim]') ?? null;
  if (!bird || !modal) return;

  // Once caught, the bird is gone for good on this device.
  let caught = false;
  try {
    caught = window.localStorage.getItem(HUMMINGBIRD_CAUGHT_FLAG) === '1';
  } catch {
    caught = false;
  }
  if (caught) {
    bird.hidden = true;
    return;
  }

  let frame = 0;
  let toastTimer = 0;
  let width = window.innerWidth;
  let height = window.innerHeight;
  const pad = 18;
  const size = 44;

  const randomPoint = (): { x: number; y: number } => ({
    x: pad + Math.random() * Math.max(1, width - pad * 2 - size),
    y: pad + Math.random() * Math.max(1, height - pad * 2 - size),
  });

  const measure = (): void => {
    width = window.innerWidth;
    height = window.innerHeight;
  };
  window.addEventListener('resize', measure, { passive: true, signal });

  if (window.sessionStorage.getItem(HUMMINGBIRD_PROMO_FLAG)) applyHummingbirdPromo();

  let x = randomPoint().x;
  let y = randomPoint().y;
  let target = randomPoint();
  let angle = 0;
  let last = performance.now();
  // Keep the bird flying on touch devices too; reduced-motion just slows it down.
  const motionScale = prefersReducedMotion() ? 0.45 : 1;

  const render = (now: number): void => {
    const delta = Math.min(60, now - last);
    last = now;
    const dx = target.x - x;
    const dy = target.y - y;
    const distance = Math.hypot(dx, dy);

    if (distance < 14) {
      target = randomPoint();
    } else {
      const step = Math.min(distance, 0.075 * motionScale * delta);
      x += (dx / distance) * step;
      y += (dy / distance) * step;
      const desired = (Math.atan2(dy, dx) * 180) / Math.PI;
      const diff = ((desired - angle + 540) % 360) - 180;
      angle += diff * Math.min(1, delta / 260);
    }

    const bob = Math.sin(now / 240) * 2 * motionScale;
    bird.style.transform = `translate3d(${x.toFixed(1)}px, ${(y + bob).toFixed(1)}px, 0) rotate(${angle.toFixed(1)}deg)`;
    frame = window.requestAnimationFrame(render);
  };

  frame = window.requestAnimationFrame(render);

  const showToast = (): void => {
    if (!toast) return;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.hidden = true;
    }, 3600);
  };

  if (window.sessionStorage.getItem(HUMMINGBIRD_TOAST_FLAG)) {
    window.sessionStorage.removeItem(HUMMINGBIRD_TOAST_FLAG);
    window.setTimeout(showToast, 350);
  }

  const close = (): void => {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (!bird.hidden) bird.focus();
  };

  const open = (): void => {
    try {
      window.localStorage.setItem(HUMMINGBIRD_CAUGHT_FLAG, '1');
    } catch {
      // Storage can be unavailable in private mode — the bird still hides for this page view.
    }
    bird.hidden = true;
    window.sessionStorage.setItem(HUMMINGBIRD_PROMO_FLAG, '1');
    applyHummingbirdPromo();
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modal.querySelector<HTMLButtonElement>('.hummingbird-close')?.focus();
  };

  bird.addEventListener('click', open, { signal });
  modal.querySelectorAll<HTMLElement>('[data-hummingbird-close]').forEach((el) => {
    el.addEventListener('click', close, { signal });
  });
  claim?.addEventListener(
    'click',
    (event) => {
      event.preventDefault();
      void copyHummingbirdPromo().then(() => {
        applyHummingbirdPromo();
        window.sessionStorage.setItem(HUMMINGBIRD_TOAST_FLAG, '1');
        showToast();
      });
      close();
      const href = claim.getAttribute('href');
      if (href) window.setTimeout(() => window.location.assign(href), 900);
    },
    { signal },
  );
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape') close();
    },
    { signal },
  );

  signal.addEventListener(
    'abort',
    () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(toastTimer);
      document.body.style.overflow = '';
    },
    { once: true },
  );
}

function initReveal(): void {
  revealObserver?.disconnect();
  revealObserver = null;

  const items = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
  if (items.length === 0) return;

  if (!('IntersectionObserver' in window) || prefersReducedMotion()) {
    items.forEach((item) => item.classList.add('is-visible'));
    return;
  }

  revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.05, rootMargin: '0px 0px 80px 0px' },
  );

  items.forEach((item) => revealObserver?.observe(item));
}

function initAccordions(signal: AbortSignal): void {
  document.addEventListener(
    'click',
    (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const trigger = target.closest<HTMLButtonElement>('[data-accordion-trigger]');
      if (!trigger) return;

      const accordion = trigger.closest('[data-accordion]');
      const isOpen = trigger.getAttribute('aria-expanded') === 'true';

      if (accordion) {
        accordion.querySelectorAll<HTMLButtonElement>('[data-accordion-trigger]').forEach((other) => {
          if (other === trigger) return;
          other.setAttribute('aria-expanded', 'false');
          const otherPanel = document.getElementById(other.getAttribute('aria-controls') ?? '');
          if (otherPanel) otherPanel.dataset.open = 'false';
        });
      }

      trigger.setAttribute('aria-expanded', String(!isOpen));
      const panel = document.getElementById(trigger.getAttribute('aria-controls') ?? '');
      if (panel) panel.dataset.open = String(!isOpen);
    },
    { signal },
  );
}

/* ------------------------------ Lead form ------------------------------ */

function isValidContact(value: string): boolean {
  const raw = value.trim();
  if (!raw || raw.length > 120) return false;
  if (/^@[a-zA-Z0-9_]{3,32}$/.test(raw)) return true;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw)) return true;

  const digits = raw.replace(/\D/g, '');
  return /^[+]?[\d\s().-]{10,25}$/.test(raw) && digits.length >= 10 && digits.length <= 15;
}

function setFieldError(form: HTMLFormElement, name: string, message: string): void {
  const field = form.querySelector<HTMLElement>(`[name="${name}"]`);
  const error = form.querySelector<HTMLElement>(`[data-error-for="${name}"]`);

  if (message) {
    field?.setAttribute('aria-invalid', 'true');
    if (error) error.textContent = message;
  } else {
    field?.removeAttribute('aria-invalid');
    if (error) error.textContent = '';
  }
}

function validateForm(form: HTMLFormElement): boolean {
  const name = form.querySelector<HTMLInputElement>('[name="name"]');
  const contact = form.querySelector<HTMLInputElement>('[name="contact"]');
  const message = form.querySelector<HTMLTextAreaElement>('[name="message"]');
  const consent = form.querySelector<HTMLInputElement>('[name="consent"]');

  let valid = true;

  const nameValue = name?.value.trim() ?? '';
  if (nameValue.length < 2) {
    setFieldError(form, 'name', 'Напишите, как к вам обращаться');
    valid = false;
  } else if (nameValue.length > 80) {
    setFieldError(form, 'name', 'Слишком длинное имя — до 80 символов');
    valid = false;
  } else {
    setFieldError(form, 'name', '');
  }

  if (!isValidContact(contact?.value ?? '')) {
    setFieldError(form, 'contact', 'Укажите телефон, email или @ник в Telegram');
    valid = false;
  } else {
    setFieldError(form, 'contact', '');
  }

  if ((message?.value.length ?? 0) > 2000) {
    setFieldError(form, 'message', 'Сообщение длиннее 2000 символов');
    valid = false;
  } else {
    setFieldError(form, 'message', '');
  }

  if (!consent?.checked) {
    setFieldError(form, 'consent', 'Без согласия мы не можем принять заявку');
    valid = false;
  } else {
    setFieldError(form, 'consent', '');
  }

  if (!valid) {
    const firstInvalid = form.querySelector<HTMLElement>('[aria-invalid="true"]');
    firstInvalid?.focus({ preventScroll: false });
  }

  return valid;
}

function setFormState(form: HTMLFormElement, state: 'idle' | 'loading' | 'success' | 'error'): void {
  form.dataset.state = state;
  const submit = form.querySelector<HTMLButtonElement>('[data-submit]');
  if (submit) {
    submit.disabled = state === 'loading';
    submit.setAttribute('aria-busy', String(state === 'loading'));
  }
}

function showFormPanel(
  form: HTMLFormElement,
  panelName: 'success' | 'direct' | 'pending',
  options: { scroll?: boolean } = {},
): void {
  const body = form.querySelector<HTMLElement>('[data-form-body]');
  const success = form.querySelector<HTMLElement>('[data-form-success]');
  const direct = form.querySelector<HTMLElement>('[data-form-direct]');
  const pending = form.querySelector<HTMLElement>('[data-form-pending]');
  const error = form.querySelector<HTMLElement>('[data-form-error]');

  if (body) body.hidden = true;
  if (success) success.hidden = panelName !== 'success';
  if (direct) direct.hidden = panelName !== 'direct';
  if (pending) pending.hidden = panelName !== 'pending';
  if (error) error.hidden = true;

  setFormState(form, panelName === 'success' ? 'success' : 'idle');

  if (options.scroll === false) return;

  const activePanel = panelName === 'success' ? success : panelName === 'direct' ? direct : pending;
  activePanel?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
  activePanel?.focus({ preventScroll: true });
}

function resetForm(form: HTMLFormElement): void {
  const body = form.querySelector<HTMLElement>('[data-form-body]');
  const success = form.querySelector<HTMLElement>('[data-form-success]');
  const direct = form.querySelector<HTMLElement>('[data-form-direct]');
  const pending = form.querySelector<HTMLElement>('[data-form-pending]');
  const error = form.querySelector<HTMLElement>('[data-form-error]');
  const ts = form.querySelector<HTMLInputElement>('[name="ts"]');
  const page = form.querySelector<HTMLInputElement>('[name="page"]');
  const turnstile = form.querySelector<HTMLInputElement>('[name="turnstileToken"]');

  form.reset();
  if (body) body.hidden = false;
  if (success) success.hidden = true;
  if (direct) direct.hidden = true;
  if (pending) pending.hidden = true;
  if (error) error.hidden = true;
  if (ts) ts.value = String(Date.now());
  if (page) page.value = `${window.location.pathname}${window.location.search}`;
  if (turnstile) turnstile.value = '';

  setFormState(form, 'idle');
  form.querySelector<HTMLElement>('[name="name"]')?.focus();

  const widgetId = form.dataset.turnstileWidget;
  if (widgetId && ivaWindow.turnstile) {
    ivaWindow.turnstile.reset(widgetId);
  }
}

function showFormError(form: HTMLFormElement, text: string): void {
  const error = form.querySelector<HTMLElement>('[data-form-error]');
  const errorText = form.querySelector<HTMLElement>('[data-form-error-text]');
  if (errorText) errorText.textContent = text;
  if (error) error.hidden = false;
  setFormState(form, 'error');
  error?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
}

function loadTurnstile(): Promise<void> {
  if (ivaWindow.turnstile) return Promise.resolve();
  if (ivaWindow.__ivaTurnstilePromise) return ivaWindow.__ivaTurnstilePromise;

  ivaWindow.__ivaTurnstilePromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Turnstile failed to load'));
    document.head.appendChild(script);
  });

  return ivaWindow.__ivaTurnstilePromise;
}

function initTurnstile(form: HTMLFormElement): void {
  const sitekey = form.dataset.turnstileSitekey?.trim();
  if (!sitekey) return;

  const container = form.querySelector<HTMLElement>('[data-turnstile]');
  const token = form.querySelector<HTMLInputElement>('[name="turnstileToken"]');
  if (!container || !token) return;

  container.hidden = false;

  loadTurnstile()
    .then(() => {
      if (!ivaWindow.turnstile || container.dataset.rendered === 'true') return;
      const widgetId = ivaWindow.turnstile.render(container, {
        sitekey,
        theme: 'light',
        callback: (value: string) => {
          token.value = value;
        },
        'expired-callback': () => {
          token.value = '';
        },
        'error-callback': () => {
          token.value = '';
        },
      });
      container.dataset.rendered = 'true';
      form.dataset.turnstileWidget = widgetId;
    })
    .catch(() => {
      container.hidden = true;
    });
}

function initForms(signal: AbortSignal): void {
  document.querySelectorAll<HTMLFormElement>('[data-lead-form]').forEach((form) => {
    const ts = form.querySelector<HTMLInputElement>('[name="ts"]');
    const page = form.querySelector<HTMLInputElement>('[name="page"]');
    if (ts) ts.value = String(Date.now());
    if (page) page.value = `${window.location.pathname}${window.location.search}`;

    const requested = new URLSearchParams(window.location.search).get('service');
    const select = form.querySelector<HTMLSelectElement>('[name="service"]');
    if (requested && select) {
      const option = Array.from(select.options).find((item) => item.value === requested);
      if (option) select.value = option.value;
    }

    if (!form.dataset.endpoint?.trim()) {
      showFormPanel(form, 'direct', { scroll: false });
      return;
    }

    initTurnstile(form);
  });

  document.addEventListener(
    'submit',
    (event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || !form.matches('[data-lead-form]')) return;
      event.preventDefault();
      void submitForm(form);
    },
    { signal, capture: true },
  );

  document.addEventListener(
    'focusout',
    (event) => {
      const field = event.target;
      if (!(field instanceof HTMLInputElement) && !(field instanceof HTMLTextAreaElement)) return;
      const form = field.closest<HTMLFormElement>('[data-lead-form]');
      if (!form) return;

      if (field.name === 'name') {
        const value = field.value.trim();
        setFieldError(form, 'name', value.length > 0 && value.length < 2 ? 'Напишите имя целиком' : '');
      }

      if (field.name === 'contact' && field.value.trim().length > 0) {
        setFieldError(form, 'contact', isValidContact(field.value) ? '' : 'Укажите телефон, email или @ник в Telegram');
      }
    },
    { signal },
  );

  document.addEventListener(
    'input',
    (event) => {
      const field = event.target;
      if (!(field instanceof HTMLInputElement) && !(field instanceof HTMLTextAreaElement)) return;
      const form = field.closest<HTMLFormElement>('[data-lead-form]');
      if (!form) return;

      if (field.getAttribute('aria-invalid') === 'true') {
        setFieldError(form, field.name, '');
      }

      if (field.name === 'consent') {
        setFieldError(form, 'consent', '');
      }
    },
    { signal },
  );

  document.addEventListener(
    'click',
    (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const reset = target.closest<HTMLButtonElement>('[data-form-reset]');
      if (!reset) return;
      const form = reset.closest<HTMLFormElement>('[data-lead-form]');
      if (form) resetForm(form);
    },
    { signal },
  );
}

const WORKER_ENDPOINT = 'https://iva-lead.nazadnem.workers.dev';
const LEAD_TIMEOUT_MS = 12000;
// A request that fails faster than this is a dropped connection worth retrying;
// a request that used the whole timeout means the host is unreachable.
const LEAD_RETRY_WINDOW_MS = 1500;

interface LeadSendResult {
  ok: boolean;
  rejected: boolean;
  /** The request was sent but no answer came back, so it may well have been delivered. */
  uncertain: boolean;
}

async function sendToEndpoint(url: string, body: string): Promise<LeadSendResult> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const startedAt = Date.now();
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), LEAD_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body,
        signal: controller.signal,
        cache: 'no-store',
      });
      // Both the worker and the Pages Function answer 2xx only after Telegram
      // accepted the lead, so a 2xx is a delivery even if the body is unreadable
      // (proxies and antivirus software sometimes replace it).
      if (response.ok) return { ok: true, rejected: false, uncertain: false };
      // Only a payload/validation answer means the lead itself was refused.
      if (response.status === 400 || response.status === 413 || response.status === 415) {
        return { ok: false, rejected: true, uncertain: false };
      }
      // The server answered: retry transient failures, otherwise stop.
      const transient = response.status >= 500 || response.status === 429;
      if (!transient) return { ok: false, rejected: false, uncertain: false };
    } catch {
      const fast = Date.now() - startedAt < LEAD_RETRY_WINDOW_MS;
      if (!fast) {
        // Timed out or the connection died after the request had been sent.
        return { ok: false, rejected: false, uncertain: true };
      }
    } finally {
      window.clearTimeout(timer);
    }
  }

  return { ok: false, rejected: false, uncertain: false };
}

async function submitForm(form: HTMLFormElement): Promise<void> {
  if (form.dataset.state === 'loading') return;

  const endpoint = form.dataset.endpoint?.trim() ?? '';
  if (!endpoint) {
    showFormPanel(form, 'direct');
    return;
  }

  // The honeypot is silently cleared — never show a fake success without a real send.
  const honeypot = form.querySelector<HTMLInputElement>('[name="company"]');
  if (honeypot) honeypot.value = '';

  if (!validateForm(form)) return;

  const name = form.querySelector<HTMLInputElement>('[name="name"]');
  const contact = form.querySelector<HTMLInputElement>('[name="contact"]');
  const service = form.querySelector<HTMLSelectElement>('[name="service"]');
  const message = form.querySelector<HTMLTextAreaElement>('[name="message"]');
  const ts = form.querySelector<HTMLInputElement>('[name="ts"]');
  const page = form.querySelector<HTMLInputElement>('[name="page"]');
  const token = form.querySelector<HTMLInputElement>('[name="turnstileToken"]');

  // Always refresh the timestamp right before sending — the page may have been
  // open for hours and the worker rejects stale submissions.
  if (ts) ts.value = String(Date.now());
  if (page) page.value = `${window.location.pathname}${window.location.search}`;

  if (form.dataset.turnstileSitekey && token && !token.value) {
    showFormError(form, 'Подтвердите, что вы не робот, и попробуйте снова.');
    return;
  }

  const selected = service?.selectedOptions[0];
  const payload = {
    name: name?.value.trim() ?? '',
    contact: contact?.value.trim() ?? '',
    service: selected?.value ? (selected.dataset.label ?? selected.textContent?.trim() ?? '') : '',
    message: message?.value.trim() ?? '',
    consent: true,
    company: '',
    ts: Number(ts?.value ?? 0),
    page: page?.value ?? window.location.pathname,
    turnstileToken: token?.value ?? '',
  };

  setFormState(form, 'loading');
  const errorPanel = form.querySelector<HTMLElement>('[data-form-error]');
  if (errorPanel) errorPanel.hidden = true;

  const body = JSON.stringify(payload);
  const configured = [form.dataset.endpoint?.trim(), form.dataset.endpointFallback?.trim()].filter(
    (url): url is string => Boolean(url),
  );
  // A same-origin endpoint either answers at once (Cloudflare Pages Function) or
  // 404s at once (static hosting), so it goes first. The worker is the reliable
  // remote fallback; absolute values baked in at build time go last so a stale
  // address such as the unreachable iva-21y.pages.dev cannot win.
  const sameOrigin = configured.filter((url) => url.startsWith('/'));
  const absolute = configured.filter((url) => !url.startsWith('/'));
  const endpoints = Array.from(new Set([...sameOrigin, WORKER_ENDPOINT, ...absolute]));

  try {
    let sent = false;
    let rejected = false;
    let uncertain = false;

    for (const url of endpoints) {
      if (sent) break;
      const result = await sendToEndpoint(url, body);
      sent = result.ok;
      rejected = rejected || result.rejected;
      uncertain = uncertain || result.uncertain;
    }

    // Fallback: send straight to Telegram Bot API if the workers are unreachable
    if (!sent) {
      const tgToken = form.dataset.telegramToken?.trim();
      const tgChat = form.dataset.telegramChat?.trim();
      if (tgToken && tgChat) {
        const text = [
          'Новая заявка с сайта IVA',
          '',
          `Имя: ${payload.name}`,
          `Контакт: ${payload.contact}`,
          `Услуга: ${payload.service || 'не выбрана'}`,
          `Сообщение: ${payload.message || '—'}`,
          `Страница: ${payload.page || '—'}`,
        ].join('\n');
        try {
          const tgRes = await fetch(
            `https://api.telegram.org/bot${tgToken}/sendMessage?chat_id=${encodeURIComponent(tgChat)}&text=${encodeURIComponent(text.slice(0, 4000))}&disable_web_page_preview=true`,
            { method: 'POST' },
          );
          const tgData = (await tgRes.json().catch(() => null)) as { ok?: boolean } | null;
          sent = tgRes.ok && tgData?.ok === true;
        } catch {
          sent = false;
        }
      }
    }

    // The lead text is ready for whichever panel appears next, so the visitor
    // can forward it to Telegram in one tap.
    const leadText = [
      'Новая заявка с сайта IVA',
      '',
      `Имя: ${payload.name}`,
      `Контакт: ${payload.contact}`,
      `Услуга: ${payload.service || 'не выбрана'}`,
      `Сообщение: ${payload.message || '—'}`,
      `Страница: ${payload.page || '—'}`,
    ]
      .join('\n')
      .slice(0, 1000);
    form.dataset.pendingLead = leadText;
    const telegramUrl = form.dataset.telegramUrl?.trim() || 'https://t.me/bodromore';
    form.querySelectorAll<HTMLAnchorElement>('[data-telegram-fallback]').forEach((link) => {
      link.href = `${telegramUrl}?text=${encodeURIComponent(leadText)}`;
    });

    if (sent) {
      showFormPanel(form, 'success');
      return;
    }

    // The request was sent and the connection dropped before an answer arrived.
    // The lead most likely reached Telegram, so do not claim a failure.
    // But we still try to send directly to Telegram as a fallback,
    // because the worker may have failed to deliver (e.g. network restrictions).
    if (uncertain) {
      // Direct Telegram send as fallback when worker is uncertain
      const tgToken = form.dataset.telegramToken?.trim();
      const tgChat = form.dataset.telegramChat?.trim();
      if (tgToken && tgChat) {
        const text = [
          'Новая заявка с сайта IVA',
          '',
          `Имя: ${payload.name}`,
          `Контакт: ${payload.contact}`,
          `Услуга: ${payload.service || 'не выбрана'}`,
          `Сообщение: ${payload.message || '—'}`,
          `Страница: ${payload.page || '—'}`,
        ].join('\n');
        try {
          const tgRes = await fetch(
            `https://api.telegram.org/bot${tgToken}/sendMessage?chat_id=${encodeURIComponent(tgChat)}&text=${encodeURIComponent(text.slice(0, 4000))}&disable_web_page_preview=true`,
            { method: 'POST' },
          );
          const tgData = (await tgRes.json().catch(() => null)) as { ok?: boolean } | null;
          const directSent = tgRes.ok && tgData?.ok === true;
          if (directSent) {
            // Even if worker was uncertain, if direct send succeeded, show success
            showFormPanel(form, 'success');
            return;
          }
        } catch {
          // Direct send failed, continue with pending state
        }
      }
      showFormPanel(form, 'pending');
      return;
    }

    // Nothing was delivered: show an honest error with a one-tap Telegram link.
    showFormError(
      form,
      rejected
        ? 'Сервер не принял заявку. Проверьте поля или нажмите «Telegram» — текст заявки уже готов.'
        : 'Автоотправка недоступна. Нажмите «Telegram» в панели ниже — там уже готов текст заявки.',
    );
  } catch {
    showFormError(form, 'Не получилось отправить заявку. Напишите нам в Telegram или WhatsApp — ответим в течение 15 минут.');
  } finally {
    if (form.dataset.state !== 'success') {
      setFormState(form, 'error');
    }
  }
}

/* ------------------------------- Bootstrap ------------------------------ */

if (!ivaWindow.__ivaBooted) {
  ivaWindow.__ivaBooted = true;
  document.addEventListener('astro:page-load', init);

  if (document.readyState === 'complete') {
    init();
  }
}
