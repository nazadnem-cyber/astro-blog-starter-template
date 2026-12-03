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

const METRIKA_ID = (import.meta.env.PUBLIC_YANDEX_METRICA_ID ?? '').trim();
let metrikaFirstPage = true;

interface YmWindow extends Window {
  ym?: (...args: unknown[]) => void;
}

function reachGoal(goal: string): void {
  if (!METRIKA_ID) return;
  const ym = (window as YmWindow).ym;
  if (typeof ym !== 'function') return;
  ym(Number(METRIKA_ID), 'reachGoal', goal);
}

function trackMetrikaPageview(): void {
  if (!METRIKA_ID) return;
  const ym = (window as YmWindow).ym;
  if (typeof ym !== 'function') return;

  // The first page view is sent by the counter's own init call.
  if (metrikaFirstPage) {
    metrikaFirstPage = false;
    return;
  }

  ym(Number(METRIKA_ID), 'hit', window.location.href, { title: document.title });
}

function initAnalytics(signal: AbortSignal): void {
  if (!METRIKA_ID) return;

  trackMetrikaPageview();

  // One delegated listener covers header, footer, article CTAs and the mobile bar.
  document.addEventListener(
    'click',
    (event) => {
      const target = event.target instanceof Element ? event.target.closest('a') : null;
      if (!target) return;

      const href = target.getAttribute('href') ?? '';
      if (href.startsWith('tel:')) reachGoal('phone_click');
      else if (href.startsWith('mailto:')) reachGoal('email_click');
      else if (href.includes('t.me/')) reachGoal('telegram_click');
      else if (href.includes('wa.me/')) reachGoal('whatsapp_click');
    },
    { signal },
  );
}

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
  initSnow(signal);
  initHeroPause(signal);
  initReveal();
  initAccordions(signal);
  initForms(signal);
  initAnalytics(signal);
  handleLeadRedirect();
  scrollToHash(signal);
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

const HUMMINGBIRD_PROMO = 'КОЛИБРИ';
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
  let nextFrame = 0;
  const FRAME_MS = 1000 / 30;
  // Keep the bird flying on touch devices too; reduced-motion just slows it down.
  const motionScale = prefersReducedMotion() ? 0.45 : 1;

  const render = (now: number): void => {
    if (now < nextFrame) {
      frame = window.requestAnimationFrame(render);
      return;
    }
    nextFrame = now + FRAME_MS;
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

  // Stop the loop while the tab is in the background.
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      } else if (!frame) {
        last = performance.now();
        nextFrame = 0;
        frame = window.requestAnimationFrame(render);
      }
    },
    { signal },
  );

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
    reachGoal('hummingbird_caught');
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
        reachGoal('promo_copy');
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

/* ------------------------------- Snowfall ------------------------------- */

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  sway: number;
  phase: number;
  phaseSpeed: number;
  alpha: number;
}

function initSnow(signal: AbortSignal): void {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-snow]');
  if (!canvas || prefersReducedMotion()) return;

  const context = canvas.getContext('2d');
  if (!context) return;

  // Pre-rendered soft flake: a bright core with a cool, transparent halo.
  const sprite = document.createElement('canvas');
  sprite.width = 64;
  sprite.height = 64;
  const spriteContext = sprite.getContext('2d');
  if (!spriteContext) return;
  const gradient = spriteContext.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  gradient.addColorStop(0.3, 'rgba(214, 227, 247, 0.85)');
  gradient.addColorStop(0.65, 'rgba(128, 153, 194, 0.4)');
  gradient.addColorStop(1, 'rgba(128, 153, 194, 0)');
  spriteContext.fillStyle = gradient;
  spriteContext.fillRect(0, 0, 64, 64);

  const dpr = 1;
  let width = 0;
  let height = 0;
  let flakes: Snowflake[] = [];
  let frame = 0;
  let last = performance.now();
  let nextFrame = 0;
  // Soft blurred flakes gain nothing from a 3x canvas: half the work, same look.
  const FRAME_MS = 1000 / 30;

  const makeFlake = (anywhere: boolean): Snowflake => {
    const depth = Math.random();
    return {
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -6 - Math.random() * 24,
      radius: 0.7 + depth * 1.9,
      speed: 12 + depth * 34,
      drift: (Math.random() - 0.5) * 6,
      sway: 7 + Math.random() * 15,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.25 + Math.random() * 0.5,
      alpha: 0.2 + depth * 0.28,
    };
  };

  const build = (): void => {
    const count = Math.round(Math.min(42, Math.max(14, (width * height) / 30000)));
    flakes = Array.from({ length: count }, () => makeFlake(true));
  };

  const resize = (): void => {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
  };

  const render = (now: number): void => {
    if (now < nextFrame) {
      frame = window.requestAnimationFrame(render);
      return;
    }
    nextFrame = now + FRAME_MS;
    const delta = Math.min(64, now - last) / 1000;
    last = now;
    context.clearRect(0, 0, width, height);

    for (const flake of flakes) {
      flake.y += flake.speed * delta;
      flake.phase += flake.phaseSpeed * delta;
      flake.x += (Math.sin(flake.phase) * flake.sway + flake.drift) * delta;

      if (flake.y - flake.radius > height) {
        Object.assign(flake, makeFlake(false));
      }

      if (flake.x < -20) flake.x = width + 12;
      if (flake.x > width + 20) flake.x = -12;

      const size = flake.radius * 4.4;
      context.globalAlpha = flake.alpha;
      context.drawImage(sprite, flake.x - size / 2, flake.y - size / 2, size, size);
    }

    frame = window.requestAnimationFrame(render);
  };

  const start = (): void => {
    if (frame) return;
    last = performance.now();
    nextFrame = 0;
    frame = window.requestAnimationFrame(render);
  };

  const stop = (): void => {
    window.cancelAnimationFrame(frame);
    frame = 0;
  };

  resize();
  window.addEventListener('resize', resize, { passive: true, signal });

  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) stop();
      else start();
    },
    { signal },
  );

  signal.addEventListener('abort', stop, { once: true });
  start();
}

