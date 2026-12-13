import { scopePreviewLinks } from "../utils/previewLinks";
import Head from "next/head";
import { AppProps } from "next/app";
import Router from "next/router";
import { useEffect } from "react";
import { setPendingBlogPostTransition } from "../utils/blogViewTransition";

import "../app.css";
import "../blog-themes.css";

type NativeViewTransition = {
  finished: Promise<void>;
};

export default function MyApp({ Component, pageProps }: AppProps) {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_PREVIEW_PATH) return scopePreviewLinks(process.env.NEXT_PUBLIC_PREVIEW_PATH);
  }, []);
  useEffect(() => {
    // Track only entries created within this running site, so a direct link
    // does not send the gallery's back control to an unrelated external page.
    const history = window.history;
    const push = history.pushState;
    const replace = history.replaceState;
    const key = "__siteHistoryPosition";
    const currentPosition = () => typeof history.state?.[key] === "number" ? history.state[key] as number : 0;
    if (typeof history.state?.[key] !== "number") {
      replace.call(history, { ...history.state, [key]: 0 }, "");
    }
    history.pushState = function (state, unused, url) {
      if (history.state) {
        replace.call(history, { ...history.state, __galleryScroll: [window.scrollX, window.scrollY] }, "");
      }
      const nextState = state && typeof state === "object" ? { ...state, [key]: currentPosition() + 1 } : state;
      return push.call(this, nextState, unused, url);
    };
    history.replaceState = function (state, unused, url) {
      const sameLocation = !url || new URL(url, window.location.href).href === window.location.href;
      const scroll = sameLocation ? history.state?.__galleryScroll : undefined;
      const nextState = state && typeof state === "object"
        ? { ...state, [key]: currentPosition(), ...(scroll ? { __galleryScroll: scroll } : {}) }
        : state;
      return replace.call(this, nextState, unused, url);
    };
    let restore: (() => void) | undefined;
    const onPopState = (event: PopStateEvent) => {
      if (restore) Router.events.off("routeChangeComplete", restore);
      const position = event.state?.__galleryScroll;
      if (!Array.isArray(position) || position.length !== 2) return;
      restore = () => {
        Router.events.off("routeChangeComplete", restore!);
        restore = undefined;
        // Next may signal completion while the shorter album is still mounted.
        // Wait for the destination to have room for the saved position.
        const href = location.href;
        const deadline = performance.now() + 600;
        const scrollWhenReady = () => {
          if (location.href !== href) return;
          if (document.documentElement.scrollHeight - innerHeight < position[1] &&
              performance.now() < deadline) {
            requestAnimationFrame(scrollWhenReady);
            return;
          }
          window.scrollTo({ left: position[0], top: position[1], behavior: "instant" });
        };
        requestAnimationFrame(() => requestAnimationFrame(scrollWhenReady));
      };
      Router.events.on("routeChangeComplete", restore);
    };
    window.addEventListener("popstate", onPopState, true);
    return () => {
      window.removeEventListener("popstate", onPopState, true);
      if (restore) Router.events.off("routeChangeComplete", restore);
      history.pushState = push;
      history.replaceState = replace;
    };
  }, []);
  useEffect(() => {
    // remove all sws
    if (window.navigator.serviceWorker) {
      navigator.serviceWorker
        .getRegistrations()
        .then((sws) => sws.map((sw) => sw.unregister()));
    }
  }, []);
  useEffect(() => {
    const handleBlogNavigation = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const link = target?.closest<HTMLAnchorElement>("a[data-blog-transition]");
      if (
        !link ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        link.target
      ) return;

      const href = link.getAttribute("href")?.slice((process.env.NEXT_PUBLIC_PREVIEW_PATH || "").length);
      if (!href?.startsWith("/blog")) return;
      event.preventDefault();

      const sourcePostSlug = link.closest<HTMLElement>(
        "[data-blog-transition-slug]"
      )?.dataset.blogTransitionSlug;
      if (sourcePostSlug) setPendingBlogPostTransition(sourcePostSlug);

      const pushToBlog = async () => {
        const navigated = await Router.push(href, undefined, { scroll: false });
        // `behavior: "auto"` inherits the site's CSS `scroll-behavior`, which
        // is smooth. Temporarily override it so the new page starts at the top
        // before its view-transition snapshot is taken.
        const root = document.documentElement;
        const previousScrollBehavior = root.style.scrollBehavior;
        root.style.scrollBehavior = "auto";
        window.scrollTo(0, 0);
        root.style.scrollBehavior = previousScrollBehavior;
        return navigated;
      };

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        void pushToBlog();
        return;
      }

      // This runs during capture, before Next.js's Link handler. Mark the
      // source elements now so the native transition can snapshot them.
      const transitionScope = link.closest("li") || link;
      transitionScope.querySelector<HTMLElement>("h1, h2")?.style.setProperty(
        "view-transition-name",
        "blog-title"
      );
      transitionScope.querySelector<HTMLElement>("img")?.style.setProperty(
        "view-transition-name",
        "blog-image"
      );

      const viewTransitionDocument = document as Document & {
        startViewTransition?: (
          update: () => Promise<boolean>
        ) => NativeViewTransition;
      };
      if (viewTransitionDocument.startViewTransition) {
        document.documentElement.dataset.blogViewTransition = "true";
        const transition = viewTransitionDocument.startViewTransition(() =>
          pushToBlog()
        );
        void transition.finished.then(
          () => delete document.documentElement.dataset.blogViewTransition,
          () => delete document.documentElement.dataset.blogViewTransition
        );
      } else {
        void pushToBlog();
      }
    };
    document.addEventListener("click", handleBlogNavigation, true);
    return () => document.removeEventListener("click", handleBlogNavigation, true);
  }, []);
  useEffect(() => {
    const handleGalleryNavigation = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const link = target?.closest<HTMLAnchorElement>("a[data-gallery-transition]");
      if (
        !link ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        link.target
      ) return;

      const href = link.getAttribute("href")?.slice((process.env.NEXT_PUBLIC_PREVIEW_PATH || "").length);
      if (!href?.startsWith("/images/")) return;
      event.preventDefault();

      const pushToGallery = async () => {
        const navigated = await Router.push(href, undefined, { scroll: false });
        if (!navigated || !Router.pathname.startsWith("/images")) return navigated;
        const root = document.documentElement;
        const previousScrollBehavior = root.style.scrollBehavior;
        root.style.scrollBehavior = "auto";
        window.scrollTo(0, 0);
        root.style.scrollBehavior = previousScrollBehavior;
        return navigated;
      };

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        void pushToGallery();
        return;
      }

      const viewTransitionDocument = document as Document & {
        startViewTransition?: (
          update: () => Promise<boolean>
        ) => NativeViewTransition;
      };
      if (viewTransitionDocument.startViewTransition) {
        // Only the chosen photo needs its own snapshot. Naming every image in
        // the grid makes the browser capture hundreds of unnecessary layers.
        const sourceImage = link.dataset.galleryImageTransition
          ? link.querySelector<HTMLImageElement>("img")
          : null;
        if (sourceImage) sourceImage.style.viewTransitionName = link.dataset.galleryImageTransition!;
        document.documentElement.dataset.galleryViewTransition = "true";
        const transition = viewTransitionDocument.startViewTransition(() =>
          pushToGallery()
        );
        const cleanup = () => {
          if (sourceImage) sourceImage.style.viewTransitionName = "";
          delete document.documentElement.dataset.galleryViewTransition;
        };
        void transition.finished.then(cleanup, cleanup);
      } else {
        void pushToGallery();
      }
    };
    document.addEventListener("click", handleGalleryNavigation, true);
    return () => document.removeEventListener("click", handleGalleryNavigation, true);
  }, []);
  return (
    <>
      <Component {...pageProps} />
      <Head>
        <meta
          content="width=device-width,initial-scale=1,viewport-fit=cover"
          name="viewport"
        />
        <meta name="format-detection" content="telephone=no" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
        <meta content="#333333" name="theme-color" />
      </Head>
    </>
  );
}
