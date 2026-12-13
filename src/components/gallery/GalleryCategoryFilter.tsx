import Link from "next/link";
import { useRouter } from "next/router";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";

import GalleryGrid from "./GalleryGrid";
import {
  getGalleryAlbumUrl,
  type GalleryAlbum,
  type GalleryFolder,
  type GalleryBrowseImage,
  type GalleryBrowseManifest,
} from "../../utils/gallery";

interface AlbumSidebarProps {
  albums: GalleryAlbum[];
  folders?: GalleryFolder[];
}

type DesktopView = "all" | "albums";

interface GalleryDateGroup {
  key: string;
  label: string;
  sortValue: string;
  images: GalleryBrowseImage[];
}

function dateGroupFor(rawDate: string): Omit<GalleryDateGroup, "images"> {
  const match = rawDate.trim().match(/^(\d{4})(?:-(\d{1,2})(?:-\d{1,2})?)?/);
  if (!match) return { key: "undated", label: "undated", sortValue: "0000" };

  const [, year] = match;
  return { key: year, label: year, sortValue: `${year}-00` };
}

function groupImagesByDate(images: GalleryBrowseImage[], albums: GalleryAlbum[]): GalleryDateGroup[] {
  const albumDates = new Map(albums.map((album) => [album.id, album.startDate]));
  const groups = new Map<string, GalleryDateGroup>();

  for (const image of images) {
    const group = dateGroupFor(image.takenAt || albumDates.get(image.album) || "");
    const existing = groups.get(group.key);
    if (existing) {
      existing.images.push(image);
    } else {
      groups.set(group.key, { ...group, images: [image] });
    }
  }

  return [...groups.values()].sort((a, b) => b.sortValue.localeCompare(a.sortValue));
}

export function AlbumSidebar({
  albums,
  folders = [],
  selectedAlbumId,
  desktopView,
  onAllSelect,
  onAlbumsSelect,
}: AlbumSidebarProps & {
  selectedAlbumId?: string;
  desktopView?: DesktopView;
  onAllSelect?: () => void;
  onAlbumsSelect?: () => void;
}) {
  const itemClass = (isActive: boolean) => `block w-full py-1.5 text-left text-[1.32rem] lowercase leading-tight tracking-[-0.025em] no-underline transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1ba1e2] ${isActive ? "font-medium text-[#54c5ff]" : "font-normal text-white/70"}`;

  return (
    <aside className="min-w-0 lg:sticky lg:top-8 lg:self-start" aria-label="Albums">
      <nav aria-label="Gallery navigation" className="max-h-[calc(100svh-4rem)] overflow-y-auto px-1 pb-3 [scrollbar-width:thin]">
        <div className="mb-4 border-b border-white/15 pb-4 [&>*]:text-3xl">
          {onAllSelect ? (
            <button type="button" aria-current={desktopView === "all" ? "page" : undefined} onClick={onAllSelect} className={itemClass(desktopView === "all")}>
              all
            </button>
          ) : (
            <Link href="/images/" aria-current={!selectedAlbumId ? "page" : undefined} className={itemClass(!selectedAlbumId)}>
              all
            </Link>
          )}
          {onAlbumsSelect ? (
            <button type="button" aria-current={desktopView === "albums" ? "page" : undefined} onClick={onAlbumsSelect} className={itemClass(desktopView === "albums")}>
              albums
            </button>
          ) : (
            <Link href="/images/?view=albums" className={itemClass(false)}>
              albums
            </Link>
          )}
        </div>
        {folders.filter((folder) => !folder.id.includes("/")).map((folder) => (
          <Link prefetch={false} key={folder.id} href={`/images/${folder.id}/`} className={itemClass(false)}>
            {folder.title}
          </Link>
        ))}
        {albums.filter((album) => !album.id.includes("/")).map((album) => (
          <Link
            key={album.id}
            prefetch={false}
            href={getGalleryAlbumUrl(album.id)}
            aria-current={album.id === selectedAlbumId ? "page" : undefined}
            className={itemClass(album.id === selectedAlbumId)}
          >
            {album.title}
          </Link>
        ))}
      </nav>
    </aside>
  );
}

