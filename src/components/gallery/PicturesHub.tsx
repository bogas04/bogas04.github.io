import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GalleryBrowseManifest } from "../../utils/gallery";

const pivots = ["albums", "camera roll", "screenshots"];
const featured = ["sri-lanka-16", "sri-lanka-13", "sri-lanka-03", "sri-lanka-11", "sri-lanka-10"];

export default function PicturesHub({gallery}: {gallery: GalleryBrowseManifest}) {
  const [view, setView] = useState(0);
  const [index, setIndex] = useState(0);
  const [opened,setOpened] = useState(false);
  const [playing, setPlaying] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const photos = useMemo(() => {
    const images = gallery.images;
    if (view) return images.filter(image => image.album.startsWith("screenshots/") === (view === 2))
      .sort((a,b) => b.takenAt.localeCompare(a.takenAt));
    const albums = gallery.albums.filter(album => !album.id.includes("/") && album.category!=="screenshots");
    return [...albums].sort((a,b) => Number(b.id==="sri-lanka")-Number(a.id==="sri-lanka"))
      .flatMap(album => images.filter(image=>image.album===album.id).sort((a,b) =>
        (featured.indexOf(a.id)+1 || 99) - (featured.indexOf(b.id)+1 || 99)).slice(0,5));
  },[gallery,view]);
  const groups = useMemo(() => {
    if(view) return Array.from({length:Math.ceil(photos.length/5)},(_,i)=>photos.slice(i*5,i*5+5));
    const albums = new Map<string, typeof photos>();
    for(const photo of photos) {
      const group = albums.get(photo.album) || [];
      group.push(photo);
      albums.set(photo.album,group);
    }
    return Array.from(albums.values());
  },[photos,view]);
  useEffect(()=>{
    function restoreAlbum() {
      const id = new URLSearchParams(location.search).get("album");
      const target = Array.from(strip.current?.children || []).find(item=>item.getAttribute("data-album")===id);
      if (id && target) target.scrollIntoView({block:"nearest",inline:"start"});
    }
    if(!view) restoreAlbum();
    window.addEventListener("popstate",restoreAlbum);
    return ()=>window.removeEventListener("popstate",restoreAlbum);
  },[view]);
  const current = photos[index];
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setIndex(i => (i+1)%photos.length), 4000);
    return () => clearInterval(timer);
  },[playing,photos.length]);
  if (!photos.length) return null;
  function open(i:number, play=false) {
    setIndex(i);
    setPlaying(play);
    setOpened(true);
    dialog.current?.showModal();
  }
  function move(step:number) {
    setIndex(i => (i+step+photos.length)%photos.length);
  }
  function select(i:number) {
    setIndex(0);
    setView(i);
    strip.current?.scrollTo({ left: 0, behavior: "instant" });
  }
  return <section aria-label="Pictures hub" className="mb-2 lg:mb-16 -mt-8 font-['Helvetica_Neue',Arial,sans-serif] font-light sm:-mt-12">
    <nav aria-label="Gallery views and albums" className="flex gap-[4vw] overflow-x-auto pb-5 text-[clamp(3rem,6.9vw,7rem)] leading-tight font-extralight whitespace-nowrap [scrollbar-width:none]">
      {pivots.map((label,i)=><button key={label} aria-pressed={view===i} className="tracking-[-.055em] text-white/50 hover:text-white aria-pressed:text-white" onClick={e=>{select(i);e.currentTarget.scrollIntoView({block:"nearest",inline:"nearest"})}}>{label}</button>)}
    </nav>
    <div ref={strip} className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-3 [scrollbar-width:thin]">
      {groups.map((items,group)=>{
        const album = gallery.albums.find(a=>a.id===items[0].album);
        return <div key={group} data-album={album?.id} className="w-[85%] shrink-0 snap-start">
          <Link prefetch={false} href={view===2?"/images/screenshots/":view?items[0].photoUrl:`/images/${album?.id}/`} className="mb-4 block text-3xl tracking-tight lowercase no-underline hover:underline sm:text-4xl">{view===2?"game captures":view?items[0].takenAt.slice(0,7) || "all photos":album?.title}　→</Link>
          <div className="grid h-[52svh] max-h-[620px] min-h-80 grid-cols-2 grid-rows-[2fr_1fr_1fr] gap-1 sm:grid-cols-[2.25fr_1fr_1fr] sm:grid-rows-2 sm:gap-2">
            {items.map((photo,i)=><button key={photo.photoUrl} onClick={()=>open(photos.indexOf(photo))} className={`relative min-h-0 overflow-hidden first:col-span-2 sm:first:col-span-1 sm:first:row-span-2 ${items.length===4 ? "last:col-span-2" : ""}`}>
              <img loading={group?"lazy":"eager"} className="size-full object-cover motion-safe:transition-transform hover:scale-105" src={photo.thumbUrl} alt={photo.alt}/>
              {!view && !i && <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 p-4 pt-16 text-left text-3xl lowercase sm:text-5xl">{album?.title}</span>}
            </button>)}
          </div>
        </div>
      })}
    </div>
    <div className="mt-4 flex justify-center gap-8 text-sm">
      {["slide show","switch view","shuffle"].map((action,i)=><button key={action} onClick={()=> i===0?open(0,true):i===1?select((view+1)%3):open(Math.floor(Math.random()*photos.length))}>
        <span aria-hidden className="mx-auto mb-2 grid size-12 place-items-center rounded-full border-[3px] text-2xl">{["▷","⊞","⤨"][i]}</span>{action}
      </button>)}
    </div>
    <dialog ref={dialog} aria-label="Photo viewer" className="fixed inset-0 m-auto h-dvh max-h-none w-screen max-w-none bg-black text-white backdrop:bg-black" onClose={()=>{setPlaying(false);setOpened(false)}} onKeyDown={e=>{if(e.key==="ArrowRight")move(1);if(e.key==="ArrowLeft")move(-1)}}>
      {opened && current && <><img src={current.thumbUrl} alt={current.alt} className="h-[88dvh] w-full object-contain"/>
      <div className="flex items-center justify-center gap-5 p-3">
        <button aria-label="Previous photo" onClick={()=>move(-1)}>←</button>
        <button onClick={()=>setPlaying(!playing)}>{playing?"pause":"play"}</button>
        <Link href={current.photoUrl}>open photo</Link>
        <button aria-label="Next photo" onClick={()=>move(1)}>→</button>
        <button onClick={()=>dialog.current?.close()}>close</button>
      </div></>}
    </dialog>
  </section>;
}
