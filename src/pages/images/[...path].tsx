import Link from "next/link";
import Head from "next/head";
import { GetStaticPaths, GetStaticProps } from "next";
import { useRouter } from "next/router";
import { useEffect, useRef } from "react";

import SeoTags from "../../components/SeoTags";
import { AlbumSidebar } from "../../components/gallery/GalleryCategoryFilter";
import GalleryFrame from "../../components/gallery/GalleryFrame";
import GalleryGrid from "../../components/gallery/GalleryGrid";
import type { GalleryAlbum, GalleryFolder, GalleryImage, GalleryManifest } from "../../utils/gallery";
import {
  getGalleryAlbum,
  getGalleryAlbumUrl,
  getGalleryAlbumViewTransitionName,
  getGalleryFolder,
  getGalleryImageViewTransitionName,
  getGalleryImages,
} from "../../utils/gallery";
import { getGalleryManifest } from "../../utils/gallery-server";

type GalleryPageProps = {
  kind: "album" | "folder" | "photo";
  manifest: GalleryManifest;
  album?: GalleryAlbum;
  folder?: GalleryFolder;
  image?: GalleryImage;
  previousImage?: GalleryImage;
  nextImage?: GalleryImage;
};

const routeSegments = (id: string) => id.split("/");

export const getStaticPaths: GetStaticPaths = () => {
  const manifest = getGalleryManifest();
  return {
    paths: [
      ...manifest.folders.map((folder) => ({ params: { path: routeSegments(folder.id) } })),
      ...manifest.albums.map((album) => ({ params: { path: routeSegments(album.id) } })),
      ...manifest.images.map((image) => ({ params: { path: [...routeSegments(image.album), image.id] } })),
    ],
    fallback: false,
  };
};

export const getStaticProps: GetStaticProps<GalleryPageProps> = ({ params }) => {
  const manifest = getGalleryManifest();
  const path = Array.isArray(params?.path) ? params.path.map(String) : [];
  const routeId = path.join("/");
  const imageId = path.at(-1);
  const imageAlbum = getGalleryAlbum(manifest, path.slice(0, -1).join("/"));
  const image = imageAlbum && imageId
    ? getGalleryImages(manifest, imageAlbum.id).find((candidate) => candidate.id === imageId)
    : undefined;

  if (imageAlbum && image) {
    const images = getGalleryImages(manifest, imageAlbum.id);
    const index = images.findIndex((candidate) => candidate.id === image.id);
    const hasMultipleImages = images.length > 1;
    const photoNavigationProps = hasMultipleImages
      ? {
          previousImage: images[(index - 1 + images.length) % images.length],
          nextImage: images[(index + 1) % images.length],
        }
      : {};
    return {
      props: {
        kind: "photo",
        manifest: { ...manifest, images: [] },
        album: imageAlbum,
        image,
        ...photoNavigationProps,
      },
    };
  }

  const album = getGalleryAlbum(manifest, routeId);
  if (album) return { props: { kind: "album", manifest: { ...manifest, images: getGalleryImages(manifest, album.id) }, album } };
  const folder = getGalleryFolder(manifest, routeId);
  if (folder) {
    const covers = [...folder.folders, ...folder.albums].flatMap((id) => {
      const image = manifest.images.find((item) => item.album === id || item.album.startsWith(`${id}/`));
      return image ? [image] : [];
    });
    return { props: { kind: "folder", manifest: { ...manifest, images: covers }, folder } };
  }
  return { notFound: true };
};

function Arrow({ direction }: { direction: "previous" | "next" }) {
  return <span aria-hidden="true" className="font-sans text-2xl leading-none">{direction === "previous" ? "←" : "→"}</span>;
}

function GalleryBack({ fallback }: { fallback: string }) {
  const router = useRouter();
  return <Link href={fallback} replace aria-label="Go back" onClick={(event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (window.history.state?.__siteHistoryPosition > 0) {
      event.preventDefault();
      router.back();
    }
  }} className="inline-flex pr-2 align-middle text-white/55 no-underline transition hover:text-[#1ba1e2]"><Arrow direction="previous" /></Link>;
}