function DateNavigator({
  groups,
  activeKey,
  onSelect,
  onClose,
}: {
  groups: GalleryDateGroup[];
  activeKey: string;
  onSelect: (key: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-[#1a1a1a] text-white lg:absolute lg:[inset:auto] lg:top-0 lg:left-0 lg:h-auto lg:max-h-[70vh] lg:w-full lg:max-w-[28rem] lg:overflow-y-auto lg:shadow-2xl" role="dialog" aria-modal="true" aria-label="Choose a year">
      <div className="flex h-full flex-col px-6 py-6 sm:px-10 sm:py-8 lg:h-auto">
        <div className="flex items-center justify-between gap-6">
          <p className="m-0 text-sm lowercase text-white/45">dates</p>
          <button
            type="button"
            onClick={onClose}
            className="text-sm lowercase text-white/55 transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1ba1e2]"
          >
            close
          </button>
        </div>
        <div className="grid content-start gap-4 overflow-y-auto py-12 sm:grid-cols-2 sm:gap-x-12 sm:gap-y-6">
          {groups.map((group) => (
            <button
              key={group.key}
              type="button"
              onClick={() => onSelect(group.key)}
              className={`text-left text-4xl font-light lowercase tracking-[-0.06em] transition hover:text-[#1ba1e2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1ba1e2] sm:text-6xl ${group.key === activeKey ? "text-white" : "text-white/45"}`}
            >
              {group.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function AllPhotosView({ manifest }: { manifest: GalleryBrowseManifest }) {
  const groups = useMemo(() => groupImagesByDate(manifest.images, manifest.albums), [manifest.albums, manifest.images]);
  const [dateMenuAnchorKey, setDateMenuAnchorKey] = useState<string | null>(null);
  const groupRefs = useRef<Record<string, HTMLElement | null>>({});
  const pendingDateScroll = useRef<string | null>(null);

  useEffect(() => {
    if (!dateMenuAnchorKey) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDateMenuAnchorKey(null);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [dateMenuAnchorKey]);

  useEffect(() => {
    if (dateMenuAnchorKey || !pendingDateScroll.current) return;
    groupRefs.current[pendingDateScroll.current]?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
    pendingDateScroll.current = null;
  }, [dateMenuAnchorKey]);

  return (
    <section aria-label="All photos">
      <div>
        {groups.map((group) => (
          <section
            key={group.key}
            ref={(element) => {
              groupRefs.current[group.key] = element;
            }}
            className="mb-12 scroll-mt-24"
            aria-labelledby={`date-${group.key}`}
          >
            <div className="relative">
              <h2 id={`date-${group.key}`} className="mb-4 font-body text-3xl font-light lowercase tracking-[-0.04em] text-white sm:text-5xl">
                <button
                  type="button"
                  aria-haspopup="dialog"
                  aria-expanded={dateMenuAnchorKey === group.key}
                  onClick={() => setDateMenuAnchorKey(group.key)}
                  className="text-left transition hover:text-[#1ba1e2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1ba1e2]"
                >
                  {group.label}
                </button>
              </h2>
              {dateMenuAnchorKey === group.key ? (
                <DateNavigator
                  groups={groups}
                  activeKey={group.key}
                  onSelect={(key) => {
                    pendingDateScroll.current = key;
                    setDateMenuAnchorKey(null);
                  }}
                  onClose={() => setDateMenuAnchorKey(null)}
                />
              ) : null}
            </div>
            <GalleryGrid images={group.images} />
          </section>
        ))}
      </div>
    </section>
  );
}

function AlbumGrid({
  manifest,
  onAlbumSelect,
}: {
  manifest: GalleryBrowseManifest;
  onAlbumSelect?: (album: GalleryAlbum) => void;
}) {
  return (
    <section aria-label="Albums">
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 xl:grid-cols-3">
        {manifest.folders.filter((folder) => !folder.id.includes("/")).map((folder) => {
          const firstAlbumId = [
            ...folder.albums,
            ...manifest.albums.filter((album) => album.id.startsWith(`${folder.id}/`)).map((album) => album.id),
          ][0];
          const cover = manifest.images.find((image) => image.album === firstAlbumId);
          return (
            <Link prefetch={false} key={folder.id} href={`/images/${folder.id}/`} className="group block min-w-0 text-white no-underline">
              {cover ? <img src={cover.thumbUrl} alt="" width={cover.width} height={cover.height} className="block aspect-[4/3] h-auto w-full object-cover transition duration-300 group-hover:opacity-75" loading="lazy" decoding="async" /> : <div className="aspect-[4/3] bg-white/10" />}
              <h2 className="mt-2 font-body text-lg font-medium lowercase leading-tight tracking-[-0.02em] group-hover:text-[#54c5ff] sm:text-2xl">{folder.title}</h2>
            </Link>
          );
        })}
        {manifest.albums.filter((album) => !album.id.includes("/")).map((album) => {
          const cover = manifest.images.find((image) => image.album === album.id && image.id === album.cover)
            || manifest.images.find((image) => image.album === album.id);
          if (!cover) return null;

          return (
            <Link
              key={album.id}
              prefetch={false}
              href={getGalleryAlbumUrl(album.id)}
              onClick={onAlbumSelect ? (event) => {
                event.preventDefault();
                onAlbumSelect(album);
              } : undefined}
              className="group block min-w-0 text-white no-underline"
            >
              <img
                src={cover.thumbUrl}
                alt={cover.alt}
                width={cover.width}
                height={cover.height}
                className="block aspect-[4/3] h-auto w-full object-cover transition duration-300 group-hover:opacity-75"
                loading="lazy"
                decoding="async"
              />
              <h2 className="mt-2 font-body text-lg font-medium lowercase leading-tight tracking-[-0.02em] group-hover:text-[#54c5ff] sm:text-2xl">{album.title}</h2>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function panePosition(track: HTMLDivElement) {
  const index = track.scrollLeft / track.clientWidth;
  return Math.max(0, Math.min(index, track.childElementCount - 1));
}

function MobileGallerySidebar({
  albums,
  trackRef,
  onPaneChange,
}: {
  albums: GalleryAlbum[];
  trackRef: RefObject<HTMLDivElement | null>;
  onPaneChange: (paneIndex: number) => void;
}) {
  const [activePaneIndex, setActivePaneIndex] = useState(0);

  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    const nav = navRef.current;
    if (!track || !nav) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const update = () => {
      if (!track.clientWidth) return;
      const position = panePosition(track);
      const active = Math.round(position);
      setActivePaneIndex(active);

      // Match the photos' progress between titles of different widths.
      const progress = reducedMotion.matches ? active : position;
      const index = Math.floor(progress);
      const items = nav.children as HTMLCollectionOf<HTMLElement>;
      const start = items[index].offsetLeft;
      const end = items[Math.ceil(progress)].offsetLeft;
      nav.scrollLeft = start - items[0].offsetLeft + (end - start) * (progress - index);
    };

    update();
    track.addEventListener("scroll", update);
    return () => track.removeEventListener("scroll", update);
  }, [trackRef]);

  const itemClass = (isActive: boolean) => `shrink-0 scroll-ml-4 py-1 text-[clamp(2rem,8vw,2.75rem)] font-light lowercase leading-tight tracking-[-0.035em] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1ba1e2] ${isActive ? "text-white underline decoration-[#54c5ff] decoration-2 underline-offset-8" : "no-underline text-white/60 hover:text-white"}`;

  return (
    <nav
      ref={navRef}
      aria-label="Gallery views and albums"
      className="sticky top-0 z-30 -mx-4 mb-4 flex gap-6 overflow-x-auto bg-(--gallery-bg) px-4 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <button
        type="button"
        aria-current={activePaneIndex === 0 ? "page" : undefined}
        onClick={() => onPaneChange(0)}
        className={itemClass(activePaneIndex === 0)}
      >
        all
      </button>
      <button
        type="button"
        aria-current={activePaneIndex === 1 ? "page" : undefined}
        onClick={() => onPaneChange(1)}
        className={itemClass(activePaneIndex === 1)}
      >
        albums
      </button>
      {albums.map((album, albumIndex) => (
        <Link
          key={album.id}
          prefetch={false}
          href={`/images/${album.id}/`}
          onClick={(event) => {
            event.preventDefault();
            onPaneChange(albumIndex + 2);
          }}
          aria-current={activePaneIndex === albumIndex + 2 ? "page" : undefined}
          className={itemClass(activePaneIndex === albumIndex + 2)}
        >
          {album.title}
        </Link>
      ))}
      <span aria-hidden="true" className="block w-[100vw] shrink-0" />
    </nav>
  );
}

function MobileGallery({ manifest }: { manifest: GalleryBrowseManifest }) {
  const mobileManifest = useMemo(() => {
    const albums = manifest.albums.filter(album => album.category !== "screenshots");
    const ids = new Set(albums.map(album => album.id));
    return { ...manifest, albums, images: manifest.images.filter(image => ids.has(image.album)) };
  }, [manifest]);
  const router = useRouter();
  const trackRef = useRef<HTMLDivElement>(null);
  const parameters = new URLSearchParams(router.asPath.split("?")[1] || "");
  const albumIndex = mobileManifest.albums.findIndex(album => album.id === parameters.get("album"));
  const activePaneIndex = albumIndex >= 0 ? albumIndex + 2 : parameters.get("view") === "albums" ? 1 : 0;

  const selectPane = (index: number) => {
    if (index === activePaneIndex) return;
    const album = mobileManifest.albums[index - 2];
    const query = album ? `?album=${encodeURIComponent(album.id)}` : index === 1 ? "?view=albums" : "";
    void router.push("/images/" + query, undefined, { shallow: true, scroll: false });
  };

  // The URL drives taps and Back. A swipe changes history only once it settles.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({ left: activePaneIndex * track.clientWidth, behavior: "instant" });
  }, [activePaneIndex]);

  return (
    <div>
      <MobileGallerySidebar albums={mobileManifest.albums} trackRef={trackRef} onPaneChange={selectPane} />
      <div
        ref={trackRef}
        onScrollEnd={({ currentTarget: track }) => {
          if (track.clientWidth) selectPane(Math.round(panePosition(track)));
        }}
        className="-mx-4 flex w-[calc(100%+2rem)] snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="min-w-0 flex-none basis-full snap-start [scroll-snap-stop:always] px-4">
          <AllPhotosView manifest={mobileManifest} />
        </div>
        <div className="min-w-0 flex-none basis-full snap-start [scroll-snap-stop:always] px-4">
          <AlbumGrid manifest={{ ...mobileManifest, images: manifest.images }} onAlbumSelect={(album) => selectPane(mobileManifest.albums.indexOf(album) + 2)} />
        </div>
        {mobileManifest.albums.map((album, index) => (
          <div key={album.id} className="min-w-0 flex-none basis-full snap-start [scroll-snap-stop:always] px-4">
            {Math.abs(index + 2 - activePaneIndex) <= 1 && (
              <section aria-label={`${album.title} photos`}>
                {album.summary ? <p className="mb-8 max-w-2xl text-lg font-light text-white/65">{album.summary}</p> : null}
                <GalleryGrid images={mobileManifest.images.filter((image) => image.album === album.id)} />
              </section>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function GalleryCategoryFilter({ manifest }: { manifest: GalleryBrowseManifest }) {
  const [desktop, setDesktop] = useState(true);
  useEffect(() => {
    const query = window.matchMedia("(min-width:1024px)");
    const update = () => setDesktop(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const [desktopView, setDesktopView] = useState<DesktopView>("all");

  useEffect(() => {
    const updateDesktopView = () => {
      setDesktopView(new URLSearchParams(window.location.search).get("view") === "albums" ? "albums" : "all");
    };

    updateDesktopView();
    window.addEventListener("popstate", updateDesktopView);
    return () => window.removeEventListener("popstate", updateDesktopView);
  }, []);

  const selectDesktopView = (nextView: DesktopView) => {
    setDesktopView(nextView);
    const nextPath = (process.env.NEXT_PUBLIC_PREVIEW_PATH || "") + (nextView === "albums" ? "/images/?view=albums" : "/images/");
    if (`${window.location.pathname}${window.location.search}` !== nextPath) {
      window.history.pushState({ galleryView: nextView }, "", nextPath);
    }
  };

  if (!desktop) return <MobileGallery manifest={manifest} />;
  return (
    <section aria-label="Photo library">
      <div className="hidden lg:block">
        <div className="grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
          <AlbumSidebar
            albums={manifest.albums}
            folders={manifest.folders}
            desktopView={desktopView}
            onAllSelect={() => selectDesktopView("all")}
            onAlbumsSelect={() => selectDesktopView("albums")}
          />
          {desktopView === "albums" ? <AlbumGrid manifest={manifest} /> : <AllPhotosView manifest={manifest} />}
        </div>
      </div>

    </section>
  );
}