function initHeroPause(signal: AbortSignal): void {
  const art = document.querySelector<HTMLElement>('[data-hero-art]');
  if (!art || !('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(
    ([entry]) => {
      art.dataset.paused = String(!entry.isIntersecting);
    },
    { threshold: 0 },
  );
  observer.observe(art);
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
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
  if (panelName === 'success') reachGoal('lead_submit');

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
const GITHUB_DISPATCH_URL =
  'https://api.github.com/repos/nazadnem-cyber/iva/actions/workflows/lead-to-telegram.yml/dispatches';
// GitHub is reachable from Russian networks where Cloudflare and Telegram APIs
// are not. A workflow dispatched here delivers the lead to Telegram server-side.
const GITHUB_TOKEN = import.meta.env.PUBLIC_GITHUB_TOKEN ?? '';

function buildLeadText(payload: Record<string, unknown>): string {
  return [
    'Новая заявка с сайта IVA',
    '',
    `Имя: ${String(payload.name ?? '')}`,
    `Контакт: ${String(payload.contact ?? '')}`,
    `Услуга: ${String(payload.service || 'не выбрана')}`,
    `Сообщение: ${String(payload.message || '—')}`,
    `Страница: ${String(payload.page || '—')}`,
  ]
    .join('\n')
    .slice(0, 1000);
}

function applyLeadText(form: HTMLFormElement, text: string): void {
  form.dataset.pendingLead = text;
  const telegramUrl = form.dataset.telegramUrl?.trim() || 'https://t.me/bodromore';
  form.querySelectorAll<HTMLAnchorElement>('[data-telegram-fallback]').forEach((link) => {
    link.href = `${telegramUrl}?text=${encodeURIComponent(text)}`;
  });
}

function restoreLeadText(form: HTMLFormElement): void {
  let text = '';
  try {
    text = window.sessionStorage.getItem('iva-lead-text') ?? '';
  } catch {
    text = '';
  }
  if (text) applyLeadText(form, text);
}

function handleLeadRedirect(): void {
  const params = new URLSearchParams(window.location.search);
  const result = params.get('lead');
  if (result !== 'ok' && result !== 'fail') return;

  params.delete('lead');
  const query = params.toString();
  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`,
  );

  const form = document.querySelector<HTMLFormElement>('[data-lead-form]');
  if (!form) return;
  restoreLeadText(form);
  if (result === 'ok') {
    showFormPanel(form, 'success');
  } else {
    showFormError(form, 'Не удалось отправить заявку. Нажмите «Telegram» в панели ниже — текст заявки уже готов.');
  }
}

/**
 * Document-level offset of an element, ignoring any CSS transforms applied to it
 * or its ancestors (getBoundingClientRect includes those).
 */
function layoutTop(element: HTMLElement): number {
  let top = 0;
  let node: HTMLElement | null = element;
  while (node) {
    top += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return top;
}

/**
 * The browser may resolve a URL hash before fonts and responsive layout settle,
 * leaving the page short of the target. Re-align once the page is ready.
 */
function scrollToHash(signal: AbortSignal): void {
  const hash = window.location.hash;
  if (!hash || hash.length < 2) return;

  let id = hash.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    // Keep the raw fragment if it is not valid percent-encoding.
  }

  const target = document.getElementById(id);
  if (!target) return;

  let cancelled = false;
  const cancel = (): void => {
    cancelled = true;
  };

  // Stop correcting the position as soon as the visitor takes over scrolling.
  const interrupts: Array<[keyof WindowEventMap, AddEventListenerOptions]> = [
    ['wheel', { passive: true, once: true }],
    ['touchstart', { passive: true, once: true }],
    ['keydown', { once: true }],
  ];
  interrupts.forEach(([type, options]) => window.addEventListener(type, cancel, options));
  signal.addEventListener(
    'abort',
    () => interrupts.forEach(([type]) => window.removeEventListener(type, cancel)),
    { once: true },
  );

  // Use the layout position instead of scrollIntoView: the target often sits in a
  // section that fades in with a translateY offset, and the browser would align to
  // the animated position, leaving the form slightly off after the animation ends.
  const align = (): void => {
    if (cancelled || !target.isConnected) return;

    const offset = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const top = Math.min(Math.max(layoutTop(target) - offset, 0), max);

    window.scrollTo({ top, behavior: 'instant' });
  };

  const alignSoon = (): void => {
    window.requestAnimationFrame(() => window.requestAnimationFrame(align));
  };

  alignSoon();

  if (document.fonts?.ready) {
    void document.fonts.ready.then(alignSoon);
  }

  // The section around the form fades in with a 24px offset, so the layout keeps
  // moving after the first jump. Re-align when that animation ends and once more
  // shortly after, in case the transition never reports back.
  const reveal = target.closest<HTMLElement>('[data-reveal]');
  if (reveal) {
    reveal.addEventListener(
      'transitionend',
      (event) => {
        if (event.target === reveal && event.propertyName === 'transform') align();
      },
      { signal },
    );
  }

  const settleTimers = [600, 1200].map((delay) => window.setTimeout(align, delay));
  const restoreSmooth = window.setTimeout(() => {
    document.documentElement.style.removeProperty('scroll-behavior');
  }, 1400);
  signal.addEventListener(
    'abort',
    () => {
      settleTimers.forEach((timer) => window.clearTimeout(timer));
      window.clearTimeout(restoreSmooth);
    },
    { once: true },
  );

  // Keep following the target while late assets and fonts still settle the layout.
  window.addEventListener('load', align, { once: true, signal });
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(align);
    observer.observe(document.body);
    const stopObserver = window.setTimeout(() => observer.disconnect(), 2500);
    signal.addEventListener(
      'abort',
      () => {
        observer.disconnect();
        window.clearTimeout(stopObserver);
      },
      { once: true },
    );
  }
}

async function submitForm(form: HTMLFormElement): Promise<void> {
  if (form.dataset.state === 'loading') return;

  if (!form.dataset.endpoint?.trim()) {
    showFormPanel(form, 'direct');
    return;
  }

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

  if (ts) ts.value = String(Date.now());
  if (page) page.value = `${window.location.pathname}${window.location.search}`;

  if (form.dataset.turnstileSitekey && token && !token.value) {
    showFormError(form, 'Подтвердите, что вы не робот, и попробуйте снова.');
    return;
  }

  const selected = service?.selectedOptions[0];
  const payload: Record<string, unknown> = {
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

  const leadText = buildLeadText(payload);
  applyLeadText(form, leadText);
  try {
    window.sessionStorage.setItem('iva-lead-text', leadText);
  } catch {
    // Storage may be unavailable; the redirect still works without it.
  }

  setFormState(form, 'loading');

  // Primary: GitHub API. It is reachable from networks that block Cloudflare
  // and Telegram. The dispatched workflow delivers the lead server-side.
  // Skipped when no dispatch token is baked into the build, so the form does
  // not waste a guaranteed 401 before falling back.
  if (GITHUB_TOKEN) {
    try {
      const response = await fetch(GITHUB_DISPATCH_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${GITHUB_TOKEN}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ref: 'main', inputs: { payload: JSON.stringify(payload) } }),
      });
      if (response.ok || response.status === 204) {
        showFormPanel(form, 'success');
        return;
      }
    } catch {
      // Fall back to the Worker navigation below.
    }
  }

  // Fallback: top-level GET navigation to the Worker (CORS-free).
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(payload)) params.set(key, String(value));
  window.location.assign(`${WORKER_ENDPOINT}/send?${params.toString()}`);
}

/* ------------------------------- Bootstrap ------------------------------ */

if (!ivaWindow.__ivaBooted) {
  ivaWindow.__ivaBooted = true;
  document.addEventListener('astro:page-load', init);

  if (document.readyState === 'complete') {
    init();
  }
}