function GalleryLayout({ manifest, selectedAlbumId, children }: { manifest: GalleryManifest; selectedAlbumId?: string; children: React.ReactNode }) {
  return <div className="grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10"><div className="hidden lg:block lg:sticky lg:top-8 lg:self-start"><AlbumSidebar albums={manifest.albums} folders={manifest.folders} selectedAlbumId={selectedAlbumId} /></div>{children}</div>;
}

function AlbumPage({ manifest, album }: { manifest: GalleryManifest; album: GalleryAlbum }) {
  return <GalleryFrame trail={album.title}><SeoTags title={`${album.title} — Pictures`} description={album.summary} pageUrl={`https://bogas04.fyi${getGalleryAlbumUrl(album.id)}`} /><main><GalleryLayout manifest={manifest} selectedAlbumId={album.id}><section className="min-w-0"><div className="sticky top-0 z-20 -mx-4 mb-8 bg-(--gallery-bg) px-4 py-4 sm:-mx-8 sm:px-8 lg:static lg:mx-0 lg:px-0 lg:pt-0"><h1 className="m-0 text-4xl font-light lowercase tracking-[-0.06em] text-white sm:text-6xl"><GalleryBack fallback={album.id.includes("/") ? `/images/${album.id.split("/").slice(0, -1).join("/")}/` : "/images/"} /><Link href="/images/" className="no-underline transition hover:text-[#1ba1e2] lg:pointer-events-none lg:text-white"><span style={{ viewTransitionName: getGalleryAlbumViewTransitionName(album) }}>{album.title}</span></Link></h1>{album.summary ? <p className="mt-6 mb-0 max-w-2xl text-lg font-light text-white/65">{album.summary}</p> : null}{process.env.NODE_ENV === "development" && <div className="mt-5 flex flex-wrap gap-2" aria-label="Local album controls"><Link href={{ pathname: "/upload", query: { album: album.id } }} className="bg-white/15 px-4 py-2 text-sm font-semibold text-white no-underline hover:bg-white/25">Edit album</Link><Link href={{ pathname: "/upload", query: { album: album.id, action: "add" } }} className="bg-[#1ba1e2] px-4 py-2 text-sm font-semibold text-white no-underline hover:bg-[#1384ba]">Add images</Link></div>}</div><GalleryGrid images={getGalleryImages(manifest, album.id)} localAlbumControls /></section></GalleryLayout></main></GalleryFrame>;
}

