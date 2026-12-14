import Lenis from "lenis";

export default defineNuxtPlugin((nuxtApp) => {
  const router = useRouter();

  nuxtApp.hook("app:mounted", () => {
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const listeners = new AbortController();
    const body = document.body;
    let lenis: Lenis | undefined;

    const stopWheelAnimation = () => {
      if (lenis?.isScrolling === "smooth") lenis.reset();
    };

    const updateMotion = () => {
      if (!motion.matches) {
        lenis?.destroy();
        lenis = undefined;
        return;
      }

      // Keep the document as the scroller; don't intercept touch or anchors.
      lenis ??= new Lenis({
        autoRaf: true,
        lerp: 0.26,
        syncTouch: false,
        anchors: false,
        stopInertiaOnNavigate: true,
        virtualScroll: ({ event, deltaX, deltaY }) => {
          if (
            event.defaultPrevented ||
            event.shiftKey ||
            Math.abs(deltaX) > Math.abs(deltaY) ||
            body.style.overflow === "hidden"
          ) {
            stopWheelAnimation();
            return false;
          }
          return true;
        },
      });
    };

    // A wheel animation must not overwrite a new native scroll or route restore.
    const options = { capture: true, signal: listeners.signal };
    window.addEventListener("keydown", stopWheelAnimation, options);
    window.addEventListener("pointerdown", stopWheelAnimation, options);
    const removeRouteGuard = router.beforeEach(stopWheelAnimation);
    motion.addEventListener("change", updateMotion, {
      signal: listeners.signal,
    });

    // CSS overflow alone can't stop the remaining programmatic wheel frames.
    const bodyLockObserver = new MutationObserver(() => {
      if (body.style.overflow === "hidden") stopWheelAnimation();
    });
    bodyLockObserver.observe(body, {
      attributes: true,
      attributeFilter: ["style"],
    });

    nuxtApp.vueApp.onUnmount(() => {
      listeners.abort();
      removeRouteGuard();
      bodyLockObserver.disconnect();
      lenis?.destroy();
    });

    updateMotion();
  });
});
