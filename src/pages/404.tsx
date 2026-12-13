import Link from "next/link";
import SeoTags from "../components/SeoTags";

export default function Custom404Page() {
  return (
    <>
      <SeoTags title="Page not found | 404" noIndex />
      <main className="isolate flex min-h-svh flex-col items-center justify-center bg-white px-6 py-10 text-center text-[#292642] dark:bg-[#22212e] dark:text-[#faf9ff]">
        <p className="font-utility text-lg tracking-[0.22em] text-[#5347cb] dark:text-[#b7afff]">404</p>
        <h1 className="mt-3 mb-0 text-[clamp(2.5rem,7vw,5rem)] leading-tight tracking-[-0.045em]">
          Page not found
        </h1>
        <img
          src="/assets/errors/404.png"
          alt=""
          width={1337}
          height={971}
          className="my-3 h-auto max-h-[42svh] w-full max-w-lg object-contain dark:hue-rotate-180 dark:invert dark:mix-blend-screen"
        />
        <p className="text-base text-balance sm:text-lg">Oopsie dooppsie this page is a poopsie!</p>
        <Link href="/" className="mt-6 rounded-full bg-[#5347cb] px-6 py-3 font-bold text-white no-underline hover:bg-[#4136a8] dark:bg-[#b7afff] dark:text-[#22212e] dark:hover:bg-[#d1ccff]">
          ← Back home
        </Link>
      </main>
    </>
  );
}