function FolderPage({ manifest, folder }: { manifest: GalleryManifest; folder: GalleryFolder }) {
  const alphabetRef = useRef<HTMLDialogElement>(null);
  const childFolders = folder.folders.map((id) => getGalleryFolder(manifest, id)).filter((item): item is GalleryFolder => Boolean(item));
  const childAlbums = folder.albums.map((id) => getGalleryAlbum(manifest, id)).filter((item): item is GalleryAlbum => Boolean(item));
  const children = [
    ...childFolders.map((child) => ({ ...child, isFolder: true })),
    ...childAlbums.map((child) => ({ ...child, isFolder: false })),
  ].sort((a, b) => a.title.localeCompare(b.title, "en", { sensitivity: "base" }));
  const initial = (title: string) => /^[A-Z]/.test(title.trim().charAt(0).toUpperCase()) ? title.trim().charAt(0).toUpperCase() : "#";
  const alphabet = ["#", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  const letters = alphabet.filter((letter) => children.some((child) => initial(child.title) === letter));
  const letterId = (letter: string) => `albums-${letter === "#" ? "other" : letter.toLowerCase()}`;
  const itemCard = (id: string, title: string, isFolder: boolean) => {
    const cover = manifest.images.find((image) => image.album === id || image.album.startsWith(`${id}/`));
    const href = isFolder ? `/images/${id}/` : getGalleryAlbumUrl(id);
    return <Link key={id} href={href} className="group block min-w-0 scroll-mt-28 text-white no-underline">{cover ? <img src={cover.thumbUrl} alt="" width={cover.width} height={cover.height} className="block aspect-[4/3] h-auto w-full object-cover transition duration-300 group-hover:opacity-75" loading="lazy" decoding="async" /> : <div className="aspect-[4/3] bg-white/10" />}<h2 className="mt-3 text-lg font-light lowercase leading-tight tracking-[-0.03em]">{title}</h2></Link>;
  };
  return <GalleryFrame trail={folder.title}><SeoTags title={`${folder.title} — Pictures`} description={`Browse ${folder.title}.`} pageUrl={`https://bogas04.fyi/images/${folder.id}/`} /><main><GalleryLayout manifest={manifest}><section className="min-w-0"><div className="sticky top-0 z-20 -mx-4 mb-8 bg-(--gallery-bg) px-4 py-4 sm:-mx-8 sm:px-8 lg:static lg:mx-0 lg:px-0 lg:pt-0"><h1 className="m-0 text-4xl font-light lowercase tracking-[-0.06em] text-white sm:text-6xl"><GalleryBack fallback={folder.id.includes("/") ? `/images/${folder.id.split("/").slice(0, -1).join("/")}/` : "/images/"} />{folder.title}</h1></div><dialog ref={alphabetRef} aria-labelledby="alphabet-title" className="fixed inset-0 m-auto max-h-[90dvh] w-[min(92vw,32rem)] overflow-y-auto border-0 bg-black p-4 text-white backdrop:bg-black/80 backdrop:backdrop-blur-sm"><div className="mb-4 flex items-center justify-between font-sans"><h2 id="alphabet-title" className="text-xl font-light lowercase">jump to a letter</h2><button type="button" onClick={() => alphabetRef.current?.close()} className="min-h-11 min-w-11 text-3xl" aria-label="Close alphabet">×</button></div><nav aria-label="Jump to albums by letter" className="grid grid-cols-4 gap-2 font-sans">{alphabet.map((letter) => letters.includes(letter) ? <a key={letter} href={`#${letterId(letter)}`} onClick={() => alphabetRef.current?.close()} aria-label={`Jump to ${letter === "#" ? "other titles" : letter}`} className="flex aspect-square items-end bg-[#1ba1e2] p-3 text-3xl font-light lowercase text-white no-underline hover:bg-[#147eae] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{letter}</a> : <span key={letter} aria-label={`${letter} unavailable`} className="flex aspect-square items-end bg-[#252525] p-3 text-3xl font-light lowercase text-white/35">{letter}</span>)}</nav></dialog><noscript><nav aria-label="Jump to albums by letter" className="mb-6 flex flex-wrap gap-4">{letters.map((letter) => <a key={letter} href={`#${letterId(letter)}`} className="text-white">{letter}</a>)}</nav></noscript><section aria-label={`${folder.title} folders and albums`}>{letters.map((letter) => <section key={letter} id={letterId(letter)} className="mb-10 scroll-mt-28"><h2><button type="button" onClick={() => alphabetRef.current?.showModal()} aria-label={`Browse letters, currently ${letter === "#" ? "other titles" : letter}`} className="mb-5 flex h-14 w-14 items-end border-2 border-[#1ba1e2] p-1 font-sans text-3xl font-light lowercase leading-none text-white hover:bg-[#1ba1e2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{letter}</button></h2><div className="grid grid-cols-2 gap-x-3 gap-y-8 lg:grid-cols-4">{children.filter((child) => initial(child.title) === letter).map((child) => itemCard(child.id, child.title, child.isFolder))}</div></section>)}</section></section></GalleryLayout></main></GalleryFrame>;
}

function PhotoPage({ manifest, album, image, previousImage, nextImage }: Required<Pick<GalleryPageProps, "manifest" | "album" | "image">> & Pick<GalleryPageProps, "previousImage" | "nextImage">) {
  const router = useRouter();
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    // The route transition positions the new page itself before its snapshot.
    if (document.documentElement.dataset.galleryViewTransition) return;
    imageRef.current?.scrollIntoView({
      block: "start",
      inline: "nearest",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }, [image.id]);

  useEffect(() => {
    if (!previousImage || !nextImage) return undefined;

    const handleArrowKeys = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
      }

      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName))
      ) {
        return;
      }

      const targetImage =
        event.key === "ArrowLeft"
          ? previousImage
          : event.key === "ArrowRight"
            ? nextImage
            : undefined;
      if (!targetImage) return;

      event.preventDefault();
      void router.push(targetImage.photoUrl, undefined, { scroll: false });
    };

    window.addEventListener("keydown", handleArrowKeys);
    return () => window.removeEventListener("keydown", handleArrowKeys);
  }, [nextImage, previousImage, router]);

  return <GalleryFrame trail={album.title}><SeoTags title={`${image.title} — ${album.title}`} description={image.caption || image.alt} imageUrl={`https://bogas04.fyi${image.displayUrl}`} pageUrl={`https://bogas04.fyi${image.photoUrl}`} /><main><GalleryLayout manifest={manifest} selectedAlbumId={album.id}><section className="min-w-0 lg:flex lg:min-h-0 lg:flex-col"><div className="sticky top-0 z-20 -mx-4 mb-8 shrink-0 bg-(--gallery-bg) px-4 py-4 sm:-mx-8 sm:px-8 lg:static lg:mx-0 lg:px-0 lg:pt-0"><h1 className="m-0 text-4xl font-light lowercase tracking-[-0.06em] text-white sm:text-6xl"><GalleryBack fallback={getGalleryAlbumUrl(album.id)} /><Link href={getGalleryAlbumUrl(album.id)} data-gallery-transition className="lg:text-white/55 no-underline transition hover:text-[#1ba1e2]"><span style={{ viewTransitionName: getGalleryAlbumViewTransitionName(album) }}>{album.title}</span></Link><span> /</span><span className="ml-2" style={{ viewTransitionName: "gallery-photo-title" }}>this image</span></h1><p className="mt-8 mb-0 text-lg font-light text-white/65 sm:text-xl">{image.alt}</p>{process.env.NODE_ENV === "development" && <Link href={{ pathname: "/upload", query: { album: album.id, image: image.id } }} className="mt-4 inline-block bg-white/15 px-4 py-2 text-sm font-semibold text-white no-underline hover:bg-white/25">Edit image</Link>}</div><section className="relative bg-transparent lg:min-h-0 lg:flex-1"><a href={image.fallbackUrl} target="_blank" rel="noopener noreferrer" className="block h-full lg:flex lg:items-center lg:justify-center"><img ref={imageRef} src={image.fallbackUrl} alt={image.alt} width={image.width} height={image.height} className="mx-auto block h-auto max-h-[calc(100svh-10rem)] w-auto max-w-full scroll-mt-36 bg-gray-800 object-contain" style={{ viewTransitionName: getGalleryImageViewTransitionName(image) }} decoding="async" /></a>{previousImage && nextImage ? <nav aria-label="Image navigation" className="pointer-events-none absolute inset-0 flex"><Link href={previousImage.photoUrl} scroll={false} className="group pointer-events-auto flex h-full w-1/2 items-center justify-start p-3 no-underline sm:p-5" aria-label={`Show previous image: ${previousImage.title}`}><span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-black/60 text-white shadow-lg transition group-hover:scale-105"><Arrow direction="previous" /></span></Link><Link href={nextImage.photoUrl} scroll={false} className="group pointer-events-auto flex h-full w-1/2 items-center justify-end p-3 no-underline sm:p-5" aria-label={`Show next image: ${nextImage.title}`}><span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-black/60 text-white shadow-lg transition group-hover:scale-105"><Arrow direction="next" /></span></Link></nav> : null}</section></section></GalleryLayout></main></GalleryFrame>;
}

export default function GalleryPathPage(props: GalleryPageProps) {
  if (props.kind === "folder" && props.folder?.id === "screenshots") return <><Head><link rel="alternate" type="application/rss+xml" title="Game screenshots (RSS)" href="/screenshots.xml" /><link rel="alternate" type="application/atom+xml" title="Game screenshots (Atom)" href="/screenshots.atom" /></Head><FolderPage manifest={props.manifest} folder={props.folder} /></>;
  if (props.kind === "album" && props.album) return <AlbumPage manifest={props.manifest} album={props.album} />;
  if (props.kind === "folder" && props.folder) return <FolderPage manifest={props.manifest} folder={props.folder} />;
  if (props.kind === "photo" && props.album && props.image) return <PhotoPage manifest={props.manifest} album={props.album} image={props.image} previousImage={props.previousImage} nextImage={props.nextImage} />;
  return null;
}
